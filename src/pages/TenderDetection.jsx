/**
 * SmartTender AI â€” Tender Detection
 * Premium UI with NER results, radar visualization, classification detail
 */
import { useState, useEffect } from 'react';
import { Button, Badge, ScoreGauge, SkillTag, ConfidencePill, Spinner, InfoRow, SectionTitle } from '../components/ui/UIComponents';
import { api } from '../services/api';

// â”€â”€ Skill Radar (SVG polygon) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function SkillRadar({ must_have = [] }) {
    const skills = [...must_have.slice(0, 6)];
    while (skills.length < 6) skills.push('');
    const n = skills.length;
    const R = 70, cx = 90, cy = 90;
    const angle = (i) => ((i * 2 * Math.PI) / n) - Math.PI / 2;
    const pt = (i, r) => ({ x: cx + r * Math.cos(angle(i)), y: cy + r * Math.sin(angle(i)) });
    const pseudo = (skill, i) => {
        const seed = `${skill}-${i}`;
        let h = 0;
        for (let k = 0; k < seed.length; k += 1) {
            h = (h * 31 + seed.charCodeAt(k)) % 1000;
        }
        return h / 1000;
    };

    const radii = [R * 0.25, R * 0.5, R * 0.75, R];
    const polygonPoints = skills.map((s, i) => {
        const r = s ? R * (0.4 + pseudo(s, i) * 0.6) : 0;
        return pt(i, r);
    }).map(p => `${p.x},${p.y}`).join(' ');

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <svg width={180} height={180} style={{ overflow: 'visible' }}>
                {/* Grid rings */}
                {radii.map((r, i) => (
                    <polygon key={i} points={skills.map((_, si) => { const p = pt(si, r); return `${p.x},${p.y}`; }).join(' ')}
                        fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
                ))}
                {/* Axes */}
                {skills.map((_, i) => {
                    const p = pt(i, R);
                    return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />;
                })}
                {/* Data polygon */}
                <polygon points={polygonPoints} fill="rgba(61,132,245,0.15)" stroke="#3d84f5" strokeWidth="1.5" opacity={0.8} />
                {/* Labels */}
                {skills.map((s, i) => {
                    const p = pt(i, R + 16);
                    return s ? (
                        <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle"
                            fill="#8da4c8" fontSize="8" fontWeight="600" fontFamily="Inter">{s.length > 10 ? s.slice(0, 10) + '...' : s}</text>
                    ) : null;
                })}
                {/* Center dot */}
                <circle cx={cx} cy={cy} r={3} fill="#3d84f5" opacity={0.6} />
            </svg>
            <p style={{ fontSize: 10, color: '#4d6080', marginTop: -4 }}>Skills Radar</p>
        </div>
    );
}

// â”€â”€ Complexity Meter â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function ComplexityBar({ level }) {
    const levels = { 'Faible': 1, 'Moyen': 2, 'Eleve': 3, 'Tres Eleve': 4 };
    const colors = ['#34d399', '#fbbf24', '#fb923c', '#f43f5e'];
    const n = levels[level] || 2;
    return (
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
            {[1, 2, 3, 4].map(i => (
                <div key={i} style={{ width: 18, height: 6, borderRadius: 3, background: i <= n ? colors[n - 1] : 'rgba(255,255,255,0.08)', boxShadow: i <= n ? `0 0 6px ${colors[n - 1]}80` : 'none', transition: 'all 0.3s' }} />
            ))}
            <span style={{ fontSize: 11, marginLeft: 6, color: colors[n - 1], fontWeight: 700 }}>{level}</span>
        </div>
    );
}

export default function TenderDetection() {
    const [tenderText, setTenderText] = useState('');
    const [result, setResult] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [error, setError] = useState(null);
    const [sampleTenders, setSampleTenders] = useState([]);
    const [selectedSample, setSelectedSample] = useState(null);
    const [charCount, setCharCount] = useState(0);

    useEffect(() => {
        api.getTenders().then(d => setSampleTenders(d.tenders)).catch(console.error);
    }, []);

    const handleAnalyze = async () => {
        if (!tenderText.trim()) return;
        setIsAnalyzing(true); setError(null);
        try {
            const response = await api.analyzeTender(tenderText);
            setResult(response.analysis);
        } catch {
            setError('Failed to reach AI backend. Ensure FastAPI is running on port 8001.');
        } finally { setIsAnalyzing(false); }
    };

    const loadSample = (tender) => {
        setTenderText(tender.description);
        setSelectedSample(tender.id);
        setResult(null); setError(null);
        setCharCount(tender.description.length);
    };

    const confidence = result ? Math.round((result.confidence || 0) * 100) : 0;
    const classification = result?.classification || {};

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Input Panel */}
            <div className="card" style={{ padding: 28 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
                    <div>
                        <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f0f4ff' }}>Paste Tender / RFP Document</h3>
                        <p style={{ fontSize: 12, color: '#4d6080', marginTop: 3 }}>Hybrid AI: LLM extraction (if API key) + Advanced heuristic fallback</p>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {sampleTenders.slice(0, 4).map(t => (
                            <button key={t.id} onClick={() => loadSample(t)} style={{
                                padding: '6px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s',
                                background: selectedSample === t.id ? 'rgba(61,132,245,0.15)' : 'rgba(255,255,255,0.04)',
                                border: `1px solid ${selectedSample === t.id ? 'rgba(61,132,245,0.4)' : 'rgba(255,255,255,0.08)'}`,
                                color: selectedSample === t.id ? '#60a0ff' : '#8da4c8',
                            }}>
                                {'\u{1F4C4}'} {t.title.split(' ')[0]}
                            </button>
                        ))}
                    </div>
                </div>

                <textarea value={tenderText}
                    onChange={e => { setTenderText(e.target.value); setResult(null); setError(null); setCharCount(e.target.value.length); }}
                    placeholder="Paste your tender, job description, or RFP text here to activate the AI extraction pipeline..."
                    className="input-dark"
                    style={{ width: '100%', height: 220, padding: '16px', resize: 'vertical', lineHeight: 1.7, fontFamily: 'inherit' }} />

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 }}>
                    <span style={{ fontSize: 11, color: '#2a3650' }}>{charCount.toLocaleString()} characters</span>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <Button variant="ghost" size="sm" onClick={() => { setTenderText(''); setResult(null); setSelectedSample(null); setError(null); setCharCount(0); }}>Clear</Button>
                        <Button onClick={handleAnalyze} disabled={!tenderText.trim() || isAnalyzing} size="md">
                            {isAnalyzing ? <><Spinner size={14} color="white" /> Analyzing...</> : '\u26A1 Analyze Tender'}
                        </Button>
                    </div>
                </div>
                {error && <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 8, background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)', fontSize: 12, color: '#fb7185', fontWeight: 600 }}>{error}</div>}
            </div>

            {/* Results */}
            {result && (
                <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20, animation: 'fadeInUp 0.4s ease-out' }}>

                    {/* Left: Score + Radar */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                            <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Extraction Confidence</p>
                            <ScoreGauge score={confidence} size={110} />
                            <ConfidencePill confidence={result.confidence || 0} />
                            <div style={{ width: '100%', paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                <InfoRow label="Mode" value={result.extraction_mode === 'llm' ? '\u{1F916} LLM' : '\u2699 Heuristic'} />
                                <InfoRow label="Skills Extracted" value={`${result.must_have_skills.length + result.nice_to_have_skills.length} total`} />
                                <InfoRow label="Must-Have" value={result.must_have_skills.length} />
                                <InfoRow label="Nice-to-Have" value={result.nice_to_have_skills.length} />
                            </div>
                        </div>

                        <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <SkillRadar must_have={result.must_have_skills.map(s => typeof s === 'string' ? s : s.canonical)} />
                        </div>
                    </div>

                    {/* Right: Details */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

                        {/* Skills Grid */}
                        <div className="card" style={{ padding: 24 }}>
                            <SectionTitle>Required Competencies</SectionTitle>
                            {result.must_have_skills.length > 0 && (
                                <div style={{ marginBottom: 18 }}>
                                    <p style={{ fontSize: 11, fontWeight: 700, color: '#fb7185', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>{'\u{1F534}'} Must Have</p>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                        {result.must_have_skills.map((s, i) => <SkillTag key={i} skill={typeof s === 'string' ? s : s.canonical} isMatched={true} />)}
                                    </div>
                                </div>
                            )}
                            {result.nice_to_have_skills.length > 0 && (
                                <div>
                                    <p style={{ fontSize: 11, fontWeight: 700, color: '#8da4c8', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>{'\u26AA'} Nice to Have</p>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                                        {result.nice_to_have_skills.map((s, i) => <SkillTag key={i} skill={typeof s === 'string' ? s : s.canonical} isMatched={false} />)}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Metadata Grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                            <div className="card" style={{ padding: 20 }}>
                                <SectionTitle>Role & Profile</SectionTitle>
                                <InfoRow label="Role" value={result.role} icon={'\u{1F464}'} />
                                <InfoRow label="Seniority" value={result.seniority} icon={'\u2B50'} />
                                <InfoRow label="Contract" value={result.contract_type} icon={'\u{1F4CB}'} />
                                <InfoRow label="Languages" value={(result.languages_required || []).join(', ')} icon={'\u{1F310}'} />
                            </div>
                            <div className="card" style={{ padding: 20 }}>
                                <SectionTitle>Project Details</SectionTitle>
                                <InfoRow label="Location" value={result.location} icon={'\u{1F4CD}'} />
                                <InfoRow label="Duration" value={result.duration_months ? `${result.duration_months} months` : 'Not specified'} icon={'\u{1F4C5}'} />
                                <InfoRow label="Budget" value={result.budget_range} icon={'\u{1F4B0}'} />
                            </div>
                        </div>

                        {/* Classification */}
                        {classification && Object.keys(classification).length > 0 && (
                            <div className="card" style={{ padding: 24 }}>
                                <SectionTitle>AI Classification</SectionTitle>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                                    <div style={{ padding: '14px', background: 'rgba(61,132,245,0.06)', borderRadius: 10, border: '1px solid rgba(61,132,245,0.15)' }}>
                                        <p style={{ fontSize: 10, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', marginBottom: 8 }}>Domain</p>
                                        <Badge text={classification.primary_domain || 'â€”'} color="primary" />
                                    </div>
                                    <div style={{ padding: '14px', background: 'rgba(139,92,246,0.06)', borderRadius: 10, border: '1px solid rgba(139,92,246,0.15)' }}>
                                        <p style={{ fontSize: 10, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', marginBottom: 8 }}>Mission Type</p>
                                        <Badge text={classification.mission_type || 'â€”'} color="violet" />
                                    </div>
                                    <div style={{ padding: '14px', background: 'rgba(245,158,11,0.06)', borderRadius: 10, border: '1px solid rgba(245,158,11,0.15)' }}>
                                        <p style={{ fontSize: 10, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', marginBottom: 8 }}>Complexity</p>
                                        <ComplexityBar level={classification.complexity || 'Moyen'} />
                                    </div>
                                </div>
                                {classification.inetum_score !== undefined && (
                                    <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                        <span style={{ fontSize: 12, color: '#4d6080' }}>Inetum Relevance Score</span>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                            <div style={{ width: 120, height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 3 }}>
                                                <div style={{ height: '100%', width: `${Math.round(classification.inetum_score * 100)}%`, background: 'linear-gradient(90deg, #10b981, #34d399)', borderRadius: 3 }} />
                                            </div>
                                            <span style={{ fontSize: 13, fontWeight: 800, color: '#34d399' }}>{Math.round((classification.inetum_score || 0) * 100)}%</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Keywords */}
                        {result.keywords?.length > 0 && (
                            <div className="card" style={{ padding: 20 }}>
                                <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Top Keywords</p>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                    {result.keywords.slice(0, 15).map((kw, i) => (
                                        <span key={i} style={{ padding: '3px 10px', borderRadius: 6, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', fontSize: 11, color: '#8da4c8' }}>{kw}</span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}


