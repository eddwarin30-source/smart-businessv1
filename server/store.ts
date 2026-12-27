import { createInitialSeed, createSeedKnowledgeItems } from './seed.ts';
import { ensureSchemaAndLoadState, isPostgresEnabled, loadStateFromPostgres, syncStateToPostgres } from './db.ts';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AIAnalysisOutput,
  AIRunRecord,
  AIState,
  AuditLogRecord,
  ContactType,
  ContentState,
  CustomerRecord,
  CustomerState,
  DashboardSummary,
  FollowUpTaskRecord,
  HumanReviewRecord,
  KnowledgeItemRecord,
  PillarCode,
  PrivacyRecord,
  RequestSource,
  ServiceRequestEnriched,
  ServiceRequestRecord,
  StatusHistoryRecord,
  TaskStatus,
  UserRole,
} from '../shared/types.ts';
import { PILLAR_CODES } from '../shared/types.ts';

interface SessionRecord {
  id: string;
  token_hash: string;
  name: string;
  role: UserRole;
  auth_mode: 'env' | 'claimed';
  created_at: string;
  expires_at: string;
  revoked_at: string | null;
}

interface AdminCredentialRecord {
  password_hash: string;
  salt: string;
  created_at: string;
}

export interface DatabaseState {
  seq: number;
  admin_credential: AdminCredentialRecord | null;
  sessions: SessionRecord[];
  customers: CustomerRecord[];
  service_requests: ServiceRequestRecord[];
  privacy_records: PrivacyRecord[];
  ai_runs: AIRunRecord[];
  human_reviews: HumanReviewRecord[];
  follow_up_tasks: FollowUpTaskRecord[];
  status_history: StatusHistoryRecord[];
  audit_logs: AuditLogRecord[];
  knowledge_items: KnowledgeItemRecord[];
}

const DATA_DIR = process.env.DATA_DIR?.trim()
  ? path.resolve(process.env.DATA_DIR.trim())
  : process.env.VERCEL
    ? path.resolve('/tmp', '.data')
    : path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'warinya-mvp.json');

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function normalizeContact(value: string): string {
  return value.trim().toLowerCase().replace(/[\s\-()]/g, '');
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function maskContact(value: string): string {
  const clean = value.trim();
  if (clean.includes('@')) {
    const [u, d] = clean.split('@');
    return `${(u ?? '').slice(0, 2)}***@${d ?? ''}`;
  }
  if (clean.length <= 4) return '****';
  return `${clean.slice(0, 2)}****${clean.slice(-2)}`;
}

class WarinyaStore {
  private state: DatabaseState;
  private initialized = false;
  private pgUnavailableReason: string | null = null;
  private pgQueue: Promise<void> = Promise.resolve();

  constructor() {
    this.state = isPostgresEnabled() ? createInitialSeed() : this.load();
  }

  getStorageStatus(): { mode: 'postgresql' | 'json' | 'json-fallback'; db_error?: string } {
    if (isPostgresEnabled() && !this.pgUnavailableReason) {
      return { mode: 'postgresql' };
    }
    if (this.pgUnavailableReason) {
      return { mode: 'json-fallback', db_error: this.pgUnavailableReason };
    }
    return { mode: 'json' };
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    if (!isPostgresEnabled()) return;

    try {
      const existing = await ensureSchemaAndLoadState();
      if (existing && Array.isArray(existing.service_requests)) {
        const existingIds = new Set((existing.knowledge_items ?? []).map((k) => k.id));
        const ts = nowIso();
        const missing = createSeedKnowledgeItems(ts, ts).filter((k) => !existingIds.has(k.id));
        if (missing.length > 0) {
          existing.knowledge_items = [...(existing.knowledge_items ?? []), ...missing];
        }
        this.state = existing;
        if (missing.length > 0) {
          await syncStateToPostgres(this.state);
        }
      } else {
        this.state = createInitialSeed();
        await syncStateToPostgres(this.state);
      }
      this.pgUnavailableReason = null;
      console.log('WARINYA store connected to PostgreSQL');
    } catch (err) {
      this.pgUnavailableReason = err instanceof Error ? err.message : 'PostgreSQL connection failed';
      console.warn('PostgreSQL unavailable, falling back to JSON store:', this.pgUnavailableReason);
      this.state = this.load();
    }
  }

  async refreshFromPostgres(): Promise<void> {
    if (!isPostgresEnabled() || this.pgUnavailableReason) return;
    try {
      await this.pgQueue;
      const existing = await loadStateFromPostgres();
      if (existing && Array.isArray(existing.service_requests)) {
        this.state = existing;
      }
    } catch (err) {
      this.pgUnavailableReason = err instanceof Error ? err.message : 'PostgreSQL refresh failed';
      console.warn('PostgreSQL refresh failed, using fallback store:', this.pgUnavailableReason);
    }
  }

  async flush(): Promise<void> {
    if (!isPostgresEnabled() || this.pgUnavailableReason) return;
    await this.pgQueue;
  }

  private load(): DatabaseState {
    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as DatabaseState;
        if (parsed && Array.isArray(parsed.service_requests)) {
          // Non-destructively merge newly added seeded knowledge items into existing store
          const existingIds = new Set((parsed.knowledge_items ?? []).map((k) => k.id));
          const ts = nowIso();
          const missing = createSeedKnowledgeItems(ts, ts).filter((k) => !existingIds.has(k.id));
          if (missing.length > 0) {
            parsed.knowledge_items = [...(parsed.knowledge_items ?? []), ...missing];
            this.saveState(parsed);
          }
          return parsed;
        }
      }
    } catch {
      // Fallback to fresh seed if corrupted
    }
    const seed = createInitialSeed();
    this.saveState(seed);
    return seed;
  }

  private saveState(next: DatabaseState): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
  }

  private persist(): void {
    if (isPostgresEnabled() && !this.pgUnavailableReason) {
      const snapshot = structuredClone(this.state);
      this.pgQueue = this.pgQueue
        .then(() => syncStateToPostgres(snapshot))
        .catch((err) => {
          console.error('Failed to sync state to PostgreSQL:', err);
        });
      return;
    }
    this.saveState(this.state);
  }

  // ---- Auth & Sessions ----
  hasClaimedCredential(): boolean {
    return this.state.admin_credential !== null;
  }

  claimFirstAdminPassword(password: string): { ok: true } | { ok: false; error: string } {
    if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0) {
      return { ok: false, error: 'ระบบตั้งค่ารหัสผ่านผ่านสภาพแวดล้อมไว้แล้ว ไม่สามารถตั้งซ้ำได้' };
    }
    if (this.state.admin_credential !== null) {
      return { ok: false, error: 'มีรหัสผ่านผู้ดูแลถูกตั้งค่าแล้ว กรุณาเข้าสู่ระบบตามปกติ' };
    }
    const { hash, salt } = hashPassword(password);
    this.state.admin_credential = { password_hash: hash, salt, created_at: nowIso() };
    this.addAudit('OWNER_BOOTSTRAP', 'OWNER', 'AUTH', 'admin', 'CLAIM_ADMIN_PASSWORD', 'ตั้งรหัสผ่านผู้ดูแลครั้งแรกสำเร็จ');
    this.persist();
    return { ok: true };
  }

  verifyAdminLogin(passcode: string): { ok: true; authMode: 'env' | 'claimed' } | { ok: false } {
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass && envPass.length > 0) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPass);
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return { ok: true, authMode: 'env' };
      }
      return { ok: false };
    }
    if (this.state.admin_credential) {
      const ok = verifyPassword(passcode, this.state.admin_credential.password_hash, this.state.admin_credential.salt);
      return ok ? { ok: true, authMode: 'claimed' } : { ok: false };
    }
    return { ok: false };
  }

  createSession(name: string, role: UserRole, authMode: 'env' | 'claimed'): { token: string; expiresAt: string } {
    const token = crypto.randomBytes(32).toString('base64url');
    const createdAt = nowIso();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 8).toISOString();
    this.state.sessions.push({
      id: makeId('sess'),
      token_hash: hashToken(token),
      name,
      role,
      auth_mode: authMode,
      created_at: createdAt,
      expires_at: expiresAt,
      revoked_at: null,
    });
    // Prune old revoked/expired sessions
    const now = Date.now();
    this.state.sessions = this.state.sessions.filter(
      (s) => !s.revoked_at && new Date(s.expires_at).getTime() > now,
    );
    this.persist();
    return { token, expiresAt };
  }

  getSessionByToken(token: string): SessionRecord | null {
    const h = hashToken(token);
    const s = this.state.sessions.find((item) => item.token_hash === h);
    if (!s || s.revoked_at) return null;
    if (new Date(s.expires_at).getTime() <= Date.now()) return null;
    return s;
  }

  revokeSession(token: string): void {
    const h = hashToken(token);
    const s = this.state.sessions.find((item) => item.token_hash === h);
    if (s) {
      s.revoked_at = nowIso();
      this.persist();
    }
  }

  // ---- Audit ----
  addAudit(actor: string, role: string, entityType: string, entityId: string, action: string, safeMetadata: string): void {
    this.state.audit_logs.unshift({
      id: makeId('aud'),
      actor,
      role,
      entity_type: entityType,
      entity_id: entityId,
      action,
      safe_metadata: safeMetadata,
      created_at: nowIso(),
    });
    if (this.state.audit_logs.length > 300) {
      this.state.audit_logs = this.state.audit_logs.slice(0, 300);
    }
  }

  listAuditLogs(): AuditLogRecord[] {
    return this.state.audit_logs.slice(0, 120);
  }

  // ---- Knowledge Base ----
  listPublishedKnowledge(): KnowledgeItemRecord[] {
    return this.state.knowledge_items.filter((k) => k.status === 'PUBLISHED');
  }

  listAllKnowledge(): KnowledgeItemRecord[] {
    return [...this.state.knowledge_items].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }

  saveKnowledgeItem(
    input: { id?: string; category: PillarCode | 'GENERAL'; title: string; approved_content: string; version: string; status: ContentState },
    actor: string,
    role: string,
  ): KnowledgeItemRecord {
    const ts = nowIso();
    if (input.id) {
      const existing = this.state.knowledge_items.find((k) => k.id === input.id);
      if (existing) {
        existing.category = input.category;
        existing.title = input.title;
        existing.approved_content = input.approved_content;
        existing.version = input.version;
        existing.status = input.status;
        existing.reviewed_by = actor;
        existing.published_at = input.status === 'PUBLISHED' ? existing.published_at ?? ts : null;
        existing.updated_at = ts;
        this.addAudit(actor, role, 'KNOWLEDGE', existing.id, 'UPDATE_KB', `อัปเดตบทความ "${input.title}" (${input.status})`);
        this.persist();
        return existing;
      }
    }
    const created: KnowledgeItemRecord = {
      id: makeId('kb'),
      category: input.category,
      title: input.title,
      approved_content: input.approved_content,
      version: input.version || '1.0',
      status: input.status,
      reviewed_by: actor,
      published_at: input.status === 'PUBLISHED' ? ts : null,
      updated_at: ts,
    };
    this.state.knowledge_items.unshift(created);
    this.addAudit(actor, role, 'KNOWLEDGE', created.id, 'CREATE_KB', `สร้างบทความ "${input.title}" (${input.status})`);
    this.persist();
    return created;
  }

  // ---- Service Requests (Transactional mirror with Idempotency) ----
  createServiceRequest(input: {
    name: string;
    contact_type: ContactType;
    contact_value: string;
    selected_category: PillarCode | 'UNSURE';
    original_detail: string;
    source: RequestSource;
    marketing_opt_in: boolean;
    idempotency_key: string;
  }): { request: ServiceRequestRecord; customer: CustomerRecord; duplicate: boolean } {
    const existing = this.state.service_requests.find((r) => r.idempotency_key === input.idempotency_key);
    if (existing) {
      const cust = this.state.customers.find((c) => c.id === existing.customer_id)!;
      return { request: existing, customer: cust, duplicate: true };
    }

    const ts = nowIso();
    const year = new Date().getFullYear();
    this.state.seq += 1;
    const refCode = `WR-${year}-${String(this.state.seq).padStart(5, '0')}`;

    const customer: CustomerRecord = {
      id: makeId('cust'),
      name: input.name.trim(),
      contact_type: input.contact_type,
      contact_value: input.contact_value.trim(),
      normalized_contact: normalizeContact(input.contact_value),
      created_at: ts,
    };

    const request: ServiceRequestRecord = {
      id: makeId('req'),
      ref_code: refCode,
      customer_id: customer.id,
      selected_category: input.selected_category,
      original_detail: input.original_detail.trim(),
      source: input.source,
      ai_state: 'PENDING',
      customer_state: 'NEW',
      assigned_to: null,
      idempotency_key: input.idempotency_key,
      revision: 1,
      submitted_at: ts,
      updated_at: ts,
    };

    const privacy: PrivacyRecord = {
      id: makeId('priv'),
      request_id: request.id,
      notice_version: 'v1.0-mvp',
      purpose: 'รับคำขอและติดต่อกลับเพื่อประเมินขอบเขตบริการ',
      legal_basis: 'ความจำเป็นเพื่อพิจารณาดำเนินการตามคำขอ (PDPA ม.24)',
      marketing_opt_in: Boolean(input.marketing_opt_in),
      acknowledged_at: ts,
    };

    this.state.customers.push(customer);
    this.state.service_requests.unshift(request);
    this.state.privacy_records.push(privacy);
    this.state.status_history.push({
      id: makeId('hist'),
      request_id: request.id,
      from_status: 'SUBMITTED',
      to_status: 'NEW',
      changed_by: 'CUSTOMER',
      reason: `ยืนยันส่งคำขอผ่านช่องทาง ${input.source}`,
      changed_at: ts,
    });
    this.addAudit('PUBLIC_USER', 'PUBLIC', 'SERVICE_REQUEST', refCode, 'CREATE_REQUEST', `บันทึกคำขอใหม่ ${refCode} ช่องทาง ${input.source} (${maskContact(input.contact_value)})`);
    this.persist();
    return { request, customer, duplicate: false };
  }

  getRawRequest(id: string): ServiceRequestRecord | null {
    return this.state.service_requests.find((r) => r.id === id) ?? null;
  }

  private enrich(req: ServiceRequestRecord): ServiceRequestEnriched {
    const customer = this.state.customers.find((c) => c.id === req.customer_id)!;
    const privacy = this.state.privacy_records.find((p) => p.request_id === req.id) ?? null;
    const aiRuns = this.state.ai_runs.filter((a) => a.request_id === req.id).sort((a, b) => b.started_at.localeCompare(a.started_at));
    const reviews = this.state.human_reviews.filter((h) => h.request_id === req.id).sort((a, b) => b.reviewed_at.localeCompare(a.reviewed_at));
    const tasks = this.state.follow_up_tasks.filter((t) => t.request_id === req.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const history = this.state.status_history.filter((h) => h.request_id === req.id).sort((a, b) => b.changed_at.localeCompare(a.changed_at));
    const duplicateCustomerIds = this.state.customers
      .filter((c) => c.id !== customer.id && c.normalized_contact === customer.normalized_contact)
      .map((c) => c.id);

    return {
      ...req,
      customer,
      privacy,
      latest_ai_run: aiRuns[0] ?? null,
      latest_review: reviews[0] ?? null,
      tasks,
      history,
      duplicate_customer_ids: duplicateCustomerIds,
    };
  }

  getEnrichedRequest(id: string): ServiceRequestEnriched | null {
    const req = this.getRawRequest(id);
    return req ? this.enrich(req) : null;
  }

  listEnrichedRequests(filters?: { q?: string; pillar?: string; ai_state?: string; customer_state?: string }): ServiceRequestEnriched[] {
    let list = this.state.service_requests.map((r) => this.enrich(r));
    if (filters?.q && filters.q.trim()) {
      const q = filters.q.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.ref_code.toLowerCase().includes(q) ||
          r.customer.name.toLowerCase().includes(q) ||
          r.original_detail.toLowerCase().includes(q),
      );
    }
    if (filters?.pillar && filters.pillar !== 'ALL') {
      list = list.filter((r) => {
        const eff = r.latest_review?.edited_result_json.primary_category ?? r.latest_ai_run?.output_json?.primary_category ?? r.selected_category;
        return eff === filters.pillar || r.selected_category === filters.pillar;
      });
    }
    if (filters?.ai_state && filters.ai_state !== 'ALL') {
      list = list.filter((r) => r.ai_state === filters.ai_state);
    }
    if (filters?.customer_state && filters.customer_state !== 'ALL') {
      list = list.filter((r) => r.customer_state === filters.customer_state);
    }
    return list.sort((a, b) => b.submitted_at.localeCompare(a.submitted_at));
  }

  // ---- AI Run tracking ----
  startAIRun(requestId: string, model: string): AIRunRecord {
    const req = this.getRawRequest(requestId);
    if (!req) throw new Error('Request not found');
    const run: AIRunRecord = {
      id: makeId('run'),
      request_id: requestId,
      provider: 'gemini',
      model,
      prompt_version: 'v2.1',
      kb_version: `kb-${this.listPublishedKnowledge().length}`,
      status: 'RUNNING',
      output_json: null,
      error_code: null,
      error_message: null,
      started_at: nowIso(),
      ended_at: null,
    };
    req.ai_state = 'RUNNING';
    req.updated_at = nowIso();
    this.state.ai_runs.push(run);
    this.persist();
    return run;
  }

  finishAIRunSuccess(runId: string, output: AIAnalysisOutput, actor: string): void {
    const run = this.state.ai_runs.find((r) => r.id === runId);
    if (!run) return;
    run.status = 'NEEDS_REVIEW';
    run.output_json = { ...output, human_review_required: true };
    run.ended_at = nowIso();
    const req = this.getRawRequest(run.request_id);
    if (req) {
      req.ai_state = 'NEEDS_REVIEW';
      req.updated_at = nowIso();
      this.addAudit(actor, 'AI_AGENT', 'AI_RUN', req.ref_code, 'AI_ANALYZE_DONE', `AI จำแนกเบื้องต้นเป็น ${output.primary_category} (รอคนตรวจสอบ)`);
    }
    this.persist();
  }

  finishAIRunFailure(runId: string, errorCode: string, errorMessage: string, actor: string): void {
    const run = this.state.ai_runs.find((r) => r.id === runId);
    if (!run) return;
    run.status = 'FAILED';
    run.error_code = errorCode;
    run.error_message = errorMessage;
    run.ended_at = nowIso();
    const req = this.getRawRequest(run.request_id);
    if (req) {
      req.ai_state = 'FAILED';
      req.updated_at = nowIso();
      this.addAudit(actor, 'AI_AGENT', 'AI_RUN', req.ref_code, 'AI_ANALYZE_FAILED', `AI วิเคราะห์ไม่สำเร็จ (${errorCode}) คำขอยังอยู่ครบและดำเนินการแบบ Manual ได้`);
    }
    this.persist();
  }

  // ---- Human Review with Optimistic Locking (R09) ----
  submitHumanReview(input: {
    request_id: string;
    expected_revision: number;
    decision: 'APPROVED' | 'EDITED' | 'REJECTED';
    edited_result_json: AIAnalysisOutput;
    reason: string;
    reviewer_name: string;
    reviewer_role: UserRole;
  }): { ok: true; request: ServiceRequestEnriched; review: HumanReviewRecord } | { ok: false; status: number; error: string } {
    const req = this.getRawRequest(input.request_id);
    if (!req) return { ok: false, status: 404, error: 'ไม่พบคำขอนี้' };
    if (req.revision !== input.expected_revision) {
      return {
        ok: false,
        status: 409,
        error: `คำขอนี้ถูกปรับปรุงโดยผู้ใช้อื่นแล้ว (revision ปัจจุบันคือ ${req.revision}) กรุณาโหลดข้อมูลล่าสุดก่อนบันทึก`,
      };
    }

    const latestRun = this.state.ai_runs
      .filter((a) => a.request_id === req.id)
      .sort((a, b) => b.started_at.localeCompare(a.started_at))[0];

    const ts = nowIso();
    req.revision += 1;
    req.updated_at = ts;
    const prevAIState: AIState = req.ai_state;
    req.ai_state = input.decision === 'REJECTED' ? 'REJECTED' : 'APPROVED';
    if (input.decision !== 'REJECTED' && req.customer_state === 'NEW') {
      this.state.status_history.push({
        id: makeId('hist'),
        request_id: req.id,
        from_status: req.customer_state,
        to_status: 'TO_CONTACT',
        changed_by: input.reviewer_name,
        reason: `หลังอนุมัติผลคัดกรอง AI: ${input.reason}`,
        changed_at: ts,
      });
      req.customer_state = 'TO_CONTACT';
    }

    const review: HumanReviewRecord = {
      id: makeId('rev'),
      ai_run_id: latestRun?.id ?? null,
      request_id: req.id,
      reviewer_name: input.reviewer_name,
      reviewer_role: input.reviewer_role,
      decision: input.decision,
      edited_result_json: { ...input.edited_result_json, human_review_required: true },
      reason: input.reason.trim(),
      revision: req.revision,
      reviewed_at: ts,
    };
    this.state.human_reviews.push(review);

    // Create draft follow-up tasks on APPROVED/EDITED (never duplicated per review)
    if (input.decision !== 'REJECTED') {
      const dueAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 2).toISOString();
      const tasksToCreate = input.edited_result_json.proposed_tasks.slice(0, 5);
      for (const actionText of tasksToCreate) {
        const clean = actionText.trim();
        if (!clean) continue;
        this.state.follow_up_tasks.unshift({
          id: makeId('task'),
          request_id: req.id,
          ref_code: req.ref_code,
          source_review_id: review.id,
          action: clean,
          status: 'OPEN',
          assigned_to: req.assigned_to ?? input.reviewer_name,
          due_at: dueAt,
          completed_at: null,
          approved_by: input.reviewer_name,
          created_at: ts,
        });
      }
    }

    this.addAudit(
      input.reviewer_name,
      input.reviewer_role,
      'HUMAN_REVIEW',
      req.ref_code,
      `REVIEW_${input.decision}`,
      `${prevAIState} → ${req.ai_state} (rev ${req.revision}) เหตุผล: ${input.reason.slice(0, 120)}`,
    );
    this.persist();
    return { ok: true, request: this.enrich(req), review };
  }

  // ---- Customer State & Assignment ----
  updateRequestStatus(input: {
    request_id: string;
    customer_state: CustomerState;
    assigned_to?: string | null;
    reason: string;
    actor: string;
    role: UserRole;
  }): ServiceRequestEnriched | null {
    const req = this.getRawRequest(input.request_id);
    if (!req) return null;
    const prev = req.customer_state;
    req.customer_state = input.customer_state;
    if (input.assigned_to !== undefined) {
      req.assigned_to = input.assigned_to ? input.assigned_to.trim() : null;
    }
    req.revision += 1;
    req.updated_at = nowIso();
    this.state.status_history.push({
      id: makeId('hist'),
      request_id: req.id,
      from_status: prev,
      to_status: input.customer_state,
      changed_by: input.actor,
      reason: input.reason.trim() || 'ปรับปรุงสถานะการติดตาม',
      changed_at: req.updated_at,
    });
    this.addAudit(input.actor, input.role, 'SERVICE_REQUEST', req.ref_code, 'UPDATE_STATUS', `${prev} → ${input.customer_state}`);
    this.persist();
    return this.enrich(req);
  }

  // ---- Tasks ----
  listTasks(): FollowUpTaskRecord[] {
    return [...this.state.follow_up_tasks].sort((a, b) => a.due_at.localeCompare(b.due_at));
  }

  createTask(
    input: { request_id: string; action: string; assigned_to: string; due_at: string; status?: TaskStatus },
    actor: string,
    role: UserRole,
  ): FollowUpTaskRecord | null {
    const req = this.getRawRequest(input.request_id);
    if (!req) return null;
    const task: FollowUpTaskRecord = {
      id: makeId('task'),
      request_id: req.id,
      ref_code: req.ref_code,
      source_review_id: null,
      action: input.action.trim(),
      status: input.status ?? 'OPEN',
      assigned_to: input.assigned_to.trim() || actor,
      due_at: input.due_at,
      completed_at: null,
      approved_by: actor,
      created_at: nowIso(),
    };
    this.state.follow_up_tasks.unshift(task);
    this.addAudit(actor, role, 'TASK', req.ref_code, 'CREATE_TASK', `สร้างงานติดตาม: ${task.action.slice(0, 80)}`);
    this.persist();
    return task;
  }

  updateTaskStatus(taskId: string, status: TaskStatus, actor: string, role: UserRole): FollowUpTaskRecord | null {
    const task = this.state.follow_up_tasks.find((t) => t.id === taskId);
    if (!task) return null;
    const prev = task.status;
    task.status = status;
    task.completed_at = status === 'DONE' ? nowIso() : null;
    if (status === 'OPEN' && !task.approved_by) {
      task.approved_by = actor;
    }
    this.addAudit(actor, role, 'TASK', task.ref_code, 'UPDATE_TASK', `${prev} → ${status}`);
    this.persist();
    return task;
  }

  // ---- Customers (with duplicate detection, never auto-merge) ----
  listCustomersWithSummary() {
    const countsByNorm = new Map<string, number>();
    for (const c of this.state.customers) {
      countsByNorm.set(c.normalized_contact, (countsByNorm.get(c.normalized_contact) ?? 0) + 1);
    }
    return this.state.customers
      .map((c) => {
        const reqs = this.state.service_requests.filter((r) => r.customer_id === c.id);
        return {
          ...c,
          request_count: reqs.length,
          ref_codes: reqs.map((r) => r.ref_code),
          possible_duplicate: (countsByNorm.get(c.normalized_contact) ?? 0) > 1,
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  // ---- Dashboard KPIs (real computed values from store) ----
  getDashboardSummary(): DashboardSummary {
    const enriched = this.state.service_requests.map((r) => this.enrich(r));
    const now = Date.now();
    const overdueTasks = this.state.follow_up_tasks.filter(
      (t) => (t.status === 'OPEN' || t.status === 'DRAFT') && new Date(t.due_at).getTime() < now,
    ).length;

    const byPillar: Record<PillarCode | 'UNKNOWN' | 'UNSURE', number> = {
      ACCOUNTING: 0,
      TAX: 0,
      LEGAL: 0,
      ACADEMY: 0,
      DIGITAL: 0,
      UNKNOWN: 0,
      UNSURE: 0,
    };

    for (const r of enriched) {
      const cat =
        r.latest_review?.edited_result_json.primary_category ??
        r.latest_ai_run?.output_json?.primary_category ??
        r.selected_category;
      if (cat in byPillar) {
        byPillar[cat as keyof typeof byPillar] += 1;
      } else if (PILLAR_CODES.includes(r.selected_category as PillarCode)) {
        byPillar[r.selected_category as PillarCode] += 1;
      } else {
        byPillar.UNSURE += 1;
      }
    }

    return {
      total_requests: enriched.length,
      new_requests: enriched.filter((r) => r.customer_state === 'NEW').length,
      pending_ai: enriched.filter((r) => r.ai_state === 'PENDING' || r.ai_state === 'RUNNING').length,
      needs_review: enriched.filter((r) => r.ai_state === 'NEEDS_REVIEW').length,
      failed_ai: enriched.filter((r) => r.ai_state === 'FAILED').length,
      to_contact: enriched.filter((r) => r.customer_state === 'TO_CONTACT').length,
      overdue_tasks: overdueTasks,
      closed_won: enriched.filter((r) => r.customer_state === 'CLOSED_WON').length,
      by_pillar: byPillar,
    };
  }
}

export const store = new WarinyaStore();
