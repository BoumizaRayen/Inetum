"""
Skill Similarity Engine — Advanced Module
==========================================
Computes inter-skill relationships using:
  1. Co-occurrence analysis from the profile database
  2. Taxonomy domain proximity (skills in same domain are closer)
  3. Jaccard similarity between skill sets
  4. Recommendation engine: "If you need X, consider also Y"

Used by: ranker.py (for expanded matching), CVMatching UI (for recommendations).
"""

import math
from typing import List, Dict, Set, Tuple, Any
from collections import defaultdict
from ..utils.text_normalize import TAXONOMY


# ─────────────────────────────────────────────
# Co-occurrence Matrix Builder
# ─────────────────────────────────────────────

class SkillGraph:
    """
    Builds a weighted graph of skill co-occurrences from profile data.
    Edge weight = PMI (Pointwise Mutual Information) between two skills.
    """

    def __init__(self, profiles: List[dict]):
        self.profiles = profiles
        self.skill_freq: Dict[str, int] = defaultdict(int)
        self.co_occur: Dict[Tuple[str, str], int] = defaultdict(int)
        self.total_profiles = len(profiles)
        self.domain_map: Dict[str, str] = {}  # skill → domain

        self._build_domain_map()
        self._build_co_occurrence()

    def _build_domain_map(self):
        """Map each canonical skill to its taxonomy domain."""
        for domain, skills in TAXONOMY.items():
            for skill in skills:
                self.domain_map[skill["canonical"].lower()] = domain

    def _build_co_occurrence(self):
        """Count how often each pair of skills appears together."""
        for profile in self.profiles:
            skills = [s.lower() for s in profile.get("skills", [])]
            for skill in skills:
                self.skill_freq[skill] += 1
            # Count pairwise co-occurrences
            for i in range(len(skills)):
                for j in range(i + 1, len(skills)):
                    pair = tuple(sorted([skills[i], skills[j]]))
                    self.co_occur[pair] += 1

    def pmi(self, skill_a: str, skill_b: str) -> float:
        """
        Pointwise Mutual Information: log2(P(a,b) / (P(a) * P(b)))
        Higher PMI = skills appear together more than by chance.
        """
        a, b = skill_a.lower(), skill_b.lower()
        pair: Tuple[str, str] = tuple(sorted([a, b]))  # type: ignore
        n = max(self.total_profiles, 1)

        p_a = self.skill_freq.get(a, 0) / n
        p_b = self.skill_freq.get(b, 0) / n
        p_ab = self.co_occur.get(pair, 0) / n

        if p_a == 0 or p_b == 0 or p_ab == 0:
            return 0.0

        return math.log2(p_ab / (p_a * p_b))

    def domain_similarity(self, skill_a: str, skill_b: str) -> float:
        """Domain proximity: 1.0 if same domain, 0.3 otherwise."""
        d_a = self.domain_map.get(skill_a.lower(), "")
        d_b = self.domain_map.get(skill_b.lower(), "")
        if not d_a or not d_b:
            return 0.2
        return 1.0 if d_a == d_b else 0.3

    def skill_similarity(self, skill_a: str, skill_b: str) -> float:
        """
        Combined similarity: 0.6 * normalized PMI + 0.4 * domain proximity.
        Returns a value in [0, 1].
        """
        pmi_val = self.pmi(skill_a, skill_b)
        # Normalize PMI to [0, 1] using sigmoid
        normalized_pmi = 1 / (1 + math.exp(-pmi_val))
        domain_sim = self.domain_similarity(skill_a, skill_b)
        return 0.6 * normalized_pmi + 0.4 * domain_sim


# ─────────────────────────────────────────────
# Jaccard & Set-based Analysis
# ─────────────────────────────────────────────

def jaccard_similarity(set_a: Set[str], set_b: Set[str]) -> float:
    """Classic Jaccard index between two skill sets."""
    if not set_a and not set_b:
        return 0.0
    intersection = set_a & set_b
    union = set_a | set_b
    return len(intersection) / len(union) if union else 0.0


def weighted_jaccard(set_a: Set[str], set_b: Set[str], weights: Dict[str, float]) -> float:
    """
    Weighted Jaccard: sum(min(wa, wb)) / sum(max(wa, wb)).
    Skills not in a set have weight 0. Weights come from taxonomy.
    """
    all_skills = set_a | set_b
    if not all_skills:
        return 0.0

    min_sum = 0.0
    max_sum = 0.0
    for skill in all_skills:
        w = weights.get(skill, 1.0)
        in_a = 1.0 if skill in set_a else 0.0
        in_b = 1.0 if skill in set_b else 0.0
        min_sum += min(in_a, in_b) * w
        max_sum += max(in_a, in_b) * w

    return min_sum / max_sum if max_sum > 0 else 0.0


# ─────────────────────────────────────────────
# Skill Recommendation Engine
# ─────────────────────────────────────────────

def recommend_skills(
    required_skills: List[str],
    profile_skills: List[str],
    graph: SkillGraph,
    top_k: int = 5,
) -> List[Dict[str, Any]]:
    """
    Recommend skills that could fill the gap between required and profile.

    Strategy:
    1. Find missing skills (required - profile)
    2. For each missing skill, find the closest skill the profile HAS
    3. Score = similarity between missing and best matching profile skill
    4. Suggest training/upskilling paths
    """
    required = set(s.lower() for s in required_skills)
    profile = set(s.lower() for s in profile_skills)
    missing = required - profile

    recommendations = []
    for missing_skill in missing:
        # Find the closest skill the profile already has
        best_sim = 0.0
        closest_skill = None
        for ps in profile:
            sim = graph.skill_similarity(missing_skill, ps)
            if sim > best_sim:
                best_sim = sim
                closest_skill = ps

        # Determine bridgeability (how easy to learn based on proximity)
        if best_sim >= 0.7:
            difficulty = "Easy"
            reason = f"Close to existing skill '{closest_skill}'"
        elif best_sim >= 0.5:
            difficulty = "Moderate"
            reason = f"Related to '{closest_skill}'"
        else:
            difficulty = "Hard"
            reason = "No directly related skills in profile"

        recommendations.append({
            "skill": missing_skill,
            "similarity_to_profile": round(best_sim, 3),
            "closest_existing": closest_skill,
            "difficulty": difficulty,
            "reason": reason,
            "domain": graph.domain_map.get(missing_skill, "General"),
        })

    # Sort by difficulty (easiest first) then by similarity
    order = {"Easy": 0, "Moderate": 1, "Hard": 2}
    recommendations.sort(key=lambda x: (order.get(x["difficulty"], 3), -x["similarity_to_profile"]))

    return recommendations[:top_k]


# ─────────────────────────────────────────────
# Analytics Helpers
# ─────────────────────────────────────────────

def compute_skill_distribution(profiles: List[dict]) -> Dict[str, int]:
    """Count occurrences of each skill across all profiles."""
    dist = defaultdict(int)
    for p in profiles:
        for s in p.get("skills", []):
            dist[s.lower()] += 1
    return dict(sorted(dist.items(), key=lambda x: -x[1]))


def compute_domain_distribution(profiles: List[dict]) -> Dict[str, int]:
    """Count domain coverage from the taxonomy."""
    domain_map: Dict[str, str] = {}
    for domain, skills in TAXONOMY.items():
        for skill in skills:
            domain_map[skill["canonical"].lower()] = domain

    dist = defaultdict(int)
    for p in profiles:
        domains_seen = set()
        for s in p.get("skills", []):
            d = domain_map.get(s.lower())
            if d and d not in domains_seen:
                dist[d] += 1
                domains_seen.add(d)
    return dict(sorted(dist.items(), key=lambda x: -x[1]))
