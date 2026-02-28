/**
 * SmartTender AI — Settings (Premium)
 * API health check, system info, config management
 */
import { useState, useEffect } from 'react';
import { Button, Badge, Spinner } from '../components/ui/UIComponents';
import { api } from '../services/api';

const API_BASE = 'http://localhost:8001/api';

export default function Settings() {
    const [companyName, setCompanyName] = useState('Inetum Tunisie');
    const [email, setEmail] = useState('meriem.gasmi@inetum.com');
    const [region, setRegion] = useState('Tunisia, EMEA');
    const [groqKey, setGroqKey] = useState(localStorage.getItem('groq_api_key') || '');
    const [saved, setSaved] = useState(false);
    const [healthStatus, setHealthStatus] = useState(null);
    const [checkingHealth, setCheckingHealth] = useState(false);
    const [feedbackStats, setFeedbackStats] = useState(null);
    const [metrics, setMetrics] = useState(null);

    useEffect(() => {
        api.getFeedbackStats().then(setFeedbackStats).catch(() => null);
        api.getMetrics().then(setMetrics).catch(() => null);
    }, []);

    const handleSave = () => {
        localStorage.setItem('groq_api_key', groqKey);
        setSaved(true); setTimeout(() => setSaved(false), 2500);
    };

    const checkHealth = async () => {
        setCheckingHealth(true); setHealthStatus(null);
        const endpoints = [
            { name: 'Tenders API', url: `${API_BASE}/tenders` },
            { name: 'Profiles API', url: `${API_BASE}/profiles` },
            { name: 'Taxonomy API', url: `${API_BASE}/taxonomy` },
            { name: 'Analytics API', url: `${API_BASE}/analytics/summary` },
            { name: 'Feedback Stats', url: `${API_BASE}/feedback/stats` },
        ];
        const results = await Promise.all(endpoints.map(async ep => {
            const start = Date.now();
            try {
                const r = await fetch(ep.url, { signal: AbortSignal.timeout(3000) });
                return { ...ep, ok: r.ok, ms: Date.now() - start };
            } catch { return { ...ep, ok: false, ms: Date.now() - start }; }
        }));
        setHealthStatus(results);
        setCheckingHealth(false);
    };

    const clearFeedback = async () => {
        if (!confirm('Clear all feedback data? This will reset the learning loop.')) return;
        try {
            await fetch(`${API_BASE}/feedback/all`, { method: 'DELETE' });
            setFeedbackStats(null);
            alert('Feedback cleared.');
        } catch { alert('Could not clear feedback via API. Check backend.'); }
    };

    const inputStyle = {
        width: '100%', padding: '10px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)', color: '#f0f4ff', fontSize: 13, outline: 'none',
        fontFamily: 'Inter, sans-serif', transition: 'border-color 0.2s',
    };
    const labelStyle = { fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 6 };
    const sectionTitleStyle = { fontSize: 15, fontWeight: 700, color: '#f0f4ff', marginBottom: 18 };

    return (
        <div style={{ maxWidth: 780, display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Company Profile */}
            <div className="card" style={{ padding: 26 }}>
                <h3 style={sectionTitleStyle}>Company Profile</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {[
                        { label: 'Company Name', value: companyName, set: setCompanyName, type: 'text' },
                        { label: 'Contact Email', value: email, set: setEmail, type: 'email' },
                        { label: 'Region', value: region, set: setRegion, type: 'text' },
                    ].map(({ label, value, set, type }) => (
                        <div key={label}>
                            <label style={labelStyle}>{label}</label>
                            <input type={type} value={value} onChange={e => set(e.target.value)} style={inputStyle}
                                onFocus={e => e.target.style.borderColor = 'rgba(61,132,245,0.5)'}
                                onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'} />
                        </div>
                    ))}
                    <div>
                        <label style={labelStyle}>Groq API Key (optional — enables LLM NER)</label>
                        <input type="password" value={groqKey} onChange={e => setGroqKey(e.target.value)}
                            placeholder="gsk_..." style={inputStyle}
                            onFocus={e => e.target.style.borderColor = 'rgba(61,132,245,0.5)'}
                            onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'} />
                        <p style={{ fontSize: 10, color: '#2a3650', marginTop: 5 }}>Free tier available at console.groq.com — enables llama-3.1-8b-instant NER extraction</p>
                    </div>
                    <Button onClick={handleSave} size="md">{saved ? '✓ Saved!' : 'Save Settings'}</Button>
                </div>
            </div>

            {/* Backend Health Check */}
            <div className="card" style={{ padding: 26 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                    <h3 style={sectionTitleStyle}>Backend Health Check</h3>
                    <Button onClick={checkHealth} disabled={checkingHealth} size="sm" variant="secondary">
                        {checkingHealth ? <><Spinner size={12} /> Checking...</> : '⚡ Check Status'}
                    </Button>
                </div>

                {healthStatus ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {healthStatus.map((ep, i) => (
                            <div key={i} style={{
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', borderRadius: 8,
                                background: ep.ok ? 'rgba(16,185,129,0.05)' : 'rgba(244,63,94,0.05)',
                                border: `1px solid ${ep.ok ? 'rgba(16,185,129,0.2)' : 'rgba(244,63,94,0.2)'}`,
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: ep.ok ? '#34d399' : '#fb7185', flexShrink: 0 }} />
                                    <span style={{ fontSize: 12, fontWeight: 600, color: '#f0f4ff' }}>{ep.name}</span>
                                </div>
                                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                                    <span style={{ fontSize: 11, color: '#4d6080' }}>{ep.ms}ms</span>
                                    <Badge text={ep.ok ? 'OK' : 'ERROR'} color={ep.ok ? 'emerald' : 'rose'} />
                                </div>
                            </div>
                        ))}
                        <p style={{ fontSize: 10, color: '#2a3650', marginTop: 4 }}>
                            {healthStatus.every(e => e.ok) ? '✓ All systems operational' : 'Ensure FastAPI is running: uvicorn backend.main:app --port 8001 --reload'}
                        </p>
                    </div>
                ) : (
                    <p style={{ fontSize: 12, color: '#4d6080' }}>Click "Check Status" to verify all backend endpoints are responding.</p>
                )}
            </div>

            {/* Feedback Management */}
            <div className="card" style={{ padding: 26 }}>
                <h3 style={sectionTitleStyle}>Feedback Loop Management</h3>
                <div style={{ display: 'flex', gap: 40, marginBottom: 18 }}>
                    {[
                        { label: 'Total Feedbacks', value: feedbackStats?.total_feedbacks || 0 },
                        { label: 'Positive Rate', value: `${feedbackStats?.positive_rate || 0}%` },
                        { label: 'Profiles Rated', value: feedbackStats?.profiles_with_feedback || 0 },
                    ].map(({ label, value }) => (
                        <div key={label}>
                            <p style={{ fontSize: 10, color: '#4d6080', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{label}</p>
                            <p style={{ fontSize: 22, fontWeight: 800, color: '#f0f4ff', fontFamily: 'Space Grotesk, sans-serif' }}>{value}</p>
                        </div>
                    ))}
                </div>
                <Button variant="danger" size="sm" onClick={clearFeedback}>🗑 Clear All Feedback Data</Button>
            </div>

            {/* Observability */}
            <div className="card" style={{ padding: 26 }}>
                <h3 style={sectionTitleStyle}>Observability</h3>
                {metrics ? (
                    <div style={{ display: 'flex', gap: 40, marginBottom: 18 }}>
                        {[
                            { label: 'Uptime (s)', value: metrics.uptime_sec || 0 },
                            { label: 'Requests', value: metrics.requests_total || 0 },
                            { label: 'Errors', value: metrics.errors_total || 0 },
                            { label: 'Avg Latency', value: `${metrics.avg_latency_ms || 0} ms` },
                        ].map(({ label, value }) => (
                            <div key={label}>
                                <p style={{ fontSize: 10, color: '#4d6080', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{label}</p>
                                <p style={{ fontSize: 22, fontWeight: 800, color: '#f0f4ff', fontFamily: 'Space Grotesk, sans-serif' }}>{value}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p style={{ fontSize: 12, color: '#4d6080' }}>Metrics unavailable.</p>
                )}
            </div>

            {/* System Information */}
            <div className="card" style={{ padding: 26 }}>
                <h3 style={sectionTitleStyle}>System Information</h3>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {[
                        ['Platform', 'SmartTender AI'],
                        ['Version', 'v3.0.0 — Challenge Edition'],
                        ['AI Architecture', '4-Layer Pipeline (NER · Classifier · LTR · Feedback)'],
                        ['NER Engine', 'Heuristic + Groq LLM (llama-3.1-8b-instant)'],
                        ['Ranking', 'Okapi BM25 + Learning-to-Rank (8-dim features)'],
                        ['Embeddings', 'SentenceTransformer all-MiniLM-L6-v2'],
                        ['Confidence', 'Variance-based interval estimation'],
                        ['Frontend', 'React 19 + Vite 7 + TailwindCSS 4'],
                        ['Backend', 'FastAPI 0.111 + Python 3.11'],
                        ['License', 'Inetum Hackathon Challenge 2026'],
                    ].map(([label, value], i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', alignItems: 'center' }}>
                            <span style={{ fontSize: 12, color: '#4d6080' }}>{label}</span>
                            <span style={{ fontSize: 12, fontWeight: 600, color: '#8da4c8', maxWidth: '55%', textAlign: 'right' }}>{value}</span>
                        </div>
                    ))}
                </div>
                <div style={{ marginTop: 18, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {['AI-Powered', '4-Layer Architecture', 'BM25 + LTR', 'Semantic Embeddings', 'Feedback Loop', 'NER Extraction'].map(t => (
                        <Badge key={t} text={t} color="primary" />
                    ))}
                </div>
            </div>

            {/* About */}
            <div className="card" style={{ padding: 26, background: 'linear-gradient(135deg, rgba(61,132,245,0.06), rgba(139,92,246,0.04))' }}>
                <h3 style={sectionTitleStyle}>About SmartTender AI</h3>
                <p style={{ fontSize: 13, color: '#8da4c8', lineHeight: 1.8, marginBottom: 16 }}>
                    SmartTender AI was designed for <strong style={{ color: '#f0f4ff' }}>Inetum's 2026 Innovation Challenge</strong> to automate the entire tendering workflow.
                    It integrates <strong style={{ color: '#f0f4ff' }}>smart tender detection</strong> (NER extraction + multi-label TF-IDF classification),
                    <strong style={{ color: '#f0f4ff' }}> automated CV-to-requirement matching</strong> (Okapi BM25 + 8-dimensional Learning-to-Rank with semantic embeddings),
                    and <strong style={{ color: '#f0f4ff' }}>AI-assisted document generation</strong> — all powered by a continuous feedback loop
                    using temporal decay to optimize ranking accuracy over time.
                </p>
                <p style={{ fontSize: 11, color: '#4d6080' }}>Built with ❤ by the SmartTender team · Inetum Tunisie · February 2026</p>
            </div>
        </div>
    );
}
