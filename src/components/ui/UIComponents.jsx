/**
 * SmartTender AI â€” Enhanced UI Components
 * Premium dark glassmorphism design system
 */

// â”€â”€ Stat Card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function StatCard({ icon, title, value, trend, color = 'primary', animate = true }) {
    const gradients = {
        primary: 'linear-gradient(135deg, rgba(61,132,245,0.2), rgba(61,132,245,0.05))',
        cyan: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(6,182,212,0.05))',
        amber: 'linear-gradient(135deg, rgba(245,158,11,0.2), rgba(245,158,11,0.05))',
        emerald: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(16,185,129,0.05))',
        violet: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(139,92,246,0.05))',
    };
    const glows = {
        primary: 'rgba(61,132,245,0.3)', cyan: 'rgba(6,182,212,0.3)',
        amber: 'rgba(245,158,11,0.3)', emerald: 'rgba(16,185,129,0.3)', violet: 'rgba(139,92,246,0.3)',
    };
    const textColors = {
        primary: '#60a0ff', cyan: '#22d3ee', amber: '#fbbf24', emerald: '#34d399', violet: '#a78bfa',
    };

    return (
        <div className="card" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: 14, animation: animate ? 'fadeInUp 0.4s ease-out forwards' : 'none' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{
                    width: 46, height: 46, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: gradients[color] || gradients.primary, fontSize: 22,
                    boxShadow: `0 0 20px ${glows[color] || glows.primary}`,
                }}>
                    {icon}
                </div>
                {trend && (
                    <span style={{ fontSize: 11, fontWeight: 600, color: textColors[color], background: gradients[color], padding: '3px 8px', borderRadius: 99 }}>
                        {trend}
                    </span>
                )}
            </div>
            <div>
                <p style={{ fontSize: 12, fontWeight: 500, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{title}</p>
                <p className="number-display" style={{ fontSize: 30, fontWeight: 800, color: '#f0f4ff', letterSpacing: '-0.03em', lineHeight: 1 }}>{value}</p>
            </div>
        </div>
    );
}


// â”€â”€ Score Gauge (SVG circle) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function ScoreGauge({ score, size = 72, label }) {
    const radius = (size - 8) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;
    const color = score >= 70 ? '#10b981' : score >= 40 ? '#f59e0b' : '#f43f5e';
    const glow = score >= 70 ? 'rgba(16,185,129,0.3)' : score >= 40 ? 'rgba(245,158,11,0.3)' : 'rgba(244,63,94,0.3)';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width={size} height={size} style={{ transform: 'rotate(-90deg)', filter: `drop-shadow(0 0 6px ${glow})` }}>
                    <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                    <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth="8"
                        strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset}
                        style={{ transition: 'stroke-dashoffset 0.8s ease-out' }} />
                </svg>
                <div className="number-display" style={{ position: 'absolute', fontWeight: 800, color: '#f0f4ff', fontSize: size > 80 ? 18 : 12 }}>{score}%</div>
            </div>
            {label && <span style={{ fontSize: 10, fontWeight: 600, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</span>}
        </div>
    );
}


// â”€â”€ Badge â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function Badge({ text, color = 'primary' }) {
    return <span className={`pill badge-${color}`}>{text}</span>;
}


// â”€â”€ Button â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function Button({ children, variant = 'primary', onClick, disabled, className = '', size = 'md' }) {
    const base = 'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
    const sizes = { sm: 'px-4 py-2 text-xs rounded-lg', md: 'px-5 py-2.5 text-sm rounded-xl', lg: 'px-7 py-3.5 text-sm rounded-xl' };
    const variants = {
        primary: 'text-white',
        secondary: 'text-text-secondary border border-border bg-bg-card hover:bg-bg-hover hover:text-text-primary hover:border-border-light',
        ghost: 'text-text-secondary hover:text-text-primary hover:bg-bg-hover rounded-lg',
        danger: 'text-accent-rose border border-accent-rose/30 bg-accent-rose/10 hover:bg-accent-rose/20',
    };

    const primaryStyle = variant === 'primary' ? {
        background: 'linear-gradient(135deg, #3d84f5, #6366f1)',
        boxShadow: '0 4px 14px rgba(61,132,245,0.3)',
        border: '1px solid rgba(255,255,255,0.12)',
    } : {};

    return (
        <button onClick={onClick} disabled={disabled}
            className={`${base} ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${className}`}
            style={primaryStyle}>
            {children}
        </button>
    );
}


// â”€â”€ Skill Tag â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function SkillTag({ skill, isMatched = false, size = 'md' }) {
    const s = size === 'sm' ? { padding: '3px 9px', fontSize: 11 } : { padding: '5px 12px', fontSize: 12 };
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            borderRadius: 8, fontWeight: 600, letterSpacing: '0.01em',
            background: isMatched ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.04)',
            border: `1px solid ${isMatched ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.08)'}`,
            color: isMatched ? '#34d399' : '#8da4c8',
            ...s,
        }}>
            {isMatched && <span style={{ fontSize: 9 }}>{'\u2713'}</span>}
            {skill}
        </span>
    );
}


// â”€â”€ Feature Importance Bar â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function FeatureBar({ label, value, contribution_pct, color = '#3d84f5' }) {
    const pct = Math.round(value * 100);
    const colorMap = {
        bm25_score: '#3d84f5', semantic_score: '#60a0ff', jaccard_score: '#06b6d4',
        experience_score: '#10b981', cert_bonus: '#f59e0b', location_match: '#f43f5e',
        availability_bonus: '#22d3ee', feedback_score: '#a78bfa',
    };
    const barColor = colorMap[label] || color;
    const labels = {
        bm25_score: 'BM25 Match', semantic_score: 'Semantic', jaccard_score: 'Jaccard',
        experience_score: 'Experience', cert_bonus: 'Certs', location_match: 'Location',
        availability_bonus: 'Availability', feedback_score: 'Feedback',
    };
    return (
        <div style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5, alignItems: 'center' }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: '#8da4c8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {labels[label] || label}
                </span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    {contribution_pct !== undefined && (
                        <span style={{ fontSize: 10, color: barColor, fontWeight: 700 }}>{contribution_pct}%</span>
                    )}
                    <span className="number-display" style={{ fontSize: 13, fontWeight: 800, color: '#f0f4ff' }}>{pct}%</span>
                </div>
            </div>
            <div style={{ height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 99, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${pct}%`, background: `linear-gradient(90deg, ${barColor}, ${barColor}cc)`, borderRadius: 99, boxShadow: `0 0 8px ${barColor}60`, animation: 'progressBar 0.8s ease-out' }} />
            </div>
        </div>
    );
}


// â”€â”€ Confidence Badge â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function ConfidencePill({ confidence, margin }) {
    const pct = Math.round(confidence * 100);
    const color = pct >= 70 ? '#34d399' : pct >= 50 ? '#fbbf24' : '#fb7185';
    const bg = pct >= 70 ? 'rgba(16,185,129,0.1)' : pct >= 50 ? 'rgba(245,158,11,0.1)' : 'rgba(244,63,94,0.1)';
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 99, background: bg, border: `1px solid ${color}40`, fontSize: 11, fontWeight: 700, color }}>
            {'\u25C8'} {pct}% confidence {margin !== undefined && <span style={{ opacity: 0.7 }}>{'\u00B1'}{margin}%</span>}
        </span>
    );
}


// â”€â”€ Skeleton Loader â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function Skeleton({ width = '100%', height = 20, borderRadius = 8 }) {
    return <div className="skeleton" style={{ width, height, borderRadius }} />;
}


// â”€â”€ Section Title â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function SectionTitle({ children, badge }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f0f4ff', letterSpacing: '-0.01em' }}>{children}</h3>
            {badge && <Badge text={badge} color="primary" />}
        </div>
    );
}


// â”€â”€ Empty State â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function EmptyState({ icon, title, description }) {
    return (
        <div style={{ padding: '48px 24px', textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 16, opacity: 0.4 }}>{icon}</div>
            <h4 style={{ fontSize: 16, fontWeight: 700, color: '#f0f4ff', marginBottom: 6 }}>{title}</h4>
            <p style={{ fontSize: 13, color: '#4d6080', maxWidth: 280, margin: '0 auto' }}>{description}</p>
        </div>
    );
}


// â”€â”€ Loading Spinner â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function Spinner({ size = 24, color = '#3d84f5' }) {
    return (
        <div style={{ width: size, height: size, border: `2px solid rgba(255,255,255,0.08)`, borderTopColor: color, borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }} />
    );
}


// â”€â”€ Info Row for metadata â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
export function InfoRow({ label, value, icon }) {
    return (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
            <span style={{ fontSize: 12, color: '#4d6080', display: 'flex', alignItems: 'center', gap: 6 }}>
                {icon && <span>{icon}</span>}
                {label}
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#8da4c8', maxWidth: '60%', textAlign: 'right' }}>{value || '-'}</span>
        </div>
    );
}


