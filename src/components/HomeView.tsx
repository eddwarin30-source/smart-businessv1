import { ArrowRight, MessageSquare } from 'lucide-react';
import { PILLARS } from '../../shared/content.ts';
import type { KnowledgeItemRecord, PillarCode } from '../../shared/types.ts';
import { PILLAR_LABELS } from '../../shared/types.ts';

interface HomeViewProps {
  knowledge: KnowledgeItemRecord[];
  onNavigate: (path: string) => void;
  onSelectRequestPillar: (code: PillarCode | 'UNSURE') => void;
  onOpenChat: () => void;
}

export function HomeView({ knowledge, onNavigate, onSelectRequestPillar, onOpenChat }: HomeViewProps) {
  const featuredKb = knowledge.slice(0, 6);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-[#081E36] text-white brand-grid-bg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div className="text-sm font-medium text-[#E9BE77] tracking-wide">
                วารินทร์ญา By อ.อิ๊ด · One Platform, Five Business Pillars
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold leading-[1.18] tracking-tight text-white max-w-2xl">
                คิดจะทำธุรกิจ ต้องวางระบบให้ครบทุกมิติ
              </h1>

              <p className="text-base sm:text-lg text-white/80 leading-relaxed max-w-xl">
                เชื่อมปัญญา สร้างโอกาส สู่ความมั่งคั่ง — รวมศูนย์บริการบัญชี ภาษี กฎหมาย การเรียนรู้ และโซลูชันดิจิทัลไว้ในแพลตฟอร์มเดียว พร้อม AI ช่วยคัดกรองคำขอภายใต้การกำกับของมนุษย์
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onSelectRequestPillar('UNSURE')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#081E36] bg-[#E9BE77] hover:bg-[#f0cc8f] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>แจ้งความต้องการรับบริการ</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-[#E9BE77]" />
                  <span>คุยกับ AI ช่วยเลือกบริการ</span>
                </button>
              </div>
            </div>

            {/* Right architectural brand monogram & 5-pillar overview panel */}
            <div className="lg:col-span-5 flex flex-col justify-between bg-[#102D4D]/90 border border-white/15 rounded-xl p-7 lg:p-8">
              <div className="flex items-start justify-between gap-4 pb-6 border-b border-white/10">
                <div>
                  <div className="text-xs text-white/60 mb-1">Business Advisory &amp; Knowledge Center</div>
                  <div className="text-lg font-semibold text-white">5 เสาหลักในฐานข้อมูลเดียว</div>
                </div>
                <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-sm shrink-0 flex items-center justify-center">
                  <img
                    src="/assets/aistudio/____W_______________________b6e1e469.png"
                    alt="WARINYA Logo"
                    className="h-9 w-auto object-contain"
                  />
                </div>
              </div>

              <div className="divide-y divide-white/10 my-2">
                {PILLARS.map((p) => (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => onNavigate(`/${p.slug}`)}
                    className="w-full py-3 flex items-center justify-between gap-4 text-left hover:bg-white/5 px-2 -mx-2 rounded transition-colors cursor-pointer"
                  >
                    <div className="flex items-baseline gap-3 min-w-0">
                      <span className="font-[var(--font-mono)] text-xs text-[#E9BE77] tabular-nums shrink-0">{p.index}</span>
                      <span className="text-sm font-medium text-white truncate">{p.thaiTitle}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-white/50 shrink-0" />
                  </button>
                ))}
              </div>

              <div className="pt-4 border-t border-white/10 text-xs text-white/65 leading-relaxed">
                ดำเนินธุรกิจในนามบุคคลธรรมดาโดย วารินทร์ วุฒิจักร (อ.อิ๊ด) · ข้อมูลหน้านี้เป็นชุดทดสอบ MVP
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Customer Journey Strip */}
      <section className="bg-white border-b border-[#081E36]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'เลือกบริการหรือคุยกับ AI', desc: 'สำรวจ 5 เสาบริการ หรือสนทนากับ AI Receptionist เพื่อช่วยสรุปความต้องการ' },
              { step: '02', title: 'ตรวจร่างและยืนยันส่ง', desc: 'ตรวจสอบข้อมูลด้วยตนเอง พร้อมรับทราบประกาศความเป็นส่วนตัว (PDPA) ก่อนบันทึก' },
              { step: '03', title: 'รับรหัสอ้างอิงจริง', desc: 'ระบบบันทึกคำขอลงฐานข้อมูลก่อนส่งต่อ AI และออกเลข WR-YYYY-xxxxx ป้องกันส่งซ้ำ' },
              { step: '04', title: 'ผู้เชี่ยวชาญตรวจสอบและติดต่อ', desc: 'AI ช่วยสรุปและร่างงานภายใน แต่คนเป็นผู้ตรวจ อนุมัติ และติดต่อกลับเสมอ' },
            ].map((item) => (
              <div key={item.step} className="space-y-2">
                <div className="font-[var(--font-mono)] text-xs font-semibold text-[#2475AD] tabular-nums">
                  ขั้นตอน {item.step}
                </div>
                <h2 className="text-base font-semibold text-[#081E36]">{item.title}</h2>
                <p className="text-sm text-[#081E36]/70 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 Business Pillars Asymmetric Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#2475AD]">บริการหลักทั้งหมด</div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#081E36]">
              5 เสาหลักเพื่อการวางระบบธุรกิจ
            </h2>
          </div>
          <p className="text-sm text-[#081E36]/70 max-w-md">
            คลิกดูรายละเอียดขอบเขตงาน ขั้นตอน และผลส่งมอบของแต่ละเสา หรือส่งคำขอโดยเลือก &ldquo;ยังไม่แน่ใจ&rdquo; เพื่อให้ทีมงานช่วยคัดกรอง
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
          {PILLARS.map((pillar, idx) => {
            const colSpan = idx < 2 ? 'md:col-span-3' : 'md:col-span-2';
            return (
              <article
                key={pillar.code}
                className={`${colSpan} bg-white border border-[#081E36]/10 rounded-xl p-6 lg:p-7 flex flex-col justify-between hover:border-[#2475AD]/50 transition-colors`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#081E36]/60">
                    <span className="font-[var(--font-mono)] font-semibold text-[#2475AD] tabular-nums">{pillar.index}.</span>
                    <span>{pillar.targetAudience}</span>
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-[#081E36]">{pillar.thaiTitle}</h3>
                    <div className="text-xs font-medium text-[#081E36]/55 mt-0.5">{pillar.englishTitle}</div>
                  </div>
                  <p className="text-sm text-[#081E36]/75 leading-relaxed">
                    {pillar.tagline}
                  </p>
                  <div className="pt-2 space-y-1.5 text-sm text-[#081E36]/70 border-t border-[#081E36]/8">
                    {pillar.scopes.slice(0, 3).map((s) => (
                      <div key={s.slug} className="truncate">· {s.title}</div>
                    ))}
                  </div>
                </div>

                <div className="pt-6 mt-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/${pillar.slug}`)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2475AD] hover:text-[#081E36] transition-colors cursor-pointer"
                  >
                    <span>ดูรายละเอียดบริการ</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectRequestPillar(pillar.code)}
                    className="text-xs font-medium text-[#081E36]/65 hover:text-[#081E36] underline underline-offset-4 cursor-pointer"
                  >
                    ส่งคำขอ
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Human-in-the-Loop Governance Section */}
      <section className="bg-white border-y border-[#081E36]/10 subtle-paper-grid">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-semibold text-[#B88735]">หลักการกำกับดูแล AI และข้อมูล</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#081E36] leading-snug">
                AI ช่วยจัดระเบียบ แต่มนุษย์เป็นผู้ตัดสินใจเสมอ
              </h2>
              <p className="text-sm text-[#081E36]/75 leading-relaxed">
                ทุกคำขอที่ส่งเข้ามาจะถูกแยกเก็บข้อมูลต้นฉบับออกจากผลวิเคราะห์ของ AI เพื่อให้ผู้เชี่ยวชาญตรวจสอบ แก้ไข หรือปฏิเสธได้พร้อมบันทึกเหตุผล
              </p>
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="border border-[#081E36]/10 bg-white rounded-xl p-5 space-y-1.5">
                <h3 className="text-sm font-semibold text-[#081E36]">ไม่ให้คำปรึกษาวิชาชีพแทนคน</h3>
                <p className="text-sm text-[#081E36]/70 leading-relaxed">
                  AI Receptionist ตอบเฉพาะฐานความรู้ที่อนุมัติแล้ว ไม่แต่งราคา วันอบรม หรือคำวินิจฉัยกฎหมาย/ภาษีเฉพาะราย
                </p>
              </div>
              <div className="border border-[#081E36]/10 bg-white rounded-xl p-5 space-y-1.5">
                <h3 className="text-sm font-semibold text-[#081E36]">ไม่ส่งต่อหรือออกเอกสารอัตโนมัติ</h3>
                <p className="text-sm text-[#081E36]/70 leading-relaxed">
                  ระบบไม่นัดหมาย ออกใบเสนอราคา หรือติดต่อลูกค้าโดยพลการ การอนุมัติและงานติดตามต้องผ่านผู้มีสิทธิ์เท่านั้น
                </p>
              </div>
              <div className="border border-[#081E36]/10 bg-white rounded-xl p-5 space-y-1.5">
                <h3 className="text-sm font-semibold text-[#081E36]">เก็บข้อมูลเท่าที่จำเป็น (PDPA)</h3>
                <p className="text-sm text-[#081E36]/70 leading-relaxed">
                  ระยะนี้รับเฉพาะชื่อ ช่องทางติดต่อ หมวดที่สนใจ และรายละเอียดโดยย่อ ห้ามส่งเลขบัตรประชาชน ไฟล์คดี หรืองบจริง
                </p>
              </div>
              <div className="border border-[#081E36]/10 bg-white rounded-xl p-5 space-y-1.5">
                <h3 className="text-sm font-semibold text-[#081E36]">API Key ปลอดภัยฝั่ง Server</h3>
                <p className="text-sm text-[#081E36]/70 leading-relaxed">
                  การเรียกใช้โมเดล Gemini ทำงานผ่าน Express Server เท่านั้น และมีกลไก fallback เมื่อ AI ขัดข้องโดยคำขอไม่สูญหาย
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Published Knowledge Base Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#2475AD]">คลังความรู้ที่ผ่านการทบทวน</div>
            <h2 className="text-2xl font-bold text-[#081E36]">ข้อมูลบริการและคำถามที่พบบ่อย</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/knowledge')}
            className="text-sm font-semibold text-[#2475AD] hover:text-[#081E36] whitespace-nowrap shrink-0 cursor-pointer"
          >
            ดูทั้งหมด
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {featuredKb.map((item) => (
            <div key={item.id} className="bg-white border border-[#081E36]/10 rounded-xl p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-[#081E36]/60">
                <span className="font-medium text-[#2475AD]">{PILLAR_LABELS[item.category]}</span>
                <span aria-hidden="true">·</span>
                <span className="font-[var(--font-mono)] tabular-nums">ฉบับ {item.version}</span>
                <span aria-hidden="true">·</span>
                <span>ผู้ตรวจ: {item.reviewed_by}</span>
              </div>
              <h3 className="text-base font-semibold text-[#081E36]">{item.title}</h3>
              <p className="text-sm text-[#081E36]/75 leading-relaxed">{item.approved_content}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
