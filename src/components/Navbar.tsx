import { Menu, MessageSquare, X } from 'lucide-react';
import { useState } from 'react';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  onOpenChat: () => void;
}

const NAV_ITEMS = [
  { label: '5 เสาบริการ', path: '/' },
  { label: 'เกี่ยวกับเรา', path: '/about' },
  { label: 'คลังความรู้', path: '/knowledge' },
  { label: 'แจ้งความต้องการ', path: '/request' },
  { label: 'หลังบ้าน', path: '/admin' },
];

export function Navbar({ currentPath, onNavigate, onOpenChat }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#081E36]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand logo + wordmark */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="inline-flex items-center gap-2.5 font-[var(--font-display)] text-lg font-bold tracking-tight text-[#081E36] hover:text-[#2475AD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src="/assets/aistudio/____W_______________________b6e1e469.png"
            alt="WARINYA Logo"
            className="h-8 w-auto object-contain shrink-0"
          />
          <span>WARINYA</span>
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#081E36]/75" aria-label="เมนูหลัก">
          {NAV_ITEMS.map((item) => {
            const active =
              item.path === '/'
                ? currentPath === '/' || ['/accounting', '/tax', '/legal', '/academy', '/digital'].includes(currentPath)
                : currentPath.startsWith(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#081E36] font-semibold' : 'hover:text-[#081E36]'
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-[19px] h-[2px] bg-[#2475AD]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenChat}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#081E36] hover:bg-[#102D4D] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-[#E9BE77]" aria-hidden="true" />
            <span>คุยกับ AI</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[#081E36]/15 text-[#081E36] cursor-pointer"
            aria-label={mobileOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-[#081E36]/10 px-4 py-4 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.path}
              type="button"
              onClick={() => handleLink(item.path)}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#081E36] hover:bg-[#F6F8FB] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenChat();
            }}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#081E36] rounded-lg cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-[#E9BE77]" />
            <span>คุยกับ AI ช่วยคัดกรอง</span>
          </button>
        </div>
      )}
    </header>
  );
}
