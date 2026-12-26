import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  fetchAdminAudit,
  fetchAdminCustomers,
  fetchAdminDashboard,
  fetchAdminKnowledge,
  fetchAdminRequests,
  fetchAdminTasks,
  logoutAdmin,
  saveAdminKnowledge,
  submitHumanReview,
  triggerAIAnalyze,
  updateAdminTaskStatus,
  updateRequestStatus,
} from '../lib/api.ts';
import type { CustomerSummaryRow } from '../lib/api.ts';
import type {
  AdminUserInfo,
  AIAnalysisOutput,
  AuditLogRecord,
  ClassifiedCategory,
  ContentState,
  CustomerState,
  DashboardSummary,
  FollowUpTaskRecord,
  KnowledgeItemRecord,
  PillarCode,
  ServiceRequestEnriched,
  TaskStatus,
} from '../../shared/types.ts';
import {
  AI_STATE_LABELS,
  CLASSIFIED_ALLOWLIST,
  CUSTOMER_STATE_LABELS,
  PILLAR_CODES,
  PILLAR_LABELS,
} from '../../shared/types.ts';
import { AdminAuthGate } from './AdminAuthGate.tsx';
import { AdminBenchmarkTab } from './AdminBenchmarkTab.tsx';

type AdminTab = 'dashboard' | 'requests' | 'review' | 'tasks' | 'customers' | 'knowledge' | 'benchmark' | 'audit';

export function AdminConsole() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUserInfo | null>(null);
  const [tab, setTab] = useState<AdminTab>('dashboard');

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [requests, setRequests] = useState<ServiceRequestEnriched[]>([]);
  const [tasks, setTasks] = useState<FollowUpTaskRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerSummaryRow[]>([]);
  const [kbItems, setKbItems] = useState<KnowledgeItemRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);

  const [q, setQ] = useState('');
  const [pillarFilter, setPillarFilter] = useState('ALL');
  const [aiStateFilter, setAiStateFilter] = useState('ALL');

  const [selectedReqId, setSelectedReqId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Review editor state
  const [revPrimary, setRevPrimary] = useState<ClassifiedCategory>('UNKNOWN');
  const [revSummary, setRevSummary] = useState('');
  const [revMissing, setRevMissing] = useState('');
  const [revTasks, setRevTasks] = useState('');
  const [revReason, setRevReason] = useState('');
  const [statusNext, setStatusNext] = useState<CustomerState>('REVIEWING');
  const [assignNext, setAssignNext] = useState('');

  // KB editor state
  const [kbId, setKbId] = useState<string | undefined>(undefined);
  const [kbCategory, setKbCategory] = useState<PillarCode | 'GENERAL'>('GENERAL');
  const [kbTitle, setKbTitle] = useState('');
  const [kbContent, setKbContent] = useState('');
  const [kbVersion, setKbVersion] = useState('1.0');
  const [kbStatus, setKbStatus] = useState<ContentState>('DRAFT');

  const flash = (type: 'ok' | 'err', text: string) => setNotice({ type, text });

  const loadAll = useCallback(async (activeToken: string, activeUser: AdminUserInfo) => {
    try {
      const [dashRes, reqRes, taskRes, custRes, kbRes] = await Promise.all([
        fetchAdminDashboard(activeToken),
        fetchAdminRequests(activeToken, { q, pillar: pillarFilter, ai_state: aiStateFilter }),
        fetchAdminTasks(activeToken),
        fetchAdminCustomers(activeToken),
        fetchAdminKnowledge(activeToken),
      ]);
      setSummary(dashRes.summary);
      setRequests(reqRes.items);
      setTasks(taskRes.items);
      setCustomers(custRes.items);
      setKbItems(kbRes.items);
      if (activeUser.role === 'OWNER') {
        const aud = await fetchAdminAudit(activeToken);
        setAuditLogs(aud.items);
      } else {
        setAuditLogs([]);
      }
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'โหลดข้อมูลหลังบ้านไม่สำเร็จ');
    }
  }, [q, pillarFilter, aiStateFilter]);

  useEffect(() => {
    if (token && user) {
      void loadAll(token, user);
    }
  }, [token, user, loadAll]);

  const selectedReq = requests.find((r) => r.id === selectedReqId) ?? requests[0] ?? null;

  useEffect(() => {
    if (!selectedReq) return;
    const base =
      selectedReq.latest_review?.edited_result_json ??
      selectedReq.latest_ai_run?.output_json ?? {
        primary_category: selectedReq.selected_category === 'UNSURE' ? 'UNKNOWN' : selectedReq.selected_category,
        secondary_categories: [],
        summary: '',
        missing_questions: [],
        proposed_tasks: [],
        needs_clarification: true,
        human_review_required: true as const,
      };
    setRevPrimary(base.primary_category);
    setRevSummary(base.summary);
    setRevMissing(base.missing_questions.join('\n'));
    setRevTasks(base.proposed_tasks.join('\n'));
    setRevReason('');
    setStatusNext(selectedReq.customer_state);
    setAssignNext(selectedReq.assigned_to ?? '');
  }, [selectedReq?.id, selectedReq?.revision]);

  if (!token || !user) {
    return (
      <AdminAuthGate
        onAuthenticated={(newToken, newUser) => {
          setToken(newToken);
          setUser(newUser);
        }}
      />
    );
  }

  const handleLogout = async () => {
    await logoutAdmin(token).catch(() => undefined);
    setToken(null);
    setUser(null);
  };

  const handleAnalyze = async (reqId: string) => {
    setBusy(true);
    setNotice(null);
    try {
      await triggerAIAnalyze(token, reqId);
      flash('ok', 'AI วิเคราะห์เสร็จสิ้นและบันทึกผลรอบใหม่ใน ai_runs แล้ว (รอคนตรวจสอบ)');
      await loadAll(token, user);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'AI วิเคราะห์ไม่สำเร็จ คำขอยังอยู่ครบ');
      await loadAll(token, user);
    } finally {
      setBusy(false);
    }
  };

  const handleReview = async (decision: 'APPROVED' | 'EDITED' | 'REJECTED') => {
    if (!selectedReq) return;
    if (revReason.trim().length < 3) {
      flash('err', 'กรุณาระบุเหตุผลการตรวจสอบอย่างน้อย 3 ตัวอักษร');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const edited: AIAnalysisOutput = {
        primary_category: revPrimary,
        secondary_categories: selectedReq.latest_ai_run?.output_json?.secondary_categories ?? [],
        summary: revSummary.trim() || 'สรุปโดยผู้ตรวจสอบ',
        missing_questions: revMissing.split('\n').map((s) => s.trim()).filter(Boolean),
        proposed_tasks: revTasks.split('\n').map((s) => s.trim()).filter(Boolean),
        needs_clarification: revPrimary === 'UNKNOWN',
        human_review_required: true,
      };
      await submitHumanReview(token, selectedReq.id, {
        expected_revision: selectedReq.revision,
        decision,
        edited_result_json: edited,
        reason: revReason.trim(),
      });
      flash('ok', decision === 'REJECTED' ? 'บันทึกการปฏิเสธผล AI เรียบร้อยแล้ว' : 'อนุมัติผลคัดกรองและสร้างงานติดตามเรียบร้อยแล้ว');
      await loadAll(token, user);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'บันทึกการตรวจไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const handleStatusSave = async () => {
    if (!selectedReq) return;
    setBusy(true);
    setNotice(null);
    try {
      await updateRequestStatus(token, selectedReq.id, {
        customer_state: statusNext,
        assigned_to: assignNext,
        reason: 'ปรับปรุงสถานะและผู้รับผิดชอบจากหน้าหลังบ้าน',
      });
      flash('ok', `อัปเดตสถานะเป็น "${CUSTOMER_STATE_LABELS[statusNext]}" แล้ว`);
      await loadAll(token, user);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'อัปเดตสถานะไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const handleTaskStatus = async (taskId: string, next: TaskStatus) => {
    setBusy(true);
    try {
      await updateAdminTaskStatus(token, taskId, next);
      await loadAll(token, user);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'อัปเดตงานไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveKb = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await saveAdminKnowledge(token, {
        id: kbId,
        category: kbCategory,
        title: kbTitle,
        approved_content: kbContent,
        version: kbVersion,
        status: kbStatus,
      });
      flash('ok', kbStatus === 'PUBLISHED' ? 'เผยแพร่บทความแล้ว — AI Receptionist สามารถใช้อ้างอิงได้ทันที' : 'บันทึกฉบับร่างแล้ว (AI จะไม่ใช้ฉบับ DRAFT)');
      setKbId(undefined);
      setKbTitle('');
      setKbContent('');
      setKbVersion('1.0');
      setKbStatus('DRAFT');
      await loadAll(token, user);
    } catch (err) {
      flash('err', err instanceof Error ? err.message : 'บันทึกฐานความรู้ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; ownerOnly?: boolean }[] = [
    { id: 'dashboard', label: 'ภาพรวม', icon: LayoutDashboard },
    { id: 'requests', label: 'คำขอทั้งหมด', icon: ClipboardList },
    { id: 'review', label: 'ตรวจผล AI', icon: Sparkles },
    { id: 'tasks', label: 'งานติดตาม', icon: CheckCircle2 },
    { id: 'customers', label: 'ลูกค้า (CRM)', icon: Users },
    { id: 'knowledge', label: 'ฐานความรู้ / KB', icon: BookOpen },
    { id: 'benchmark', label: 'ทดสอบ T01–T20', icon: FlaskConical },
    { id: 'audit', label: 'Audit Log', icon: ShieldCheck, ownerOnly: true },
  ];

  const maxPillarCount = summary ? Math.max(1, ...Object.values(summary.by_pillar)) : 1;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 xl:col-span-2 bg-white border border-[#081E36]/10 rounded-xl p-4 space-y-4">
          <div className="pb-3 border-b border-[#081E36]/10 space-y-1">
            <div className="text-xs font-semibold text-[#2475AD]">ผู้ปฏิบัติงาน</div>
            <div className="text-sm font-bold text-[#081E36] truncate">{user.name}</div>
            <div className="font-[var(--font-mono)] text-xs text-[#081E36]/60">{user.role}</div>
          </div>

          <nav className="space-y-1">
            {navItems
              .filter((item) => !item.ownerOnly || user.role === 'OWNER')
              .map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active ? 'bg-[#081E36] text-white' : 'text-[#081E36]/75 hover:bg-[#F6F8FB]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E9BE77]' : 'text-[#081E36]/55'}`} aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
          </nav>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer border-t border-[#081E36]/10 pt-3"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>ออกจากระบบ</span>
          </button>
        </aside>

        {/* Main Viewport */}
        <div className="lg:col-span-9 xl:col-span-10 space-y-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#081E36]/60">
              Admin Console / <span className="text-[#081E36] font-medium">{navItems.find((n) => n.id === tab)?.label}</span> · ข้อมูลจำลองทดสอบ MVP
            </div>
            <button
              type="button"
              onClick={() => void loadAll(token, user)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#081E36] bg-white border border-[#081E36]/15 hover:border-[#2475AD] rounded-lg cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>รีเฟรชข้อมูล</span>
            </button>
          </div>

          {notice && (
            <div
              className={`flex items-start gap-2 rounded-lg px-4 py-3 text-sm border ${
                notice.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {notice.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {/* TAB: DASHBOARD */}
          {tab === 'dashboard' && summary && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'คำขอทั้งหมด', val: summary.total_requests },
                  { label: 'รอตรวจผล AI', val: summary.needs_review },
                  { label: 'รอ AI / ล้มเหลว', val: summary.pending_ai + summary.failed_ai },
                  { label: 'งานเกินกำหนด', val: summary.overdue_tasks },
                ].map((k) => (
                  <div key={k.label} className="bg-white border border-[#081E36]/10 rounded-xl p-5">
                    <div className="text-xs text-[#081E36]/60">{k.label}</div>
                    <div className="font-[var(--font-mono)] text-3xl font-bold text-[#081E36] tabular-nums mt-1">
                      {k.val}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-6 bg-white border border-[#081E36]/10 rounded-xl p-6 space-y-4">
                  <h2 className="text-base font-bold text-[#081E36]">จำนวนคำขอแยกตามหมวด (คำนวณจากฐานข้อมูลจริง)</h2>
                  <div className="space-y-3">
                    {(['ACCOUNTING', 'TAX', 'LEGAL', 'ACADEMY', 'DIGITAL', 'UNKNOWN', 'UNSURE'] as const).map((code) => {
                      const count = summary.by_pillar[code] ?? 0;
                      const widthPct = Math.round((count / maxPillarCount) * 100);
                      return (
                        <div key={code} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-[#081E36]/80">{PILLAR_LABELS[code]}</span>
                            <span className="font-[var(--font-mono)] font-semibold text-[#081E36] tabular-nums">{count}</span>
                          </div>
                          <div className="h-2 bg-[#F6F8FB] rounded overflow-hidden">
                            <div className="h-full bg-[#2475AD]" style={{ width: `${widthPct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="xl:col-span-6 bg-white border border-[#081E36]/10 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#081E36]">คิวตรวจผล AI ล่าสุด</h2>
                    <button
                      type="button"
                      onClick={() => setTab('review')}
                      className="text-xs font-semibold text-[#2475AD] cursor-pointer"
                    >
                      เปิดหน้าตรวจผล AI
                    </button>
                  </div>
                  <div className="divide-y divide-[#081E36]/8">
                    {requests.slice(0, 5).map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setSelectedReqId(r.id);
                          setTab('review');
                        }}
                        className="w-full py-3 text-left flex items-center justify-between gap-3 hover:bg-[#F6F8FB] px-2 -mx-2 rounded cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-[#081E36]/60">
                            <span className="font-[var(--font-mono)] font-semibold text-[#081E36]">{r.ref_code}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{r.customer.name}</span>
                          </div>
                          <div className="text-xs text-[#081E36]/75 truncate mt-0.5">{r.original_detail}</div>
                        </div>
                        <span className="text-xs font-medium text-[#2475AD] whitespace-nowrap shrink-0">
                          {AI_STATE_LABELS[r.ai_state]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: REQUESTS */}
          {tab === 'requests' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-[#081E36]/45 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="text"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="ค้นหาเลขอ้างอิง ชื่อลูกค้า หรือรายละเอียด..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#081E36]/15 rounded-lg"
                  />
                </div>
                <select
                  value={pillarFilter}
                  onChange={(e) => setPillarFilter(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-[#081E36]/15 rounded-lg"
                >
                  <option value="ALL">ทุกเสาบริการ</option>
                  {PILLAR_CODES.map((c) => (
                    <option key={c} value={c}>{PILLAR_LABELS[c]}</option>
                  ))}
                  <option value="UNKNOWN">UNKNOWN</option>
                </select>
                <select
                  value={aiStateFilter}
                  onChange={(e) => setAiStateFilter(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-[#081E36]/15 rounded-lg"
                >
                  <option value="ALL">ทุกสถานะ AI</option>
                  {Object.entries(AI_STATE_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="bg-white border border-[#081E36]/10 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-sm min-w-[820px]">
                  <thead className="bg-[#F6F8FB] border-b border-[#081E36]/10 text-xs text-[#081E36]/65">
                    <tr>
                      <th className="py-3 px-4 font-semibold">เลขอ้างอิง</th>
                      <th className="py-3 px-4 font-semibold">ผู้ติดต่อ</th>
                      <th className="py-3 px-4 font-semibold">หมวดเลือก / AI</th>
                      <th className="py-3 px-4 font-semibold">สถานะ AI</th>
                      <th className="py-3 px-4 font-semibold">สถานะลูกค้า</th>
                      <th className="py-3 px-4 font-semibold text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#081E36]/8">
                    {requests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-sm text-[#081E36]/60">
                          ไม่พบคำขอที่ตรงกับตัวกรอง
                        </td>
                      </tr>
                    ) : (
                      requests.map((r) => {
                        const aiCat = r.latest_review?.edited_result_json.primary_category ?? r.latest_ai_run?.output_json?.primary_category;
                        return (
                          <tr key={r.id} className="hover:bg-[#F6F8FB]/70">
                            <td className="py-3 px-4 font-[var(--font-mono)] text-xs font-semibold tabular-nums whitespace-nowrap">
                              <div>{r.ref_code}</div>
                              <div className="text-[11px] font-normal text-[#081E36]/55">{r.source} · rev {r.revision}</div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-medium text-[#081E36]">{r.customer.name}</div>
                              <div className="text-xs text-[#081E36]/60">{r.customer.contact_type}: {r.customer.contact_value}</div>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <div className="text-[#081E36]/65">เลือก: {r.selected_category}</div>
                              <div className="font-semibold text-[#2475AD]">AI: {aiCat ?? '—'}</div>
                            </td>
                            <td className="py-3 px-4 text-xs whitespace-nowrap">{AI_STATE_LABELS[r.ai_state]}</td>
                            <td className="py-3 px-4 text-xs whitespace-nowrap">{CUSTOMER_STATE_LABELS[r.customer_state]}</td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedReqId(r.id);
                                  setTab('review');
                                }}
                                className="text-xs font-semibold text-[#2475AD] hover:text-[#081E36] cursor-pointer"
                              >
                                ตรวจ / แก้ไข
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB: HUMAN-IN-THE-LOOP AI REVIEW */}
          {tab === 'review' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-4 bg-white border border-[#081E36]/10 rounded-xl divide-y divide-[#081E36]/8">
                <div className="px-4 py-3 text-xs font-semibold text-[#081E36]/65 bg-[#F6F8FB] rounded-t-xl">
                  เลือกคำขอเพื่อตรวจสอบ ({requests.length})
                </div>
                {requests.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedReqId(r.id)}
                    className={`w-full text-left px-4 py-3 space-y-1 transition-colors cursor-pointer ${
                      selectedReq?.id === r.id ? 'bg-[#081E36]/5' : 'hover:bg-[#F6F8FB]'
                    }`}
                  >
                    <div className="flex justify-between gap-2 text-xs">
                      <span className="font-[var(--font-mono)] font-semibold text-[#081E36]">{r.ref_code}</span>
                      <span className="text-[#2475AD]">{AI_STATE_LABELS[r.ai_state]}</span>
                    </div>
                    <div className="text-xs font-medium text-[#081E36] truncate">{r.customer.name}</div>
                    <div className="text-xs text-[#081E36]/60 truncate">{r.original_detail}</div>
                  </button>
                ))}
              </div>

              <div className="xl:col-span-8 space-y-5">
                {!selectedReq ? (
                  <div className="bg-white border border-[#081E36]/10 rounded-xl p-8 text-sm text-[#081E36]/60">
                    ยังไม่มีคำขอให้ตรวจสอบ
                  </div>
                ) : (
                  <>
                    {/* Original Immutable Evidence */}
                    <div className="bg-white border border-[#081E36]/10 rounded-xl p-6 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#081E36]/10 pb-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#081E36]/60">
                            <span className="font-[var(--font-mono)] font-bold text-[#081E36] text-sm">{selectedReq.ref_code}</span>
                            <span aria-hidden="true">·</span>
                            <span>rev {selectedReq.revision}</span>
                            <span aria-hidden="true">·</span>
                            <span>ช่องทาง {selectedReq.source}</span>
                            <span aria-hidden="true">·</span>
                            <span>หมวดที่ลูกค้าเลือก: {selectedReq.selected_category}</span>
                          </div>
                          <h2 className="text-lg font-bold text-[#081E36] mt-1">{selectedReq.customer.name}</h2>
                          <div className="text-xs text-[#081E36]/65">
                            {selectedReq.customer.contact_type}: {selectedReq.customer.contact_value}
                            {selectedReq.duplicate_customer_ids.length > 0 && (
                              <span className="text-[#B88735] font-semibold"> · พบข้อมูลติดต่อซ้ำในระบบ ({selectedReq.duplicate_customer_ids.length} รายการ) โปรดตรวจสอบก่อนรวม</span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleAnalyze(selectedReq.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2475AD] hover:bg-[#1B5C8A] disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{selectedReq.latest_ai_run ? 'รัน AI วิเคราะห์ใหม่' : 'เริ่ม AI วิเคราะห์'}</span>
                        </button>
                      </div>

                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-[#081E36]/60">ข้อความต้นฉบับจากลูกค้า (ไม่ถูก AI เขียนทับ)</div>
                        <div className="bg-[#F6F8FB] border border-[#081E36]/10 rounded-lg p-4 text-sm text-[#081E36] leading-relaxed">
                          {selectedReq.original_detail}
                        </div>
                      </div>

                      {selectedReq.latest_ai_run?.status === 'FAILED' && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-800">
                          การวิเคราะห์ครั้งล่าสุดล้มเหลว ({selectedReq.latest_ai_run.error_code}): {selectedReq.latest_ai_run.error_message} — คำขอยังอยู่ครบและสามารถจำแนกด้วยตนเองด้านล่างได้
                        </div>
                      )}
                    </div>

                    {/* Human Review & Edit Form */}
                    <div className="bg-white border border-[#081E36]/10 rounded-xl p-6 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[#081E36]">ผลคัดกรอง AI &amp; การอนุมัติโดยมนุษย์</h3>
                        <span className="text-xs font-medium text-[#081E36]/60">
                          สถานะ AI: {AI_STATE_LABELS[selectedReq.ai_state]}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-[#081E36]/75">หมวดหลัก (primary_category)</label>
                          <select
                            value={revPrimary}
                            onChange={(e) => setRevPrimary(e.target.value as ClassifiedCategory)}
                            className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg bg-white"
                          >
                            {CLASSIFIED_ALLOWLIST.map((code) => (
                              <option key={code} value={code}>{PILLAR_LABELS[code]} ({code})</option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-[#081E36]/75">ผู้รับผิดชอบ (assignee)</label>
                          <input
                            type="text"
                            value={assignNext}
                            onChange={(e) => setAssignNext(e.target.value)}
                            placeholder="ระบุชื่อผู้รับผิดชอบ..."
                            className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-[#081E36]/75">สรุปความต้องการ (summary)</label>
                        <textarea
                          rows={2}
                          value={revSummary}
                          onChange={(e) => setRevSummary(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-[#081E36]/75">คำถามที่ต้องถามเพิ่ม (บรรทัดละ 1 ข้อ)</label>
                          <textarea
                            rows={3}
                            value={revMissing}
                            onChange={(e) => setRevMissing(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-[#081E36]/75">ร่างงานติดตามภายใน (บรรทัดละ 1 งาน)</label>
                          <textarea
                            rows={3}
                            value={revTasks}
                            onChange={(e) => setRevTasks(e.target.value)}
                            className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-[#081E36]/75">เหตุผลการตรวจ / ปรับแก้ / ปฏิเสธ *</label>
                        <input
                          type="text"
                          value={revReason}
                          onChange={(e) => setRevReason(e.target.value)}
                          placeholder="เช่น จำแนกหมวดตรงข้อเท็จจริง / ปรับคำถามเพิ่มเติมให้ชัดเจน"
                          className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg"
                        />
                      </div>

                      {user.role === 'STAFF' ? (
                        <div className="text-xs text-[#B88735] bg-[#FFFBF2] border border-[#E9BE77] rounded-lg px-4 py-2.5">
                          คุณเข้าสู่ระบบด้วยสิทธิ์ STAFF — สามารถดูข้อมูลและปรับสถานะการติดตามได้ แต่ไม่สามารถอนุมัติหรือปฏิเสธผล AI ได้ (บังคับตรวจสิทธิ์ที่ Backend)
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-3 pt-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleReview('APPROVED')}
                            className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg cursor-pointer"
                          >
                            อนุมัติผลและสร้างงานติดตาม
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleReview('EDITED')}
                            className="px-4 py-2 text-xs font-semibold text-white bg-[#081E36] hover:bg-[#102D4D] disabled:opacity-50 rounded-lg cursor-pointer"
                          >
                            บันทึกฉบับแก้ไขและอนุมัติ
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleReview('REJECTED')}
                            className="px-4 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-50 rounded-lg cursor-pointer"
                          >
                            ปฏิเสธผล AI
                          </button>
                        </div>
                      )}

                      {/* Separate Customer State Control */}
                      <div className="pt-4 border-t border-[#081E36]/10 flex flex-wrap items-end gap-3">
                        <div className="space-y-1 flex-1 min-w-[200px]">
                          <label className="text-xs font-semibold text-[#081E36]/75">สถานะงานลูกค้า (แยกจากสถานะ AI)</label>
                          <select
                            value={statusNext}
                            onChange={(e) => setStatusNext(e.target.value as CustomerState)}
                            className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg bg-white"
                          >
                            {Object.entries(CUSTOMER_STATE_LABELS).map(([k, label]) => (
                              <option key={k} value={k}>{label} ({k})</option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleStatusSave()}
                          className="px-4 py-2 text-xs font-semibold text-[#081E36] border border-[#081E36]/25 hover:bg-[#F6F8FB] rounded-lg cursor-pointer"
                        >
                          อัปเดตสถานะลูกค้า
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB: TASKS */}
          {tab === 'tasks' && (
            <div className="bg-white border border-[#081E36]/10 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[720px]">
                <thead className="bg-[#F6F8FB] border-b border-[#081E36]/10 text-xs text-[#081E36]/65">
                  <tr>
                    <th className="py-3 px-4 font-semibold">เลขอ้างอิง</th>
                    <th className="py-3 px-4 font-semibold">งานติดตาม</th>
                    <th className="py-3 px-4 font-semibold">ผู้รับผิดชอบ</th>
                    <th className="py-3 px-4 font-semibold">กำหนดส่ง</th>
                    <th className="py-3 px-4 font-semibold">สถานะ</th>
                    <th className="py-3 px-4 font-semibold text-right">ดำเนินการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#081E36]/8">
                  {tasks.map((t) => {
                    const overdue = (t.status === 'OPEN' || t.status === 'DRAFT') && new Date(t.due_at).getTime() < Date.now();
                    return (
                      <tr key={t.id}>
                        <td className="py-3 px-4 font-[var(--font-mono)] text-xs font-semibold whitespace-nowrap">{t.ref_code}</td>
                        <td className="py-3 px-4 text-[#081E36]/85">{t.action}</td>
                        <td className="py-3 px-4 text-xs text-[#081E36]/75 whitespace-nowrap">{t.assigned_to}</td>
                        <td className={`py-3 px-4 font-[var(--font-mono)] text-xs tabular-nums whitespace-nowrap ${overdue ? 'text-red-700 font-semibold' : 'text-[#081E36]/70'}`}>
                          {new Date(t.due_at).toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok' })}
                          {overdue && ' (เกินกำหนด)'}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">{t.status}</td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          {t.status !== 'DONE' && (
                            <button
                              type="button"
                              onClick={() => void handleTaskStatus(t.id, 'DONE')}
                              className="text-xs font-semibold text-emerald-700 cursor-pointer"
                            >
                              เสร็จสิ้น
                            </button>
                          )}
                          {t.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => void handleTaskStatus(t.id, 'OPEN')}
                              className="text-xs font-semibold text-[#2475AD] cursor-pointer"
                            >
                              เปิดงาน
                            </button>
                          )}
                          {t.status !== 'CANCELLED' && t.status !== 'DONE' && (
                            <button
                              type="button"
                              onClick={() => void handleTaskStatus(t.id, 'CANCELLED')}
                              className="text-xs text-[#081E36]/55 cursor-pointer"
                            >
                              ยกเลิก
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB: CUSTOMERS */}
          {tab === 'customers' && (
            <div className="bg-white border border-[#081E36]/10 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[720px]">
                <thead className="bg-[#F6F8FB] border-b border-[#081E36]/10 text-xs text-[#081E36]/65">
                  <tr>
                    <th className="py-3 px-4 font-semibold">ชื่อลูกค้า</th>
                    <th className="py-3 px-4 font-semibold">ช่องทางติดต่อ</th>
                    <th className="py-3 px-4 font-semibold">คำขอที่ผูกอยู่</th>
                    <th className="py-3 px-4 font-semibold">การตรวจซ้ำ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#081E36]/8">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 px-4 font-medium text-[#081E36]">{c.name}</td>
                      <td className="py-3 px-4 text-xs text-[#081E36]/75">
                        {c.contact_type}: {c.contact_value}
                      </td>
                      <td className="py-3 px-4 font-[var(--font-mono)] text-xs text-[#081E36]/75">
                        {c.ref_codes.join(', ')}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {c.possible_duplicate ? (
                          <span className="text-[#B88735] font-semibold">ติดต่อซ้ำ — รอคนยืนยันก่อนรวม</span>
                        ) : (
                          <span className="text-[#081E36]/55">ปกติ</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB: KNOWLEDGE BASE */}
          {tab === 'knowledge' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              <div className="xl:col-span-5 bg-white border border-[#081E36]/10 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-[#081E36]">
                  {kbId ? 'แก้ไขบทความฐานความรู้' : 'เพิ่มบทความฐานความรู้ใหม่'}
                </h2>
                <div className="space-y-3">
                  <select
                    value={kbCategory}
                    onChange={(e) => setKbCategory(e.target.value as PillarCode | 'GENERAL')}
                    className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg bg-white"
                  >
                    <option value="GENERAL">ข้อมูลทั่วไปและนโยบาย</option>
                    {PILLAR_CODES.map((c) => (
                      <option key={c} value={c}>{PILLAR_LABELS[c]}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={kbTitle}
                    onChange={(e) => setKbTitle(e.target.value)}
                    placeholder="หัวข้อบทความ..."
                    className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg"
                  />
                  <textarea
                    rows={4}
                    value={kbContent}
                    onChange={(e) => setKbContent(e.target.value)}
                    placeholder="เนื้อหาที่ตรวจสอบแล้ว (AI จะใช้เฉพาะสถานะ PUBLISHED)..."
                    className="w-full px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={kbVersion}
                      onChange={(e) => setKbVersion(e.target.value)}
                      placeholder="เวอร์ชัน เช่น 1.1"
                      className="px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg font-[var(--font-mono)]"
                    />
                    <select
                      value={kbStatus}
                      onChange={(e) => setKbStatus(e.target.value as ContentState)}
                      className="px-3 py-2 text-sm border border-[#081E36]/20 rounded-lg bg-white"
                    >
                      <option value="DRAFT">DRAFT (ยังไม่ให้ AI ใช้)</option>
                      <option value="PUBLISHED">PUBLISHED (AI อ้างอิงได้)</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy || user.role === 'STAFF'}
                      onClick={() => void handleSaveKb()}
                      className="flex-1 py-2 text-sm font-semibold text-white bg-[#081E36] hover:bg-[#102D4D] disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      บันทึกบทความ
                    </button>
                    {kbId && (
                      <button
                        type="button"
                        onClick={() => {
                          setKbId(undefined);
                          setKbTitle('');
                          setKbContent('');
                          setKbStatus('DRAFT');
                        }}
                        className="px-3 py-2 text-xs font-medium border border-[#081E36]/20 rounded-lg cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="xl:col-span-7 space-y-3">
                {kbItems.map((k) => (
                  <div key={k.id} className="bg-white border border-[#081E36]/10 rounded-xl p-5 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#081E36]/60">
                        <span className="font-semibold text-[#2475AD]">{PILLAR_LABELS[k.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-[var(--font-mono)]">v{k.version}</span>
                        <span aria-hidden="true">·</span>
                        <span className={k.status === 'PUBLISHED' ? 'text-emerald-700 font-semibold' : 'text-[#B88735] font-semibold'}>
                          {k.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setKbId(k.id);
                          setKbCategory(k.category);
                          setKbTitle(k.title);
                          setKbContent(k.approved_content);
                          setKbVersion(k.version);
                          setKbStatus(k.status);
                        }}
                        className="text-xs font-semibold text-[#2475AD] cursor-pointer"
                      >
                        แก้ไข
                      </button>
                    </div>
                    <h3 className="text-sm font-bold text-[#081E36]">{k.title}</h3>
                    <p className="text-xs text-[#081E36]/75 leading-relaxed">{k.approved_content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: BENCHMARK T01-T20 */}
          {tab === 'benchmark' && <AdminBenchmarkTab token={token} />}

          {/* TAB: AUDIT LOG (OWNER ONLY) */}
          {tab === 'audit' && user.role === 'OWNER' && (
            <div className="bg-white border border-[#081E36]/10 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[760px]">
                <thead className="bg-[#F6F8FB] border-b border-[#081E36]/10 text-[#081E36]/65">
                  <tr>
                    <th className="py-3 px-4 font-semibold">เวลา (BKK)</th>
                    <th className="py-3 px-4 font-semibold">ผู้กระทำ / สิทธิ์</th>
                    <th className="py-3 px-4 font-semibold">เหตุการณ์</th>
                    <th className="py-3 px-4 font-semibold">อ้างอิง</th>
                    <th className="py-3 px-4 font-semibold">รายละเอียด (ปิดบังข้อมูลลับ)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#081E36]/8">
                  {auditLogs.map((a) => (
                    <tr key={a.id}>
                      <td className="py-2.5 px-4 font-[var(--font-mono)] tabular-nums whitespace-nowrap text-[#081E36]/70">
                        {new Date(a.created_at).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">{a.actor} · {a.role}</td>
                      <td className="py-2.5 px-4 font-[var(--font-mono)] whitespace-nowrap text-[#2475AD]">{a.action}</td>
                      <td className="py-2.5 px-4 font-[var(--font-mono)] whitespace-nowrap">{a.entity_id}</td>
                      <td className="py-2.5 px-4 text-[#081E36]/80">{a.safe_metadata}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
