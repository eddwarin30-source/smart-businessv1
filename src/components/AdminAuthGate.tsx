import { AlertCircle, Lock } from 'lucide-react';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { fetchAuthStatus, loginAdmin, setupFirstAdmin } from '../lib/api.ts';
import type { AdminUserInfo, UserRole } from '../../shared/types.ts';

interface AdminAuthGateProps {
  onAuthenticated: (token: string, user: AdminUserInfo) => void;
}

export function AdminAuthGate({ onAuthenticated }: AdminAuthGateProps) {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [name, setName] = useState('วารินทร์ วุฒิจักร (อ.อิ๊ด)');
  const [role, setRole] = useState<UserRole>('OWNER');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAuthStatus()
      .then((res) => {
        setNeedsSetup(res.needs_setup);
        setEnvConfigured(res.env_configured);
      })
      .catch(() => setError('ไม่สามารถตรวจสอบสถานะการยืนยันตัวตนได้'))
      .finally(() => setLoadingStatus(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (needsSetup) {
      if (password.length < 8) {
        setError('กรุณาตั้งรหัสผ่านอย่างน้อย 8 ตัวอักษร');
        return;
      }
      if (password !== confirmPassword) {
        setError('รหัสผ่านยืนยันไม่ตรงกัน');
        return;
      }
      setSubmitting(true);
      try {
        const res = await setupFirstAdmin(name.trim() || 'ผู้ดูแลระบบ', password);
        onAuthenticated(res.token, res.user);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'ตั้งรหัสผ่านไม่สำเร็จ');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginAdmin(name.trim() || 'ผู้ดูแลระบบ', role, password);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เข้าสู่ระบบไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingStatus) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center text-sm text-[#081E36]/65">
        กำลังตรวจสอบสถานะระบบหลังบ้าน...
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-[#081E36]/12 rounded-xl p-7 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#2475AD]">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>WARINYA Admin Console</span>
          </div>
          <h1 className="text-2xl font-bold text-[#081E36]">
            {needsSetup ? 'ตั้งรหัสผ่านผู้ดูแลครั้งแรก' : 'เข้าสู่ระบบหลังบ้าน'}
          </h1>
          <p className="text-xs text-[#081E36]/70 leading-relaxed">
            {needsSetup
              ? 'ยังไม่พบรหัสผ่านผู้ดูแลในสภาพแวดล้อมทดสอบนี้ กรุณากำหนดรหัสผ่านสำหรับใช้งาน /admin (ระบบจะเข้ารหัสแบบ scrypt ฝั่ง Server และล็อกการตั้งค่าซ้ำทันที)'
              : envConfigured
              ? 'เข้าสู่ระบบด้วยรหัสผ่านที่กำหนดไว้ใน ADMIN_PASSCODE (เลือกบทบาทเพื่อทดสอบสิทธิ์ RBAC ได้)'
              : 'กรอกรหัสผ่านผู้ดูแลที่ตั้งไว้เพื่อเข้าตรวจสอบคำขอและผลคัดกรอง AI'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="adm-name" className="block text-sm font-medium text-[#081E36]">
              ชื่อผู้ปฏิบัติงาน
            </label>
            <input
              id="adm-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg focus:border-[#2475AD] focus:outline-none"
            />
          </div>

          {!needsSetup && (
            <div className="space-y-1.5">
              <label htmlFor="adm-role" className="block text-sm font-medium text-[#081E36]">
                บทบาททดสอบสิทธิ์ (RBAC)
              </label>
              <select
                id="adm-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg bg-white focus:border-[#2475AD] focus:outline-none"
              >
                <option value="OWNER">OWNER (สิทธิ์ครบ + Audit Log)</option>
                <option value="ADMIN">ADMIN (ตรวจ/อนุมัติ AI + จัดการ KB)</option>
                <option value="STAFF">STAFF (ดู/อัปเดตสถานะ อนุมัติ AI ไม่ได้)</option>
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="adm-pass" className="block text-sm font-medium text-[#081E36]">
              {needsSetup ? 'ตั้งรหัสผ่าน (อย่างน้อย 8 ตัวอักษร)' : 'รหัสผ่านผู้ดูแล'}
            </label>
            <input
              id="adm-pass"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg focus:border-[#2475AD] focus:outline-none"
            />
          </div>

          {needsSetup && (
            <div className="space-y-1.5">
              <label htmlFor="adm-pass-confirm" className="block text-sm font-medium text-[#081E36]">
                ยืนยันรหัสผ่าน
              </label>
              <input
                id="adm-pass-confirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm border border-[#081E36]/20 rounded-lg focus:border-[#2475AD] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 rounded-lg px-3.5 py-2.5 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 text-sm font-semibold text-white bg-[#081E36] hover:bg-[#102D4D] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting ? 'กำลังดำเนินการ...' : needsSetup ? 'บันทึกรหัสผ่านและเข้าสู่ระบบ' : 'เข้าสู่ระบบหลังบ้าน'}
          </button>
        </form>
      </div>
    </div>
  );
}
