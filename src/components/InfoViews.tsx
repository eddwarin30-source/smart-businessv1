import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { KnowledgeItemRecord, PillarCode } from '../../shared/types.ts';
import { PILLAR_CODES, PILLAR_LABELS } from '../../shared/types.ts';

export function AboutView({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        <div className="bg-white border border-[#081E36]/10 rounded-xl p-4 shrink-0 self-start">
          <img
            src="/assets/aistudio/____W_______________________b6e1e469.png"
            alt="WARINYA Official Logo"
            className="h-16 w-auto object-contain"
          />
        </div>
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#2475AD]">เกี่ยวกับ WARINYA</div>
          <h1 className="text-3xl font-bold text-[#081E36]">วารินทร์ญา By อ.อิ๊ด</h1>
          <p className="text-base text-[#081E36]/75 leading-relaxed max-w-2xl">
            Business Advisory &amp; Knowledge Center ดำเนินธุรกิจในนามบุคคลธรรมดาโดย <strong className="font-semibold text-[#081E36]">วารินทร์ วุฒิจักร (อ.อิ๊ด)</strong> เพื่อเชื่อมโยงบริการสำคัญทางธุรกิจทั้ง 5 เสาไว้ภายใต้ระบบรับเรื่องและติดตามงานเดียวกัน
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-[#081E36]/10 rounded-xl p-6 space-y-2">
          <h2 className="text-base font-bold text-[#081E36]">แนวคิดการดำเนินงาน</h2>
          <p className="text-sm text-[#081E36]/75 leading-relaxed">
            &ldquo;คิดจะทำธุรกิจ ต้องวางระบบให้ครบทุกมิติ เชื่อมปัญญา สร้างโอกาส สู่ความมั่งคั่ง&rdquo; — โครงการนี้ออกแบบให้ AI ช่วยลดงานคัดกรองซ้ำซ้อนและการตกหล่นของคำขอ โดยยังคงให้มนุษย์เป็นผู้ตรวจสอบและตัดสินใจในทุกประเด็นวิชาชีพ
          </p>
        </div>
        <div className="bg-white border border-[#081E36]/10 rounded-xl p-6 space-y-2">
          <h2 className="text-base font-bold text-[#081E36]">สถานะข้อมูลในฉบับทดสอบ</h2>
          <p className="text-sm text-[#081E36]/75 leading-relaxed">
            ภาพผู้ก่อตั้ง โลโก้อย่างเป็นทางการ ช่องทางติดต่อจริง และรายละเอียดใบอนุญาต/หลักสูตรที่ยืนยันแล้ว อยู่ระหว่างรอเจ้าของโครงการอนุมัติก่อนเปิดใช้งานจริง จึงยังไม่มีการแสดงรีวิว รางวัล หรือราคาจำลองใด ๆ
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('/request')}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#081E36] hover:bg-[#102D4D] rounded-lg transition-colors cursor-pointer"
        >
          ส่งคำขอติดต่อกลับ
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/privacy')}
          className="px-5 py-2.5 text-sm font-semibold text-[#081E36] border border-[#081E36]/20 hover:bg-white rounded-lg transition-colors cursor-pointer"
        >
          อ่านประกาศความเป็นส่วนตัว
        </button>
      </div>
    </div>
  );
}

export function KnowledgeView({ items }: { items: KnowledgeItemRecord[] }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string>('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const matchCat = filter === 'ALL' || item.category === filter;
      const matchQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.approved_content.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [items, query, filter]);

  const filterOptions: { key: string; label: string }[] = [
    { key: 'ALL', label: 'ทั้งหมด' },
    { key: 'GENERAL', label: 'ทั่วไป' },
    ...PILLAR_CODES.map((c: PillarCode) => ({ key: c, label: PILLAR_LABELS[c] })),
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#2475AD]">Knowledge Base (Published)</div>
        <h1 className="text-3xl font-bold text-[#081E36]">คลังความรู้และข้อมูลบริการที่ผ่านการตรวจ</h1>
        <p className="text-sm text-[#081E36]/75 max-w-2xl">
          AI Receptionist จะใช้เฉพาะบทความสถานะ PUBLISHED ในหน้านี้เป็นฐานความรู้ในการตอบคำถามลูกค้าเท่านั้น
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {filterOptions.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilter(opt.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === opt.key
                  ? 'bg-[#081E36] text-white'
                  : 'bg-white border border-[#081E36]/15 text-[#081E36]/75 hover:border-[#081E36]/35'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#081E36]/45 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาหัวข้อหรือคำสำคัญ..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#081E36]/15 rounded-lg focus:border-[#2475AD] focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#081E36]/10 rounded-xl p-10 text-center text-sm text-[#081E36]/65">
          ไม่พบบทความที่ตรงกับเงื่อนไขการค้นหา
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <article key={item.id} className="bg-white border border-[#081E36]/10 rounded-xl p-6 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#081E36]/60">
                <span className="font-medium text-[#2475AD]">{PILLAR_LABELS[item.category]}</span>
                <span aria-hidden="true">·</span>
                <span className="font-[var(--font-mono)] tabular-nums">ฉบับ {item.version}</span>
                <span aria-hidden="true">·</span>
                <span>ผู้ตรวจ: {item.reviewed_by}</span>
              </div>
              <h2 className="text-base font-bold text-[#081E36]">{item.title}</h2>
              <p className="text-sm text-[#081E36]/75 leading-relaxed">{item.approved_content}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function PrivacyView() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#2475AD]">PDPA · ฉบับโครงร่างสำหรับการทดสอบ MVP</div>
        <h1 className="text-3xl font-bold text-[#081E36]">ประกาศความเป็นส่วนตัว (Privacy Notice)</h1>
        <p className="text-sm text-[#081E36]/65">
          หมายเหตุ: เนื้อหานี้เป็นโครงร่างประกอบการทดสอบระบบ ต้องให้เจ้าของโครงการตรวจอนุมัติร่วมกับผู้เชี่ยวชาญกฎหมายก่อนเปิดรับข้อมูลลูกค้าจริง
        </p>
      </div>

      <div className="space-y-5 bg-white border border-[#081E36]/10 rounded-xl p-7 text-sm text-[#081E36]/80 leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[#081E36]">1. ข้อมูลที่จัดเก็บ (Data Minimization)</h2>
          <p>
            ระบบระยะ MVP จัดเก็บเฉพาะชื่อผู้ติดต่อ ช่องทางติดต่อกลับ หมวดบริการที่สนใจ และรายละเอียดความต้องการโดยย่อ เพื่อใช้ในการคัดกรองและติดต่อกลับเท่านั้น <strong>กรุณาไม่ระบุเลขบัตรประจำตัวประชาชน ไฟล์คดีความ งบการเงินจริง หรือข้อมูลลับทางการค้าในฟอร์มหรือแชท</strong>
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[#081E36]">2. วัตถุประสงค์และฐานกฎหมาย</h2>
          <p>
            ข้อมูลคำขอใช้เพื่อพิจารณาดำเนินการตามคำขอและติดต่อกลับ (ฐานตามมาตรา 24 แห่ง พ.ร.บ.คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562) ส่วนความยินยอมเพื่อรับข่าวสารหรือการตลาดจะแยกเป็นตัวเลือกอิสระ (Opt-in) และไม่บังคับ
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[#081E36]">3. การประมวลผลด้วย AI</h2>
          <p>
            ก่อนส่งรายละเอียดให้โมเดล AI วิเคราะห์ ระบบจะคัดกรองปิดบังรูปแบบตัวเลข 13 หลัก เบอร์โทรศัพท์ และอีเมลที่อาจปรากฏในช่องรายละเอียด และส่งคำขอแบบไม่บันทึกค้างไว้บนเซิร์ฟเวอร์โมเดล (<span className="font-[var(--font-mono)]">store: false</span>) ผลจาก AI เป็นเพียงฉบับร่างที่ต้องมีมนุษย์ตรวจสอบ
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[#081E36]">4. ระยะเวลาการจัดเก็บและการใช้สิทธิ</h2>
          <p>
            อยู่ระหว่างเสนอนโยบายทบทวนคำขอที่ไม่มีการดำเนินการเกิน 12 เดือน (รออนุมัติ) เจ้าของข้อมูลสามารถติดต่อเจ้าของโครงการเพื่อขอเข้าถึง แก้ไข หรือลบข้อมูลได้เมื่อเปิดใช้งานจริง
          </p>
        </section>
      </div>
    </div>
  );
}

export function TermsView() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#2475AD]">ข้อกำหนดและข้อจำกัดของ AI</div>
        <h1 className="text-3xl font-bold text-[#081E36]">เงื่อนไขการใช้งานเบื้องต้น</h1>
      </div>

      <div className="space-y-5 bg-white border border-[#081E36]/10 rounded-xl p-7 text-sm text-[#081E36]/80 leading-relaxed">
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[#081E36]">1. ขอบเขตของ AI Receptionist และ AI Agent</h2>
          <p>
            ระบบ AI บนแพลตฟอร์มนี้มีหน้าที่ช่วยแนะนำบริการจากคลังความรู้ที่ผ่านการตรวจ และช่วยสรุปจัดหมวดคำขอให้เจ้าหน้าที่ตรวจสอบเท่านั้น <strong>ไม่ถือเป็นคำแนะนำทางกฎหมาย ภาษี หรือบัญชีเฉพาะราย</strong> และไม่มีอำนาจเสนอราคา รับชำระเงิน ยืนยันนัดหมาย หรือส่งข้อความติดต่อลูกค้าโดยอัตโนมัติ
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[#081E36]">2. การรับผิดชอบโดยผู้เชี่ยวชาญ</h2>
          <p>
            ข้อเสนอขอบเขตงาน ราคาจริง ตารางอบรม และคำปรึกษาเฉพาะรายทั้งหมดจะยืนยันโดยผู้รับผิดชอบที่เป็นมนุษย์หลังตรวจสอบข้อเท็จจริงครบถ้วนแล้วเท่านั้น
          </p>
        </section>
        <section className="space-y-1.5">
          <h2 className="text-base font-bold text-[#081E36]">3. การใช้งานในระยะทดสอบ MVP</h2>
          <p>
            ระบบฉบับนี้ใช้สำหรับทดสอบกระบวนการทำงาน (Intake → AI Review → Follow-up) โปรดหลีกเลี่ยงการกรอกข้อมูลส่วนบุคคลจริงหรือเอกสารสำคัญจนกว่าจะมีการประกาศเปิดใช้งานจริง
          </p>
        </section>
      </div>
    </div>
  );
}
