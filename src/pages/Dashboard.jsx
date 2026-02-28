/**
 * SmartTender AI â€” Premium Dashboard
 * Live analytics from FastAPI + SVG Charts + animated pipeline
 */
import { useState, useEffect, useCallback } from 'react';
import { StatCard, Badge, Button, ScoreGauge, Spinner } from '../components/ui/UIComponents';
import { api } from '../services/api';

// â”€â”€ SVG Bar Chart â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function BarChart({ data, label, color }) {
    const max = Math.max(...data.map(d => d.value), 1);
    return (
        <div>
            {label && <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>{label}</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {data.slice(0, 8).map((item, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontSize: 11, color: '#8da4c8', width: 80, flexShrink: 0, textAlign: 'right', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>{item.label}</span>
                        <div style={{ flex: 1, height: 14, background: 'rgba(255,255,255,0.04)', borderRadius: 4, overflow: 'hidden' }}>
                            <div style={{
                                height: '100%', borderRadius: 4,
                                width: `${(item.value / max) * 100}%`,
                                background: color || 'linear-gradient(90deg, #3d84f5, #60a0ff)',
                                animation: 'progressBar 0.9s ease-out',
                                animationDelay: `${i * 0.06}s`, animationFillMode: 'both',
                            }} />
                        </div>
                        <span className="number-display" style={{ fontSize: 11, fontWeight: 700, color: '#f0f4ff', width: 24 }}>{item.value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

// â”€â”€ Donut Chart â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function DonutChart({ data, size = 120 }) {
    const total = data.reduce((s, d) => s + d.value, 0) || 1;
    const colors = ['#3d84f5', '#60a0ff', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e'];
    const slices = data.reduce((acc, d, i) => {
        const start = acc.length ? acc[acc.length - 1].end : 0;
        const pct = d.value / total;
        const end = start + pct * 360;
        acc.push({ ...d, pct, start, end, color: colors[i % colors.length] });
        return acc;
    }, []);

    const r = 50, cx = 60, cy = 60;
    const polarToCartesian = (degrees) => {
        const rad = ((degrees - 90) * Math.PI) / 180;
        return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
    };
    const arcPath = (start, end) => {
        if (end - start >= 360) return `M ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx + r - 0.01} ${cy} Z`;
        const s = polarToCartesian(start), e = polarToCartesian(end);
        return `M ${cx} ${cy} L ${s.x} ${s.y} A ${r} ${r} 0 ${end - start > 180 ? 1 : 0} 1 ${e.x} ${e.y} Z`;
    };

    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <svg width={size} height={size} viewBox="0 0 120 120">
                {slices.map((s, i) => (
                    <path key={i} d={arcPath(s.start, s.end)} fill={s.color} opacity={0.85} style={{ transition: 'opacity 0.2s' }} />
                ))}
                <circle cx={cx} cy={cy} r={30} fill="#111827" />
                <text x={cx} y={cy + 1} textAnchor="middle" dominantBaseline="middle" fill="#f0f4ff" fontSize="12" fontWeight="800">{data.length}</text>
                <text x={cx} y={cy + 14} textAnchor="middle" dominantBaseline="middle" fill="#4d6080" fontSize="8">domains</text>
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {slices.slice(0, 5).map((s, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                        <div style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                        <span style={{ fontSize: 11, color: '#8da4c8' }}>{s.label}</span>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#f0f4ff', marginLeft: 'auto' }}>{Math.round(s.pct * 100)}%</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

// â”€â”€ Pipeline Step â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function PipelineStep({ step, title, desc, icon, color, delay }) {
    return (
        <div style={{
            display: 'flex', flexDirection: 'column', gap: 12, padding: '20px', borderRadius: 12,
            background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)',
            borderTop: `2px solid ${color}`, cursor: 'default',
            animation: `fadeInUp 0.5s ease-out ${delay}s both`,
            transition: 'transform 0.2s, border-color 0.2s',
        }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'none'}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>{icon}</div>
                <span style={{ fontSize: 10, fontWeight: 800, color, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Layer {step}</span>
            </div>
            <div>
                <h4 style={{ fontSize: 14, fontWeight: 700, color: '#f0f4ff', marginBottom: 4 }}>{title}</h4>
                <p style={{ fontSize: 11, color: '#4d6080', lineHeight: 1.5 }}>{desc}</p>
            </div>
        </div>
    );
}

export default function Dashboard({ onNavigate }) {
    const [tenders, setTenders] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [tendersData, analyticsData] = await Promise.all([
                api.getTenders(),
                api.getAnalyticsSummary(),
            ]);
            setTenders(tendersData.tenders || []);
            setAnalytics(analyticsData);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }, []);

    useEffect(() => { load(); }, [load]);

    const skillData = analytics?.skill_distribution
        ? Object.entries(analytics.skill_distribution).slice(0, 8).map(([label, value]) => ({ label, value }))
        : [];
    const domainData = analytics?.domain_distribution
        ? Object.entries(analytics.domain_distribution).map(([label, value]) => ({ label, value }))
        : [];
    const expData = analytics?.experience_distribution
        ? Object.entries(analytics.experience_distribution).map(([label, value]) => ({ label, value }))
        : [];
    const feedbackStats = analytics?.feedback_summary || {};

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {/* Stats Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
                <StatCard title="Active Tenders" value={loading ? '-' : tenders.length} trend={'\u2191 Available'} icon={'\u{1F4CA}'} color="primary" />
                <StatCard title="Expert Profiles" value={loading ? '-' : (analytics?.total_profiles || '-')} trend="Synced" icon={'\u{1F465}'} color="cyan" />
                <StatCard title="Feedbacks" value={loading ? '-' : (feedbackStats.total_feedbacks || 0)} trend={feedbackStats.positive_rate ? `${feedbackStats.positive_rate}% positive` : 'Learning'} icon={'\u{1F4C8}'} color="emerald" />
                <StatCard title="AI Layers" value="4" trend="All Systems Go" icon={'\u{1F9E0}'} color="violet" />
            </div>

            {/* Pipeline Architecture */}
            <div className="card" style={{ padding: 28 }}>
                <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f0f4ff' }}>4-Layer AI Architecture</h3>
                    <Badge text="Production Ready" color="emerald" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                    <PipelineStep step="1" title="NER Extraction" icon={'\u{1F50D}'} color="#3d84f5" delay={0}
                        desc="LLM + heuristic extraction of role, skills, budget, location, contract type" />
                    <PipelineStep step="2" title="TF-IDF Classifier" icon={'\u{1F3F7}'} color="#60a0ff" delay={0.08}
                        desc="Multi-label classification: domain, mission type, complexity scoring" />
                    <PipelineStep step="3" title="LTR Matching" icon={'\u{1F3AF}'} color="#10b981" delay={0.16}
                        desc="BM25 + 8-dim feature vector, min-max normalization, confidence intervals" />
                    <PipelineStep step="4" title="Feedback Loop" icon={'\u{1F501}'} color="#f59e0b" delay={0.24}
                        desc={`Temporal decay learning - user ${'\u{1F44D}'}/${'\u{1F44E}'} reinjects into ranking weight`} />
                </div>
            </div>

            {/* Charts Row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="card" style={{ padding: 24 }}>
                    <h4 style={{ fontSize: 14, fontWeight: 700, color: '#f0f4ff', marginBottom: 18 }}>Top Skills in Pool</h4>
                    {loading
                        ? <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}><Spinner /></div>
                        : skillData.length > 0 ? <BarChart data={skillData} color="linear-gradient(90deg, #3d84f5, #60a0ff)" />
                            : <p style={{ color: '#4d6080', fontSize: 12 }}>No data yet</p>}
                </div>
                <div className="card" style={{ padding: 24 }}>
                    <h4 style={{ fontSize: 14, fontWeight: 700, color: '#f0f4ff', marginBottom: 18 }}>Domain Distribution</h4>
                    {loading
                        ? <div style={{ display: 'flex', justifyContent: 'center', padding: 24 }}><Spinner /></div>
                        : domainData.length > 0 ? <DonutChart data={domainData} size={120} />
                            : <p style={{ color: '#4d6080', fontSize: 12 }}>No data yet</p>}
                </div>
            </div>

            {/* Tenders + Quick Actions */}
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
                {/* Recent Tenders */}
                <div className="card" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                        <h3 style={{ fontSize: 15, fontWeight: 700, color: '#f0f4ff' }}>Active Opportunities</h3>
                        <Button variant="ghost" onClick={() => onNavigate('tenders')} size="sm">{`View All ${'\u2192'}`}</Button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {loading
                            ? [1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 60, borderRadius: 10 }} />)
                            : tenders.map((t, i) => (
                                <div key={t.id} style={{
                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                    padding: '14px 16px', borderRadius: 10, background: 'rgba(255,255,255,0.02)',
                                    border: '1px solid rgba(255,255,255,0.04)', animation: `fadeInUp 0.4s ease-out ${i * 0.08}s both`,
                                    cursor: 'pointer', transition: 'border-color 0.2s',
                                }}
                                    onClick={() => onNavigate('tenders')}
                                    onMouseEnter={e => e.currentTarget.style.borderColor = 'rgba(61,132,245,0.2)'}
                                    onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)'}>
                                    <div>
                                        <p style={{ fontSize: 13, fontWeight: 700, color: '#f0f4ff', marginBottom: 3 }}>{t.title}</p>
                                        <p style={{ fontSize: 11, color: '#4d6080' }}>{t.organization}</p>
                                    </div>
                                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                        <Badge text="Open" color="emerald" />
                                    </div>
                                </div>
                            ))}
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="card" style={{ padding: 24 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: '#f0f4ff', marginBottom: 16 }}>Quick Actions</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {[
                            { key: 'tenders', icon: '\u{1F50D}', label: 'Analyze Tender', sub: 'NER + Classification', color: '#3d84f5' },
                            { key: 'matching', icon: '\u{1F3AF}', label: 'Match Profiles', sub: 'Learning-to-Rank', color: '#60a0ff' },
                            { key: 'documents', icon: '\u{1F4DD}', label: 'Generate Docs', sub: 'AI Template Engine', color: '#10b981' },
                        ].map(({ key, icon, label, sub, color }) => (
                            <button key={key} onClick={() => onNavigate(key)} style={{
                                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10,
                                background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)',
                                cursor: 'pointer', textAlign: 'left', transition: 'all 0.2s', width: '100%',
                            }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor = `${color}40`; e.currentTarget.style.background = `${color}0a`; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.04)'; e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}>
                                <span style={{ fontSize: 20, width: 34, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, background: `${color}18` }}>{icon}</span>
                                <div>
                                    <p style={{ fontSize: 13, fontWeight: 700, color: '#f0f4ff' }}>{label}</p>
                                    <p style={{ fontSize: 11, color: '#4d6080' }}>{sub}</p>
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Experience Distribution */}
                    {expData.length > 0 && (
                        <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                            <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>Experience Spread</p>
                            {expData.map((d, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                                    <span style={{ fontSize: 10, color: '#8da4c8', width: 40 }}>{d.label}</span>
                                    <div style={{ flex: 1, height: 5, background: 'rgba(255,255,255,0.04)', borderRadius: 3 }}>
                                        <div style={{ height: '100%', width: `${(d.value / (analytics?.total_profiles || 1)) * 100}%`, background: `linear-gradient(90deg, #60a0ff, #a78bfa)`, borderRadius: 3 }} />
                                    </div>
                                    <span style={{ fontSize: 10, fontWeight: 700, color: '#a78bfa' }}>{d.value}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}


