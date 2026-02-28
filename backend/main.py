"""
SmartTender AI â€” FastAPI Backend v3 (Advanced 4-layer + Analytics)
===================================================================
Endpoints:
  GET  /api/taxonomy              â€” Skills taxonomy
  GET  /api/profiles              â€” Expert profiles
  GET  /api/tenders               â€” Sample tenders
  GET  /api/feedback/stats        â€” Feedback statistics [Couche 4]
  GET  /api/analytics/summary     â€” Analytics dashboard data

  POST /api/tender/extract        â€” NER extraction [Couche 1]
  POST /api/tender/classify       â€” Advanced classification [Couche 2]
  POST /api/tender/analyze        â€” Combined extract + classify
  POST /api/rank                  â€” LTR ranking [Couche 3]
  POST /api/match                 â€” Legacy match (calls ranker)
  POST /api/feedback              â€” Record feedback [Couche 4]
  POST /api/document/generate     â€” Document generation
  POST /api/skills/recommend      â€” Skill gap recommendations
"""

import logging
import time
from collections import defaultdict
from contextlib import suppress

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
import json
import traceback
import base64
from pathlib import Path
from typing import Optional, Literal

# â”€â”€ Local services â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
from .services.ner_engine        import extract_tender
from .services.classifier        import classify_tender
from .services.ranker            import rank_profiles_ltr
from .services.generation_engine import generate_document
from .services.feedback          import record_feedback, get_all_feedback_stats, delete_profile_feedback, delete_all_feedback
from .services.skill_engine      import SkillGraph, recommend_skills, compute_skill_distribution, compute_domain_distribution
from .services.cv_ingest         import extract_cv_text, parse_cv_to_profile
from .services.db_store          import init_db
from .services.job_queue         import enqueue, get_job, list_jobs
from .services.evaluation        import evaluate_ranking_suite
from .utils.embeddings           import EmbeddingEngine
from .utils.text_normalize       import TAXONOMY
from .config                     import FRONTEND_ORIGIN

# â”€â”€ App setup â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
app = FastAPI(
    title="SmartTender AI â€” Advanced Backend",
    description="4-layer AI + Analytics: NER, TF-IDF Classification, BM25 + LTR Matching, Feedback Learning",
    version="3.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN] if FRONTEND_ORIGIN != "*" else ["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logger = logging.getLogger("smarttender")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")

METRICS = {
    "requests_total": 0,
    "requests_by_path": defaultdict(int),
    "requests_by_status": defaultdict(int),
    "errors_total": 0,
    "latency_ms_sum": 0.0,
    "started_at": time.time(),
}


@app.middleware("http")
async def metrics_middleware(request: Request, call_next):
    start = time.perf_counter()
    status_code = 500
    try:
        response = await call_next(request)
        status_code = response.status_code
        return response
    except Exception:
        METRICS["errors_total"] += 1
        raise
    finally:
        elapsed_ms = (time.perf_counter() - start) * 1000
        METRICS["requests_total"] += 1
        METRICS["requests_by_path"][request.url.path] += 1
        METRICS["requests_by_status"][str(status_code)] += 1
        METRICS["latency_ms_sum"] += elapsed_ms
        logger.info("http_request path=%s method=%s status=%s latency_ms=%.2f", request.url.path, request.method, status_code, elapsed_ms)

# â”€â”€ Global exception handler â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc), "traceback": traceback.format_exc()},
    )

# â”€â”€ Startup: pre-cache embeddings â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
@app.on_event("startup")
async def startup_event():
    print("[STARTUP] SmartTender AI v2 - Initializing embedding engine...")
    init_db()
    EmbeddingEngine()
    print("[STARTUP] Ready.")


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# Pydantic Request Models
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

class TenderRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Raw tender/RFP text")

class MatchRequest(BaseModel):
    tender_analysis: dict = Field(..., description="Structured tender analysis dict")

class DocumentRequest(BaseModel):
    doc_type: str = Field(..., description="'cv' or 'proposal'")
    profile_id: str
    tender_analysis: dict

class FeedbackRequest(BaseModel):
    profile_id:    str
    feedback_type: Literal["positive", "negative", "neutral"]
    tender_context: Optional[dict] = None
    comment: str = ""


class CVMatchResponse(BaseModel):
    profile: dict
    tender_analysis: dict
    match: dict


class CVUploadRequest(BaseModel):
    filename: str
    content_base64: str
    register_profile: bool = False


class CVMatchRequest(BaseModel):
    filename: str
    content_base64: str
    tender_text: str


class AsyncCVMatchRequest(CVMatchRequest):
    pass


class EvalCase(BaseModel):
    name: str
    tender_analysis: dict
    relevant_profile_ids: list[str]


class EvalRequest(BaseModel):
    cases: list[EvalCase] = []


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# GET Endpoints
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@app.get("/api/taxonomy")
def get_taxonomy():
    """Return the skills taxonomy used for matching."""
    return {"taxonomy": TAXONOMY}


@app.get("/api/profiles")
def get_profiles():
    """Return all expert profiles with pre-computed embeddings."""
    engine = EmbeddingEngine()
    return {"profiles": engine.get_profiles()}


@app.get("/api/tenders")
def get_tenders():
    """Return sample/stored tenders including budget, deadline metadata."""
    DATA_DIR = Path(__file__).parent / "data"
    try:
        with open(DATA_DIR / "tenders.json", "r", encoding="utf-8") as f:
            return {"tenders": json.load(f)}
    except Exception:
        return {"tenders": []}


@app.get("/api/health")
def health_check():
    """
    System health check â€” verifies all service components are available.
    Returns per-service status useful for the Settings dashboard.
    """
    from pathlib import Path as _Path

    services = {}

    # Check profiles
    try:
        engine = EmbeddingEngine()
        profiles = engine.get_profiles()
        services["profiles"] = {"status": "ok", "count": len(profiles)}
    except Exception as e:
        services["profiles"] = {"status": "error", "error": str(e)}

    # Check tenders
    try:
        DATA_DIR = _Path(__file__).parent / "data"
        with open(DATA_DIR / "tenders.json", "r", encoding="utf-8") as f:
            tenders = json.load(f)
        services["tenders"] = {"status": "ok", "count": len(tenders)}
    except Exception as e:
        services["tenders"] = {"status": "error", "error": str(e)}

    # Check taxonomy
    try:
        services["taxonomy"] = {"status": "ok", "domains": len(TAXONOMY)}
    except Exception as e:
        services["taxonomy"] = {"status": "error", "error": str(e)}

    # Check feedback
    try:
        fb = get_all_feedback_stats()
        services["feedback"] = {"status": "ok", "total": fb.get("total_feedbacks", 0)}
    except Exception as e:
        services["feedback"] = {"status": "error", "error": str(e)}

    # Check embeddings
    try:
        engine = EmbeddingEngine()
        services["embeddings"] = {"status": "ok", "model": "all-MiniLM-L6-v2"}
    except Exception as e:
        services["embeddings"] = {"status": "error", "error": str(e)}

    # Check sqlite
    try:
        init_db()
        services["sqlite"] = {"status": "ok"}
    except Exception as e:
        services["sqlite"] = {"status": "error", "error": str(e)}

    all_ok = all(v.get("status") == "ok" for v in services.values())
    return {
        "status": "ok" if all_ok else "degraded",
        "version": "3.0.0",
        "services": services,
    }


@app.get("/api/metrics")
def get_metrics():
    total = METRICS["requests_total"] or 1
    avg_ms = METRICS["latency_ms_sum"] / total
    uptime_sec = int(time.time() - METRICS["started_at"])
    return {
        "uptime_sec": uptime_sec,
        "requests_total": METRICS["requests_total"],
        "errors_total": METRICS["errors_total"],
        "avg_latency_ms": round(avg_ms, 2),
        "requests_by_path": dict(METRICS["requests_by_path"]),
        "requests_by_status": dict(METRICS["requests_by_status"]),
    }


@app.get("/api/feedback/stats")
def feedback_stats():
    """[Couche 4] Return global feedback statistics."""
    return get_all_feedback_stats()


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# POST Endpoints â€” 4-Layer AI Pipeline
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@app.post("/api/tender/extract")
def extract_endpoint(req: TenderRequest):
    """
    [Couche 1 â€” NER Engine]
    Smart extraction: LLM (if API key set) or advanced heuristic.
    Returns structured JSON with role, skills, location, budget, confidence.
    """
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Tender text cannot be empty")
    result = extract_tender(req.text)
    return {"extraction": result}


@app.post("/api/tender/classify")
def classify_endpoint(req: TenderRequest):
    """
    [Couche 2 â€” Tender Classifier]
    Multi-label classification: domain, mission type, complexity, Inetum relevance.
    """
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Tender text cannot be empty")
    result = classify_tender(req.text)
    return {"classification": result}


@app.post("/api/tender/analyze")
def analyze_tender_endpoint(req: TenderRequest):
    """
    [Legacy + Couche 1+2 combined]
    Runs both NER extraction and classification, returns unified analysis.
    Kept for backward compatibility with existing frontend pages.
    """
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Tender text cannot be empty")
    extraction = extract_tender(req.text)
    classification = classify_tender(req.text)
    return {
        "analysis": {
            **extraction,
            "classification": classification,
        }
    }


@app.post("/api/rank")
def rank_endpoint(req: MatchRequest):
    """
    [Couche 3 â€” Learning-to-Rank]
    Builds 7-dim feature vectors for all profiles, applies LTR scoring,
    injects feedback history, returns ranked profiles with explanations.
    """
    engine = EmbeddingEngine()
    profiles = engine.get_profiles()
    if not profiles:
        raise HTTPException(status_code=500, detail="Profile database empty")
    ranked = rank_profiles_ltr(req.tender_analysis, profiles)
    return {"ranked_profiles": ranked}


@app.post("/api/match")
def match_endpoint(req: MatchRequest):
    """
    [Legacy â€” now delegates to LTR ranker]
    Kept for backward compatibility with CVMatching.jsx.
    """
    engine = EmbeddingEngine()
    profiles = engine.get_profiles()
    if not profiles:
        raise HTTPException(status_code=500, detail="Profile database empty")
    ranked = rank_profiles_ltr(req.tender_analysis, profiles)
    return {"ranked_profiles": ranked}


@app.post("/api/feedback")
def submit_feedback(req: FeedbackRequest):
    """
    [Couche 4 â€” Feedback Learning]
    Record user feedback (ðŸ‘/ðŸ‘Ž) for a profile on a tender.
    Feedback is persisted and used to boost/penalize future rankings.
    """
    result = record_feedback(
        profile_id=req.profile_id,
        feedback_type=req.feedback_type,
        tender_context=req.tender_context,
        comment=req.comment,
    )
    return result


@app.post("/api/document/generate")
def generate_doc_endpoint(req: DocumentRequest):
    """Generate an HTML document (CV or Proposal) for a profile + tender."""
    engine = EmbeddingEngine()
    profiles = engine.get_profiles()
    profile = next((p for p in profiles if p["id"] == req.profile_id), None)
    if not profile:
        raise HTTPException(status_code=404, detail=f"Profile '{req.profile_id}' not found")
    html_content = generate_document(req.doc_type, profile, req.tender_analysis)
    return {"html": html_content}


def _compute_cv_match(filename: str, raw_bytes: bytes, tender_text: str):
    text = extract_cv_text(filename, raw_bytes)
    profile = parse_cv_to_profile(filename, text)
    extraction = extract_tender(tender_text)
    classification = classify_tender(tender_text)
    analysis = {**extraction, "classification": classification}
    ranked = rank_profiles_ltr(analysis, [profile])
    top = ranked[0] if ranked else {}
    return {
        "profile": profile,
        "tender_analysis": analysis,
        "match": top,
    }


@app.post("/api/cv/upload")
def upload_cv(req: CVUploadRequest):
    """
    Upload and parse a CV file (.pdf/.docx) into a structured profile.
    If register_profile=true, profile is persisted and loaded into the embedding engine.
    """
    if not req.filename:
        raise HTTPException(status_code=400, detail="File name is missing")
    if not req.filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
    try:
        raw_bytes = base64.b64decode(req.content_base64, validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 content")
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    try:
        text = extract_cv_text(req.filename, raw_bytes)
        profile = parse_cv_to_profile(req.filename, text)
        if req.register_profile:
            EmbeddingEngine().add_profile(profile, persist=True)
        return {
            "profile": profile,
            "text_preview": text[:1000],
            "registered_in_memory": req.register_profile,
            "persisted": req.register_profile,
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse CV: {e}")


@app.post("/api/cv/match")
def match_uploaded_cv(req: CVMatchRequest):
    """
    Upload a CV and immediately match it against tender text.
    Returns parsed profile + analysis + match result for the uploaded CV.
    """
    if not req.tender_text.strip():
        raise HTTPException(status_code=400, detail="tender_text cannot be empty")
    if not req.filename or not req.filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
    try:
        raw_bytes = base64.b64decode(req.content_base64, validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 content")
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    try:
        payload = _compute_cv_match(req.filename, raw_bytes, req.tender_text)
        return CVMatchResponse(
            profile=payload["profile"],
            tender_analysis=payload["tender_analysis"],
            match=payload["match"],
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"CV matching failed: {e}")


@app.post("/api/jobs/cv/match")
def enqueue_cv_match(req: AsyncCVMatchRequest):
    if not req.tender_text.strip():
        raise HTTPException(status_code=400, detail="tender_text cannot be empty")
    if not req.filename or not req.filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(status_code=400, detail="Only PDF and DOCX files are supported")
    try:
        raw_bytes = base64.b64decode(req.content_base64, validate=True)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid base64 content")
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    job_id = enqueue("cv_match", _compute_cv_match, req.filename, raw_bytes, req.tender_text)
    return {"job_id": job_id, "status": "queued"}


@app.get("/api/jobs")
def get_jobs(limit: int = 50):
    return {"jobs": list_jobs(limit=limit)}


@app.get("/api/jobs/{job_id}")
def get_job_status(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job


@app.get("/api/cv/imported")
def list_imported_cvs():
    profiles = [
        p for p in EmbeddingEngine().get_profiles()
        if p.get("source", {}).get("type") == "upload" or str(p.get("id", "")).startswith("cv_")
    ]
    return {"profiles": profiles}


@app.delete("/api/cv/imported/{profile_id}")
def delete_imported_cv(profile_id: str):
    removed = EmbeddingEngine().remove_imported_profile(profile_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Imported profile not found")
    with suppress(Exception):
        delete_profile_feedback(profile_id)
    return {"status": "ok", "profile_id": profile_id}


@app.delete("/api/feedback/{profile_id}")
def delete_feedback(profile_id: str):
    """[Admin] Remove all feedback for a specific profile."""
    return delete_profile_feedback(profile_id)


@app.delete("/api/feedback/all")
def delete_feedback_all():
    """[Admin] Remove ALL feedback data â€” resets the learning loop."""
    return delete_all_feedback()


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# Analytics & Skill Engine Endpoints
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

class SkillRecommendRequest(BaseModel):
    required_skills: list = Field(..., description="List of required skill names")
    profile_id: str = Field(..., description="Profile to analyze gap for")


@app.get("/api/analytics/summary")
def analytics_summary():
    """
    Dashboard analytics data: skill distribution, domain coverage, profile stats.
    Used by the frontend Dashboard to render SVG charts.
    """
    engine = EmbeddingEngine()
    profiles = engine.get_profiles()

    skill_dist = compute_skill_distribution(profiles)
    domain_dist = compute_domain_distribution(profiles)
    feedback = get_all_feedback_stats()

    # Experience distribution
    exp_ranges = {"0-3y": 0, "4-7y": 0, "8-10y": 0, "10y+": 0}
    for p in profiles:
        exp = p.get("years_experience", 0)
        if exp <= 3: exp_ranges["0-3y"] += 1
        elif exp <= 7: exp_ranges["4-7y"] += 1
        elif exp <= 10: exp_ranges["8-10y"] += 1
        else: exp_ranges["10y+"] += 1

    return {
        "total_profiles": len(profiles),
        "skill_distribution": skill_dist,
        "domain_distribution": domain_dist,
        "experience_distribution": exp_ranges,
        "feedback_summary": feedback,
        "top_skills": list(skill_dist.keys())[:10],
    }


@app.post("/api/skills/recommend")
def skill_recommend(req: SkillRecommendRequest):
    """
    Skill gap recommendation engine.
    Uses PMI co-occurrence + domain proximity to suggest upskilling paths.
    """
    engine = EmbeddingEngine()
    profiles = engine.get_profiles()
    profile = next((p for p in profiles if p["id"] == req.profile_id), None)
    if not profile:
        raise HTTPException(status_code=404, detail=f"Profile '{req.profile_id}' not found")

    graph = SkillGraph(profiles)
    recommendations = recommend_skills(
        req.required_skills,
        profile.get("skills", []),
        graph,
        top_k=5,
    )
    return {"recommendations": recommendations, "profile_id": req.profile_id}


@app.post("/api/eval/ranking")
def eval_ranking(req: EvalRequest):
    profiles = EmbeddingEngine().get_profiles()
    if req.cases:
        cases = [c.model_dump() for c in req.cases]
    else:
        path = Path(__file__).parent / "data" / "eval_cases.json"
        try:
            with open(path, "r", encoding="utf-8") as f:
                cases = json.load(f)
        except Exception:
            cases = []
    return evaluate_ranking_suite(profiles, cases)
