import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import express from 'express';
import path from 'path';
import type { NextFunction, Request, Response } from 'express';
import {
  BENCHMARK_CASES_V2,
  CLASSIFIED_ALLOWLIST,
  PILLAR_CODES,
} from './shared/types.ts';
import type {
  AIAnalysisOutput,
  BenchmarkResult,
  ChatMessagePayload,
  ContactType,
  ContentState,
  CustomerState,
  PillarCode,
  TaskStatus,
  UserRole,
} from './shared/types.ts';
import { PILLARS } from './shared/content.ts';
import { maskContact, store } from './server/store.ts';
import { closePool } from './server/db.ts';
import { getModelId, runReceptionistChat, runTriageAgent } from './server/gemini.ts';

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.disable('x-powered-by');
app.use(express.json({ limit: '160kb' }));

// Minimal in-memory rate limiter for public AI & submission endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(keyPrefix: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const now = Date.now();
    if (rateBuckets.size > 500) {
      for (const [k, b] of rateBuckets.entries()) {
        if (b.resetAt <= now) rateBuckets.delete(k);
      }
    }
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'ส่งคำขอถี่เกินกำหนด กรุณารอสักครู่แล้วลองใหม่อีกครั้ง' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

interface AuthedRequest extends Request {
  adminUser?: {
    name: string;
    role: UserRole;
    auth_mode: 'env' | 'claimed';
    token: string;
  };
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบผู้ดูแลก่อนใช้งาน' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = store.getSessionByToken(token);
  if (!session) {
    res.status(401).json({ error: 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
    return;
  }
  req.adminUser = {
    name: session.name,
    role: session.role,
    auth_mode: session.auth_mode,
    token,
  };
  next();
}

function extractGeminiError(err: unknown): { status: number; code: string; message: string } {
  const msg = err instanceof Error ? err.message : 'AI service error';
  if (msg.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, code: 'KEY_MISSING', message: 'ยังไม่พบ GEMINI_API_KEY บน Server กรุณาตั้งค่าผ่าน Settings > Secrets' };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, code: 'QUOTA_EXCEEDED', message: 'โควตาการเรียกใช้ Gemini API เต็มชั่วคราว กรุณาลองใหม่ภายหลัง' };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return { status: 503, code: 'API_KEY_ERROR', message: 'ไม่สามารถยืนยันสิทธิ์ Gemini API ได้ กรุณาตรวจสอบคีย์ใน Settings > Secrets' };
  }
  return { status: 502, code: 'AI_UPSTREAM_ERROR', message: 'AI ไม่พร้อมตอบชั่วคราว คุณยังสามารถกรอกฟอร์มส่งคำขอหรือดำเนินการแบบ Manual ได้ตามปกติ' };
}

// No-cache header for API responses
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// ---- Public API Routes ----
app.get('/health', (_req, res) => {
  const storage = store.getStorageStatus();
  res.json({
    ok: true,
    service: 'warinya-mvp',
    storage: storage.mode,
    ...(storage.db_error ? { db_error: storage.db_error } : {}),
  });
});

app.get('/api/v1/services', (_req, res) => {
  res.json({
    pillars: PILLARS,
    knowledge: store.listPublishedKnowledge(),
    synthetic_data_notice: true,
  });
});

app.post('/api/v1/chat', rateLimit('chat', 25, 60_000), async (req, res) => {
  try {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages: ChatMessagePayload[] = rawMessages
      .filter((m: unknown): m is { role: unknown; text: unknown } => typeof m === 'object' && m !== null)
      .map((m: { role: unknown; text: unknown }): ChatMessagePayload => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        text: String(m.text ?? '').trim().slice(0, 1000),
      }))
      .filter((m: ChatMessagePayload) => m.text.length > 0)
      .slice(-10);

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'กรุณาระบุข้อความคำถามของคุณ' });
      return;
    }

    const kb = store.listPublishedKnowledge();
    const result = await runReceptionistChat(messages, kb);
    res.json(result);
  } catch (err) {
    const info = extractGeminiError(err);
    res.status(info.status).json({ error: info.message, code: info.code });
  }
});

app.post('/api/v1/requests', rateLimit('requests', 20, 60_000), async (req, res) => {
  try {
    const name = String(req.body?.name ?? '').trim();
    const contactType = String(req.body?.contact_type ?? 'LINE').toUpperCase() as ContactType;
    const contactValue = String(req.body?.contact_value ?? '').trim();
    const selectedCategoryRaw = String(req.body?.selected_category ?? 'UNSURE').toUpperCase();
    const originalDetail = String(req.body?.original_detail ?? '').trim();
    const source = req.body?.source === 'CHAT' ? 'CHAT' : 'FORM';
    const privacyAccepted = Boolean(req.body?.privacy_accepted);
    const marketingOptIn = Boolean(req.body?.marketing_opt_in);
    const idempotencyKey = String(req.body?.idempotency_key ?? '').trim();

    if (name.length < 2 || name.length > 120) {
      res.status(400).json({ error: 'กรุณาระบุชื่อผู้ติดต่อให้ครบถ้วน (2–120 ตัวอักษร)' });
      return;
    }
    if (!['PHONE', 'EMAIL', 'LINE'].includes(contactType)) {
      res.status(400).json({ error: 'กรุณาเลือกช่องทางติดต่อที่ถูกต้อง' });
      return;
    }
    if (contactValue.length < 4 || contactValue.length > 120) {
      res.status(400).json({ error: 'กรุณาระบุข้อมูลติดต่อกลับให้ครบถ้วน' });
      return;
    }
    if (contactType === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue)) {
      res.status(400).json({ error: 'รูปแบบอีเมลไม่ถูกต้อง' });
      return;
    }
    if (originalDetail.length < 10 || originalDetail.length > 2000) {
      res.status(400).json({ error: 'กรุณาอธิบายความต้องการอย่างน้อย 10 ตัวอักษร (ไม่เกิน 2,000 ตัวอักษร)' });
      return;
    }
    if (!privacyAccepted) {
      res.status(400).json({ error: 'กรุณารับทราบประกาศความเป็นส่วนตัว (PDPA) ก่อนยืนยันส่งคำขอ' });
      return;
    }
    if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 128) {
      res.status(400).json({ error: 'รหัสป้องกันการส่งซ้ำไม่ถูกต้อง กรุณารีเฟรชหน้าแล้วลองใหม่' });
      return;
    }

    const selectedCategory: PillarCode | 'UNSURE' = PILLAR_CODES.includes(selectedCategoryRaw as PillarCode)
      ? (selectedCategoryRaw as PillarCode)
      : 'UNSURE';

    const { request, duplicate } = store.createServiceRequest({
      name,
      contact_type: contactType,
      contact_value: contactValue,
      selected_category: selectedCategory,
      original_detail: originalDetail,
      source,
      marketing_opt_in: marketingOptIn,
      idempotency_key: idempotencyKey,
    });

    // Save first, then run AI triage (await on serverless or Mock AI so result is persisted before freeze)
    if (!duplicate) {
      const run = store.startAIRun(request.id, getModelId());
      const triagePromise = runTriageAgent(request.original_detail, request.selected_category)
        .then((output) => store.finishAIRunSuccess(run.id, output, 'SYSTEM_AUTO'))
        .catch((err) => {
          const info = extractGeminiError(err);
          store.finishAIRunFailure(run.id, info.code, info.message, 'SYSTEM_AUTO');
        });
      if (process.env.VERCEL || !process.env.GEMINI_API_KEY) {
        await Promise.race([triagePromise, new Promise((r) => setTimeout(r, 4000))]);
      } else {
        void triagePromise;
      }
    }

    res.status(duplicate ? 200 : 201).json({
      ref_code: request.ref_code,
      id: request.id,
      duplicate,
      submitted_at: request.submitted_at,
      selected_category: request.selected_category,
      source: request.source,
    });
  } catch {
    res.status(500).json({ error: 'ไม่สามารถบันทึกคำขอได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง' });
  }
});

// ---- Admin Auth Routes ----
app.get('/api/v1/auth/status', (_req, res) => {
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
  res.json({
    needs_setup: !envConfigured && !store.hasClaimedCredential(),
    env_configured: envConfigured,
  });
});

app.post('/api/v1/auth/setup', rateLimit('auth_setup', 10, 60_000), (req, res) => {
  const password = String(req.body?.password ?? '');
  const name = String(req.body?.name ?? 'วารินทร์ วุฒิจักร (อ.อิ๊ด)').trim().slice(0, 80) || 'ผู้ดูแลระบบ';
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'กรุณาตั้งรหัสผ่านอย่างน้อย 8 ตัวอักษร' });
    return;
  }
  const result = store.claimFirstAdminPassword(password);
  if (!result.ok) {
    res.status(409).json({ error: result.error });
    return;
  }
  const session = store.createSession(name, 'OWNER', 'claimed');
  res.status(201).json({
    token: session.token,
    expires_at: session.expiresAt,
    user: { name, role: 'OWNER', auth_mode: 'claimed' },
  });
});

app.post('/api/v1/auth/login', rateLimit('auth_login', 15, 60_000), (req, res) => {
  const password = String(req.body?.password ?? '');
  const name = String(req.body?.name ?? 'ผู้ดูแลระบบ').trim().slice(0, 80) || 'ผู้ดูแลระบบ';
  const requestedRole = String(req.body?.role ?? 'OWNER').toUpperCase();
  const role: UserRole = ['OWNER', 'ADMIN', 'STAFF'].includes(requestedRole)
    ? (requestedRole as UserRole)
    : 'OWNER';

  const check = store.verifyAdminLogin(password);
  if (!check.ok) {
    res.status(401).json({ error: 'รหัสผ่านไม่ถูกต้อง' });
    return;
  }
  const session = store.createSession(name, role, check.authMode);
  store.addAudit(name, role, 'AUTH', 'admin', 'LOGIN', `เข้าสู่ระบบหลังบ้าน (${role})`);
  res.json({
    token: session.token,
    expires_at: session.expiresAt,
    user: { name, role, auth_mode: check.authMode },
  });
});

app.post('/api/v1/auth/logout', requireAuth, (req: AuthedRequest, res) => {
  if (req.adminUser) {
    store.revokeSession(req.adminUser.token);
    store.addAudit(req.adminUser.name, req.adminUser.role, 'AUTH', 'admin', 'LOGOUT', 'ออกจากระบบหลังบ้าน');
  }
  res.json({ ok: true });
});

app.get('/api/v1/auth/me', requireAuth, (req: AuthedRequest, res) => {
  res.json({
    user: {
      name: req.adminUser!.name,
      role: req.adminUser!.role,
      auth_mode: req.adminUser!.auth_mode,
    },
  });
});

// ---- Protected Admin Routes (RBAC enforced server-side) ----
app.get('/api/v1/admin/dashboard', requireAuth, (_req, res) => {
  res.json({
    summary: store.getDashboardSummary(),
    recent_requests: store.listEnrichedRequests().slice(0, 6),
    tasks: store.listTasks().slice(0, 6),
  });
});

app.get('/api/v1/admin/requests', requireAuth, (req: AuthedRequest, res) => {
  const list = store.listEnrichedRequests({
    q: typeof req.query.q === 'string' ? req.query.q : undefined,
    pillar: typeof req.query.pillar === 'string' ? req.query.pillar : undefined,
    ai_state: typeof req.query.ai_state === 'string' ? req.query.ai_state : undefined,
    customer_state: typeof req.query.customer_state === 'string' ? req.query.customer_state : undefined,
  });
  const isStaff = req.adminUser!.role === 'STAFF';
  const items = isStaff
    ? list.map((item) => ({
        ...item,
        customer: { ...item.customer, contact_value: maskContact(item.customer.contact_value) },
      }))
    : list;
  res.json({ items });
});

app.get('/api/v1/admin/requests/:id', requireAuth, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const item = store.getEnrichedRequest(id);
  if (!item) {
    res.status(404).json({ error: 'ไม่พบคำขอที่ระบุ' });
    return;
  }
  const safeItem =
    req.adminUser!.role === 'STAFF'
      ? { ...item, customer: { ...item.customer, contact_value: maskContact(item.customer.contact_value) } }
      : item;
  res.json({ item: safeItem });
});

app.post('/api/v1/admin/requests/:id/analyze', requireAuth, async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const target = store.getRawRequest(id);
  if (!target) {
    res.status(404).json({ error: 'ไม่พบคำขอที่ระบุ' });
    return;
  }
  const run = store.startAIRun(target.id, getModelId());
  try {
    const output = await runTriageAgent(target.original_detail, target.selected_category);
    store.finishAIRunSuccess(run.id, output, req.adminUser!.name);
    res.json({ item: store.getEnrichedRequest(target.id), run_id: run.id });
  } catch (err) {
    const info = extractGeminiError(err);
    store.finishAIRunFailure(run.id, info.code, info.message, req.adminUser!.name);
    res.status(info.status).json({
      error: info.message,
      code: info.code,
      item: store.getEnrichedRequest(target.id),
    });
  }
});

app.post('/api/v1/admin/requests/:id/review', requireAuth, (req: AuthedRequest, res) => {
  if (req.adminUser!.role === 'STAFF') {
    res.status(403).json({ error: 'สิทธิ์ Staff ไม่สามารถอนุมัติหรือปฏิเสธผล AI ได้ ต้องเป็น Admin หรือ Owner' });
    return;
  }
  const id = String(req.params.id);
  const expectedRevision = Number(req.body?.expected_revision);
  const decision = String(req.body?.decision ?? '').toUpperCase();
  const reason = String(req.body?.reason ?? '').trim();
  const edited = req.body?.edited_result_json;

  if (!Number.isInteger(expectedRevision) || expectedRevision < 1) {
    res.status(400).json({ error: 'ข้อมูล revision ไม่ถูกต้อง' });
    return;
  }
  if (!['APPROVED', 'EDITED', 'REJECTED'].includes(decision)) {
    res.status(400).json({ error: 'กรุณาเลือกผลการตรวจ (APPROVED / EDITED / REJECTED)' });
    return;
  }
  if (reason.length < 3) {
    res.status(400).json({ error: 'กรุณาระบุเหตุผลการตรวจสอบอย่างน้อย 3 ตัวอักษร' });
    return;
  }
  if (!edited || typeof edited !== 'object') {
    res.status(400).json({ error: 'ข้อมูลผลคัดกรองไม่ถูกต้อง' });
    return;
  }

  const rawPrimary = String((edited as Record<string, unknown>).primary_category ?? 'UNKNOWN').toUpperCase();
  if (!CLASSIFIED_ALLOWLIST.includes(rawPrimary as AIAnalysisOutput['primary_category'])) {
    res.status(400).json({ error: 'หมวดหลักไม่อยู่ในรายการที่ระบบอนุญาต' });
    return;
  }
  const safeEdited: AIAnalysisOutput = {
    primary_category: rawPrimary as AIAnalysisOutput['primary_category'],
    secondary_categories: (Array.isArray((edited as Record<string, unknown>).secondary_categories)
      ? ((edited as Record<string, unknown>).secondary_categories as unknown[])
      : []
    )
      .map((s) => String(s).toUpperCase() as PillarCode)
      .filter((s) => PILLAR_CODES.includes(s) && s !== rawPrimary),
    summary: String((edited as Record<string, unknown>).summary ?? '').trim().slice(0, 600),
    missing_questions: (Array.isArray((edited as Record<string, unknown>).missing_questions)
      ? ((edited as Record<string, unknown>).missing_questions as unknown[])
      : []
    )
      .map((s) => String(s).trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 6),
    proposed_tasks: (Array.isArray((edited as Record<string, unknown>).proposed_tasks)
      ? ((edited as Record<string, unknown>).proposed_tasks as unknown[])
      : []
    )
      .map((s) => String(s).trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 6),
    needs_clarification: Boolean((edited as Record<string, unknown>).needs_clarification),
    human_review_required: true,
  };

  const result = store.submitHumanReview({
    request_id: id,
    expected_revision: expectedRevision,
    decision: decision as 'APPROVED' | 'EDITED' | 'REJECTED',
    edited_result_json: safeEdited,
    reason,
    reviewer_name: req.adminUser!.name,
    reviewer_role: req.adminUser!.role,
  });

  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ item: result.request, review: result.review });
});

const ALLOWED_CUSTOMER_STATES: CustomerState[] = [
  'NEW', 'REVIEWING', 'TO_CONTACT', 'CONTACTED', 'NEED_INFO',
  'APPOINTED', 'QUOTED', 'IN_PROGRESS', 'CLOSED_WON', 'CLOSED_LOST', 'CANCELLED',
];

app.patch('/api/v1/admin/requests/:id/status', requireAuth, (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const nextState = String(req.body?.customer_state ?? '').toUpperCase() as CustomerState;
  const assignedTo = req.body?.assigned_to;
  const reason = String(req.body?.reason ?? '').trim();

  if (!ALLOWED_CUSTOMER_STATES.includes(nextState)) {
    res.status(400).json({ error: 'สถานะลูกค้าไม่ถูกต้อง' });
    return;
  }
  const updated = store.updateRequestStatus({
    request_id: id,
    customer_state: nextState,
    assigned_to: assignedTo !== undefined ? String(assignedTo) : undefined,
    reason,
    actor: req.adminUser!.name,
    role: req.adminUser!.role,
  });
  if (!updated) {
    res.status(404).json({ error: 'ไม่พบคำขอนี้' });
    return;
  }
  res.json({ item: updated });
});

app.get('/api/v1/admin/tasks', requireAuth, (_req, res) => {
  res.json({ items: store.listTasks() });
});

app.post('/api/v1/admin/tasks', requireAuth, (req: AuthedRequest, res) => {
  const requestId = String(req.body?.request_id ?? '').trim();
  const action = String(req.body?.action ?? '').trim();
  const assignedTo = String(req.body?.assigned_to ?? req.adminUser!.name).trim();
  const dueAt = String(req.body?.due_at ?? new Date(Date.now() + 86400_000 * 2).toISOString());
  if (!requestId || action.length < 3) {
    res.status(400).json({ error: 'กรุณาระบุคำขอและรายละเอียดงานติดตาม' });
    return;
  }
  const task = store.createTask({ request_id: requestId, action, assigned_to: assignedTo, due_at: dueAt }, req.adminUser!.name, req.adminUser!.role);
  if (!task) {
    res.status(404).json({ error: 'ไม่พบคำขอที่อ้างอิง' });
    return;
  }
  res.status(201).json({ task });
});

app.patch('/api/v1/admin/tasks/:id', requireAuth, (req: AuthedRequest, res) => {
  const status = String(req.body?.status ?? '').toUpperCase() as TaskStatus;
  if (!['DRAFT', 'OPEN', 'DONE', 'CANCELLED'].includes(status)) {
    res.status(400).json({ error: 'สถานะงานไม่ถูกต้อง' });
    return;
  }
  const task = store.updateTaskStatus(String(req.params.id), status, req.adminUser!.name, req.adminUser!.role);
  if (!task) {
    res.status(404).json({ error: 'ไม่พบงานติดตามนี้' });
    return;
  }
  res.json({ task });
});

app.get('/api/v1/admin/customers', requireAuth, (req: AuthedRequest, res) => {
  const rows = store.listCustomersWithSummary();
  const items =
    req.adminUser!.role === 'STAFF'
      ? rows.map((c) => ({ ...c, contact_value: maskContact(c.contact_value) }))
      : rows;
  res.json({ items });
});

app.get('/api/v1/admin/export', requireAuth, (req: AuthedRequest, res) => {
  if (req.adminUser!.role === 'STAFF') {
    res.status(403).json({ error: 'เฉพาะ Admin หรือ Owner เท่านั้นที่ส่งออกข้อมูล CSV ได้' });
    return;
  }
  const items = store.listEnrichedRequests();
  const csvEscape = (v: unknown): string => {
    const s = String(v ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const header = ['ref_code', 'submitted_at', 'name', 'contact_type', 'contact_value', 'selected_category', 'ai_state', 'customer_state', 'source', 'original_detail'];
  const lines = [
    header.join(','),
    ...items.map((r) =>
      [
        r.ref_code,
        r.submitted_at,
        r.customer.name,
        r.customer.contact_type,
        r.customer.contact_value,
        r.selected_category,
        r.ai_state,
        r.customer_state,
        r.source,
        r.original_detail,
      ]
        .map(csvEscape)
        .join(','),
    ),
  ];
  store.addAudit(req.adminUser!.name, req.adminUser!.role, 'EXPORT', 'requests', 'EXPORT_CSV', `ส่งออกข้อมูลคำขอ ${items.length} รายการ`);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="warinya-requests.csv"');
  res.send('\uFEFF' + lines.join('\r\n'));
});

app.get('/api/v1/admin/knowledge', requireAuth, (_req, res) => {
  res.json({ items: store.listAllKnowledge() });
});

app.post('/api/v1/admin/knowledge', requireAuth, (req: AuthedRequest, res) => {
  if (req.adminUser!.role === 'STAFF') {
    res.status(403).json({ error: 'เฉพาะ Admin หรือ Owner เท่านั้นที่แก้ไขฐานความรู้ได้' });
    return;
  }
  const category = String(req.body?.category ?? 'GENERAL').toUpperCase() as PillarCode | 'GENERAL';
  const title = String(req.body?.title ?? '').trim();
  const approvedContent = String(req.body?.approved_content ?? '').trim();
  const version = String(req.body?.version ?? '1.0').trim().slice(0, 20);
  const status = (req.body?.status === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT') as ContentState;
  const id = typeof req.body?.id === 'string' && req.body.id ? req.body.id : undefined;

  if (!['GENERAL', ...PILLAR_CODES].includes(category) || title.length < 3 || approvedContent.length < 10) {
    res.status(400).json({ error: 'กรุณากรอกหมวดหมู่ หัวข้อ และเนื้อหาฐานความรู้ให้ครบถ้วน' });
    return;
  }
  const saved = store.saveKnowledgeItem(
    { id, category, title, approved_content: approvedContent, version, status },
    req.adminUser!.name,
    req.adminUser!.role,
  );
  res.json({ item: saved });
});

app.get('/api/v1/admin/audit', requireAuth, (req: AuthedRequest, res) => {
  if (req.adminUser!.role !== 'OWNER') {
    res.status(403).json({ error: 'เฉพาะ Owner เท่านั้นที่เข้าดู Audit Log ได้' });
    return;
  }
  res.json({ items: store.listAuditLogs() });
});

app.get('/api/v1/admin/benchmark/cases', requireAuth, (_req, res) => {
  res.json({ cases: BENCHMARK_CASES_V2 });
});

app.post('/api/v1/admin/benchmark/run-one', requireAuth, async (req: AuthedRequest, res) => {
  const caseId = String(req.body?.id ?? '');
  const item = BENCHMARK_CASES_V2.find((c) => c.id === caseId);
  if (!item) {
    res.status(404).json({ error: 'ไม่พบกรณีทดสอบ' });
    return;
  }
  try {
    const output = await runTriageAgent(item.text, 'UNSURE');
    const result: BenchmarkResult = {
      id: item.id,
      text: item.text,
      expected: item.expected,
      predicted: output.primary_category,
      passed: output.primary_category === item.expected,
      summary: output.summary,
      missing_questions: output.missing_questions,
    };
    res.json({ result });
  } catch (err) {
    const info = extractGeminiError(err);
    const result: BenchmarkResult = {
      id: item.id,
      text: item.text,
      expected: item.expected,
      predicted: 'ERROR',
      passed: false,
      summary: '',
      missing_questions: [],
      error: info.message,
    };
    res.status(info.status).json({ result, error: info.message });
  }
});

// Unknown API routes return JSON 404
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'ไม่พบ API endpoint ที่ร้องขอ' });
});

// Global error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled server error:', err);
  if (!res.headersSent) {
    res.status(500).json({ error: 'เกิดข้อผิดพลาดภายในระบบ กรุณาลองใหม่อีกครั้ง' });
  }
});

async function startServer() {
  await store.init();
  const isProd = process.env.NODE_ENV === 'production' || import.meta.url.endsWith('server.mjs');
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`WARINYA server running at http://localhost:${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    await closePool().catch(() => undefined);
    process.exit(0);
  };
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start WARINYA server:', err);
    process.exit(1);
  });
}

export default app;
