/**
 * SmartTender AI — Sidebar
 */

const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'tenders', label: 'Tenders', icon: '🔍' },
    { id: 'matching', label: 'Matching', icon: '👥' },
    { id: 'documents', label: 'Documents', icon: '📄' },
    { id: 'settings', label: 'Settings', icon: '⚙️' },
];

export default function Sidebar({ activePage, onNavigate }) {
    return (
        <aside className="fixed left-0 top-0 h-screen w-64 bg-bg-secondary border-r border-border flex flex-col z-50">
            {/* Heavy padding and large font for Brand */}
            <div className="flex items-center gap-4 px-6 py-6 border-b border-border shrink-0">
                <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-lg shadow-sm">
                    ST
                </div>
                <div>
                    <h1 className="text-base font-bold text-text-primary tracking-tight">SmartTender</h1>
                    <p className="text-xs text-text-muted font-medium">AI Platform</p>
                </div>
            </div>

            {/* Spacious Nav */}
            <nav className="flex-1 min-h-0 overflow-y-auto py-6 px-4 space-y-2">
                {navItems.map(item => (
                    <button
                        key={item.id}
                        onClick={() => onNavigate(item.id)}
                        className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl text-sm font-medium cursor-pointer transition-all duration-200
              ${activePage === item.id
                                ? 'bg-bg-hover text-primary shadow-sm border border-border/50'
                                : 'text-text-secondary hover:text-text-primary hover:bg-bg-primary border border-transparent'
                            }`}
                    >
                        <span className="text-xl">{item.icon}</span>
                        <span>{item.label}</span>
                    </button>
                ))}
            </nav>

            {/* Spacious Footer */}
            <div className="px-6 py-4 border-t border-border shrink-0">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                        MG
                    </div>
                    <div>
                        <p className="text-sm font-medium text-text-primary">Meriem Gasmi</p>
                        <p className="text-xs text-text-muted">Inetum Tunisie</p>
                    </div>
                </div>
            </div>
        </aside>
    );
}
