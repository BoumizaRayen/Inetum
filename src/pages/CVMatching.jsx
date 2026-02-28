/**
 * SmartTender AI â€” CV Matching (Premium)
 * Feature importance bars, confidence intervals, compare mode, skill recommendations
 */
import { useState, useEffect } from 'react';
import { Button, Badge, ScoreGauge, SkillTag, FeatureBar, ConfidencePill, Spinner, SectionTitle, EmptyState } from '../components/ui/UIComponents';
import { api } from '../services/api';

// â”€â”€ Compare Panel â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function ComparePanel({ profiles, onClose }) {
    const [a, b] = profiles;
    const featureKeys = ['bm25_score', 'semantic_score', 'jaccard_score', 'experience_score', 'cert_bonus', 'feedback_score'];
    const labels = { bm25_score: 'BM25', semantic_score: 'Semantic', jaccard_score: 'Jaccard', experience_score: 'Experience', cert_bonus: 'Certs', feedback_score: 'Feedback' };
    const colors = { bm25_score: '#3d84f5', semantic_score: '#60a0ff', jaccard_score: '#06b6d4', experience_score: '#10b981', cert_bonus: '#f59e0b', feedback_score: '#a78bfa' };

    return (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
            <div className="card" style={{ width: '100%', maxWidth: 760, maxHeight: '85vh', overflow: 'auto', padding: 28 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                    <h3 style={{ fontSize: 18, fontWeight: 700, color: '#f0f4ff' }}>Profile Comparison</h3>
                    <Button variant="ghost" onClick={onClose} size="sm">{'\u2715'} Close</Button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                    {[a, b].map((result, idx) => {
                        const p = result.profile || result;
                        return (
                            <div key={idx} style={{ padding: 20, borderRadius: 12, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.07)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                                    <span style={{ fontSize: 28 }}>{result.rank === 1 ? '\u{1F947}' : result.rank === 2 ? '\u{1F948}' : result.rank === 3 ? '\u{1F949}' : '\u{1F464}'}</span>
                                    <div>
                                        <p style={{ fontSize: 14, fontWeight: 700, color: '#f0f4ff' }}>{p.full_name}</p>
                                        <p style={{ fontSize: 11, color: '#4d6080' }}>{p.title} Â· {p.years_experience}y</p>
                                    </div>
                                    <ScoreGauge score={result.overall_pct || 0} size={50} />
                                </div>
                                {featureKeys.map(k => (
                                    <div key={k} style={{ marginBottom: 8 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                            <span style={{ fontSize: 10, color: '#8da4c8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{labels[k]}</span>
                                            <span style={{ fontSize: 11, fontWeight: 700, color: colors[k] }}>{Math.round((result.features?.[k] || 0) * 100)}%</span>
                                        </div>
                                        <div style={{ height: 5, background: 'rgba(255,255,255,0.05)', borderRadius: 3 }}>
                                            <div style={{ height: '100%', width: `${Math.round((result.features?.[k] || 0) * 100)}%`, background: colors[k], borderRadius: 3 }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function toBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const result = typeof reader.result === 'string' ? reader.result : '';
            const base64 = result.includes(',') ? result.split(',')[1] : result;
            resolve(base64);
        };
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
    });
}

const MAX_CV_MB = 8;
const ALLOWED_EXTENSIONS = ['pdf', 'docx'];

function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return '-';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateCVFile(file) {
    if (!file) return 'No file selected.';
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) return 'Unsupported format. Only PDF/DOCX are allowed.';
    if (file.size > MAX_CV_MB * 1024 * 1024) return `File too large. Max size is ${MAX_CV_MB} MB.`;
    return null;
}

export default function CVMatching() {
    const [sampleTenders, setSampleTenders] = useState([]);
    const [selectedTender, setSelectedTender] = useState(null);
    const [tenderAnalysis, setTenderAnalysis] = useState(null);
    const [rankedProfiles, setRankedProfiles] = useState([]);
    const [selectedProfile, setSelectedProfile] = useState(null);
    const [compareList, setCompareList] = useState([]);
    const [showCompare, setShowCompare] = useState(false);
    const [isMatching, setIsMatching] = useState(false);
    const [error, setError] = useState(null);
    const [feedbackSent, setFeedbackSent] = useState({});
    const [cvFile, setCvFile] = useState(null);
    const [parsedCV, setParsedCV] = useState(null);
    const [isCvLoading, setIsCvLoading] = useState(false);
    const [isParseLoading, setIsParseLoading] = useState(false);
    const [persistCV, setPersistCV] = useState(true);
    const [importedCVs, setImportedCVs] = useState([]);
    const [isDragOver, setIsDragOver] = useState(false);

    useEffect(() => {
        api.getTenders().then(d => setSampleTenders(d.tenders)).catch(console.error);
        api.listImportedCVs().then(d => setImportedCVs(d.profiles || [])).catch(() => null);
    }, []);

    const handleSelectTender = async (tender) => {
        setSelectedTender(tender); setSelectedProfile(null); setRankedProfiles([]);
        setError(null); setIsMatching(true); setFeedbackSent({}); setCompareList([]);
        try {
            const analysisRes = await api.analyzeTender(tender.description);
            const analysis = analysisRes.analysis;
            setTenderAnalysis(analysis);
            const matchRes = await api.matchProfiles(analysis);
            setRankedProfiles(matchRes.ranked_profiles || []);
        } catch { setError('AI Matching failed. Ensure FastAPI backend is running on port 8001.'); }
        finally { setIsMatching(false); }
    };

    const handleMatchUploadedCV = async () => {
        if (!cvFile || !selectedTender) {
            setError('Select a tender and upload a CV file first.');
            return;
        }
        const validationError = validateCVFile(cvFile);
        if (validationError) {
            setError(validationError);
            return;
        }
        setError(null);
        setIsCvLoading(true);
        setSelectedProfile(null);
        setRankedProfiles([]);
        try {
            const contentBase64 = await toBase64(cvFile);
            const res = await api.matchUploadedCV(cvFile.name, contentBase64, selectedTender.description);
            setParsedCV(res.profile || null);
            setTenderAnalysis(res.tender_analysis || null);
            const one = res.match ? [res.match] : [];
            setRankedProfiles(one);
            setSelectedProfile(one[0] || null);
            setCompareList([]);
            setShowCompare(false);
            setFeedbackSent({});
            if (persistCV) {
                await api.uploadCV(cvFile.name, contentBase64, true);
                try {
                    const list = await api.listImportedCVs();
                    setImportedCVs(list.profiles || []);
                } catch {
                    // Keep successful match even if imported list endpoint is unavailable.
                }
            }
        } catch (e) {
            setError(`CV matching failed: ${e?.message || 'unknown error'}`);
        } finally {
            setIsCvLoading(false);
        }
    };

    const handleParseCV = async () => {
        if (!cvFile) {
            setError('Upload a CV file first.');
            return;
        }
        const validationError = validateCVFile(cvFile);
        if (validationError) {
            setError(validationError);
            return;
        }
        setError(null);
        setIsParseLoading(true);
        try {
            const contentBase64 = await toBase64(cvFile);
            const res = await api.uploadCV(cvFile.name, contentBase64, persistCV);
            setParsedCV(res.profile || null);
            if (persistCV) {
                try {
                    const list = await api.listImportedCVs();
                    setImportedCVs(list.profiles || []);
                } catch {
                    // Parsing should still be considered successful.
                }
            }
        } catch (e) {
            setError(`CV parsing failed: ${e?.message || 'unknown error'}`);
        } finally {
            setIsParseLoading(false);
        }
    };

    const handleDeleteImportedCV = async (profileId) => {
        try {
            await api.deleteImportedCV(profileId);
            setImportedCVs(prev => prev.filter(p => p.id !== profileId));
        } catch (e) {
            setError(`Delete failed: ${e?.message || 'unknown error'}`);
        }
    };

    const handleCVFileSelect = (file) => {
        setError(null);
        setParsedCV(null);
        setCvFile(file || null);
        if (!file) return;
        const validationError = validateCVFile(file);
        if (validationError) setError(validationError);
    };

    const handleFeedback = async (profileId, type) => {
        try {
            await api.submitFeedback(profileId, type, tenderAnalysis ? { primary_domain: tenderAnalysis.classification?.primary_domain || '' } : null);
            setFeedbackSent(prev => ({ ...prev, [profileId]: type }));
        } catch (e) { console.error(e); }
    };

    const toggleCompare = (result) => {
        const pid = (result.profile || result).id;
        setCompareList(prev => prev.find(r => (r.profile || r).id === pid)
            ? prev.filter(r => (r.profile || r).id !== pid)
            : prev.length < 2 ? [...prev, result] : prev
        );
    };

    const MEDAL = { 1: '\u{1F947}', 2: '\u{1F948}', 3: '\u{1F949}' };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

            {/* Tender Selection */}
            <div className="card" style={{ padding: 24 }}>
                <SectionTitle badge="Couche 3 â€” LTR">Select Tender to Run AI Matching</SectionTitle>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10 }}>
                    {sampleTenders.map(t => (
                        <button key={t.id} onClick={() => handleSelectTender(t)} style={{
                            padding: '14px 16px', borderRadius: 10, textAlign: 'left', cursor: 'pointer', transition: 'all 0.2s',
                            border: `2px solid ${selectedTender?.id === t.id ? 'rgba(61,132,245,0.5)' : 'rgba(255,255,255,0.06)'}`,
                            background: selectedTender?.id === t.id ? 'rgba(61,132,245,0.08)' : 'rgba(255,255,255,0.02)',
                        }}>
                            <p style={{ fontSize: 13, fontWeight: 700, color: '#f0f4ff', lineHeight: 1.3, marginBottom: 4 }}>{t.title}</p>
                            <p style={{ fontSize: 11, color: '#4d6080' }}>{t.organization}</p>
                            {t.budget && <span style={{ display: 'inline-block', marginTop: 6, fontSize: 10, color: '#fbbf24', fontWeight: 700 }}>{'\u{1F4B0}'} {t.budget}</span>}
                        </button>
                    ))}
                </div>

                <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
                        Upload External CV (PDF/DOCX)
                    </p>
                    <div
                        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                        onDragLeave={() => setIsDragOver(false)}
                        onDrop={(e) => {
                            e.preventDefault();
                            setIsDragOver(false);
                            handleCVFileSelect(e.dataTransfer.files?.[0] || null);
                        }}
                        style={{
                            border: `1px dashed ${isDragOver ? 'rgba(61,132,245,0.7)' : 'rgba(255,255,255,0.18)'}`,
                            borderRadius: 12,
                            padding: 14,
                            background: isDragOver ? 'rgba(61,132,245,0.08)' : 'rgba(255,255,255,0.02)',
                            transition: 'all 0.2s ease',
                        }}
                    >
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                            <input
                                id="cv-upload-input"
                                type="file"
                                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                onChange={(e) => handleCVFileSelect(e.target.files?.[0] || null)}
                                style={{ display: 'none' }}
                            />
                            <label htmlFor="cv-upload-input" className="input-dark" style={{ padding: '9px 12px', minWidth: 320, cursor: 'pointer' }}>
                                {cvFile ? `${cvFile.name} - ${formatBytes(cvFile.size)}` : 'Choose CV file or drag & drop here'}
                            </label>
                            <Button size="sm" variant="secondary" onClick={handleParseCV} disabled={!cvFile || isParseLoading || isCvLoading}>
                                {isParseLoading ? 'Parsing...' : 'Parse CV'}
                            </Button>
                            <Button size="sm" onClick={handleMatchUploadedCV} disabled={!cvFile || !selectedTender || isCvLoading || isParseLoading}>
                                {isCvLoading ? 'Matching...' : 'Match CV'}
                            </Button>
                            <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => { setCvFile(null); setParsedCV(null); setError(null); }}
                                disabled={isCvLoading || isParseLoading}
                            >
                                Clear
                            </Button>
                        </div>
                        <p style={{ marginTop: 8, fontSize: 10, color: '#4d6080' }}>
                            Accepted formats: PDF, DOCX - Max size: {MAX_CV_MB} MB
                        </p>
                    </div>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 11, color: '#8da4c8' }}>
                        <input type="checkbox" checked={persistCV} onChange={(e) => setPersistCV(e.target.checked)} />
                        Save parsed CV to talent pool (persistent)
                    </label>
                    {parsedCV && (
                        <div style={{ marginTop: 10, padding: '10px 12px', borderRadius: 8, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)' }}>
                            <p style={{ fontSize: 12, color: '#34d399', fontWeight: 700 }}>
                                Parsed: {parsedCV.full_name} - {parsedCV.title} ({parsedCV.years_experience}y)
                            </p>
                            <p style={{ fontSize: 11, color: '#8da4c8', marginTop: 4 }}>
                                Skills detected: {(parsedCV.skills || []).slice(0, 8).join(', ') || 'none'}
                            </p>
                        </div>
                    )}
                </div>

                {importedCVs.length > 0 && (
                    <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                        <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>
                            Imported CVs ({importedCVs.length})
                        </p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {importedCVs.slice(0, 10).map((p) => (
                                <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                                    <div>
                                        <p style={{ fontSize: 12, fontWeight: 700, color: '#f0f4ff' }}>{p.full_name}</p>
                                        <p style={{ fontSize: 10, color: '#8da4c8' }}>{p.title} - {p.years_experience}y</p>
                                    </div>
                                    <Button size="sm" variant="danger" onClick={() => handleDeleteImportedCV(p.id)}>Delete</Button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {isMatching && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20, padding: '14px 18px', borderRadius: 10, background: 'rgba(61,132,245,0.06)', border: '1px solid rgba(61,132,245,0.15)' }}>
                        <Spinner size={16} color="#3d84f5" />
                        <div>
                            <p style={{ fontSize: 13, fontWeight: 700, color: '#60a0ff' }}>Running AI Pipeline...</p>
                            <p style={{ fontSize: 11, color: '#4d6080' }}>{'NER extraction \u2192 BM25 ranking \u2192 Semantic embeddings \u2192 Feature normalization'}</p>
                        </div>
                    </div>
                )}
                {error && <div style={{ marginTop: 16, padding: '12px 16px', borderRadius: 8, background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.2)', fontSize: 12, color: '#fb7185', fontWeight: 600 }}>{error}</div>}

                {tenderAnalysis && !isMatching && (
                    <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                        <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Extracted Requirements</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {(tenderAnalysis.must_have_skills || []).map((s, i) => <SkillTag key={`m-${i}`} skill={typeof s === 'string' ? s : s.canonical} isMatched={true} size="sm" />)}
                            {(tenderAnalysis.nice_to_have_skills || []).map((s, i) => <SkillTag key={`n-${i}`} skill={typeof s === 'string' ? s : s.canonical} isMatched={false} size="sm" />)}
                        </div>
                    </div>
                )}
            </div>

            {/* Results */}
            {rankedProfiles.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 20 }}>

                    {/* Profile List */}
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <SectionTitle badge={`${rankedProfiles.length} profiles ranked`}>Expert Rankings</SectionTitle>
                            {compareList.length === 2 && (
                                <Button onClick={() => setShowCompare(true)} size="sm">{'\u2696'} Compare Top 2</Button>
                            )}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {rankedProfiles.map((result, idx) => {
                                const profile = result.profile || result;
                                const features = result.features || {};
                                const pid = profile.id;
                                const isSelected = (selectedProfile?.profile?.id || selectedProfile?.id) === pid;
                                const inCompare = !!compareList.find(r => (r.profile || r).id === pid);

                                return (
                                    <div key={pid} style={{
                                        borderRadius: 12, border: `1px solid ${isSelected ? 'rgba(61,132,245,0.4)' : 'rgba(255,255,255,0.06)'}`,
                                        background: isSelected ? 'rgba(61,132,245,0.06)' : 'rgba(26,34,53,0.85)',
                                        cursor: 'pointer', transition: 'all 0.18s', animation: `fadeInUp 0.4s ease-out ${idx * 0.05}s both`,
                                        boxShadow: isSelected ? '0 0 0 1px rgba(61,132,245,0.2), 0 4px 20px rgba(61,132,245,0.1)' : 'none',
                                    }} onClick={() => setSelectedProfile(result)}>
                                        <div style={{ display: 'flex', alignItems: 'center', padding: '16px 18px', gap: 14 }}>
                                            <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(255,255,255,0.04)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, flexShrink: 0, border: '1px solid rgba(255,255,255,0.07)' }}>
                                                {MEDAL[result.rank] || '\u{1F464}'}
                                            </div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                                                    <p style={{ fontSize: 15, fontWeight: 700, color: '#f0f4ff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.full_name}</p>
                                                    {feedbackSent[pid] && (
                                                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: feedbackSent[pid] === 'positive' ? 'rgba(16,185,129,0.12)' : 'rgba(244,63,94,0.12)', color: feedbackSent[pid] === 'positive' ? '#34d399' : '#fb7185' }}>
                                                            {feedbackSent[pid] === 'positive' ? '\u{1F44D}' : '\u{1F44E}'}
                                                        </span>
                                                    )}
                                                    {inCompare && <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: 'rgba(61,132,245,0.15)', color: '#60a0ff' }}>Comparing</span>}
                                                </div>
                                                <p style={{ fontSize: 12, color: '#4d6080' }}>{profile.title} Â· {profile.years_experience}y exp</p>
                                            </div>

                                            {/* Score mini-bars */}
                                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 16px', width: 200, flexShrink: 0 }}>
                                                {['bm25_score', 'semantic_score', 'experience_score', 'feedback_score'].map(k => (
                                                    <div key={k}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                            <span style={{ fontSize: 9, color: '#4d6080', textTransform: 'uppercase' }}>{k.split('_')[0]}</span>
                                                            <span style={{ fontSize: 9, fontWeight: 700, color: '#8da4c8' }}>{Math.round((features[k] || 0) * 100)}%</span>
                                                        </div>
                                                        <div style={{ height: 3, background: 'rgba(255,255,255,0.05)', borderRadius: 2, marginTop: 2 }}>
                                                            <div style={{ height: '100%', width: `${Math.round((features[k] || 0) * 100)}%`, background: '#3d84f5', borderRadius: 2 }} />
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>

                                            <div style={{ flexShrink: 0, marginLeft: 8 }}>
                                                <ScoreGauge score={result.overall_pct || 0} size={54} />
                                            </div>

                                            <button onClick={e => { e.stopPropagation(); toggleCompare(result); }} title="Add to compare" style={{
                                                width: 28, height: 28, borderRadius: 7, border: `1px solid ${inCompare ? 'rgba(61,132,245,0.4)' : 'rgba(255,255,255,0.1)'}`,
                                                background: inCompare ? 'rgba(61,132,245,0.15)' : 'rgba(255,255,255,0.03)', cursor: 'pointer',
                                                fontSize: 13, color: inCompare ? '#60a0ff' : '#4d6080', flexShrink: 0,
                                            }}>{'\u2696'}</button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Detail Panel */}
                    <div style={{ position: 'sticky', top: 80, alignSelf: 'start', maxHeight: 'calc(100vh - 100px)', overflowY: 'auto' }}>
                        {selectedProfile ? (() => {
                            const p = selectedProfile.profile || selectedProfile;
                            const pid = p.id;
                            const imp = selectedProfile.importance || [];
                            const recs = selectedProfile.recommendations || [];

                            return (
                                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                                    {/* Header */}
                                    <div style={{ padding: '22px 24px', background: 'linear-gradient(135deg, rgba(61,132,245,0.12), rgba(139,92,246,0.08))', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                                            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, border: '1px solid rgba(255,255,255,0.08)', flexShrink: 0 }}>
                                                {MEDAL[selectedProfile.rank] || '\u{1F464}'}
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <h3 style={{ fontSize: 16, fontWeight: 700, color: '#f0f4ff' }}>{p.full_name}</h3>
                                                <p style={{ fontSize: 12, color: '#8da4c8', marginTop: 2 }}>{p.title}</p>
                                                <div style={{ marginTop: 8 }}>
                                                    <ConfidencePill confidence={selectedProfile.confidence || 0} margin={selectedProfile.margin} />
                                                </div>
                                            </div>
                                            <ScoreGauge score={selectedProfile.overall_pct || 0} size={64} />
                                        </div>
                                    </div>

                                    <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 20 }}>
                                        {/* AI Explanation */}
                                        {selectedProfile.explanation && (
                                            <div>
                                                <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>AI Verdict</p>
                                                <div style={{ padding: '12px 14px', borderRadius: 10, background: 'rgba(61,132,245,0.07)', border: '1px solid rgba(61,132,245,0.15)' }}>
                                                    <p style={{ fontSize: 12, fontWeight: 700, color: '#f0f4ff', marginBottom: 8 }}>{selectedProfile.explanation.verdict}</p>
                                                    {selectedProfile.explanation.strengths?.map((s, i) => (
                                                        <p key={i} style={{ fontSize: 11, color: '#8da4c8', marginBottom: 3 }}>{'\u2713'} {s}</p>
                                                    ))}
                                                </div>
                                                {selectedProfile.explanation.weaknesses?.length > 0 && (
                                                    <div style={{ marginTop: 8, padding: '10px 12px', borderRadius: 8, background: 'rgba(244,63,94,0.06)', border: '1px solid rgba(244,63,94,0.15)' }}>
                                                        {selectedProfile.explanation.weaknesses.map((w, i) => (
                                                            <p key={i} style={{ fontSize: 11, color: '#fb7185' }}>Warning: {w}</p>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Feature Importance */}
                                        {imp.length > 0 && (
                                            <div>
                                                <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>Feature Importance (LTR)</p>
                                                {imp.map((item, i) => (
                                                    <FeatureBar key={i} label={item.feature} value={item.value} contribution_pct={item.contribution_pct} />
                                                ))}
                                            </div>
                                        )}

                                        {/* Skill Gap */}
                                        <div>
                                            <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Skill Gap Analysis</p>
                                            {selectedProfile.matched_skills?.length > 0 && (
                                                <div style={{ marginBottom: 10 }}>
                                                    <p style={{ fontSize: 10, color: '#34d399', fontWeight: 700, marginBottom: 6 }}>{'\u2713'} MATCHED</p>
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                                                        {selectedProfile.matched_skills.slice(0, 8).map((s, i) => <SkillTag key={i} skill={s} isMatched={true} size="sm" />)}
                                                    </div>
                                                </div>
                                            )}
                                            {selectedProfile.missing_skills?.length > 0 && (
                                                <div style={{ marginBottom: 10 }}>
                                                    <p style={{ fontSize: 10, color: '#fb7185', fontWeight: 700, marginBottom: 6 }}>{'\u2715'} MISSING</p>
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                                                        {selectedProfile.missing_skills.slice(0, 6).map((s, i) => <SkillTag key={i} skill={s} isMatched={false} size="sm" />)}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Skill Recommendations */}
                                        {recs.length > 0 && (
                                            <div>
                                                <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Upskilling Recommendations</p>
                                                <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.15)' }}>
                                                    {recs.slice(0, 4).map((r, i) => (
                                                        <p key={i} style={{ fontSize: 11, color: '#fbbf24', marginBottom: 3}}>{'\u2192'} {typeof r === 'string' ? r : r.skill || JSON.stringify(r)}</p>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Feedback */}
                                        <div style={{ paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                                            <p style={{ fontSize: 11, fontWeight: 700, color: '#4d6080', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Rate This Match (Layer 4)</p>
                                            {feedbackSent[pid] ? (
                                                <div style={{ padding: '12px', borderRadius: 8, background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)', textAlign: 'center' }}>
                                                    <p style={{ fontSize: 12, fontWeight: 700, color: '#34d399' }}>{'\u2713'} Feedback recorded - LTR score updated</p>
                                                </div>
                                            ) : (
                                                <div style={{ display: 'flex', gap: 8 }}>
                                                    <button onClick={e => { e.stopPropagation(); handleFeedback(pid, 'positive'); }} style={{
                                                        flex: 1, padding: '10px', borderRadius: 8, border: '1px solid rgba(16,185,129,0.3)', background: 'rgba(16,185,129,0.06)', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#34d399', transition: 'all 0.2s',
                                                    }}>{'\u{1F44D}'} Good Match</button>
                                                    <button onClick={e => { e.stopPropagation(); handleFeedback(pid, 'negative'); }} style={{
                                                        flex: 1, padding: '10px', borderRadius: 8, border: '1px solid rgba(244,63,94,0.3)', background: 'rgba(244,63,94,0.06)', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: '#fb7185', transition: 'all 0.2s',
                                                    }}>{'\u{1F44E}'} Not Relevant</button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })() : (
                            <div className="card">
                                <EmptyState icon={'\u{1F3AF}'} title="Select a Profile" description="Click any ranked expert to view AI explainability breakdown, feature importances, and skill gap analysis" />
                            </div>
                        )}
                    </div>
                </div>
            )}

            {showCompare && compareList.length === 2 && (
                <ComparePanel profiles={compareList} onClose={() => setShowCompare(false)} />
            )}
        </div>
    );
}



