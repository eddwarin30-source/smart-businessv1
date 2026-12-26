interface FooterProps {
  onNavigate: (path: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#081E36] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/10">
          <div className="md:col-span-5 space-y-3">
            <div className="inline-flex items-center gap-3">
              <div className="bg-white rounded-lg px-2 py-1 shrink-0">
                <img
                  src="/assets/aistudio/____W_______________________b6e1e469.png"
                  alt="WARINYA Logo"
                  className="h-7 w-auto object-contain"
                />
              </div>
              <div className="font-[var(--font-display)] text-xl font-bold tracking-tight text-white">
                WARINYA
              </div>
            </div>
            <p className="text-sm text-white/75 leading-relaxed max-w-md">
              วารินทร์ญา By อ.อิ๊ด — Business Advisory &amp; Knowledge Center ดำเนินธุรกิจในนามบุคคลธรรมดาโดย วารินทร์ วุฒิจักร (อ.อิ๊ด)
            </p>
            <p className="text-xs text-[#E9BE77]/90 leading-relaxed max-w-md">
              หมายเหตุ: หน้าเว็บนี้เป็นฉบับทดสอบ MVP ใช้ข้อมูลจำลองและโครงสร้างเนื้อหาเพื่อตรวจรับระบบเท่านั้น ไม่มีราคา วันอบรม หรือรีวิวที่ยังไม่ยืนยัน
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5 text-sm">
            <div className="text-xs font-semibold text-white/60 mb-3">เสาหลักธุรกิจ</div>
            <div className="flex flex-col items-start gap-2 text-white/80">
              <button type="button" onClick={() => onNavigate('/accounting')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">01. บัญชีและระบบบัญชี</button>
              <button type="button" onClick={() => onNavigate('/tax')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">02. วางแผนและที่ปรึกษาภาษี</button>
              <button type="button" onClick={() => onNavigate('/legal')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">03. กฎหมายและสัญญาธุรกิจ</button>
              <button type="button" onClick={() => onNavigate('/academy')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">04. WARINYA Academy</button>
              <button type="button" onClick={() => onNavigate('/digital')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">05. เว็บไซต์ AI และดิจิทัล</button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm">
            <div className="text-xs font-semibold text-white/60 mb-3">ข้อมูลและการกำกับดูแล</div>
            <div className="flex flex-col items-start gap-2 text-white/80">
              <button type="button" onClick={() => onNavigate('/about')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">เกี่ยวกับเจ้าของโครงการ</button>
              <button type="button" onClick={() => onNavigate('/knowledge')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">คลังความรู้ที่ผ่านการตรวจ</button>
              <button type="button" onClick={() => onNavigate('/request')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">ส่งคำขอรับบริการ</button>
              <button type="button" onClick={() => onNavigate('/privacy')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">ประกาศความเป็นส่วนตัว (PDPA)</button>
              <button type="button" onClick={() => onNavigate('/terms')} className="hover:text-[#E9BE77] transition-colors cursor-pointer">เงื่อนไขและข้อจำกัด AI</button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/60">
          <span>© 2026 WARINYA (วารินทร์ญา By อ.อิ๊ด) · สงวนลิขสิทธิ์</span>
          <span>AI ช่วยแนะนำและสรุปเบื้องต้น · มนุษย์เป็นผู้ตรวจและรับผิดชอบงานวิชาชีพ</span>
        </div>
      </div>
    </footer>
  );
}
