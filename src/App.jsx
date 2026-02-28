/**
 * SmartTender AI â€” Premium App Shell
 * Sidebar navigation with dark glassmorphism design
 */
import { useState, useEffect } from 'react';
import Dashboard from './pages/Dashboard';
import TenderDetection from './pages/TenderDetection';
import CVMatching from './pages/CVMatching';
import DocumentGeneration from './pages/DocumentGeneration';
import Settings from './pages/Settings';

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: '\u25C9', subtitle: 'Overview & Analytics' },
  { key: 'tenders', label: 'Tender Detection', icon: '\u{1F50D}', subtitle: 'NER + Classification' },
  { key: 'matching', label: 'CV Matching', icon: '\u{1F3AF}', subtitle: 'Learning-to-Rank' },
  { key: 'documents', label: 'Documents', icon: '\u{1F4C4}', subtitle: 'AI Generation' },
  { key: 'settings', label: 'Settings', icon: '\u2699', subtitle: 'Configuration' },
];

const PAGES = {
  dashboard: Dashboard,
  tenders: TenderDetection,
  matching: CVMatching,
  documents: DocumentGeneration,
  settings: Settings,
};

// â”€â”€ Notification Toast (global) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
let _toastSetter = null;

function ToastContainer() {
  const [toast, setToast] = useState(null);
  useEffect(() => { _toastSetter = setToast; }, []);
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }
  }, [toast]);
  if (!toast) return null;
  const colors = { info: 'border-primary/40 bg-primary/10 text-primary-light', success: 'border-accent-emerald/40 bg-accent-emerald/10 text-accent-emerald', error: 'border-accent-rose/40 bg-accent-rose/10 text-accent-rose' };
  return (
    <div className={`toast px-5 py-4 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-center gap-3 max-w-sm ${colors[toast.type] || colors.info}`}>
      <span className="text-lg">{toast.type === 'success' ? '\u2713' : toast.type === 'error' ? '\u2715' : '\u2139'}</span>
      <span className="text-sm font-semibold">{toast.message}</span>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const Page = PAGES[page];
  const currentNav = NAV_ITEMS.find(n => n.key === page);

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0a0f1e', overflow: 'hidden' }}>

      {/* â”€â”€ Sidebar â”€â”€ */}
      <aside style={{
        width: sidebarOpen ? 240 : 64,
        minHeight: '100vh',
        background: 'rgba(12, 18, 33, 0.95)',
        borderRight: '1px solid rgba(255,255,255,0.06)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.25s cubic-bezier(0.4,0,0.2,1)',
        flexShrink: 0,
        position: 'sticky',
        top: 0,
        zIndex: 40,
      }}>
        {/* Logo */}
        <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 10, flexShrink: 0,
              background: 'linear-gradient(135deg, #3d84f5, #60a0ff)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16, fontWeight: 800, color: 'white',
              boxShadow: '0 4px 14px rgba(61,132,245,0.4)',
            }}>ST</div>
            {sidebarOpen && (
              <div style={{ overflow: 'hidden' }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: '#f0f4ff', whiteSpace: 'nowrap', lineHeight: 1.2 }}>SmartTender</div>
                <div style={{ fontSize: 10, color: '#3d84f5', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>AI Platform</div>
              </div>
            )}
          </div>
        </div>

        {/* Nav items */}
        <nav style={{ flex: 1, padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV_ITEMS.map(item => (
            <button key={item.key} onClick={() => setPage(item.key)}
              className={`sidebar-item ${page === item.key ? 'active' : ''}`}
              style={{ border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left', width: '100%', justifyContent: sidebarOpen ? 'flex-start' : 'center' }}>
              <span style={{ fontSize: 18, lineHeight: 1, flexShrink: 0 }}>{item.icon}</span>
              {sidebarOpen && (
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}>{item.label}</div>
                  {page === item.key && <div style={{ fontSize: 10, opacity: 0.7, whiteSpace: 'nowrap' }}>{item.subtitle}</div>}
                </div>
              )}
            </button>
          ))}
        </nav>

        {/* Version badge + collapse button */}
        <div style={{ padding: '12px 10px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: sidebarOpen ? 'space-between' : 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', cursor: 'pointer', width: '100%' }}>
            {sidebarOpen && <span style={{ fontSize: 11, color: '#4d6080', fontWeight: 600 }}>v3.0.0 â€” Advanced</span>}
            <span style={{ color: '#4d6080', fontSize: 14, transform: sidebarOpen ? 'none' : 'rotate(180deg)', transition: 'transform 0.25s' }}>{'\u2190'}</span>
          </button>
        </div>
      </aside>

      {/* â”€â”€ Main Content â”€â”€ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'auto', minWidth: 0 }}>
        {/* Top header bar */}
        <header style={{
          position: 'sticky', top: 0, zIndex: 30, padding: '14px 28px',
          background: 'rgba(10,15,30,0.85)', borderBottom: '1px solid rgba(255,255,255,0.05)',
          backdropFilter: 'blur(20px)', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 700, color: '#f0f4ff', letterSpacing: '-0.02em' }}>{currentNav?.label}</h1>
            <p style={{ fontSize: 12, color: '#4d6080', marginTop: 1 }}>{currentNav?.subtitle}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 99, fontSize: 11, fontWeight: 600, color: '#34d399' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#34d399', animation: 'pulseGlow 2s infinite' }}></div>
              4 AI Layers Active
            </div>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #3d84f5, #60a0ff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, color: 'white' }}>
              IT
            </div>
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, padding: '28px', maxWidth: 1400, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
          <Page onNavigate={setPage} />
        </main>

        {/* Footer */}
        <footer style={{ padding: '14px 28px', borderTop: '1px solid rgba(255,255,255,0.04)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: '#2a3650' }}>SmartTender AI â€” Inetum Challenge 2026</span>
          <span style={{ fontSize: 11, color: '#2a3650' }}>4-Layer AI Â· NER Â· LTR Â· Feedback Loop</span>
        </footer>
      </div>

      <ToastContainer />
    </div>
  );
}


