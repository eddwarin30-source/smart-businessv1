import { Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchBenchmarkCases, runBenchmarkCase } from '../lib/api.ts';
import type { BenchmarkCase, BenchmarkResult } from '../../shared/types.ts';
import { PILLAR_LABELS } from '../../shared/types.ts';

interface AdminBenchmarkTabProps {
  token: string;
}

export function AdminBenchmarkTab({ token }: AdminBenchmarkTabProps) {
  const [cases, setCases] = useState<BenchmarkCase[]>([]);
  const [results, setResults] = useState<Record<string, BenchmarkResult>>({});
  const [running, setRunning] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchBenchmarkCases(token)
      .then((res) => setCases(res.cases))
      .catch((err) => setError(err instanceof Error ? err.message : 'โหลดชุดทดสอบไม่สำเร็จ'));
  }, [token]);

  const runSingle = async (id: string) => {
    setActiveId(id);
    setError(null);
    try {
      const { result } = await runBenchmarkCase(token, id);
      setResults((prev) => ({ ...prev, [id]: result }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'เรียกใช้ AI ไม่สำเร็จ';
      const target = cases.find((c) => c.id === id);
      if (target) {
        setResults((prev) => ({
          ...prev,
          [id]: {
            id,
            text: target.text,
            expected: target.expected,
            predicted: 'ERROR',
            passed: false,
            summary: '',
            missing_questions: [],
            error: msg,
          },
        }));
      }
      setError(msg);
    } finally {
      setActiveId(null);
    }
  };

  const runAll = async () => {
    setRunning(true);
    setError(null);
    for (const c of cases) {
      await runSingle(c.id);
    }
    setRunning(false);
  };

  const completed = Object.values(results);
  const passedCount = completed.filter((r) => r.passed).length;
  const pct = completed.length > 0 ? Math.round((passedCount / completed.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#081E36]">ทดสอบความแม่นยำ AI 20 กรณี (T01–T20)</h2>
          <p className="text-sm text-[#081E36]/70">
            อ้างอิงชุดพัฒนาในพิมพ์เขียวหน้า 20 · เกณฑ์ AC-03 ขั้นต่ำ ≥ 18/20 (90%) ก่อนปรับใช้จริงควรจัดทำชุด Holdout ใหม่แยกต่างหาก
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={running || cases.length === 0}
            onClick={() => void runAll()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#081E36] hover:bg-[#102D4D] disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 text-[#E9BE77]" />
            <span>{running ? `กำลังทดสอบ ${activeId ?? ''}...` : 'รันทดสอบทั้ง 20 กรณี'}</span>
          </button>
          <button
            type="button"
            disabled={running}
            onClick={() => { setResults({}); setError(null); }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#081E36] bg-white border border-[#081E36]/20 hover:bg-[#F6F8FB] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>ล้างผล</span>
          </button>
        </div>
      </div>

      {/* Summary Bar */}
      <div className="bg-white border border-[#081E36]/10 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <div className="text-xs text-[#081E36]/60">ทดสอบแล้ว</div>
          <div className="font-[var(--font-mono)] text-2xl font-bold text-[#081E36] tabular-nums">
            {completed.length} / {cases.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[#081E36]/60">จำแนกหมวดหลักถูกต้อง</div>
          <div className="font-[var(--font-mono)] text-2xl font-bold text-[#2475AD] tabular-nums">
            {passedCount} ({pct}%)
          </div>
        </div>
        <div>
          <div className="text-xs text-[#081E36]/60">เกณฑ์ AC-03 (≥ 18/20)</div>
          <div className="text-sm font-semibold pt-1.5 text-[#081E36]">
            {completed.length < 20
              ? 'ยังทดสอบไม่ครบ 20 กรณี'
              : passedCount >= 18
              ? 'ผ่านเกณฑ์ขั้นต่ำ'
              : 'ต่ำกว่าเกณฑ์ — ควรปรับปรุง Prompt/KB'}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-xs">
          {error}
        </div>
      )}

      {/* Results Table */}
      <div className="bg-white border border-[#081E36]/10 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[760px]">
          <thead className="bg-[#F6F8FB] border-b border-[#081E36]/10 text-xs text-[#081E36]/65">
            <tr>
              <th className="py-3 px-4 font-semibold">รหัส</th>
              <th className="py-3 px-4 font-semibold">ข้อความคำขอ (จำลอง)</th>
              <th className="py-3 px-4 font-semibold">คาดหวัง</th>
              <th className="py-3 px-4 font-semibold">ผล AI</th>
              <th className="py-3 px-4 font-semibold">สถานะ</th>
              <th className="py-3 px-4 font-semibold text-right">ทดสอบ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#081E36]/8">
            {cases.map((c) => {
              const res = results[c.id];
              return (
                <tr key={c.id} className="hover:bg-[#F6F8FB]/70">
                  <td className="py-3 px-4 font-[var(--font-mono)] text-xs font-semibold text-[#081E36] tabular-nums whitespace-nowrap">
                    {c.id}
                  </td>
                  <td className="py-3 px-4 text-[#081E36]/85">
                    <div>{c.text}</div>
                    {res?.summary && (
                      <div className="text-xs text-[#081E36]/55 mt-1">สรุป: {res.summary}</div>
                    )}
                    {res?.error && (
                      <div className="text-xs text-red-700 mt-1">{res.error}</div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-[var(--font-mono)] text-xs text-[#081E36]/75 whitespace-nowrap">
                    {c.expected}
                  </td>
                  <td className="py-3 px-4 font-[var(--font-mono)] text-xs whitespace-nowrap">
                    {res ? (res.predicted === 'ERROR' ? 'ERROR' : PILLAR_LABELS[res.predicted].split(' ')[0] + ` (${res.predicted})`) : '—'}
                  </td>
                  <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                    {!res ? (
                      <span className="text-[#081E36]/45">รอทดสอบ</span>
                    ) : res.passed ? (
                      <span className="text-emerald-700">ผ่าน</span>
                    ) : (
                      <span className="text-red-700">ไม่ผ่าน</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      disabled={running || activeId === c.id}
                      onClick={() => void runSingle(c.id)}
                      className="text-xs font-semibold text-[#2475AD] hover:text-[#081E36] disabled:opacity-40 cursor-pointer"
                    >
                      {activeId === c.id ? 'กำลังรัน...' : 'รันเดี่ยว'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
