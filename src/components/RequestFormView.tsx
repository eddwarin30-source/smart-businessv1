import { AlertCircle, CheckCircle2, MessageSquare } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { submitServiceRequest } from '../lib/api.ts';
import type { ContactType, PillarCode, RequestSource } from '../../shared/types.ts';
import { PILLAR_CODES, PILLAR_LABELS } from '../../shared/types.ts';

interface RequestFormViewProps {
  initialCategory?: PillarCode | 'UNSURE';
  initialDetail?: string;
  initialSource?: RequestSource;
  onNavigate: (path: string) => void;
  onOpenChat: () => void;
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `idem_${crypto.randomUUID()}`;
  }
  return `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function RequestFormView({
  initialCategory = 'UNSURE',
  initialDetail = '',
  initialSource = 'FORM',
  onNavigate,
  onOpenChat,
}: RequestFormViewProps) {
  const [name, setName] = useState('');
  const [contactType, setContactType] = useState<ContactType>('LINE');
  const [contactValue, setContactValue] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<PillarCode | 'UNSURE'>(initialCategory);
  const [detail, setDetail] = useState(initialDetail);
  const [source, setSource] = useState<RequestSource>(initialSource);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => makeIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    ref_code: string;
    duplicate: boolean;
    submitted_at: string;
    selected_category: string;
    source: string;
  } | null>(null);

  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    if (initialDetail) {
      setDetail(initialDetail);
      setSource(initialSource);
    }
  }, [initialDetail, initialSource]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('กรุณาระบุชื่อผู้ติดต่ออย่างน้อย 2 ตัวอักษร');
      return;
    }
    if (contactValue.trim().length < 4) {
      setError('กรุณาระบุข้อมูลติดต่อกลับให้ครบถ้วน');
      return;
    }
    if (contactType === 'EMAIL' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue.trim())) {
      setError('รูปแบบอีเมลไม่ถูกต้อง');
      return;
    }
    if (detail.trim().length < 10) {
      setError('กรุณาอธิบายความต้องการอย่างน้อย 10 ตัวอักษร');
      return;
    }
    if (!privacyAccepted) {
      setError('กรุณารับทราบประกาศความเป็นส่วนตัว (PDPA) ก่อนยืนยันส่งคำขอ');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitServiceRequest({
        name: name.trim(),
        contact_type: contactType,
        contact_value: contactValue.trim(),
        selected_category: selectedCategory,
        original_detail: detail.trim(),
        source,
        privacy_accepted: privacyAccepted,
        marketing_opt_in: marketingOptIn,
        idempotency_key: idempotencyKey,
      });
      setReceipt(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกคำขอได้ กรุณาลองใหม่');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setReceipt(null);
    setName('');
    setContactValue('');
    setDetail('');
    setSource('FORM');
    setPrivacyAccepted(false);
    setMarketingOptIn(false);
    setError(null);
    setIdempotencyKey(makeIdempotencyKey());
  };

  if (receipt) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-[#081E36]/12 rounded-xl p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-[#081E36]">บันทึกคำขอเรียบร้อยแล้ว</h1>
              <p className="text-sm text-[#081E36]/75">
                {receipt.duplicate
                  ? 'ระบบตรวจพบคำขอเดิมจากการส่งซ้ำ จึงแสดงเลขอ้างอิงเดิมเพื่อป้องกันข้อมูลซ้ำซ้อน'
                  : 'ระบบจัดเก็บคำขอลงฐานข้อมูลก่อนส่งต่อให้ AI ช่วยสรุปเบื้องต้น และเจ้าหน้าที่ผู้รับผิดชอบจะตรวจสอบก่อนติดต่อกลับ'}
              </p>
            </div>
          </div>

          <div className="bg-[#F6F8FB] border border-[#081E36]/10 rounded-lg p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#081E36]/65">เลขอ้างอิงคำขอ</span>
              <span className="font-[var(--font-mono)] text-base font-semibold text-[#081E36] tabular-nums">
                {receipt.ref_code}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#081E36]/65">หมวดที่เลือก</span>
              <span className="font-medium text-[#081E36]">
                {PILLAR_LABELS[receipt.selected_category as PillarCode | 'UNSURE'] ?? receipt.selected_category}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#081E36]/65">ช่องทางส่ง</span>
              <span className="font-[var(--font-mono)] text-xs text-[#081E36]">{receipt.source}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#081E36]/65">เวลาที่บันทึก</span>
              <span className="font-[var(--font-mono)] text-xs text-[#081E36] tabular-nums">
                {new Date(receipt.submitted_at).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })}
              </span>
            </div>
          </div>

          <div className="text-xs text-[#081E36]/65 leading-relaxed">
            หมายเหตุ: คุณสามารถเปิดหน้า <button type="button" onClick={() => onNavigate('/admin')} className="underline text-[#2475AD] cursor-pointer">หลังบ้าน (/admin)</button> เพื่อทดสอบการตรวจสอบผล AI และอนุมัติงานติดตามสำหรับรหัสอ้างอิงนี้ได้ทันที
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#081E36] hover:bg-[#102D4D] rounded-lg transition-colors cursor-pointer"
            >
              ส่งคำขอรายการใหม่
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="px-5 py-2.5 text-sm font-semibold text-[#081E36] border border-[#081E36]/20 hover:bg-[#F6F8FB] rounded-lg transition-colors cursor-pointer"
            >
              ไปที่หน้าตรวจคำขอ (/admin)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#2475AD]">Service Request Intake</div>
          <h1 className="text-3xl font-bold text-[#081E36]">แจ้งความต้องการรับบริการ</h1>
          <p className="text-sm text-[#081E36]/75">
            กรอกข้อมูลขั้นต่ำเพื่อรับรหัสอ้างอิง หากยังไม่แน่ใจหมวดบริการสามารถเลือก &ldquo;ยังไม่แน่ใจ&rdquo; หรือคุยกับ AI ช่วยสรุปก่อนได้
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenChat}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#081E36] bg-white border border-[#081E36]/20 hover:border-[#2475AD] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#2475AD]" />
          <span>ให้ AI ช่วยร่างฟอร์ม</span>
        </button>
      </div>

      {source === 'CHAT' && (
        <div className="bg-white border border-[#2475AD]/35 rounded-lg px-4 py-3 text-xs text-[#081E36]/80">
          ร่างข้อความนี้ถูกนำมาจากบทสนทนากับ AI Receptionist กรุณาตรวจสอบและแก้ไขรายละเอียดให้ถูกต้องก่อนกดยืนยันส่งคำขอ (ระบบยังไม่บันทึกจนกว่าคุณจะยืนยัน)
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-[#081E36]/12 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="bg-[#F6F8FB] border border-[#081E36]/10 rounded-lg px-4 py-3 text-xs text-[#081E36]/75 leading-relaxed">
          ข้อควรระวังด้านข้อมูล: ในระยะทดสอบนี้โปรดใช้ข้อมูลสมมติ และ<strong>ห้ามกรอกเลขบัตรประชาชน ไฟล์คดีความ รหัสผ่าน หรืองบการเงินจริง</strong>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="req-name" className="block text-sm font-medium text-[#081E36]">
              ชื่อผู้ติดต่อ <span className="text-red-700">*</span>
            </label>
            <input
              id="req-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น สมชาย ทดสอบ"
              className="w-full px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg focus:border-[#2475AD] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="req-category" className="block text-sm font-medium text-[#081E36]">
              หมวดบริการที่สนใจ
            </label>
            <select
              id="req-category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as PillarCode | 'UNSURE')}
              className="w-full px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg bg-white focus:border-[#2475AD] focus:outline-none"
            >
              <option value="UNSURE">ยังไม่แน่ใจ (ให้ผู้ดูแลช่วยคัดกรอง)</option>
              {PILLAR_CODES.map((code) => (
                <option key={code} value={code}>
                  {PILLAR_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="req-contact-type" className="block text-sm font-medium text-[#081E36]">
              ช่องทางติดต่อกลับ <span className="text-red-700">*</span>
            </label>
            <select
              id="req-contact-type"
              value={contactType}
              onChange={(e) => setContactType(e.target.value as ContactType)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg bg-white focus:border-[#2475AD] focus:outline-none"
            >
              <option value="LINE">LINE ID</option>
              <option value="EMAIL">อีเมล</option>
              <option value="PHONE">เบอร์โทรศัพท์</option>
            </select>
          </div>

          <div className="sm:col-span-2 space-y-1.5">
            <label htmlFor="req-contact-value" className="block text-sm font-medium text-[#081E36]">
              ข้อมูลติดต่อกลับ <span className="text-red-700">*</span>
            </label>
            <input
              id="req-contact-value"
              type={contactType === 'EMAIL' ? 'email' : 'text'}
              required
              value={contactValue}
              onChange={(e) => setContactValue(e.target.value)}
              placeholder={
                contactType === 'EMAIL'
                  ? 'name@example.invalid'
                  : contactType === 'PHONE'
                  ? '080-000-0000'
                  : '@line-demo'
              }
              className="w-full px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg focus:border-[#2475AD] focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="req-detail" className="block text-sm font-medium text-[#081E36]">
            รายละเอียดความต้องการโดยย่อ <span className="text-red-700">*</span>
          </label>
          <textarea
            id="req-detail"
            required
            rows={5}
            maxLength={2000}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="อธิบายปัญหาหรือสิ่งที่ต้องการ เช่น ขายออนไลน์ยอดโอนไม่ตรงยอดขาย ต้องการวางระบบกระทบยอดและบัญชีรายเดือน"
            className="w-full px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg focus:border-[#2475AD] focus:outline-none resize-y"
          />
          <div className="text-right text-xs text-[#081E36]/50 font-[var(--font-mono)] tabular-nums">
            {detail.length}/2000
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#081E36]/10">
          <label className="flex items-start gap-2.5 text-sm text-[#081E36]/85 cursor-pointer">
            <input
              type="checkbox"
              checked={privacyAccepted}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
              className="mt-1 rounded border-[#081E36]/30 accent-[#081E36]"
            />
            <span>
              ข้าพเจ้ารับทราบ{' '}
              <button
                type="button"
                onClick={() => onNavigate('/privacy')}
                className="text-[#2475AD] underline cursor-pointer"
              >
                ประกาศความเป็นส่วนตัว (PDPA)
              </button>{' '}
              และเข้าใจว่าข้อมูลจะถูกนำไปคัดกรองโดย AI ภายใต้การตรวจสอบของมนุษย์ <span className="text-red-700">*</span>
            </span>
          </label>

          <label className="flex items-start gap-2.5 text-xs text-[#081E36]/70 cursor-pointer">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
              className="mt-0.5 rounded border-[#081E36]/30 accent-[#081E36]"
            />
            <span>ยินยอมรับข่าวสารและหลักสูตรใหม่ (ไม่บังคับ สามารถถอนความยินยอมภายหลังได้)</span>
          </label>
        </div>

        {error && (
          <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <span className="text-xs text-[#081E36]/55">
            ระบบป้องกันการกดส่งซ้ำอัตโนมัติ (Idempotency Key)
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 text-sm font-semibold text-white bg-[#081E36] hover:bg-[#102D4D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'กำลังบันทึกคำขอ...' : 'ยืนยันส่งคำขอ'}
          </button>
        </div>
      </form>
    </div>
  );
}
