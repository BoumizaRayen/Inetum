"""
Couche 1 — NER Engine
=====================
Orchestrateur d'extraction intelligente d'appels d'offres.

Stratégie à 3 niveaux :
  1. Si GROQ_API_KEY ou OPENAI_API_KEY est défini → extraction LLM (meilleure précision)
  2. Sinon → extraction heuristique étendue (regex + NLP patterns, offline)

Retourne un JSON structuré unifié avec confidence score.
"""

import re
import os
import json
from typing import Optional
from ..utils.text_normalize import normalize_text, ALIAS_MAP, TAXONOMY

# ─────────────────────────────────────────────
# Patterns d'extraction heuristique avancés
# ─────────────────────────────────────────────

ROLE_PATTERNS = [
    r"(?:cherchons?|recrutons?|recherchons?|looking for|hire|need|poste\s*:?|profile\s*:?|role\s*:?)\s*(?:un|une|a|an)?\s*([A-Za-z][A-Za-z\s/\-]{3,50}?)(?=\s*(?:senior|junior|lead|expert|experienced|avec|with|pour|for|,|\.|\n|$))",
    r"(?:(?:senior|junior|lead|principal|staff|associate|mid)\s+)?([A-Za-z][A-Za-z\s/\-]{3,40}?)(?=\s+(?:engineer|developer|consultant|architect|manager|analyst|specialist|expert))",
]

SENIORITY_PATTERNS = {
    "Senior": [r"\bsenior\b", r"\b(?:7|8|9|10|11|12)\+?\s*(?:ans?|years?)\b", r"\bconfirmé\b", r"\bexpert\b", r"\blead\b"],
    "Mid": [r"\bmid[-\s]?level\b", r"\b(?:3|4|5|6)\+?\s*(?:ans?|years?)\b", r"\bconfirmé\b"],
    "Junior": [r"\bjunior\b", r"\bdébutant\b", r"\b(?:0|1|2)\+?\s*(?:ans?|years?)\b"],
}

SECTION_MARKERS = {
    "must_have": [
        r"(?:compétences?|skills?|requirements?|requis|obligatoire|indispensable|must.have|required)[:\s]*",
        r"(?:exigé|maîtrise|expertise|connaissance\s+(?:de|du|des))[:\s]*",
    ],
    "nice_to_have": [
        r"(?:souhaitable|bonus|optionnel|nice.to.have|plus|atout|un\s+plus|appreciated)[:\s]*",
    ],
    "context": [
        r"(?:contexte|context|description|mission|projet)[:\s]*",
    ],
}

LOCATION_PATTERNS = [
    r"\b(?:Paris|Lyon|Marseille|Toulouse|Nantes|Bordeaux|Lille|Tunis|Casablanca|Remote|Télétravail|Hybrid|On.site|On-site|Full.remote)\b",
    r"\b(?:IDF|Île.de.France|Sud|North|East)\b",
]

CONTRACT_PATTERNS = {
    "Forfait":  [r"\bforfait\b", r"\bfixed.price\b", r"\bfixed price\b"],
    "Régie":    [r"\brégie\b", r"\btime.and.material\b", r"\bT&M\b", r"\btime & material\b"],
    "CDI":      [r"\bCDI\b", r"\bpermanent\b"],
    "CDD":      [r"\bCDD\b"],
    "Freelance":[r"\bfreelance\b", r"\bindépendant\b", r"\bconsultant\b"],
}

LANGUAGE_PATTERNS = {
    "French":  [r"\bfrançais\b", r"\bfrench\b"],
    "English": [r"\banglais\b", r"\benglish\b"],
    "Arabic":  [r"\barabe\b", r"\barabic\b"],
    "German":  [r"\ballemand\b", r"\bgerman\b"],
    "Spanish": [r"\bespagnol\b", r"\bspanish\b"],
}

DURATION_PATTERN = re.compile(
    r"(\d+)\s*(?:mois|months?|semaines?|weeks?|ans?|years?)", re.IGNORECASE
)

BUDGET_PATTERN = re.compile(
    r"(\d[\d\s]*(?:\.\d+)?)\s*(?:€|EUR|TND|USD|K|000)(?:/(?:jour|day|month|mois))?",
    re.IGNORECASE
)


# ─────────────────────────────────────────────
# Extraction heuristique principale (offline)
# ─────────────────────────────────────────────

def _heuristic_extract(text: str) -> dict:
    """Full offline extraction using regex + taxonomy matching."""
    norm = normalize_text(text)
    raw_lower = text.lower()

    # 1. Skills — scan taxonomy
    must_have, nice_to_have = [], []
    for domain, skills in TAXONOMY.items():
        for skill_data in skills:
            canonical = skill_data["canonical"]
            all_aliases = [canonical] + skill_data.get("aliases", [])
            for alias in all_aliases:
                pattern = r'\b' + re.escape(alias.lower()) + r'\b'
                if re.search(pattern, norm):
                    # Determine must/nice_to_have based on position in text
                    pos = raw_lower.find(alias.lower())
                    chunk_before = raw_lower[max(0, pos-200):pos]
                    is_nice = any(re.search(p, chunk_before, re.I) for p in ["souhaitable", "bonus", "nice.to.have", "optionnel", "un plus"])
                    target = nice_to_have if is_nice else must_have
                    if canonical not in target:
                        target.append(canonical)
                    break

    # 2. Seniority
    seniority = "Mid"
    for level, patterns in SENIORITY_PATTERNS.items():
        if any(re.search(p, raw_lower) for p in patterns):
            seniority = level
            break

    # 3. Role
    role = "Consultant"
    for p in ROLE_PATTERNS:
        m = re.search(p, text, re.IGNORECASE)
        if m:
            candidate = m.group(1).strip().title()
            if len(candidate) > 3:
                role = candidate
                break

    # 4. Location
    locations = list({m.group() for m in (re.search(p, text, re.IGNORECASE) for p in LOCATION_PATTERNS) if m})
    location = ", ".join(locations) if locations else "Non spécifié"

    # 5. Contract type
    contract_type = "Non spécifié"
    for contract, patterns in CONTRACT_PATTERNS.items():
        if any(re.search(p, raw_lower) for p in patterns):
            contract_type = contract
            break

    # 6. Languages
    langs = [lang for lang, pats in LANGUAGE_PATTERNS.items() if any(re.search(p, raw_lower) for p in pats)]
    if not langs:
        langs = ["French"]  # default

    # 7. Duration
    dur_match = DURATION_PATTERN.search(text)
    duration_months = None
    if dur_match:
        val = int(dur_match.group(1))
        unit = dur_match.group(0).lower()
        if "week" in unit or "semaine" in unit:
            duration_months = round(val / 4.3, 1)
        elif "year" in unit or "an" in unit:
            duration_months = val * 12
        else:
            duration_months = val

    # 8. Budget
    budget_match = BUDGET_PATTERN.search(text)
    budget_range = budget_match.group(0).strip() if budget_match else "Non spécifié"

    # 9. Keywords (non-skill tokens > 4 chars, unique)
    stop_words = {"avec", "pour", "dans", "une", "les", "des", "que", "qui", "vous", "nous", "par", "sur",
                  "the", "and", "for", "with", "that", "this", "from", "your", "will", "have", "are"}
    tokens = set(re.findall(r'\b[a-zA-Z]{4,}\b', norm))
    keywords = sorted(tokens - stop_words - set(must_have) - set(nice_to_have))[:15]

    # 10. Confidence: higher when more skills are found
    total_skills = len(must_have) + len(nice_to_have)
    confidence = min(0.95, 0.45 + total_skills * 0.06)

    return {
        "role": role,
        "seniority": seniority,
        "must_have_skills": must_have[:12],
        "nice_to_have_skills": nice_to_have[:8],
        "keywords": keywords,
        "location": location,
        "contract_type": contract_type,
        "languages_required": langs,
        "duration_months": duration_months,
        "budget_range": budget_range,
        "confidence": round(confidence, 2),
        "extraction_mode": "heuristic",
    }


# ─────────────────────────────────────────────
# Extraction LLM (Groq / OpenAI — optionnel)
# ─────────────────────────────────────────────

def _llm_extract(text: str) -> Optional[dict]:
    """
    If GROQ_API_KEY is set, uses Groq (ultra-fast, free tier) for structured JSON extraction.
    Falls back gracefully if the call fails.
    """
    api_key = os.environ.get("GROQ_API_KEY") or os.environ.get("OPENAI_API_KEY")
    if not api_key:
        return None

    prompt = f"""You are an expert IT recruitment analyst. Extract structured information from this job tender/RFP document.

Return ONLY valid JSON with these fields:
{{
  "role": "exact job title string",
  "seniority": "Junior | Mid | Senior | Lead",
  "must_have_skills": ["list", "of", "required", "skills"],
  "nice_to_have_skills": ["optional", "skills"],
  "keywords": ["domain", "keywords"],
  "location": "city or remote info",
  "contract_type": "Régie | Forfait | CDI | CDD | Freelance | Unknown",
  "languages_required": ["list of language names"],
  "duration_months": null_or_number,
  "budget_range": "string or Unknown",
  "confidence": 0.0_to_1.0
}}

Tender document:
\"\"\"
{text[:3000]}
\"\"\"

JSON:"""

    try:
        import urllib.request
        base_url = "https://api.groq.com/openai/v1" if os.environ.get("GROQ_API_KEY") else "https://api.openai.com/v1"
        model = "llama-3.1-8b-instant" if os.environ.get("GROQ_API_KEY") else "gpt-4o-mini"

        payload = json.dumps({
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "temperature": 0.1,
            "max_tokens": 800,
        }).encode()

        req = urllib.request.Request(
            f"{base_url}/chat/completions",
            data=payload,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            }
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            response = json.loads(resp.read())
            content = response["choices"][0]["message"]["content"]
            # Extract JSON block
            json_match = re.search(r'\{.*\}', content, re.DOTALL)
            if json_match:
                result = json.loads(json_match.group())
                result["extraction_mode"] = "llm"
                return result
    except Exception as e:
        print(f"[NER] LLM extraction failed: {e}. Falling back to heuristic.")
    return None


# ─────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────

def extract_tender(text: str) -> dict:
    """
    Main entry point. Tries LLM first, falls back to heuristic.
    Always returns a complete structured dict.
    """
    if not text or len(text.strip()) < 20:
        return {
            "role": "Unknown",
            "seniority": "Mid",
            "must_have_skills": [],
            "nice_to_have_skills": [],
            "keywords": [],
            "location": "Non spécifié",
            "contract_type": "Non spécifié",
            "languages_required": ["French"],
            "duration_months": None,
            "budget_range": "Non spécifié",
            "confidence": 0.0,
            "extraction_mode": "empty_input",
        }

    llm_result = _llm_extract(text)
    if llm_result:
        return llm_result

    return _heuristic_extract(text)
