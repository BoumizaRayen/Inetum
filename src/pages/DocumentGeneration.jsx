/**
 * SmartTender AI â€” Document Generation (Premium)
 * iframe preview, print support, animated 3-step workflow
 */
import { useState, useEffect, useRef } from 'react';
import { Button, Badge, Spinner, SectionTitle, EmptyState } from '../components/ui/UIComponents';
import { api } from '../services/api';

const DOC_TYPES = [
    { id: 'cv', label: 'Technical CV', icon: '\u{1F464}', desc: 'Tailored consultant resume with skills & certifications', color: '#3d84f5' },
    { id: 'proposal', label: 'Commercial Proposal', icon: '\u{1F4CB}', desc: 'Full methodology, timeline & expert presentation', color: '#60a0ff' },
    { id: 'cover', label: 'Cover Letter', icon: '\u2709', desc: 'Executive summary & formal candidacy letter', color: '#10b981' },
];

function StepHeader({ number, label, done }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <div style={{
                width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                background: done ? 'rgba(16,185,129,0.2)' : 'rgba(61,132,245,0.15)',
                border: `1px solid ${done ? 'rgba(16,185,129,0.4)' : 'rgba(61,132,245,0.3)'}`,
                fontSize: 12, fontWeight: 800, color: done ? '#34d399' : '#60a0ff',
            }}>{done ? '\u2713' : number}</div>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: '#f0f4ff' }}>{label}</h3>
        </div>
    );
}

export default function DocumentGeneration() {
    const [sampleTenders, setSampleTenders] = useState([]);
    const [selectedTender, setSelectedTender] = useState(null);
    const [tenderAnalysis, setTenderAnalysis] = useState(null);
    const [matchedProfiles, setMatchedProfiles] = useState([]);
    const [selectedProfile, setSelectedProfile] = useState(null);
    const [docType, setDocType] = useState('cv');
    const [generatedHtml, setGeneratedHtml] = useState(null);
    const [generating, setGenerating] = useState(false);
    const [loadingProfiles, setLoadingProfiles] = useState(false);
    const [error, setError] = useState(null);
    const iframeRef = useRef(null);

    useEffect(() => {
        api.getTenders().then(d => setSampleTenders(d.tenders)).catch(console.error);
    }, []);

    const handleSelectTender = async (tender) => {
        setSelectedTender(tender); setSelectedProfile(null); setGeneratedHtml(null); setError(null);
        setLoadingProfiles(true);
        try {
            const [analysisRes] = await Promise.all([api.analyzeTender(tender.description)]);
            setTenderAnalysis(analysisRes.analysis);
            const matchRes = await api.matchProfiles(analysisRes.analysis);
            setMatchedProfiles(matchRes.ranked_profiles || []);
        } catch { setError('Backend connection failed. Start FastAPI on port 8001.'); }
        finally { setLoadingProfiles(false); }
    };

    const handleGenerate = async () => {
        if (!selectedTender || !tenderAnalysis) return;
        setGenerating(true); setError(null);
        try {
            const pId = selectedProfile ? (selectedProfile.profile?.id || selectedProfile.id) : matchedProfiles[0]?.profile?.id;
            const res = await api.generateDocument(docType, pId, tenderAnalysis);
            setGeneratedHtml(res.html);
            setTimeout(() => {
                if (iframeRef.current) {
                    const doc = iframeRef.current.contentDocument;
                    doc.open(); doc.write(res.html); doc.close();
                }
            }, 100);
        } catch { setError('Document generation failed.'); }
        finally { setGenerating(false); }
    };

    const handleDownload = () => {
        if (!generatedHtml) return;
        const blob = new Blob([generatedHtml], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `SmartTender_${docType}_${Date.now()}.html`; a.click();
        URL.revokeObjectURL(url);
    };

    const handlePrint = () => {
        if (iframeRef.current) iframeRef.current.contentWindow.print();
    };

    const step1Done = !!selectedTender;
    const step2Done = step1Done;
    const step3Done = step1Done && (docType === 'cover' || !!selectedProfile);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* 3-step wizard */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>

                {/* Step 1 â€” Tender */}
                <div className="card" style={{ padding: 22 }}>
                    <StepHeader number="1" label="Select Tender" done={step1Done} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {sampleTenders.map(t => (
                            <button key={t.id} onClick={() => handleSelectTender(t)} style={{
                                padding: '12px 14px', borderRadius: 8, textAlign: 'left', cursor: 'pointer', transition: 'all 0.2s', width: '100%',
                                border: `1px solid ${selectedTender?.id === t.id ? 'rgba(61,132,245,0.4)' : 'rgba(255,255,255,0.06)'}`,
                                background: selectedTender?.id === t.id ? 'rgba(61,132,245,0.08)' : 'rgba(255,255,255,0.02)',
                            }}>
                                <p style={{ fontSize: 12, fontWeight: 700, color: '#f0f4ff', lineHeight: 1.3 }}>{t.title}</p>
                                <p style={{ fontSize: 10, color: '#4d6080', marginTop: 3 }}>{t.organization}</p>
                            </button>
                        ))}
                        {loadingProfiles && <div style={{ display: 'flex', justifyContent: 'center', padding: 8 }}><Spinner size={14} /></div>}
                    </div>
                    {error && <p style={{ fontSize: 10, color: '#fb7185', marginTop: 10 }}>{error}</p>}
                </div>

                {/* Step 2 â€” Document type */}
                <div className="card" style={{ padding: 22 }}>
                    <StepHeader number="2" label="Document Type" done={step2Done} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {DOC_TYPES.map(t => (
                            <button key={t.id} onClick={() => { setDocType(t.id); setGeneratedHtml(null); }} style={{
                                display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 8, textAlign: 'left', cursor: 'pointer', transition: 'all 0.2s', width: '100%',
                                border: `1px solid ${docType === t.id ? `${t.color}4D` : 'rgba(255,255,255,0.06)'}`,
                                background: docType === t.id ? `${t.color}0F` : 'rgba(255,255,255,0.02)',
                            }}>
                                <span style={{ fontSize: 22, width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, background: `${t.color}18`, flexShrink: 0 }}>{t.icon}</span>
                                <div>
                                    <p style={{ fontSize: 12, fontWeight: 700, color: '#f0f4ff' }}>{t.label}</p>
                                    <p style={{ fontSize: 10, color: '#4d6080', marginTop: 2, lineHeight: 1.3 }}>{t.desc}</p>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Step 3 â€” Expert + Generate */}
                <div className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column' }}>
                    <StepHeader number="3" label="Expert & Generate" done={step3Done} />

                    {docType !== 'cover' && matchedProfiles.length > 0 && (
                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
                            <p style={{ fontSize: 10, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>Top Matched Experts</p>
                            {matchedProfiles.slice(0, 4).map(mr => {
                                const p = mr.profile;
                                const isSelected = (selectedProfile?.profile?.id || selectedProfile?.id) === p?.id;
                                return (
                                    <button key={p?.id} onClick={() => { setSelectedProfile(mr); setGeneratedHtml(null); }} style={{
                                        display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', borderRadius: 8, cursor: 'pointer', transition: 'all 0.2s', width: '100%',
                                        border: `1px solid ${isSelected ? 'rgba(61,132,245,0.4)' : 'rgba(255,255,255,0.06)'}`,
                                        background: isSelected ? 'rgba(61,132,245,0.08)' : 'rgba(255,255,255,0.02)',
                                    }}>
                                        <div>
                                            <p style={{ fontSize: 12, fontWeight: 700, color: '#f0f4ff', textAlign: 'left' }}>{p?.full_name}</p>
                                            <p style={{ fontSize: 10, color: '#4d6080', textAlign: 'left' }}>{p?.title}</p>
                                        </div>
                                        <span style={{ fontSize: 12, fontWeight: 800, color: (mr.overall_pct || 0) > 60 ? '#34d399' : '#fbbf24', fontFamily: 'Space Grotesk, sans-serif' }}>{mr.overall_pct || 0}%</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {docType === 'cover' && (
                        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.7 }}>
                            <p style={{ fontSize: 12, color: '#4d6080', textAlign: 'center' }}>Cover letter uses the top-ranked profile automatically</p>
                        </div>
                    )}

                    <Button onClick={handleGenerate} disabled={!selectedTender || generating || (docType !== 'cover' && !selectedProfile)} style={{ width: '100%', marginTop: 'auto' }}>
                        {generating ? <><Spinner size={14} color="white" /> Generating...</> : '\u2728 Generate Document'}
                    </Button>
                </div>
            </div>

            {/* Document Preview */}
            {generatedHtml && (
                <div className="card" style={{ overflow: 'hidden', animation: 'fadeInUp 0.4s ease-out' }}>
                    <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.02)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <Badge text={docType.toUpperCase()} color="primary" />
                            <span style={{ fontSize: 14, fontWeight: 700, color: '#f0f4ff' }}>Document Preview</span>
                            <span style={{ fontSize: 11, color: '#4d6080' }}>AI-generated {'\u2022'} {new Date().toLocaleTimeString()}</span>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <Button variant="secondary" size="sm" onClick={handlePrint}>{'\u{1F5A8}'} Print</Button>
                            <Button variant="secondary" size="sm" onClick={handleDownload}>{'\u2B07'} Download HTML</Button>
                        </div>
                    </div>
                    <div style={{ background: '#f8fafc', padding: 0, height: 680 }}>
                        <iframe ref={iframeRef} title="Document Preview" style={{ width: '100%', height: '100%', border: 'none' }}
                            srcDoc={generatedHtml} />
                    </div>
                </div>
            )}
        </div>
    );
}


