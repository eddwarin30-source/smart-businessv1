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
  });
  return pool;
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
  `);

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

    for (const c of state.customers) {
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

    for (const r of state.service_requests) {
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

    for (const p of state.privacy_records) {
      await client.query(
        `INSERT INTO privacy_records (id, request_id, notice_version, purpose, legal_basis, marketing_opt_in, acknowledged_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [p.id, p.request_id, p.notice_version, p.purpose, p.legal_basis, p.marketing_opt_in, p.acknowledged_at],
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
