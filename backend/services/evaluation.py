import math
from typing import Dict, List

from .ranker import rank_profiles_ltr


def mrr_at_k(relevances: List[int], k: int = 10) -> float:
    for i, rel in enumerate(relevances[:k], start=1):
        if rel > 0:
            return 1.0 / i
    return 0.0


def ndcg_at_k(relevances: List[int], k: int = 10) -> float:
    rels = relevances[:k]
    dcg = sum((2 ** r - 1) / math.log2(i + 2) for i, r in enumerate(rels))
    ideal = sorted(relevances, reverse=True)[:k]
    idcg = sum((2 ** r - 1) / math.log2(i + 2) for i, r in enumerate(ideal))
    return (dcg / idcg) if idcg > 0 else 0.0


def evaluate_ranking_suite(profiles: List[dict], cases: List[Dict]) -> Dict:
    """
    cases format:
    [
      {
        "name": "...",
        "tender_analysis": {...},
        "relevant_profile_ids": ["p1","p2"]
      }
    ]
    """
    details = []
    mrr_values = []
    ndcg_values = []

    for case in cases:
        ranked = rank_profiles_ltr(case["tender_analysis"], profiles)
        ranked_ids = [p.get("id") for p in ranked]
        rel_ids = set(case.get("relevant_profile_ids", []))
        relevances = [1 if pid in rel_ids else 0 for pid in ranked_ids]

        mrr = mrr_at_k(relevances, k=10)
        ndcg = ndcg_at_k(relevances, k=10)
        mrr_values.append(mrr)
        ndcg_values.append(ndcg)

        details.append(
            {
                "name": case.get("name", "case"),
                "mrr@10": round(mrr, 4),
                "ndcg@10": round(ndcg, 4),
                "top5": ranked_ids[:5],
                "relevant_profile_ids": list(rel_ids),
            }
        )

    def _avg(vals):
        return round(sum(vals) / len(vals), 4) if vals else 0.0

    return {
        "cases": details,
        "summary": {
            "num_cases": len(details),
            "avg_mrr@10": _avg(mrr_values),
            "avg_ndcg@10": _avg(ndcg_values),
        },
    }
