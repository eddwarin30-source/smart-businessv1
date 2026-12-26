import { ArrowRight, Send, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { sendChatMessage } from '../lib/api.ts';
import type { ChatDraftSuggestion, ChatMessagePayload } from '../../shared/types.ts';
import { PILLAR_LABELS } from '../../shared/types.ts';

interface ChatDrawerProps {
  open: boolean;
  initialPrompt?: string;
  onClose: () => void;
  onApplyDraft: (draft: ChatDraftSuggestion) => void;
  onGoToForm: () => void;
}

const WELCOME_MSG: ChatMessagePayload = {
  role: 'assistant',
  text: 'สวัสดีค่ะ ดิฉันคือผู้ช่วยต้อนรับ AI ของ WARINYA (วารินทร์ญา By อ.อิ๊ด) ยินดีช่วยแนะนำบริการทั้ง 5 เสาและสรุปความต้องการเพื่อร่างส่งฟอร์มให้นะคะ (ไม่ใช่ผู้ให้คำปรึกษาทางกฎหมาย ภาษี หรือบัญชีเฉพาะรายค่ะ) วันนี้อยากให้ดิฉันช่วยเรื่องใดดีคะ',
};

const QUICK_PROMPTS = [
  'ขายออนไลน์ ยอดโอนไม่ตรงยอดขาย ควรเริ่มบริการไหน',
  'สนใจจัดอบรม AI และบัญชีให้ทีมในบริษัท',
  'อยากร่างสัญญาจ้างพัฒนาเว็บไซต์',
  'ยังไม่แน่ใจ ต้องการปรึกษาธุรกิจ',
];

export function ChatDrawer({ open, initialPrompt, onClose, onApplyDraft, onGoToForm }: ChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessagePayload[]>([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ChatDraftSuggestion | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open && initialPrompt) {
      setInput(initialPrompt);
    }
  }, [open, initialPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, draft]);

  if (!open) return null;

  const send = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;
    setError(null);
    const nextHistory: ChatMessagePayload[] = [...messages, { role: 'user', text: clean }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    try {
      const res = await sendChatMessage(nextHistory);
      setMessages((prev) => [...prev, { role: 'assistant', text: res.reply }]);
      if (res.draft) {
        setDraft(res.draft);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถติดต่อ AI ได้ในขณะนี้');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(input);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="WARINYA AI Receptionist">
      <div className="fixed inset-0 bg-[#081E36]/45 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col border-l border-[#081E36]/15 shadow-2xl">
        {/* Header */}
        <div className="px-5 py-4 bg-[#081E36] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-white rounded-lg px-1.5 py-1 shrink-0">
              <img
                src="/assets/aistudio/____W_______________________b6e1e469.png"
                alt="WARINYA Logo"
                className="h-6 w-auto object-contain"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold truncate">WARINYA AI Receptionist</h2>
              <p className="text-xs text-white/70 truncate">ผู้ช่วยสาวดิจิทัล · ไม่บันทึก Lead อัตโนมัติ</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="ปิดหน้าต่างแชท"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Notice */}
        <div className="px-5 py-2.5 bg-[#F6F8FB] border-b border-[#081E36]/10 text-[11px] text-[#081E36]/70 shrink-0">
          กรุณาไม่ส่งเลขบัตรประชาชน ไฟล์คดี หรืองบการเงินจริง · หากต้องการส่งคำขอทันทีกด{' '}
          <button type="button" onClick={() => { onClose(); onGoToForm(); }} className="underline text-[#2475AD] cursor-pointer">
            เปิดฟอร์มโดยตรง
          </button>
        </div>

        {/* Transcript */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {messages.map((m, idx) => (
            <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#2475AD] text-white'
                    : 'bg-[#F6F8FB] border border-[#081E36]/10 text-[#081E36]'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}

          {messages.length === 1 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs text-[#081E36]/55">ตัวอย่างคำถามเริ่มต้น:</div>
              <div className="flex flex-col gap-1.5">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void send(q)}
                    className="text-left text-xs px-3 py-2 rounded-lg border border-[#081E36]/15 hover:border-[#2475AD] text-[#081E36]/80 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="text-xs text-[#081E36]/55">AI กำลังค้นจากฐานความรู้ที่อนุมัติแล้ว...</div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-3.5 py-2.5 text-xs leading-relaxed space-y-2">
              <div>{error}</div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToForm();
                }}
                className="underline font-semibold cursor-pointer"
              >
                ข้ามไปกรอกฟอร์มส่งคำขอโดยตรง
              </button>
            </div>
          )}

          {draft && (
            <div className="border border-[#E9BE77] bg-[#FFFBF2] rounded-xl p-4 space-y-2.5">
              <div className="text-xs font-semibold text-[#081E36]">
                ร่างคำขอพร้อมส่งต่อ ({PILLAR_LABELS[draft.selected_category]})
              </div>
              <p className="text-xs text-[#081E36]/80 leading-relaxed">{draft.summary_for_user}</p>
              <button
                type="button"
                onClick={() => {
                  onApplyDraft(draft);
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#081E36] hover:bg-[#102D4D] rounded-lg transition-colors cursor-pointer"
              >
                <span>นำข้อมูลไปร่างในฟอร์มเพื่อยืนยัน</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-[#081E36]/10 bg-white flex gap-2 shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            placeholder="พิมพ์คำถามของคุณ..."
            className="flex-1 px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg focus:border-[#2475AD] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 bg-[#081E36] text-white rounded-lg hover:bg-[#102D4D] disabled:opacity-50 transition-colors cursor-pointer"
            aria-label="ส่งข้อความ"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
