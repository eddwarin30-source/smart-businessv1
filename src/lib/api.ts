import type {
  AdminUserInfo,
  AIAnalysisOutput,
  AuditLogRecord,
  BenchmarkCase,
  BenchmarkResult,
  ChatDraftSuggestion,
  ChatMessagePayload,
  ContactType,
  ContentState,
  CustomerState,
  DashboardSummary,
  FollowUpTaskRecord,
  KnowledgeItemRecord,
  PillarCode,
  RequestSource,
  ServiceRequestEnriched,
  TaskStatus,
  UserRole,
} from '../../shared/types.ts';
import type { PillarContent } from '../../shared/content.ts';

async function parseJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = typeof (data as { error?: unknown }).error === 'string'
      ? (data as { error: string }).error
      : `เกิดข้อผิดพลาด (${res.status})`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export async function fetchPublicServices(): Promise<{ pillars: PillarContent[]; knowledge: KnowledgeItemRecord[] }> {
  const res = await fetch('/api/v1/services');
  return parseJson(res);
}

export async function sendChatMessage(messages: ChatMessagePayload[]): Promise<{ reply: string; draft: ChatDraftSuggestion | null }> {
  const res = await fetch('/api/v1/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  return parseJson(res);
}

export async function submitServiceRequest(payload: {
  name: string;
  contact_type: ContactType;
  contact_value: string;
  selected_category: PillarCode | 'UNSURE';
  original_detail: string;
  source: RequestSource;
  privacy_accepted: boolean;
  marketing_opt_in: boolean;
  idempotency_key: string;
}): Promise<{ ref_code: string; id: string; duplicate: boolean; submitted_at: string; selected_category: string; source: string }> {
  const res = await fetch('/api/v1/requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function fetchAuthStatus(): Promise<{ needs_setup: boolean; env_configured: boolean }> {
  const res = await fetch('/api/v1/auth/status');
  return parseJson(res);
}

export async function setupFirstAdmin(name: string, password: string): Promise<{ token: string; user: AdminUserInfo }> {
  const res = await fetch('/api/v1/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, password }),
  });
  return parseJson(res);
}

export async function loginAdmin(name: string, role: UserRole, password: string): Promise<{ token: string; user: AdminUserInfo }> {
  const res = await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, role, password }),
  });
  return parseJson(res);
}

export async function logoutAdmin(token: string): Promise<void> {
  await fetch('/api/v1/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

function authHeaders(token: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchAdminDashboard(token: string): Promise<{
  summary: DashboardSummary;
  recent_requests: ServiceRequestEnriched[];
  tasks: FollowUpTaskRecord[];
}> {
  const res = await fetch('/api/v1/admin/dashboard', { headers: authHeaders(token) });
  return parseJson(res);
}

export async function fetchAdminRequests(
  token: string,
  filters: { q?: string; pillar?: string; ai_state?: string; customer_state?: string },
): Promise<{ items: ServiceRequestEnriched[] }> {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.pillar && filters.pillar !== 'ALL') params.set('pillar', filters.pillar);
  if (filters.ai_state && filters.ai_state !== 'ALL') params.set('ai_state', filters.ai_state);
  if (filters.customer_state && filters.customer_state !== 'ALL') params.set('customer_state', filters.customer_state);
  const qs = params.toString();
  const res = await fetch(`/api/v1/admin/requests${qs ? `?${qs}` : ''}`, { headers: authHeaders(token) });
  return parseJson(res);
}

export async function triggerAIAnalyze(token: string, requestId: string): Promise<{ item: ServiceRequestEnriched }> {
  const res = await fetch(`/api/v1/admin/requests/${encodeURIComponent(requestId)}/analyze`, {
    method: 'POST',
    headers: authHeaders(token),
  });
  return parseJson(res);
}

export async function submitHumanReview(
  token: string,
  requestId: string,
  payload: {
    expected_revision: number;
    decision: 'APPROVED' | 'EDITED' | 'REJECTED';
    edited_result_json: AIAnalysisOutput;
    reason: string;
  },
): Promise<{ item: ServiceRequestEnriched }> {
  const res = await fetch(`/api/v1/admin/requests/${encodeURIComponent(requestId)}/review`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function updateRequestStatus(
  token: string,
  requestId: string,
  payload: { customer_state: CustomerState; assigned_to?: string; reason: string },
): Promise<{ item: ServiceRequestEnriched }> {
  const res = await fetch(`/api/v1/admin/requests/${encodeURIComponent(requestId)}/status`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function fetchAdminTasks(token: string): Promise<{ items: FollowUpTaskRecord[] }> {
  const res = await fetch('/api/v1/admin/tasks', { headers: authHeaders(token) });
  return parseJson(res);
}

export async function createAdminTask(
  token: string,
  payload: { request_id: string; action: string; assigned_to: string; due_at: string },
): Promise<{ task: FollowUpTaskRecord }> {
  const res = await fetch('/api/v1/admin/tasks', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function updateAdminTaskStatus(
  token: string,
  taskId: string,
  status: TaskStatus,
): Promise<{ task: FollowUpTaskRecord }> {
  const res = await fetch(`/api/v1/admin/tasks/${encodeURIComponent(taskId)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ status }),
  });
  return parseJson(res);
}

export interface CustomerSummaryRow {
  id: string;
  name: string;
  contact_type: ContactType;
  contact_value: string;
  normalized_contact: string;
  created_at: string;
  request_count: number;
  ref_codes: string[];
  possible_duplicate: boolean;
}

export async function fetchAdminCustomers(token: string): Promise<{ items: CustomerSummaryRow[] }> {
  const res = await fetch('/api/v1/admin/customers', { headers: authHeaders(token) });
  return parseJson(res);
}

export async function fetchAdminKnowledge(token: string): Promise<{ items: KnowledgeItemRecord[] }> {
  const res = await fetch('/api/v1/admin/knowledge', { headers: authHeaders(token) });
  return parseJson(res);
}

export async function saveAdminKnowledge(
  token: string,
  payload: { id?: string; category: PillarCode | 'GENERAL'; title: string; approved_content: string; version: string; status: ContentState },
): Promise<{ item: KnowledgeItemRecord }> {
  const res = await fetch('/api/v1/admin/knowledge', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify(payload),
  });
  return parseJson(res);
}

export async function fetchAdminAudit(token: string): Promise<{ items: AuditLogRecord[] }> {
  const res = await fetch('/api/v1/admin/audit', { headers: authHeaders(token) });
  return parseJson(res);
}

export async function fetchBenchmarkCases(token: string): Promise<{ cases: BenchmarkCase[] }> {
  const res = await fetch('/api/v1/admin/benchmark/cases', { headers: authHeaders(token) });
  return parseJson(res);
}

export async function runBenchmarkCase(token: string, id: string): Promise<{ result: BenchmarkResult }> {
  const res = await fetch('/api/v1/admin/benchmark/run-one', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ id }),
  });
  return parseJson(res);
}
