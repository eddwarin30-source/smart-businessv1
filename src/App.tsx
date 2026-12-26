/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { PILLARS, PILLAR_BY_SLUG } from '../shared/content.ts';
import type { ChatDraftSuggestion, KnowledgeItemRecord, PillarCode, RequestSource } from '../shared/types.ts';
import { fetchPublicServices } from './lib/api.ts';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { HomeView } from './components/HomeView.tsx';
import { PillarDetailView } from './components/PillarDetailView.tsx';
import { AboutView, KnowledgeView, PrivacyView, TermsView } from './components/InfoViews.tsx';
import { RequestFormView } from './components/RequestFormView.tsx';
import { ChatDrawer } from './components/ChatDrawer.tsx';
import { AdminConsole } from './components/AdminConsole.tsx';

function getCurrentPathname(): string {
  if (typeof window === 'undefined') return '/';
  const raw = window.location.pathname || '/';
  return raw.length > 1 && raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

export default function App() {
  const [path, setPath] = useState<string>(() => getCurrentPathname());
  const [knowledge, setKnowledge] = useState<KnowledgeItemRecord[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatHint, setChatHint] = useState<string | undefined>(undefined);

  const [draftCategory, setDraftCategory] = useState<PillarCode | 'UNSURE'>('UNSURE');
  const [draftDetail, setDraftDetail] = useState('');
  const [draftSource, setDraftSource] = useState<RequestSource>('FORM');

  useEffect(() => {
    const onPop = () => setPath(getCurrentPathname());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    fetchPublicServices()
      .then((data) => setKnowledge(data.knowledge))
      .catch(() => undefined);
  }, [path]);

  const navigate = (nextPath: string) => {
    if (nextPath !== path) {
      window.history.pushState({}, '', nextPath);
      setPath(nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openRequestWithPillar = (code: PillarCode | 'UNSURE') => {
    setDraftCategory(code);
    setDraftSource('FORM');
    navigate('/request');
  };

  const openChatWithHint = (hint?: string) => {
    setChatHint(hint);
    setChatOpen(true);
  };

  const handleApplyChatDraft = (draft: ChatDraftSuggestion) => {
    setDraftCategory(draft.selected_category);
    setDraftDetail(draft.original_detail);
    setDraftSource('CHAT');
    navigate('/request');
  };

  const slug = path.startsWith('/') ? path.slice(1) : path;
  const activePillar = PILLAR_BY_SLUG[slug];

  const renderPage = () => {
    if (path === '/' || path === '') {
      return (
        <HomeView
          knowledge={knowledge}
          onNavigate={navigate}
          onSelectRequestPillar={openRequestWithPillar}
          onOpenChat={() => openChatWithHint()}
        />
      );
    }
    if (activePillar) {
      return (
        <PillarDetailView
          pillar={activePillar}
          onNavigate={navigate}
          onRequest={openRequestWithPillar}
          onOpenChat={(hint) => openChatWithHint(hint)}
        />
      );
    }
    if (path === '/about') return <AboutView onNavigate={navigate} />;
    if (path === '/knowledge') return <KnowledgeView items={knowledge} />;
    if (path === '/privacy') return <PrivacyView />;
    if (path === '/terms') return <TermsView />;
    if (path === '/request' || path === '/contact') {
      return (
        <RequestFormView
          initialCategory={draftCategory}
          initialDetail={draftDetail}
          initialSource={draftSource}
          onNavigate={navigate}
          onOpenChat={() => openChatWithHint()}
        />
      );
    }
    if (path.startsWith('/admin')) {
      return <AdminConsole />;
    }

    // 404 page matching M01 requirement
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="font-[var(--font-mono)] text-sm font-semibold text-[#2475AD]">404</div>
        <h1 className="text-2xl font-bold text-[#081E36]">ไม่พบหน้าที่ต้องการ</h1>
        <p className="text-sm text-[#081E36]/70">
          ตรวจสอบลิงก์อีกครั้ง หรือกลับไปยังหน้าหลักเพื่อเลือกชมบริการทั้ง {PILLARS.length} เสา
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#081E36] rounded-lg cursor-pointer"
        >
          กลับหน้าหลัก
        </button>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FB] text-[#081E36]">
      <Navbar
        currentPath={path}
        onNavigate={navigate}
        onOpenChat={() => openChatWithHint()}
      />

      <main className="flex-1">{renderPage()}</main>

      <Footer onNavigate={navigate} />

      <ChatDrawer
        open={chatOpen}
        initialPrompt={chatHint}
        onClose={() => setChatOpen(false)}
        onApplyDraft={handleApplyChatDraft}
        onGoToForm={() => navigate('/request')}
      />
    </div>
  );
}
