"""
Couche 3 — Advanced Learning-to-Rank Engine
=============================================
Moteur de ranking multi-features avec scoring adaptatif.

Advanced Techniques:
  - BM25 scoring (Okapi BM25) for keyword matching
  - Feature normalization (min-max) before LTR
  - Confidence interval estimation via variance analysis
  - Dynamic weight suggestion based on feature spread
  - Skill gap recommendations via SkillGraph

Vecteur de features par candidat (8 dimensions):
  [bm25_score, semantic_score, exp_score, cert_bonus,
   availability_bonus, location_match, feedback_score, jaccard_score]

Algorithme:
  1. Construire le vecteur de features
  2. Normaliser les features (min-max per feature across candidates)
  3. LTR dot product: W · features_normalized
  4. Estimer la confiance (variance des features)
  5. Générer explication + recommandations
"""

import re
import math
from typing import List, Dict, Tuple
from ..utils.embeddings import EmbeddingEngine, cosine_similarity
from ..utils.text_normalize import ALIAS_MAP
from .feedback import get_profile_feedback_score
from .skill_engine import SkillGraph, jaccard_similarity, recommend_skills

# ─────────────────────────────────────────────
# Feature weights (LTR weight vector W)
# ─────────────────────────────────────────────

LTR_WEIGHTS = {
    "bm25_score":         0.30,  # BM25 keyword match (replaces basic exact match)
    "semantic_score":     0.28,  # sentence-transformer cosine sim
    "jaccard_score":      0.12,  # Jaccard set similarity
    "experience_score":   0.12,  # years of experience vs required
    "cert_bonus":         0.06,  # certifications
    "location_match":     0.04,  # location compatibility
    "availability_bonus": 0.04,  # is the profile available?
    "feedback_score":     0.04,  # historical user feedback
}


# ─────────────────────────────────────────────
# BM25 Scoring (Okapi BM25)
# ─────────────────────────────────────────────

class BM25:
    """
    Okapi BM25 implementation for skill matching.
    Treats each profile's skill list as a "document"
    and the tender's required skills as "query terms".

    BM25(q, D) = Σ IDF(qi) * (tf * (k1+1)) / (tf + k1 * (1 - b + b * |D|/avgdl))
    """

    def __init__(self, profiles: List[dict], k1: float = 1.5, b: float = 0.75):
        self.k1 = k1
        self.b = b

        # Build corpus: each "document" = skill list of a profile
        self.corpus = []
        for p in profiles:
            skills = [s.lower() for s in p.get("skills", [])]
            # Expand with aliases
            expanded = set(skills)
            for s in skills:
                canonical = ALIAS_MAP.get(s, s)
                expanded.add(canonical)
            self.corpus.append(expanded)

        self.n_docs = len(self.corpus)
        self.avgdl = sum(len(d) for d in self.corpus) / max(self.n_docs, 1)

        # Precompute IDF for all terms
        self.idf_cache: Dict[str, float] = {}

    def _idf(self, term: str) -> float:
        if term in self.idf_cache:
            return self.idf_cache[term]

        df = sum(1 for doc in self.corpus if term in doc)
        # Smooth IDF
        idf = math.log((self.n_docs - df + 0.5) / (df + 0.5) + 1)
        self.idf_cache[term] = idf
        return idf

    def score(self, query_terms: List[str], doc_index: int) -> float:
        """Compute BM25 score for a specific document (profile) against query terms."""
        doc = self.corpus[doc_index]
        doc_len = len(doc)
        score = 0.0

        for term in query_terms:
            t = term.lower()
            idf = self._idf(t)
            tf = 1.0 if t in doc else 0.0

            numerator = tf * (self.k1 + 1)
            denominator = tf + self.k1 * (1 - self.b + self.b * doc_len / max(self.avgdl, 1))
            score += idf * (numerator / denominator)

        # Normalize to [0, 1] using sigmoid
        return 1 / (1 + math.exp(-score / max(len(query_terms), 1)))


# ─────────────────────────────────────────────
# Feature builders
# ─────────────────────────────────────────────

def _exact_score(tender: dict, profile: dict) -> Tuple[float, list, list]:
    """Computes exact skill match via taxonomy canonical names."""
    required = set(s.lower() for s in tender.get("must_have_skills", []))
    nice = set(s.lower() for s in tender.get("nice_to_have_skills", []))
    profile_skills = set(s.lower() for s in profile.get("skills", []))

    # Alias expansion
    expanded_profile = set(profile_skills)
    for skill in profile_skills:
        canonical = ALIAS_MAP.get(skill, skill)
        expanded_profile.add(canonical)

    matched = required & expanded_profile
    matched_nice = nice & expanded_profile
    missing = required - expanded_profile

    if not required:
        score = 0.5
    else:
        score = (len(matched) / len(required)) * 0.85 + (len(matched_nice) / max(len(nice), 1)) * 0.15

    return min(score, 1.0), sorted(matched | matched_nice), sorted(missing)


def _semantic_score(tender: dict, profile: dict, engine: EmbeddingEngine) -> float:
    """Semantic similarity between tender requirements and profile summary."""
    tender_text = " ".join([
        tender.get("role", ""),
        " ".join(tender.get("must_have_skills", [])),
        " ".join(tender.get("keywords", [])),
    ])
    profile_text = profile.get("summary_text", "") or profile.get("summary", "")

    try:
        t_emb = engine.embed_text(tender_text)
        p_emb = engine.get_profile_embedding(profile["id"])
        if p_emb is None:
            p_emb = engine.embed_text(profile_text)
        return float(cosine_similarity(t_emb, p_emb))
    except Exception:
        return 0.5


def _experience_score(tender: dict, profile: dict) -> float:
    """Score based on years of experience relative to seniority requirement."""
    exp_years = profile.get("experience_years", profile.get("years_experience", 0))
    seniority = tender.get("seniority", "Mid").lower()

    targets = {"junior": 1, "mid": 3, "senior": 7, "lead": 10, "principal": 12}
    target = targets.get(seniority, 3)

    if exp_years >= target:
        return min(1.0, 0.8 + (exp_years - target) * 0.02)
    else:
        ratio = exp_years / max(target, 1)
        return max(0.1, ratio * 0.8)


def _cert_bonus(tender: dict, profile: dict) -> float:
    """Certification bonus: partial match on relevant certs."""
    required_skills = set(s.lower() for s in tender.get("must_have_skills", []))
    certs = [c.lower() for c in profile.get("certifications", [])]

    if not certs:
        return 0.0

    matched = sum(1 for c in certs if any(s in c for s in required_skills))
    return min(1.0, matched / max(len(certs), 1) + 0.3)


def _location_match(tender: dict, profile: dict) -> float:
    """Location compatibility score."""
    tender_loc = tender.get("location", "").lower()
    profile_loc = profile.get("location", "").lower()

    if "remote" in tender_loc or "télétravail" in tender_loc or "full remote" in tender_loc:
        return 1.0
    if not profile_loc or not tender_loc or tender_loc == "non spécifié":
        return 0.6

    tender_words = set(re.findall(r'\w{3,}', tender_loc))
    profile_words = set(re.findall(r'\w{3,}', profile_loc))
    if tender_words & profile_words:
        return 1.0
    return 0.4


def _availability_bonus(profile: dict) -> float:
    """Availability score: fully available = 1.0, partial = 0.5."""
    availability = profile.get("availability", "").lower()
    if "immediately" in availability or "now" in availability or "disponible" in availability:
        return 1.0
    if "partial" in availability or "partiel" in availability:
        return 0.5
    return 0.7


def _jaccard_score(tender: dict, profile: dict) -> float:
    """Jaccard similarity between required skills and profile skills."""
    required = set(s.lower() for s in tender.get("must_have_skills", []))
    required |= set(s.lower() for s in tender.get("nice_to_have_skills", []))
    profile_skills = set(s.lower() for s in profile.get("skills", []))
    return jaccard_similarity(required, profile_skills)


# ─────────────────────────────────────────────
# Confidence Estimation
# ─────────────────────────────────────────────

def _estimate_confidence(features: dict) -> Tuple[float, float]:
    """
    Estimate confidence in the ranking score.
    Uses feature variance analysis: if all features agree (high or low),
    confidence is high. If they disagree, confidence is lower.

    Returns: (confidence: 0-1, margin: +/- percentage)
    """
    values = list(features.values())
    mean = sum(values) / len(values)
    variance = sum((v - mean) ** 2 for v in values) / len(values)
    std_dev = math.sqrt(variance)

    # Confidence is inverse of spread — if features agree, confidence is high
    confidence = max(0.3, 1.0 - std_dev)

    # Margin of error as percentage (roughly 1 sigma)
    margin = round(std_dev * 100, 1)

    return round(confidence, 3), margin


# ─────────────────────────────────────────────
# Feature Importance
# ─────────────────────────────────────────────

def _feature_importance(features: dict) -> List[Dict]:
    """
    Calculate which features contributed most to this candidate's score.
    Returns sorted list of features by weighted contribution.
    """
    importance = []
    for feat, value in features.items():
        weight = LTR_WEIGHTS.get(feat, 0)
        contribution = value * weight
        importance.append({
            "feature": feat,
            "value": round(value, 3),
            "weight": weight,
            "contribution": round(contribution, 4),
            "contribution_pct": 0,  # Filled below
        })

    total = sum(i["contribution"] for i in importance)
    for i in importance:
        i["contribution_pct"] = round(i["contribution"] / total * 100, 1) if total > 0 else 0

    importance.sort(key=lambda x: -x["contribution"])
    return importance


# ─────────────────────────────────────────────
# Explanation generator
# ─────────────────────────────────────────────

def _build_explanation(features: dict, matched: list, missing: list, rank: int, confidence: float) -> dict:
    """Generate human-readable explanation for the ranking."""
    strengths = []
    weaknesses = []

    if features["bm25_score"] >= 0.7:
        strengths.append(f"Excellent BM25 keyword match — covers key requirements: {', '.join(matched[:4])}")
    elif features["bm25_score"] >= 0.5:
        strengths.append(f"Good BM25 coverage ({len(matched)} skills matched)")

    if features["semantic_score"] >= 0.75:
        strengths.append("Semantic analysis: profile is highly aligned with tender context")
    elif features["semantic_score"] >= 0.55:
        strengths.append("Semantic similarity indicates relevant professional background")

    if features["jaccard_score"] >= 0.4:
        strengths.append(f"Strong Jaccard overlap between skill sets ({round(features['jaccard_score']*100)}%)")

    if features["experience_score"] >= 0.85:
        strengths.append("Experience exceeds minimum requirements")

    if features["cert_bonus"] >= 0.5:
        strengths.append("Relevant professional certifications validated")

    if features["feedback_score"] >= 0.7:
        strengths.append("Profile well-rated on similar past engagements")

    if missing:
        weaknesses.append(f"Missing skills: {', '.join(missing[:4])}")

    if features["semantic_score"] < 0.45:
        weaknesses.append("Limited semantic alignment with this specific domain")

    verdict = {
        1: "🥇 Top Match — Strongly recommended",
        2: "🥈 Excellent candidate — Very high fit",
        3: "🥉 Strong profile — Good fit",
    }.get(rank, f"Candidate #{rank} — Qualified profile")

    return {
        "verdict": verdict,
        "strengths": strengths[:3],
        "weaknesses": weaknesses[:2],
        "matched_skills": matched[:8],
        "missing_skills": missing[:6],
        "confidence": confidence,
    }


# ─────────────────────────────────────────────
# Min-Max Feature Normalization
# ─────────────────────────────────────────────

def _normalize_features(all_features: List[dict]) -> List[dict]:
    """
    Min-Max normalize each feature across all candidates.
    This ensures no single feature dominates due to scale differences.
    """
    if not all_features:
        return all_features

    keys = list(all_features[0].keys())
    mins = {k: min(f[k] for f in all_features) for k in keys}
    maxs = {k: max(f[k] for f in all_features) for k in keys}

    normalized = []
    for feat in all_features:
        norm = {}
        for k in keys:
            range_val = maxs[k] - mins[k]
            if range_val > 0:
                norm[k] = (feat[k] - mins[k]) / range_val
            else:
                norm[k] = 0.5  # All same → neutral
        normalized.append(norm)

    return normalized


# ─────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────

def rank_profiles_ltr(tender_analysis: dict, profiles: List[dict]) -> List[dict]:
    """
    Advanced Learning-to-Rank:
      1. Build 8-dim feature vector per profile
      2. BM25 scoring for keyword matching
      3. Normalize features (min-max across candidates)
      4. LTR dot product: W · features
      5. Estimate confidence intervals
      6. Generate skill recommendations
      7. Return sorted profiles with explanations
    """
    engine = EmbeddingEngine()

    # Build BM25 index from all profiles
    bm25 = BM25(profiles)
    query_terms = tender_analysis.get("must_have_skills", []) + tender_analysis.get("keywords", [])

    # Build skill graph for recommendations
    graph = SkillGraph(profiles)

    raw_data = []
    all_raw_features = []

    for idx, profile in enumerate(profiles):
        # Build features
        exact, matched_skills, missing_skills = _exact_score(tender_analysis, profile)
        bm25_score = bm25.score(query_terms, idx)
        semantic = _semantic_score(tender_analysis, profile, engine)
        exp = _experience_score(tender_analysis, profile)
        cert = _cert_bonus(tender_analysis, profile)
        location = _location_match(tender_analysis, profile)
        availability = _availability_bonus(profile)
        feedback = get_profile_feedback_score(profile["id"])
        jaccard = _jaccard_score(tender_analysis, profile)

        features = {
            "bm25_score":         round(bm25_score, 3),
            "semantic_score":     round(semantic, 3),
            "jaccard_score":      round(jaccard, 3),
            "experience_score":   round(exp, 3),
            "cert_bonus":         round(cert, 3),
            "location_match":     round(location, 3),
            "availability_bonus": round(availability, 3),
            "feedback_score":     round(feedback, 3),
        }

        all_raw_features.append(features)

        # Skill recommendations
        recs = recommend_skills(
            tender_analysis.get("must_have_skills", []),
            profile.get("skills", []),
            graph,
            top_k=3,
        )

        raw_data.append({
            "profile": profile,
            "raw_features": features,
            "matched_skills": matched_skills,
            "missing_skills": missing_skills,
            "recommendations": recs,
        })

    # Normalize features across all candidates
    normalized_features = _normalize_features(all_raw_features)

    # Score with normalized features
    ranked = []
    for i, item in enumerate(raw_data):
        norm_feat = normalized_features[i]

        # LTR dot product with normalized features
        ltr_score = sum(LTR_WEIGHTS[k] * v for k, v in norm_feat.items())

        # Confidence estimation
        confidence, margin = _estimate_confidence(item["raw_features"])

        # Feature importance
        importance = _feature_importance(item["raw_features"])

        ranked.append({
            **item,
            "norm_features": norm_feat,
            "ltr_score": round(ltr_score, 4),
            "confidence": confidence,
            "margin": margin,
            "importance": importance,
        })

    # Sort descending by LTR score
    ranked.sort(key=lambda x: -x["ltr_score"])

    # Build final results with rank + explanations
    results = []
    for i, item in enumerate(ranked, 1):
        explanation = _build_explanation(
            item["raw_features"], item["matched_skills"], item["missing_skills"], i, item["confidence"]
        )

        results.append({
            **item["profile"],
            "rank": i,
            "ltr_score":   item["ltr_score"],
            "overall_pct": int(item["ltr_score"] * 100),
            "features":    item["raw_features"],
            "norm_features": item["norm_features"],
            "confidence":  item["confidence"],
            "margin":      item["margin"],
            "importance":  item["importance"][:5],
            "explanation": explanation,
            "recommendations": item["recommendations"],
            # Legacy fields for backward-compat
            "exact_score":    item["raw_features"]["bm25_score"],
            "semantic_score": item["raw_features"]["semantic_score"],
            "exp_score":      item["raw_features"]["experience_score"],
            "cert_bonus":     item["raw_features"]["cert_bonus"],
            "matched_skills": item["matched_skills"],
            "missing_skills": item["missing_skills"],
            "reasons": explanation["strengths"],
        })

    return results
