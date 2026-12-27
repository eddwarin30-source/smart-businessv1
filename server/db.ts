import { Pool } from 'pg';
import type { DatabaseState } from './store.ts';

let pool: Pool | null = null;

export function isPostgresEnabled(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getPool(): Pool {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured');
  }
  const isLocal =
    connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
  pool = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 5,
    connectionTimeoutMillis: 3000,
    idleTimeoutMillis: 10000,
  });
  return pool;
}

export async function closePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

export async function ensureSchemaAndLoadState(): Promise<DatabaseState | null> {
  const db = getPool();
  await db.query(`
    CREATE TABLE IF NOT EXISTS warinya_state (
      id TEXT PRIMARY KEY,
      state JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      contact_type TEXT NOT NULL,
      contact_value TEXT NOT NULL,
      normalized_contact TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS service_requests (
      id TEXT PRIMARY KEY,
      ref_code TEXT UNIQUE NOT NULL,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      selected_category TEXT NOT NULL,
      original_detail TEXT NOT NULL,
      source TEXT NOT NULL,
      ai_state TEXT NOT NULL,
      customer_state TEXT NOT NULL,
      assigned_to TEXT,
      idempotency_key TEXT UNIQUE NOT NULL,
      revision INTEGER NOT NULL,
      submitted_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS privacy_records (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
      notice_version TEXT NOT NULL,
      purpose TEXT NOT NULL,
      legal_basis TEXT NOT NULL,
      marketing_opt_in BOOLEAN NOT NULL,
      acknowledged_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ai_runs (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      model TEXT NOT NULL,
      status TEXT NOT NULL,
      output_json JSONB,
      error_code TEXT,
      started_at TIMESTAMPTZ NOT NULL,
      ended_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS human_reviews (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
      reviewer_name TEXT NOT NULL,
      reviewer_role TEXT NOT NULL,
      decision TEXT NOT NULL,
      edited_result_json JSONB NOT NULL,
      reason TEXT NOT NULL,
      revision INTEGER NOT NULL,
      reviewed_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS follow_up_tasks (
      id TEXT PRIMARY KEY,
      request_id TEXT NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
      ref_code TEXT NOT NULL,
      action TEXT NOT NULL,
      status TEXT NOT NULL,
      assigned_to TEXT NOT NULL,
      due_at TIMESTAMPTZ NOT NULL,
      completed_at TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS knowledge_items (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      approved_content TEXT NOT NULL,
      version TEXT NOT NULL,
      status TEXT NOT NULL,
      reviewed_by TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor TEXT NOT NULL,
      role TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      safe_metadata TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL
    );
  `);

  const res = await db.query<{ state: DatabaseState }>(
    `SELECT state FROM warinya_state WHERE id = 'primary' LIMIT 1`,
  );
  return res.rows[0]?.state ?? null;
}

export async function loadStateFromPostgres(): Promise<DatabaseState | null> {
  const db = getPool();
  const res = await db.query<{ state: DatabaseState }>(
    `SELECT state FROM warinya_state WHERE id = 'primary' LIMIT 1`,
  );
  return res.rows[0]?.state ?? null;
}

export async function syncStateToPostgres(state: DatabaseState): Promise<void> {
  const db = getPool();
  const client = await db.connect();
  try {
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO warinya_state (id, state, updated_at)
       VALUES ('primary', $1::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()`,
      [JSON.stringify(state)],
    );

    // Sync recent relational rows (state JSONB above already holds the full snapshot)
    for (const c of state.customers.slice(-25)) {
      await client.query(
        `INSERT INTO customers (id, name, contact_type, contact_value, normalized_contact, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           contact_type = EXCLUDED.contact_type,
           contact_value = EXCLUDED.contact_value,
           normalized_contact = EXCLUDED.normalized_contact`,
        [c.id, c.name, c.contact_type, c.contact_value, c.normalized_contact, c.created_at],
      );
    }

    for (const r of state.service_requests.slice(-25)) {
      await client.query(
        `INSERT INTO service_requests (
           id, ref_code, customer_id, selected_category, original_detail, source,
           ai_state, customer_state, assigned_to, idempotency_key, revision, submitted_at, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (id) DO UPDATE SET
           ai_state = EXCLUDED.ai_state,
           customer_state = EXCLUDED.customer_state,
           assigned_to = EXCLUDED.assigned_to,
           revision = EXCLUDED.revision,
           updated_at = EXCLUDED.updated_at`,
        [
          r.id,
          r.ref_code,
          r.customer_id,
          r.selected_category,
          r.original_detail,
          r.source,
          r.ai_state,
          r.customer_state,
          r.assigned_to,
          r.idempotency_key,
          r.revision,
          r.submitted_at,
          r.updated_at,
        ],
      );
    }

    for (const p of state.privacy_records.slice(-25)) {
      await client.query(
        `INSERT INTO privacy_records (id, request_id, notice_version, purpose, legal_basis, marketing_opt_in, acknowledged_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [p.id, p.request_id, p.notice_version, p.purpose, p.legal_basis, p.marketing_opt_in, p.acknowledged_at],
      );
    }

    for (const run of state.ai_runs.slice(-25)) {
      await client.query(
        `INSERT INTO ai_runs (id, request_id, provider, model, status, output_json, error_code, started_at, ended_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           output_json = EXCLUDED.output_json,
           error_code = EXCLUDED.error_code,
           ended_at = EXCLUDED.ended_at`,
        [
          run.id,
          run.request_id,
          run.provider,
          run.model,
          run.status,
          run.output_json ? JSON.stringify(run.output_json) : null,
          run.error_code,
          run.started_at,
          run.ended_at,
        ],
      );
    }

    for (const rev of state.human_reviews.slice(-25)) {
      await client.query(
        `INSERT INTO human_reviews (id, request_id, reviewer_name, reviewer_role, decision, edited_result_json, reason, revision, reviewed_at)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [
          rev.id,
          rev.request_id,
          rev.reviewer_name,
          rev.reviewer_role,
          rev.decision,
          JSON.stringify(rev.edited_result_json),
          rev.reason,
          rev.revision,
          rev.reviewed_at,
        ],
      );
    }

    for (const t of state.follow_up_tasks.slice(-25)) {
      await client.query(
        `INSERT INTO follow_up_tasks (id, request_id, ref_code, action, status, assigned_to, due_at, completed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           assigned_to = EXCLUDED.assigned_to,
           completed_at = EXCLUDED.completed_at`,
        [t.id, t.request_id, t.ref_code, t.action, t.status, t.assigned_to, t.due_at, t.completed_at],
      );
    }

    for (const k of state.knowledge_items) {
      await client.query(
        `INSERT INTO knowledge_items (id, category, title, approved_content, version, status, reviewed_by, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET
           category = EXCLUDED.category,
           title = EXCLUDED.title,
           approved_content = EXCLUDED.approved_content,
           version = EXCLUDED.version,
           status = EXCLUDED.status,
           reviewed_by = EXCLUDED.reviewed_by,
           updated_at = EXCLUDED.updated_at`,
        [k.id, k.category, k.title, k.approved_content, k.version, k.status, k.reviewed_by, k.updated_at],
      );
    }

    for (const aud of state.audit_logs.slice(0, 25)) {
      await client.query(
        `INSERT INTO audit_logs (id, actor, role, entity_type, entity_id, action, safe_metadata, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING`,
        [aud.id, aud.actor, aud.role, aud.entity_type, aud.entity_id, aud.action, aud.safe_metadata, aud.created_at],
      );
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}
