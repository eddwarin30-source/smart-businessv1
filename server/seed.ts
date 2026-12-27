import type {
  AIRunRecord,
  AuditLogRecord,
  CustomerRecord,
  FollowUpTaskRecord,
  HumanReviewRecord,
  KnowledgeItemRecord,
  PrivacyRecord,
  ServiceRequestRecord,
  StatusHistoryRecord,
} from '../shared/types.ts';
import { normalizeContact } from './store.ts';
import type { DatabaseState } from './store.ts';

export function createSeedKnowledgeItems(ts: string, draftTs: string): KnowledgeItemRecord[] {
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

export function createInitialSeed(): DatabaseState {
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

