"""
Couche 2 — Advanced Tender Classifier
========================================
Classification multi-label d'un appel d'offres selon 5 axes:
  1. Domaine technique (Cloud, Data, DevOps, Frontend, Backend, IA, Cyber, ERP...)
  2. Type de mission (Régie, Forfait, Build, Run, Consulting, Mixed)
  3. Niveau de complexité (Simple, Moyen, Complexe) + complexity score
  4. Score de pertinence Inetum (0-100) with weighted catalog
  5. Urgence (Standard / Proche / Urgent)

Advanced Techniques:
  - TF-IDF with proper IDF weighting (not just TF)
  - Multi-label threshold tuning with automatic cutoff
  - Complexity scoring (numeric, not just label) with multi-signal aggregation
  - BM25-style domain scoring as alternative to cosine
  - N-gram tokenization (bigrams) for multi-word skills
"""

import re
import math
from typing import Dict, List, Tuple, Any
from ..utils.text_normalize import normalize_text

# ─────────────────────────────────────────────
# Domain Centroïdes (keywords de référence)
# ─────────────────────────────────────────────

DOMAIN_CENTROIDS: Dict[str, List[str]] = {
    "Cloud & Infrastructure": ["aws", "azure", "gcp", "cloud", "kubernetes", "docker", "terraform", "vpc",
                                 "iac", "infrastructure", "migration", "serverless", "ec2", "s3", "lambda",
                                 "openshift", "helm", "ansible", "cloudformation", "openstack"],
    "Data & Analytics": ["data", "sql", "spark", "hadoop", "airflow", "etl", "pipeline", "warehouse",
                          "databricks", "bigquery", "snowflake", "powerbi", "tableau", "dbt", "kafka",
                          "elasticsearch", "pandas", "numpy", "analytics", "reporting"],
    "DevOps & SRE": ["devops", "cicd", "ci/cd", "jenkins", "gitlab", "github actions", "monitoring",
                      "prometheus", "grafana", "sre", "slo", "alerting", "incident", "oncall",
                      "deployment", "pipeline", "release", "gitops", "argocd", "flux"],
    "Artificial Intelligence": ["machine learning", "ai", "deep learning", "nlp", "llm", "model",
                                  "neural", "bert", "transformers", "pytorch", "tensorflow", "keras",
                                  "opencv", "computer vision", "rag", "embedding", "langchain"],
    "Frontend & UX": ["react", "vue", "angular", "javascript", "typescript", "html", "css",
                       "figma", "ux", "ui", "sass", "webpack", "vite", "nextjs", "nuxt", "tailwind"],
    "Backend & API": ["java", "python", "nodejs", "spring", "fastapi", "django", "rest", "graphql",
                       "microservices", "api", "postgresql", "mongodb", "redis", "rabbitmq", "grpc"],
    "Cybersecurity": ["sécurité", "security", "pentest", "soc", "siem", "iam", "oauth", "zero trust",
                       "firewall", "ids", "ips", "vulnerability", "compliance", "gdpr", "iso27001"],
    "ERP & Business Apps": ["sap", "erp", "crm", "salesforce", "dynamics", "oracle", "odoo", "sage",
                              "integration", "workflow", "bpm", "siebel", "business central"],
    "Project Management": ["agile", "scrum", "kanban", "jira", "confluence", "po", "scrum master",
                             "product owner", "chef de projet", "project manager", "roadmap", "sprint"],
    "Mobile": ["ios", "android", "flutter", "react native", "swift", "kotlin", "mobile", "app"],
}

MISSION_TYPE_KEYWORDS = {
    "Régie": ["régie", "time and material", "t&m", "sous régie", "assistance technique"],
    "Forfait": ["forfait", "fixed price", "prix forfaitaire", "livrable", "deliverable"],
    "Build": ["développement", "development", "build", "création", "conception", "implémentation"],
    "Run": ["maintien", "support", "run", "maintenance", "tma", "exploitation", "mco"],
    "Consulting": ["conseil", "consulting", "audit", "advisory", "stratégie", "strategy"],
}

COMPLEXITY_SIGNALS = {
    "Complexe": {"keywords": ["microservices", "multi-cloud", "multi-tenant", "distributed",
                               "haute disponibilité", "high availability", "critical", "enterprise",
                               "large scale", "migration complète", "production", "scalable"],
                  "weight": 3},
    "Moyen": {"keywords": ["intégration", "api", "refactoring", "optimisation", "upgrade", "dashboard",
                             "automation", "modernization", "plateforme"],
               "weight": 2},
    "Simple": {"keywords": ["poc", "prototype", "proof of concept", "landing page", "formulaire", "simple", "demo"],
                "weight": 1},
}

# Inetum core competencies — weighted
INETUM_CATALOG = {
    "cloud": 2, "azure": 3, "aws": 2, "java": 2, "angular": 2, "react": 1, "python": 1,
    "devops": 2, "sap": 3, "erp": 3, "agile": 1, "scrum": 1, "data": 2, "analytics": 2,
    "powerbi": 2, "kubernetes": 1, "docker": 1, "security": 2, "consulting": 2,
    "integration": 2, "api": 1, "microservices": 2, "digital transformation": 3,
}


# ─────────────────────────────────────────────
# TF-IDF with proper IDF weighting
# ─────────────────────────────────────────────

def _tokenize(text: str) -> List[str]:
    """Unigram tokenization."""
    return re.findall(r'\b[a-z][a-z0-9+#\-/]{1,}\b', text.lower())


def _bigram_tokenize(text: str) -> List[str]:
    """Extract bigrams for multi-word skills (e.g., 'machine learning', 'ci/cd')."""
    words = text.lower().split()
    bigrams = [f"{words[i]} {words[i+1]}" for i in range(len(words) - 1)]
    return bigrams


def _tf(tokens: List[str]) -> Dict[str, float]:
    """Term frequency with sub-linear scaling: 1 + log(tf)."""
    freq: Dict[str, int] = {}
    for t in tokens:
        freq[t] = freq.get(t, 0) + 1
    # Sub-linear TF: dampens the effect of high-frequency terms
    return {t: (1 + math.log(c)) for t, c in freq.items()}


def _idf_from_centroids(term: str) -> float:
    """
    Compute IDF based on how many domain centroïdes contain this term.
    Terms appearing in many domains are less discriminative.
    IDF = log(N / (1 + df)) where N = number of domains, df = domains containing term.
    """
    n_domains = len(DOMAIN_CENTROIDS)
    df = sum(1 for keywords in DOMAIN_CENTROIDS.values() if term in keywords)
    return math.log(n_domains / (1 + df))


def _tfidf_vector(tokens: List[str]) -> Dict[str, float]:
    """Build TF-IDF vector using domain-based IDF."""
    tf = _tf(tokens)
    tfidf = {}
    for term, tf_val in tf.items():
        idf = _idf_from_centroids(term)
        tfidf[term] = tf_val * idf
    return tfidf


def _cosine_sim_tfidf(tfidf_vec: Dict[str, float], centroid_keywords: List[str]) -> float:
    """Cosine similarity between TF-IDF vector and domain centroid."""
    centroid_set = set(centroid_keywords)
    # IDF-weighted centroid vector
    centroid_vec = {kw: _idf_from_centroids(kw) for kw in centroid_keywords}

    dot = sum(tfidf_vec.get(kw, 0) * centroid_vec.get(kw, 0) for kw in centroid_set)
    norm_a = math.sqrt(sum(v ** 2 for v in tfidf_vec.values())) or 1
    norm_b = math.sqrt(sum(v ** 2 for v in centroid_vec.values())) or 1
    return dot / (norm_a * norm_b)


# ─────────────────────────────────────────────
# Classification functions
# ─────────────────────────────────────────────

def _classify_domains(tfidf_vec: Dict[str, float], text_lower: str) -> List[Tuple[str, float]]:
    """
    Multi-label domain classification with TF-IDF cosine similarity.
    Also checks for bigram matches in centroïdes.
    """
    scores = []
    text_bigrams = set(_bigram_tokenize(text_lower))

    for domain, keywords in DOMAIN_CENTROIDS.items():
        # TF-IDF cosine similarity
        cosine_score = _cosine_sim_tfidf(tfidf_vec, keywords)

        # Bonus for bigram matches (multi-word skills)
        bigram_keywords = [kw for kw in keywords if " " in kw]
        bigram_bonus = sum(0.01 for bk in bigram_keywords if bk in text_bigrams)

        combined = cosine_score + bigram_bonus

        if combined > 0.003:
            scores.append((domain, round(combined * 100, 1)))

    scores.sort(key=lambda x: -x[1])

    # Apply multi-label threshold: include domains with ≥ 30% of top score
    if scores:
        threshold = scores[0][1] * 0.30
        scores = [(d, s) for d, s in scores if s >= threshold]

    return scores[:5]


def _classify_mission_type(text_lower: str) -> List[Dict[str, Any]]:
    """Multi-label mission type classification with confidence."""
    results = []
    for mission, kws in MISSION_TYPE_KEYWORDS.items():
        matches = sum(1 for kw in kws if kw in text_lower)
        if matches > 0:
            confidence = min(100, int(matches / len(kws) * 100 + 40))
            results.append({"type": mission, "confidence": confidence})

    results.sort(key=lambda x: -x["confidence"])
    if not results:
        results = [{"type": "Non spécifié", "confidence": 0}]
    return results


def _classify_complexity(text_lower: str) -> Dict:
    """
    Advanced complexity scoring with multi-signal aggregation.
    Returns both a label and a numeric score (0-100).
    """
    total_score = 0
    signals_found = []

    for level, config in COMPLEXITY_SIGNALS.items():
        matches = [kw for kw in config["keywords"] if kw in text_lower]
        if matches:
            total_score += len(matches) * config["weight"]
            signals_found.extend([(m, level) for m in matches])

    # Compute complexity score
    complexity_score = min(100, total_score * 10)

    # Determine label from score
    if complexity_score >= 60:
        label = "Complexe"
    elif complexity_score >= 25:
        label = "Moyen"
    else:
        label = "Simple"

    return {
        "label": label,
        "score": complexity_score,
        "signals": [{"keyword": kw, "level": lvl} for kw, lvl in signals_found[:5]],
    }


def _inetum_relevance(tfidf_vec: Dict[str, float]) -> Dict:
    """
    Weighted Inetum relevance with per-skill breakdown.
    Uses weighted catalog for more accurate relevance scoring.
    """
    matched = []
    total_weight = sum(INETUM_CATALOG.values())
    matched_weight = 0

    for kw, weight in INETUM_CATALOG.items():
        if kw in tfidf_vec:
            matched.append({"skill": kw, "weight": weight})
            matched_weight += weight

    score = int(min(100, (matched_weight / total_weight) * 150))

    return {
        "score": score,
        "matched_skills": matched[:8],
        "coverage": f"{len(matched)}/{len(INETUM_CATALOG)}",
    }


def _urgency_level(text_lower: str) -> Dict:
    """Urgency detection with confidence."""
    if any(w in text_lower for w in ["urgent", "asap", "immédiatement", "immediately", "dès que possible"]):
        return {"level": "Urgent", "confidence": 85}
    if any(w in text_lower for w in ["prochainement", "soon", "q1", "q2", "ce trimestre", "this quarter"]):
        return {"level": "Proche", "confidence": 65}
    return {"level": "Standard", "confidence": 50}


# ─────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────

def classify_tender(text: str) -> dict:
    """
    Full multi-axis classification of a tender document.
    Now with proper TF-IDF, multi-label confidence, complexity scoring.
    """
    if not text or len(text.strip()) < 20:
        return {
            "primary_domain": "Non spécifié",
            "domains": [],
            "mission_type": "Non spécifié",
            "mission_types": [],
            "complexity": "Moyen",
            "complexity_detail": {"label": "Moyen", "score": 30, "signals": []},
            "inetum_relevance": 0,
            "inetum_detail": {"score": 0, "matched_skills": [], "coverage": "0/0"},
            "urgency": "Standard",
            "urgency_detail": {"level": "Standard", "confidence": 50},
        }

    norm = normalize_text(text)
    text_lower = text.lower()

    # Tokenize with both unigrams and bigrams
    unigrams = _tokenize(norm)
    bigrams = _bigram_tokenize(norm)
    all_tokens = unigrams + bigrams

    # Build TF-IDF vector
    tfidf_vec = _tfidf_vector(all_tokens)

    # Classify
    domains = _classify_domains(tfidf_vec, text_lower)
    primary = domains[0][0] if domains else "Non spécifié"
    mission_types = _classify_mission_type(text_lower)
    complexity = _classify_complexity(text_lower)
    relevance = _inetum_relevance(tfidf_vec)
    urgency = _urgency_level(text_lower)

    return {
        "primary_domain": primary,
        "domains": [{"name": d, "score": s} for d, s in domains],
        "mission_type": mission_types[0]["type"],
        "mission_types": mission_types,
        "complexity": complexity["label"],
        "complexity_detail": complexity,
        "inetum_relevance": relevance["score"],
        "inetum_detail": relevance,
        "urgency": urgency["level"],
        "urgency_detail": urgency,
    }
