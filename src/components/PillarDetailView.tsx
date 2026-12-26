import { ArrowLeft, ArrowRight, MessageSquare } from 'lucide-react';
import type { PillarContent } from '../../shared/content.ts';
import type { PillarCode } from '../../shared/types.ts';

interface PillarDetailViewProps {
  pillar: PillarContent;
  onNavigate: (path: string) => void;
  onRequest: (code: PillarCode) => void;
  onOpenChat: (promptHint: string) => void;
}

export function PillarDetailView({ pillar, onNavigate, onRequest, onOpenChat }: PillarDetailViewProps) {
  return (
    <div>
      {/* Pillar Header */}
      <section className="bg-[#081E36] text-white brand-grid-bg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 space-y-5">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-sm text-white/70 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>กลับหน้าหลัก</span>
          </button>

          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#E9BE77]">
              <span className="font-[var(--font-mono)] tabular-nums">เสาหลัก {pillar.index}</span>
              <span aria-hidden="true">·</span>
              <span>{pillar.englishTitle}</span>
              <span aria-hidden="true">·</span>
              <span>กลุ่มเป้าหมาย: {pillar.targetAudience}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold leading-tight">{pillar.thaiTitle}</h1>
            <p className="text-base sm:text-lg text-white/80 leading-relaxed">{pillar.tagline}</p>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onRequest(pillar.code)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#081E36] bg-[#E9BE77] hover:bg-[#f0cc8f] rounded-lg transition-colors cursor-pointer"
            >
              <span>ขอรับบริการเสานี้</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenChat(`สนใจบริการด้าน${pillar.thaiTitle} อยากสอบถามขอบเขตเบื้องต้น`)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4 text-[#E9BE77]" />
              <span>ถาม AI เกี่ยวกับเสานี้</span>
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
        {/* Pain Points & Scope */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-xl font-bold text-[#081E36]">ปัญหาที่พบบ่อย</h2>
            <ul className="space-y-3">
              {pillar.painPoints.map((pt, i) => (
                <li key={i} className="bg-white border border-[#081E36]/10 rounded-lg p-4 text-sm text-[#081E36]/80 leading-relaxed">
                  {pt}
                </li>
              ))}
            </ul>
            <div className="pt-2 text-xs text-[#081E36]/60 leading-relaxed">
              รูปแบบค่าบริการ: {pillar.revenueModel}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-xl font-bold text-[#081E36]">ขอบเขตบริการย่อย</h2>
            <div className="divide-y divide-[#081E36]/10 bg-white border border-[#081E36]/10 rounded-xl">
              {pillar.scopes.map((scope, idx) => (
                <div key={scope.slug} className="p-5 space-y-1">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-[var(--font-mono)] text-xs font-semibold text-[#2475AD] tabular-nums">
                      {pillar.index}.{idx + 1}
                    </span>
                    <h3 className="text-base font-semibold text-[#081E36]">{scope.title}</h3>
                  </div>
                  <p className="text-sm text-[#081E36]/75 leading-relaxed pl-8">{scope.summary}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits, Steps, Deliverables */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-[#081E36]/10">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#081E36]">ประโยชน์ที่ได้รับ</h2>
            <ul className="space-y-2.5 text-sm text-[#081E36]/80 leading-relaxed">
              {pillar.benefits.map((b, i) => (
                <li key={i}>· {b}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#081E36]">ขั้นตอนการทำงาน</h2>
            <ol className="space-y-2.5 text-sm text-[#081E36]/80 leading-relaxed">
              {pillar.steps.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-[var(--font-mono)] text-xs font-semibold text-[#2475AD] pt-0.5 tabular-nums">{i + 1}.</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#081E36]">ผลส่งมอบเบื้องต้น</h2>
            <ul className="space-y-2.5 text-sm text-[#081E36]/80 leading-relaxed">
              {pillar.deliverables.map((d, i) => (
                <li key={i}>· {d}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* FAQ */}
        <section className="pt-6 border-t border-[#081E36]/10 space-y-5">
          <h2 className="text-xl font-bold text-[#081E36]">คำถามที่พบบ่อย</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {pillar.faqs.map((faq, i) => (
              <div key={i} className="bg-white border border-[#081E36]/10 rounded-xl p-5 space-y-2">
                <h3 className="text-sm font-semibold text-[#081E36]">{faq.q}</h3>
                <p className="text-sm text-[#081E36]/75 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
