from ..utils.embeddings import cosine_similarity, EmbeddingEngine
from ..utils.text_normalize import normalize_text
import re

def rank_profiles(tender_analysis: dict, profiles: list):
    """
    Computes a hybrid match score:
    final = 0.50*exact_score + 0.35*semantic_score + 0.10*exp_score + 0.05*cert_bonus
    """
    must_have = tender_analysis.get("must_have_skills", [])
    nice_to_have = tender_analysis.get("nice_to_have_skills", [])
    all_req_skills = must_have + nice_to_have
    
    # Pre-embed the tender context for semantic matching
    text_for_embedding = f"Role: {tender_analysis.get('role', '')} Skills: {' '.join([s['canonical'] for s in all_req_skills])}"
    
    engine = EmbeddingEngine()
    tender_embedding = engine.embed_text(text_for_embedding)

    required_years = _parse_years_from_seniority(tender_analysis.get("seniority"))

    ranked = []
    
    for profile in profiles:
        # A) Exact Skill Score
        total_weight = sum([s["weight"] for s in all_req_skills])
        
        # Profile skills are normalized string arrays
        prof_skills_norm = [normalize_text(s) for s in profile.get("skills", [])]
        
        matched_weight = 0
        matched_skills = []
        missing_must_have = []

        # Find overlaps
        for req in all_req_skills:
            if req["canonical"] in prof_skills_norm:
                matched_weight += req["weight"]
                matched_skills.append(req["canonical"])
            elif req in must_have:
                missing_must_have.append(req["canonical"])

        exact_score = (matched_weight / total_weight) if total_weight > 0 else 0.0
        
        # B) Semantic Score
        prof_embedding = engine.get_profile_embedding(profile["id"])
        semantic_score = cosine_similarity(tender_embedding, prof_embedding) if prof_embedding is not None else 0.0

        # C) Experience Score
        prof_years = profile.get("years_experience", 0)
        exp_score = min(prof_years / required_years, 1.0) if required_years > 0 else 1.0

        # D) Certification Bonus (Mocked logic: checks if profile has any certs mapping to required canonical keywords)
        cert_bonus = set(matched_skills).intersection(set(prof_skills_norm))
        cert_score = 1.0 if len(profile.get("certifications", [])) > 0 else 0.0

        # Final Weighted Formula
        final_score = (0.50 * exact_score) + (0.35 * semantic_score) + (0.10 * exp_score) + (0.05 * cert_score)

        # Explainability Generation
        short_reason = _generate_reason(final_score, exact_score, semantic_score, missing_must_have, profile)

        ranked.append({
            "profile": profile,
            "match_details": {
                "final_score": round(final_score * 100),
                "exact_score": round(exact_score * 100),
                "semantic_score": round(semantic_score * 100),
                "exp_score": round(exp_score * 100),
                "cert_bonus": round(cert_score * 100),
                "matched_skills": matched_skills,
                "missing_must_have_skills": missing_must_have,
                "short_reason": short_reason
            }
        })

    # Sort descending by final score
    ranked.sort(key=lambda x: x["match_details"]["final_score"], reverse=True)
    return ranked

def _parse_years_from_seniority(seniority: str):
    if not seniority: return 3
    s = seniority.lower()
    if s == "junior": return 1
    if s == "mid": return 3
    if s == "senior": return 5
    if s == "lead" or s == "principal": return 8
    return 3

def _generate_reason(final, exact, semantic, missing, profile):
    if final > 0.8:
        return f"{profile['full_name']} is highly qualified, possessing deep exact skill matches and strong semantic alignment with the tender's context."
    elif semantic > exact:
        return f"While lacking some explicit keywords ({len(missing)} missing), {profile['full_name']}'s overall background semantically aligns well with the requirements."
    elif missing:
        return f"{profile['full_name']} covers baseline skills but critically lacks {', '.join(missing[:2])}."
    return f"{profile['full_name']} provides a partial match suitable for secondary staffing."
