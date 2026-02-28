from collections import Counter
from ..utils.text_normalize import normalize_text, get_taxonomy_flat
import re

TAXONOMY_FLAT = get_taxonomy_flat()

ROLES = [
    "data engineer", "devops engineer", "backend developer", 
    "frontend developer", "fullstack developer", "cloud architect", 
    "project manager", "scrum master", "data scientist", "security analyst"
]

SENIORITIES = {
    "junior": ["junior", "entry-level", "1-2 years", "1 years", "2 years", "1-3 years"],
    "mid": ["mid-level", "intermediate", "3-5 years", "3 years", "4 years", "4+ years"],
    "senior": ["senior", "lead", "expert", "architect", "5+ years", "7+ years", "10+ years", "principal"]
}

def analyze_tender(text: str) -> dict:
    """
    Parses a full tender document to extract role, seniority, required vs. nice skills,
    and a general relevance score. Defensive programming applied for edge cases.
    """
    if not text or not isinstance(text, str):
        return _fallback_empty_result()
    
    normalized = normalize_text(text)
    
    # 1. Detect Requirements Sections defensively
    must_have, nice_to_have = _extract_sections(normalized, text)

    # 2. Extract Canonical Skills
    must_have_skills = _extract_skills(must_have)
    nice_to_have_skills = _extract_skills(nice_to_have)
    
    # Fallback: if sections weren't found clearly, extract all skills from body into must-have
    if not must_have_skills and not nice_to_have_skills:
        all_skills = _extract_skills(normalized)
        must_have_skills = all_skills

    # 3. Detect Role
    role = _detect_role(normalized)
    
    # 4. Detect Seniority
    seniority = _detect_seniority(normalized)
    
    # 5. Extract Keywords (ignoring stopwords & skills)
    keywords = _extract_keywords(normalized)
    
    # 6. Calculate Relevance Score (Simple Domain Rule)
    relevance_score = _calculate_relevance(must_have_skills + nice_to_have_skills)

    return {
        "role": role,
        "seniority": seniority,
        "must_have_skills": must_have_skills,
        "nice_to_have_skills": nice_to_have_skills,
        "keywords": keywords[:10], # Top 10
        "constraints": ["remote ok", "english required"], # Hardcoded mock for MVP constraint extraction
        "relevance_score": relevance_score
    }

def _fallback_empty_result():
    return {
        "role": None,
        "seniority": None,
        "must_have_skills": [],
        "nice_to_have_skills": [],
        "keywords": [],
        "constraints": [],
        "relevance_score": 0.0
    }

def _extract_sections(normalized: str, raw: str):
    """
    Looks for headers like 'must have', 'requirements' vs 'nice to have', 'bonus'
    """
    must_have_blocks = []
    nice_to_have_blocks = []
    
    # Simple regex split by lines that look like headers
    lines = normalized.split('\n') if '\n' in normalized else normalized.split('.')
    current_section = "must" # Default to must
    
    for line in lines:
        if any(x in line for x in ["nice to have", "bonus", "preferred", "optional"]):
            current_section = "nice"
        elif any(x in line for x in ["must have", "required", "requirements", "essential"]):
            current_section = "must"
        
        if current_section == "must":
            must_have_blocks.append(line)
        else:
            nice_to_have_blocks.append(line)
            
    return " ".join(must_have_blocks), " ".join(nice_to_have_blocks)

def _extract_skills(text: str) -> list:
    found = []
    # Search for canonical exact matches in normalized text
    # The text already has aliases mapped to canonical names!
    for canonical, node in TAXONOMY_FLAT.items():
        pattern = re.compile(rf'\b{re.escape(canonical)}\b')
        if pattern.search(text):
            found.append({
                "canonical": canonical,
                "weight": node.get("weight", 1),
                "domain": node.get("domain", "General")
            })
    return found

def _detect_role(text: str):
    # Find all role occurrences
    matches = [r for r in ROLES if r in text]
    if matches:
        return matches[0].title()
    return None

def _detect_seniority(text: str):
    for level, keywords in SENIORITIES.items():
        if any(kw in text for kw in keywords):
            return level.title()
    return "Mid" # Fallback

def _extract_keywords(text: str):
    words = re.findall(r'\b[a-z]{4,}\b', text)
    stopwords = {"this", "that", "with", "have", "from", "your", "will"}
    filtered = filter(lambda w: w not in stopwords, words)
    return [word for word, count in Counter(filtered).most_common(10)]

def _calculate_relevance(skills) -> float:
    if not skills:
        return 0.0
    
    target_domains = {"Cloud", "Data", "DevOps", "Backend", "Frontend"}
    matched_domains = len([s for s in skills if s["domain"] in target_domains])
    
    score = matched_domains / len(skills)
    return min(score * 1.5, 1.0) # Boost slightly
