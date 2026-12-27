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

interface DatabaseState {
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

function createSeedKnowledgeItems(ts: string, draftTs: string): KnowledgeItemRecord[] {
  return [
    {
      id: 'kb_01',
      category: 'GENERAL',
      title: 'ขอบเขตการทำงานของ WARINYA และ AI Assistant',
      approved_content:
        'WARINYA (วารินทร์ญา By อ.อิ๊ด) ดำเนินธุรกิจในนามบุคคลธรรมดา ให้บริการครอบคลุม 5 เสาหลัก ได้แก่ Accounting, Tax Advisory, Legal Services, Academy และ Digital & Website Solutions AI Assistant ทำหน้าที่แนะนำบริการและช่วยร่างข้อมูลส่งคำขอเท่านั้น ไม่ใช่ผู้ให้คำปรึกษาทางกฎหมาย ภาษี หรือบัญชีเฉพาะราย และไม่เสนอราคาหรือยืนยันนัดหมายโดยอัตโนมัติ',
      version: '1.1',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_08',
      category: 'GENERAL',
      title: 'ขั้นตอนการส่งคำขอและรับเลขอ้างอิง (WR-YYYY-xxxxx)',
      approved_content:
        'ลูกค้าสามารถเลือกบริการที่สนใจหรือคุยกับ AI Receptionist เพื่อช่วยสรุปความต้องการ จากนั้นตรวจสอบร่างข้อมูลและรับทราบประกาศความเป็นส่วนตัว (PDPA) ในหน้าฟอร์มก่อนกดยืนยัน เมื่อระบบบันทึกลงฐานข้อมูลสำเร็จจึงจะออกเลขอ้างอิง WR-YYYY-xxxxx และส่งต่อให้เจ้าหน้าที่ตรวจสอบก่อนติดต่อกลับ',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_09',
      category: 'GENERAL',
      title: 'แนวทางการประเมินค่าบริการและข้อควรระวังด้านข้อมูล (PDPA)',
      approved_content:
        'ค่าบริการและระยะเวลาดำเนินงานจะถูกประเมินโดยผู้รับผิดชอบหลังตรวจสอบข้อเท็จจริงและขอบเขตงานจริงเท่านั้น ไม่มีการประกาศราคาคงที่ผ่านแชทอัตโนมัติ ในขั้นตอนเบื้องต้นกรุณาระบุเฉพาะข้อมูลที่จำเป็น และห้ามส่งเลขบัตรประชาชน ไฟล์คดี รหัสผ่าน หรืองบการเงินจริงในฟอร์มหรือห้องแชท',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_02',
      category: 'ACCOUNTING',
      title: 'บริการวางระบบบัญชีและกระทบยอดธุรกิจออนไลน์',
      approved_content:
        'เสา Accounting รองรับงานวางระบบบัญชีและควบคุมภายใน บัญชีรายเดือนและเตรียมแบบ ภ.พ.30 บัญชีธุรกิจออนไลน์/สต็อก และการปิดงบการเงินประสานผู้สอบบัญชี ค่าบริการขึ้นกับขอบเขตและปริมาณธุรกรรมหลังผู้ดูแลตรวจสอบข้อเท็จจริง',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_10',
      category: 'ACCOUNTING',
      title: 'การแก้ไขปัญหายอดโอนจากแพลตฟอร์มไม่ตรงยอดขาย',
      approved_content:
        'สำหรับร้านค้าออนไลน์ที่ขายผ่านหลายแพลตฟอร์ม มักพบความต่างระหว่างยอดขายหน้าแอป ค่าธรรมเนียม ค่าขนส่ง และยอดโอนเข้าบัญชีธนาคาร บริการวางระบบจะช่วยออกแบบขั้นตอนกระทบยอดรายงวดและเชื่อมโยงรายงานเข้ากับเอกสารภาษีและบัญชีให้ตรวจสอบได้',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_11',
      category: 'ACCOUNTING',
      title: 'การวางระบบสต็อกสินค้าคงเหลือและคุมต้นทุน',
      approved_content:
        'หากตัวเลขสินค้าคงเหลือจริงไม่ตรงกับระบบหรือคำนวณต้นทุนขายไม่แม่นยำ ทีมบัญชีช่วยออกแบบขั้นตอนรับเข้า-เบิกออก-ตรวจนับ และเลือกโครงสร้างเอกสารที่เหมาะกับขนาดกิจการ เพื่อให้ผู้บริหารเห็นอัตรากำไรเบื้องต้นได้ชัดเจนขึ้น',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_12',
      category: 'ACCOUNTING',
      title: 'การปิดงบการเงินประจำปีและการประสานผู้สอบบัญชี',
      approved_content:
        'บริการปิดงบการเงินครอบคลุมการตรวจสอบความครบถ้วนของเอกสารประกอบ การจัดเตรียมงบทดลองและรายละเอียดประกอบงบ เพื่อส่งมอบให้ผู้สอบบัญชีรับอนุญาตดำเนินการตรวจสอบตามกำหนดเวลาได้อย่างราบรื่น',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_03',
      category: 'TAX',
      title: 'แนวทางการให้คำปรึกษาและวางแผนภาษีนิติบุคคล',
      approved_content:
        'เสา Tax Advisory ครอบคลุมการตรวจสุขภาพภาษี วางแผนภาษีนิติบุคคล การวิเคราะห์กำไรสะสม เงินปันผล ผลตอบแทนกรรมการ และ Corporate Policy คำแนะนำภาษีเฉพาะรายต้องผ่านการพิจารณาข้อเท็จจริงโดยผู้เชี่ยวชาญเท่านั้น',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_13',
      category: 'TAX',
      title: 'การวิเคราะห์ผลตอบแทนกรรมการ เงินปันผล และกำไรสะสม',
      approved_content:
        'บริษัทที่มีกำไรสะสมมักต้องพิจารณาทางเลือกการจ่ายผลตอบแทนกรรมการและเงินปันผลให้สอดคล้องกับภาระภาษีทั้งระดับนิติบุคคลและบุคคลธรรมดา รวมถึงข้อกำหนดทางกฎหมายของบริษัท โดยต้องประเมินจากตัวเลขและข้อเท็จจริงจริงของแต่ละกิจการ',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_14',
      category: 'TAX',
      title: 'บริการตรวจสุขภาพภาษีเชิงป้องกัน (Tax Health Check)',
      approved_content:
        'การตรวจสุขภาพภาษีช่วยทบทวนแนวปฏิบัติและธุรกรรมที่มีความซับซ้อน เช่น รายการรายจ่าย เอกสารภาษีมูลค่าเพิ่ม และสัญญาที่เกี่ยวข้อง เพื่อระบุจุดเสี่ยงและจัดเตรียมแนวทางปรับปรุงก่อนถึงรอบยื่นแบบหรือก่อนการตรวจสอบ',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_04',
      category: 'LEGAL',
      title: 'ขอบเขตงานกฎหมาย สัญญา และการคุ้มครองสิทธิ',
      approved_content:
        'เสา Legal Services รองรับที่ปรึกษากฎหมายธุรกิจ การตรวจ/ร่างสัญญา งานบริษัทและข้อบังคับ การจัดการข้อพิพาท และวางแผนมรดก/ส่งต่อธุรกิจ (Exit Plan) กรุณาไม่ส่งไฟล์คดีหรือเลขประจำตัวประชาชนในฟอร์มหรือแชทเบื้องต้น',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_15',
      category: 'LEGAL',
      title: 'การตรวจและร่างสัญญาจ้าง สัญญาบริการ และสัญญาพัฒนาเว็บ',
      approved_content:
        'ก่อนลงนามในสัญญาจ้างทำของหรือสัญญาพัฒนาเว็บไซต์ ควรตรวจสอบขอบเขตงาน (Scope) เงื่อนไขการตรวจรับ งวดการชำระเงิน ลิขสิทธิ์ผลงาน และการรักษาความลับให้ชัดเจน เพื่อลดโอกาสเกิดข้อพิพาทในอนาคต',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_16',
      category: 'LEGAL',
      title: 'การแก้ไขกรรมการ ข้อบังคับบริษัท และการวางแผนส่งต่อธุรกิจ',
      approved_content:
        'รองรับงานปรับโครงสร้างกรรมการ แก้ไขข้อบังคับบริษัท ข้อพิพาทจากการผิดสัญญาชำระเงิน รวมถึงการวางแผนมรดกและการส่งต่อกิจการ (Exit Plan) ให้ครอบครัวหรือทายาทดำเนินงานต่อได้อย่างมีระบบ',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_05',
      category: 'ACADEMY',
      title: 'หลักสูตร WARINYA Academy และ Corporate Training',
      approved_content:
        'WARINYA Academy ให้บริการความรู้ด้านบัญชี ภาษี กฎหมาย และ AI ทั้งรูปแบบบุคคลและ Corporate Training สำหรับองค์กรและตัวแทน หากยังไม่มีรอบอบรมที่ยืนยันจริง ระบบจะเปิดให้ลงทะเบียนแสดงความสนใจเท่านั้นโดยยังไม่ประกาศราคาหรือวันเรียนล่วงหน้า',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_17',
      category: 'ACADEMY',
      title: 'เวิร์กชอปการทำเว็บไซต์และเครื่องมือธุรกิจด้วย AI',
      approved_content:
        'หลักสูตรเน้นการนำ AI มาช่วยวางโครงสร้างเว็บไซต์ สร้างหน้าร้านดิจิทัล และจัดระบบคัดกรองลูกค้าอย่างปลอดภัย โดยผู้เรียนควรเตรียมโจทย์ธุรกิจของตนเองเพื่อประยุกต์ใช้งานได้จริง (วันอบรมและค่าลงทะเบียนจะแจ้งเมื่อเปิดรอบยืนยันจริง)',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_18',
      category: 'ACADEMY',
      title: 'การเรียนรู้วิเคราะห์งบการเงินและ AI สำหรับตัวแทนและทีมขายองค์กร',
      approved_content:
        'ออกแบบสำหรับตัวแทนประกันชีวิต ที่ปรึกษาทางการเงิน และทีมขายที่ต้องการอ่านงบการเงินเบื้องต้นเพื่อค้นหาโอกาสลูกค้าองค์กร (Corporate) ควบคู่กับการใช้ AI อย่างมีความรับผิดชอบตามขอบเขตข้อมูลส่วนบุคคล',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_06',
      category: 'DIGITAL',
      title: 'โซลูชันเว็บไซต์ธุรกิจ ระบบดิจิทัล และ AI Automation',
      approved_content:
        'เสา Digital & Website Solutions รองรับพัฒนาเว็บไซต์ธุรกิจ Personal Branding โครงสร้าง SEO AI Chatbot/Workflow ภายใต้การกำกับของมนุษย์ และระบบสมาชิก ไม่รับประกันอันดับ SEO และออกแบบโดยเน้นความปลอดภัยข้อมูล',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_19',
      category: 'DIGITAL',
      title: 'การพัฒนา AI Chatbot เชื่อมฐานข้อมูลลูกค้าแบบมีคนกำกับ',
      approved_content:
        'แนวทางของ WARINYA คือเชื่อมโมเดล LLM ฝั่ง Server เท่านั้น ใช้ฐานความรู้ที่ผ่านการอนุมัติ (Published KB) ปิดบังข้อมูลสำคัญก่อนประมวลผล และแยกผลวิเคราะห์ AI ออกจากข้อมูลต้นฉบับ เพื่อให้เจ้าหน้าที่ตรวจสอบก่อนดำเนินการต่อเสมอ',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_20',
      category: 'DIGITAL',
      title: 'เว็บไซต์ Personal Branding โครงสร้าง SEO และระบบสมาชิก',
      approved_content:
        'ช่วยผู้บริหารและผู้ประกอบวิชาชีพสร้างเว็บไซต์ที่มีภาพลักษณ์ชัดเจน รองรับทั้งมือถือและคอมพิวเตอร์ วางโครงสร้างเนื้อหา ลิงก์ภายใน และข้อมูลเมตาเพื่อรองรับการค้นหา รวมถึงวางแผนระบบสมาชิกสำหรับขยายงานในระยะถัดไป',
      version: '1.0',
      status: 'PUBLISHED',
      reviewed_by: 'วารินทร์ วุฒิจักร (อ.อิ๊ด)',
      published_at: ts,
      updated_at: ts,
    },
    {
      id: 'kb_07',
      category: 'GENERAL',
      title: 'ฉบับร่าง: นโยบายทบทวนระยะเก็บข้อมูลลูกค้า 12 เดือน',
      approved_content:
        'ข้อเสนอนโยบายการทบทวนและลบ/ทำให้ไม่ระบุตัวตนสำหรับคำขอที่ไม่มีการดำเนินการเกิน 12 เดือน (อยู่ระหว่างรอเจ้าของโครงการและผู้ตรวจกฎหมายอนุมัติก่อนเผยแพร่ — AI ห้ามนำเนื้อหานี้ไปตอบลูกค้า)',
      version: '0.1',
      status: 'DRAFT',
      reviewed_by: 'รอตรวจสอบ',
      published_at: null,
      updated_at: draftTs,
    },
  ];
}

function createInitialSeed(): DatabaseState {
  const t0 = new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString();
  const t1 = new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString();
  const t2 = new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString();
  const t3 = new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString();
  const t4 = new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString();

  const customers: CustomerRecord[] = [
    {
      id: 'cust_demo_01',
      name: 'กิตติภพ สุขใจ (ข้อมูลทดสอบ)',
      contact_type: 'LINE',
      contact_value: '@demo-kittiphop',
      normalized_contact: normalizeContact('@demo-kittiphop'),
      created_at: t0,
    },
    {
      id: 'cust_demo_02',
      name: 'นลินี พัฒนากิจ (ข้อมูลทดสอบ)',
      contact_type: 'EMAIL',
      contact_value: 'nalinee.demo@example.invalid',
      normalized_contact: normalizeContact('nalinee.demo@example.invalid'),
      created_at: t1,
    },
    {
      id: 'cust_demo_03',
      name: 'ธนากร ศรีวัฒน์ (ข้อมูลทดสอบ)',
      contact_type: 'PHONE',
      contact_value: '080-000-0103',
      normalized_contact: normalizeContact('080-000-0103'),
      created_at: t2,
    },
    {
      id: 'cust_demo_04',
      name: 'ปวีณา ใจดี (ข้อมูลทดสอบ)',
      contact_type: 'EMAIL',
      contact_value: 'paweena.demo@example.invalid',
      normalized_contact: normalizeContact('paweena.demo@example.invalid'),
      created_at: t3,
    },
    {
      id: 'cust_demo_05',
      name: 'กิตติภพ สุขใจ — สาขา 2 (ข้อมูลทดสอบ)',
      contact_type: 'LINE',
      contact_value: '@demo-kittiphop',
      normalized_contact: normalizeContact('@demo-kittiphop'),
      created_at: t4,
    },
  ];

  const requests: ServiceRequestRecord[] = [
    {
      id: 'req_demo_01',
      ref_code: 'WR-2026-00001',
      customer_id: 'cust_demo_01',
      selected_category: 'ACCOUNTING',
      original_detail:
        'ขายสินค้าออนไลน์หลายแพลตฟอร์ม ยอดโอนไม่ตรงยอดขาย ต้องการวางระบบบัญชีกระทบยอดและควบคุมสต็อกสินค้า',
      source: 'FORM',
      ai_state: 'APPROVED',
      customer_state: 'CONTACTED',
      assigned_to: 'ทีมบัญชี (ตัวอย่าง)',
      idempotency_key: 'seed-idem-00001',
      revision: 2,
      submitted_at: t0,
      updated_at: t1,
    },
    {
      id: 'req_demo_02',
      ref_code: 'WR-2026-00002',
      customer_id: 'cust_demo_02',
      selected_category: 'TAX',
      original_detail:
        'บริษัทมีกำไรสะสมและกำลังพิจารณาโครงสร้างผลตอบแทนกรรมการ ต้องการวางแผนภาษีนิติบุคคลให้ถูกต้องตามข้อเท็จจริง',
      source: 'FORM',
      ai_state: 'NEEDS_REVIEW',
      customer_state: 'REVIEWING',
      assigned_to: 'อ.อิ๊ด / ผู้ตรวจหลัก',
      idempotency_key: 'seed-idem-00002',
      revision: 1,
      submitted_at: t1,
      updated_at: t1,
    },
    {
      id: 'req_demo_03',
      ref_code: 'WR-2026-00003',
      customer_id: 'cust_demo_03',
      selected_category: 'LEGAL',
      original_detail:
        'ต้องการร่างสัญญาจ้างพัฒนาเว็บไซต์และกำหนดเงื่อนไขการชำระเงิน รวมถึงตรวจข้อกำหนดการส่งมอบงาน',
      source: 'CHAT',
      ai_state: 'NEEDS_REVIEW',
      customer_state: 'NEW',
      assigned_to: null,
      idempotency_key: 'seed-idem-00003',
      revision: 1,
      submitted_at: t2,
      updated_at: t2,
    },
    {
      id: 'req_demo_04',
      ref_code: 'WR-2026-00004',
      customer_id: 'cust_demo_04',
      selected_category: 'ACADEMY',
      original_detail:
        'สนใจจัดอบรมภายในองค์กรเรื่องบัญชี ภาษีพื้นฐาน และการประยุกต์ใช้ AI ให้ทีมงานประมาณ 20 คน',
      source: 'FORM',
      ai_state: 'NEEDS_REVIEW',
      customer_state: 'TO_CONTACT',
      assigned_to: 'ทีมประสาน Academy',
      idempotency_key: 'seed-idem-00004',
      revision: 1,
      submitted_at: t3,
      updated_at: t3,
    },
    {
      id: 'req_demo_05',
      ref_code: 'WR-2026-00005',
      customer_id: 'cust_demo_05',
      selected_category: 'UNSURE',
      original_detail:
        'อยากจ้างทำเว็บ Personal Branding พร้อมเชื่อมระบบรับคำขอและ AI Chatbot ช่วยคัดกรองลูกค้าก่อนส่งทีมงาน',
      source: 'CHAT',
      ai_state: 'PENDING',
      customer_state: 'NEW',
      assigned_to: null,
      idempotency_key: 'seed-idem-00005',
      revision: 1,
      submitted_at: t4,
      updated_at: t4,
    },
  ];

  const privacy: PrivacyRecord[] = requests.map((r) => ({
    id: `priv_demo_${r.ref_code}`,
    request_id: r.id,
    notice_version: 'v1.0-mvp',
    purpose: 'รับคำขอและติดต่อกลับเพื่อประเมินขอบเขตบริการ',
    legal_basis: 'ความจำเป็นเพื่อพิจารณาดำเนินการตามคำขอ (PDPA ม.24)',
    marketing_opt_in: false,
    acknowledged_at: r.submitted_at,
  }));

  const aiRuns: AIRunRecord[] = [
    {
      id: 'run_demo_01',
      request_id: 'req_demo_01',
      provider: 'gemini',
      model: 'gemini-helium',
      prompt_version: 'v2.1',
      kb_version: 'kb-v1',
      status: 'NEEDS_REVIEW',
      output_json: {
        primary_category: 'ACCOUNTING',
        secondary_categories: ['TAX'],
        summary: 'ลูกค้าต้องการวางระบบบัญชีธุรกิจออนไลน์ กระทบยอดโอนจากแพลตฟอร์ม และคุมสต็อกสินค้า',
        missing_questions: ['ปัจจุบันใช้โปรแกรมบัญชีใดอยู่', 'ขายผ่านแพลตฟอร์มใดบ้าง'],
        proposed_tasks: ['ติดต่อกลับสอบถามโครงสร้างยอดขายและระบบสต็อก', 'ประเมินขอบเขตงานวางระบบบัญชี'],
        needs_clarification: false,
        human_review_required: true,
      },
      error_code: null,
      error_message: null,
      started_at: t0,
      ended_at: t0,
    },
    {
      id: 'run_demo_02',
      request_id: 'req_demo_02',
      provider: 'gemini',
      model: 'gemini-helium',
      prompt_version: 'v2.1',
      kb_version: 'kb-v1',
      status: 'NEEDS_REVIEW',
      output_json: {
        primary_category: 'TAX',
        secondary_categories: ['ACCOUNTING'],
        summary: 'ต้องการวางแผนภาษีนิติบุคคลจากกำไรสะสมและพิจารณาโครงสร้างผลตอบแทนกรรมการ',
        missing_questions: ['จำนวนกรรมการและรูปแบบการถือหุ้นโดยสรุป', 'ช่วงรอบบัญชีของบริษัท'],
        proposed_tasks: ['ประสานนัดหมายรับข้อเท็จจริงกับผู้เชี่ยวชาญภาษี', 'เตรียมรายการเอกสารที่ควรสอบถามเพิ่มเติม'],
        needs_clarification: true,
        human_review_required: true,
      },
      error_code: null,
      error_message: null,
      started_at: t1,
      ended_at: t1,
    },
    {
      id: 'run_demo_03',
      request_id: 'req_demo_03',
      provider: 'gemini',
      model: 'gemini-helium',
      prompt_version: 'v2.1',
      kb_version: 'kb-v1',
      status: 'NEEDS_REVIEW',
      output_json: {
        primary_category: 'LEGAL',
        secondary_categories: ['DIGITAL'],
        summary: 'ต้องการร่างสัญญาจ้างพัฒนาเว็บไซต์ พร้อมเงื่อนไขการชำระเงินและการส่งมอบงาน',
        missing_questions: ['เป็นสัญญาฝั่งผู้ว่าจ้างหรือผู้รับจ้าง', 'ต้องการกรอบเวลาการส่งมอบกี่งวด'],
        proposed_tasks: ['ติดต่อกลับเพื่อสอบถามบริบทและคู่สัญญา', 'ประเมินขอบเขตงานร่างสัญญาโดยผู้รับผิดชอบ'],
        needs_clarification: false,
        human_review_required: true,
      },
      error_code: null,
      error_message: null,
      started_at: t2,
      ended_at: t2,
    },
    {
      id: 'run_demo_04',
      request_id: 'req_demo_04',
      provider: 'gemini',
      model: 'gemini-helium',
      prompt_version: 'v2.1',
      kb_version: 'kb-v1',
      status: 'NEEDS_REVIEW',
      output_json: {
        primary_category: 'ACADEMY',
        secondary_categories: ['ACCOUNTING', 'TAX'],
        summary: 'องค์กรสนใจจัดอบรมภายในด้านบัญชี ภาษีพื้นฐาน และการใช้ AI สำหรับพนักงานประมาณ 20 คน',
        missing_questions: ['รูปแบบที่ต้องการ (On-site หรือ Online)', 'ช่วงเดือนและระยะเวลาที่สะดวก'],
        proposed_tasks: ['ประสานทีม Academy เพื่อจัดเตรียมโครงร่างหลักสูตร', 'ยืนยันวิทยากรและวันที่สะดวกจริงก่อนเสนอราคา'],
        needs_clarification: false,
        human_review_required: true,
      },
      error_code: null,
      error_message: null,
      started_at: t3,
      ended_at: t3,
    },
  ];

  const reviews: HumanReviewRecord[] = [
    {
      id: 'rev_demo_01',
      ai_run_id: 'run_demo_01',
      request_id: 'req_demo_01',
      reviewer_name: 'ผู้ดูแลระบบ (ตัวอย่าง)',
      reviewer_role: 'OWNER',
      decision: 'APPROVED',
      edited_result_json: aiRuns[0].output_json!,
      reason: 'จำแนกหมวดบัญชีถูกต้องตามข้อเท็จจริง และระบุคำถามเพิ่มเติมครบถ้วน',
      revision: 2,
      reviewed_at: t1,
    },
  ];

  const overdueDue = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString();
  const upcomingDue = new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString();

  const tasks: FollowUpTaskRecord[] = [
    {
      id: 'task_demo_01',
      request_id: 'req_demo_01',
      ref_code: 'WR-2026-00001',
      source_review_id: 'rev_demo_01',
      action: 'ติดต่อกลับสอบถามโครงสร้างยอดขายแพลตฟอร์มและโปรแกรมบัญชีปัจจุบัน',
      status: 'OPEN',
      assigned_to: 'ทีมบัญชี (ตัวอย่าง)',
      due_at: overdueDue,
      completed_at: null,
      approved_by: 'ผู้ดูแลระบบ (ตัวอย่าง)',
      created_at: t1,
    },
    {
      id: 'task_demo_02',
      request_id: 'req_demo_04',
      ref_code: 'WR-2026-00004',
      source_review_id: null,
      action: 'สอบถามรูปแบบการอบรมและช่วงเดือนที่องค์กรต้องการ',
      status: 'DRAFT',
      assigned_to: 'ทีมประสาน Academy',
      due_at: upcomingDue,
      completed_at: null,
      approved_by: null,
      created_at: t3,
    },
  ];

  const history: StatusHistoryRecord[] = [
    {
      id: 'hist_demo_01',
      request_id: 'req_demo_01',
      from_status: 'NEW',
      to_status: 'CONTACTED',
      changed_by: 'ผู้ดูแลระบบ (ตัวอย่าง)',
      reason: 'อนุมัติผลคัดกรอง AI และส่งมอบให้ทีมบัญชีติดต่อแล้ว',
      changed_at: t1,
    },
  ];

  const auditLogs: AuditLogRecord[] = [
    {
      id: 'aud_demo_01',
      actor: 'SYSTEM_SEED',
      role: 'SYSTEM',
      entity_type: 'DATABASE',
      entity_id: 'warinya-mvp',
      action: 'SEED_SYNTHETIC_DATA',
      safe_metadata: 'สร้างข้อมูลจำลอง 5 รายการสำหรับการทดสอบ MVP (ไม่มีข้อมูลส่วนบุคคลจริง)',
      created_at: t0,
    },
  ];

  const knowledgeItems: KnowledgeItemRecord[] = createSeedKnowledgeItems(t0, t3);

  return {
    seq: 5,
    admin_credential: null,
    sessions: [],
    customers,
    service_requests: requests,
    privacy_records: privacy,
    ai_runs: aiRuns,
    human_reviews: reviews,
    follow_up_tasks: tasks,
    status_history: history,
    audit_logs: auditLogs,
    knowledge_items: knowledgeItems,
  };
}

class WarinyaStore {
  private state: DatabaseState;

  constructor() {
    this.state = this.load();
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
