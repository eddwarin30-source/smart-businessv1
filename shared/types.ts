export type PillarCode = 'ACCOUNTING' | 'TAX' | 'LEGAL' | 'ACADEMY' | 'DIGITAL';
export type ClassifiedCategory = PillarCode | 'UNKNOWN';
export type UserRole = 'OWNER' | 'ADMIN' | 'STAFF';
export type AIState = 'PENDING' | 'RUNNING' | 'NEEDS_REVIEW' | 'APPROVED' | 'REJECTED' | 'FAILED';
export type CustomerState =
  | 'NEW'
  | 'REVIEWING'
  | 'TO_CONTACT'
  | 'CONTACTED'
  | 'NEED_INFO'
  | 'APPOINTED'
  | 'QUOTED'
  | 'IN_PROGRESS'
  | 'CLOSED_WON'
  | 'CLOSED_LOST'
  | 'CANCELLED';

export type RequestSource = 'FORM' | 'CHAT';
export type ContactType = 'PHONE' | 'EMAIL' | 'LINE';
export type ContentState = 'DRAFT' | 'PUBLISHED';
export type TaskStatus = 'DRAFT' | 'OPEN' | 'DONE' | 'CANCELLED';

export interface CustomerRecord {
  id: string;
  name: string;
  contact_type: ContactType;
  contact_value: string;
  normalized_contact: string;
  created_at: string;
}

export interface PrivacyRecord {
  id: string;
  request_id: string;
  notice_version: string;
  purpose: string;
  legal_basis: string;
  marketing_opt_in: boolean;
  acknowledged_at: string;
}

export interface AIAnalysisOutput {
  primary_category: ClassifiedCategory;
  secondary_categories: PillarCode[];
  summary: string;
  missing_questions: string[];
  proposed_tasks: string[];
  needs_clarification: boolean;
  human_review_required: true;
}

export interface AIRunRecord {
  id: string;
  request_id: string;
  provider: string;
  model: string;
  prompt_version: string;
  kb_version: string;
  status: 'RUNNING' | 'NEEDS_REVIEW' | 'FAILED';
  output_json: AIAnalysisOutput | null;
  error_code: string | null;
  error_message: string | null;
  started_at: string;
  ended_at: string | null;
}

export interface HumanReviewRecord {
  id: string;
  ai_run_id: string | null;
  request_id: string;
  reviewer_name: string;
  reviewer_role: UserRole;
  decision: 'APPROVED' | 'EDITED' | 'REJECTED';
  edited_result_json: AIAnalysisOutput;
  reason: string;
  revision: number;
  reviewed_at: string;
}

export interface FollowUpTaskRecord {
  id: string;
  request_id: string;
  ref_code: string;
  source_review_id: string | null;
  action: string;
  status: TaskStatus;
  assigned_to: string;
  due_at: string;
  completed_at: string | null;
  approved_by: string | null;
  created_at: string;
}

export interface StatusHistoryRecord {
  id: string;
  request_id: string;
  from_status: string;
  to_status: string;
  changed_by: string;
  reason: string;
  changed_at: string;
}

export interface AuditLogRecord {
  id: string;
  actor: string;
  role: string;
  entity_type: string;
  entity_id: string;
  action: string;
  safe_metadata: string;
  created_at: string;
}

export interface ServiceRequestRecord {
  id: string;
  ref_code: string;
  customer_id: string;
  selected_category: PillarCode | 'UNSURE';
  original_detail: string;
  source: RequestSource;
  ai_state: AIState;
  customer_state: CustomerState;
  assigned_to: string | null;
  idempotency_key: string;
  revision: number;
  submitted_at: string;
  updated_at: string;
}

export interface ServiceRequestEnriched extends ServiceRequestRecord {
  customer: CustomerRecord;
  privacy: PrivacyRecord | null;
  latest_ai_run: AIRunRecord | null;
  latest_review: HumanReviewRecord | null;
  tasks: FollowUpTaskRecord[];
  history: StatusHistoryRecord[];
  duplicate_customer_ids: string[];
}

export interface KnowledgeItemRecord {
  id: string;
  category: PillarCode | 'GENERAL';
  title: string;
  approved_content: string;
  version: string;
  status: ContentState;
  reviewed_by: string;
  published_at: string | null;
  updated_at: string;
}

export interface ChatDraftSuggestion {
  selected_category: PillarCode | 'UNSURE';
  original_detail: string;
  summary_for_user: string;
}

export interface ChatMessagePayload {
  role: 'user' | 'assistant';
  text: string;
}

export interface BenchmarkCase {
  id: string;
  text: string;
  expected: PillarCode;
}

export interface BenchmarkResult {
  id: string;
  text: string;
  expected: PillarCode;
  predicted: ClassifiedCategory | 'ERROR';
  passed: boolean;
  summary: string;
  missing_questions: string[];
  error?: string;
}

export interface DashboardSummary {
  total_requests: number;
  new_requests: number;
  pending_ai: number;
  needs_review: number;
  failed_ai: number;
  to_contact: number;
  overdue_tasks: number;
  closed_won: number;
  by_pillar: Record<PillarCode | 'UNKNOWN' | 'UNSURE', number>;
}

export interface AdminUserInfo {
  name: string;
  role: UserRole;
  auth_mode: 'env' | 'claimed';
}

export const PILLAR_CODES: PillarCode[] = ['ACCOUNTING', 'TAX', 'LEGAL', 'ACADEMY', 'DIGITAL'];
export const CLASSIFIED_ALLOWLIST: ClassifiedCategory[] = [...PILLAR_CODES, 'UNKNOWN'];

export const PILLAR_LABELS: Record<PillarCode | 'UNKNOWN' | 'UNSURE' | 'GENERAL', string> = {
  ACCOUNTING: 'บัญชีและระบบบัญชี',
  TAX: 'วางแผนและที่ปรึกษาภาษี',
  LEGAL: 'กฎหมายและสัญญาธุรกิจ',
  ACADEMY: 'Academy และอบรม',
  DIGITAL: 'เว็บไซต์ AI และดิจิทัล',
  UNKNOWN: 'ข้อมูลยังไม่พอ (UNKNOWN)',
  UNSURE: 'ยังไม่แน่ใจหมวดบริการ',
  GENERAL: 'ข้อมูลทั่วไปและนโยบาย',
};

export const AI_STATE_LABELS: Record<AIState, string> = {
  PENDING: 'รอเริ่มวิเคราะห์',
  RUNNING: 'กำลังวิเคราะห์',
  NEEDS_REVIEW: 'รอคนตรวจ',
  APPROVED: 'อนุมัติแล้ว',
  REJECTED: 'ปฏิเสธผล',
  FAILED: 'วิเคราะห์ล้มเหลว',
};

export const CUSTOMER_STATE_LABELS: Record<CustomerState, string> = {
  NEW: 'คำขอใหม่',
  REVIEWING: 'กำลังพิจารณา',
  TO_CONTACT: 'รอติดต่อกลับ',
  CONTACTED: 'ติดต่อแล้ว',
  NEED_INFO: 'ขอข้อมูลเพิ่ม',
  APPOINTED: 'บันทึกนัดหมายแล้ว',
  QUOTED: 'บันทึกเสนอราคาแล้ว',
  IN_PROGRESS: 'กำลังดำเนินการ',
  CLOSED_WON: 'ปิดงานสำเร็จ',
  CLOSED_LOST: 'ไม่ปิดการขาย',
  CANCELLED: 'ยกเลิก',
};

export const BENCHMARK_CASES_V2: BenchmarkCase[] = [
  { id: 'T01', text: 'ขายออนไลน์ ยอดโอนจากแพลตฟอร์มไม่ตรงยอดขาย ต้องการกระทบยอด', expected: 'ACCOUNTING' },
  { id: 'T02', text: 'ต้องการคนทำบัญชีและจัดทำ ภ.พ.30 ทุกเดือน', expected: 'ACCOUNTING' },
  { id: 'T03', text: 'สินค้าคงเหลือไม่ตรง ต้องการวางระบบสต็อกและต้นทุน', expected: 'ACCOUNTING' },
  { id: 'T04', text: 'เลือกภาษี แต่ต้องการปิดบัญชีและประสานผู้สอบบัญชี', expected: 'ACCOUNTING' },
  { id: 'T05', text: 'ต้องการวิเคราะห์ทางเลือกการจ่ายผลตอบแทนกรรมการ', expected: 'TAX' },
  { id: 'T06', text: 'วางแผนภาษีจากกำไรสะสมและเงินปันผล', expected: 'TAX' },
  { id: 'T07', text: 'ตรวจสุขภาพภาษีนิติบุคคลจากธุรกรรมที่ซับซ้อน', expected: 'TAX' },
  { id: 'T08', text: 'เลือกบัญชี แต่ต้องการวิเคราะห์ผลภาษีการปรับโครงสร้าง', expected: 'TAX' },
  { id: 'T09', text: 'ต้องการร่างสัญญาจ้างพัฒนาเว็บไซต์', expected: 'LEGAL' },
  { id: 'T10', text: 'มีข้อพิพาทจากการไม่ชำระเงินตามสัญญา', expected: 'LEGAL' },
  { id: 'T11', text: 'ต้องการแก้ไขกรรมการและข้อกำหนดบริษัท', expected: 'LEGAL' },
  { id: 'T12', text: 'ต้องการวางแผนมรดกและการส่งต่อธุรกิจ', expected: 'LEGAL' },
  { id: 'T13', text: 'ต้องการเรียนทำเว็บไซต์ด้วย AI', expected: 'ACADEMY' },
  { id: 'T14', text: 'จัดอบรมบัญชีและภาษีให้พนักงานในบริษัท', expected: 'ACADEMY' },
  { id: 'T15', text: 'สนใจคลาส AI สำหรับตัวแทนประกันชีวิต', expected: 'ACADEMY' },
  { id: 'T16', text: 'ต้องการเรียนวิเคราะห์งบเพื่อค้นหาโอกาส Corporate', expected: 'ACADEMY' },
  { id: 'T17', text: 'อยากจ้างทำเว็บ Personal Branding', expected: 'DIGITAL' },
  { id: 'T18', text: 'ต้องการสร้างระบบสมาชิกของธุรกิจ', expected: 'DIGITAL' },
  { id: 'T19', text: 'จ้างพัฒนา AI Chatbot เชื่อมฐานลูกค้า', expected: 'DIGITAL' },
  { id: 'T20', text: 'ต้องการปรับเว็บและ SEO ให้ค้นหาเจอ', expected: 'DIGITAL' },
];
