const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8001/api';

async function request(url, options = {}) {
    const res = await fetch(url, options);
    if (!res.ok) {
        const errorBody = await res.text().catch(() => '');
        throw new Error(`API Error ${res.status}: ${errorBody || res.statusText}`);
    }
    return res.json();
}

export const api = {
    // ── GET Endpoints ──────────────────────────────────────────
    getTenders: () => request(`${API_BASE}/tenders`),

    getProfiles: () => request(`${API_BASE}/profiles`),

    getTaxonomy: () => request(`${API_BASE}/taxonomy`),

    getFeedbackStats: () => request(`${API_BASE}/feedback/stats`),

    getAnalyticsSummary: () => request(`${API_BASE}/analytics/summary`),

    // ── POST Endpoints — 4-Layer AI Pipeline ────────────────────

    /** Couche 1: NER extraction (structured JSON from raw text) */
    extractTender: (text) => request(`${API_BASE}/tender/extract`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
    }),

    /** Couche 2: Multi-label classification */
    classifyTender: (text) => request(`${API_BASE}/tender/classify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
    }),

    /** Couche 1+2 combined: Full analysis (NER + Classification) */
    analyzeTender: (text) => request(`${API_BASE}/tender/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
    }),

    /** Couche 3: LTR Matching (ranks all profiles against a tender) */
    matchProfiles: (tenderAnalysis) => request(`${API_BASE}/match`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tender_analysis: tenderAnalysis }),
    }),

    /** Couche 4: Submit feedback (positive/negative/neutral) */
    submitFeedback: (profileId, feedbackType, tenderContext = null, comment = '') =>
        request(`${API_BASE}/feedback`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                profile_id: profileId,
                feedback_type: feedbackType,
                tender_context: tenderContext,
                comment,
            }),
        }),

    /** Document Generation (CV, Proposal, Cover Letter) */
    generateDocument: (docType, profileId, tenderAnalysis) =>
        request(`${API_BASE}/document/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                doc_type: docType,
                profile_id: profileId,
                tender_analysis: tenderAnalysis,
            }),
        }),

    /** Skill gap recommendation engine */
    recommendSkills: (requiredSkills, profileId) =>
        request(`${API_BASE}/skills/recommend`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                required_skills: requiredSkills,
                profile_id: profileId,
            }),
        }),

    /** CV upload & parse (PDF/DOCX as base64) */
    uploadCV: (filename, contentBase64, registerProfile = false) =>
        request(`${API_BASE}/cv/upload`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                filename,
                content_base64: contentBase64,
                register_profile: registerProfile,
            }),
        }),

    /** CV upload + immediate matching against tender text */
    matchUploadedCV: (filename, contentBase64, tenderText) =>
        request(`${API_BASE}/cv/match`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                filename,
                content_base64: contentBase64,
                tender_text: tenderText,
            }),
        }),

    enqueueCVMatch: (filename, contentBase64, tenderText) =>
        request(`${API_BASE}/jobs/cv/match`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                filename,
                content_base64: contentBase64,
                tender_text: tenderText,
            }),
        }),

    getJob: (jobId) => request(`${API_BASE}/jobs/${jobId}`),
    listImportedCVs: () => request(`${API_BASE}/cv/imported`),
    deleteImportedCV: (profileId) =>
        request(`${API_BASE}/cv/imported/${profileId}`, { method: 'DELETE' }),
    getMetrics: () => request(`${API_BASE}/metrics`),
};
