"""
Couche 4 — Feedback Learning Engine
=====================================
Collecte, stocke et exploite les retours utilisateurs pour améliorer
le classement des profils au fil du temps.

Mécanisme :
  - Chaque retour (positif / négatif) est enregistré avec un timestamp
  - Un score de feedback agrégé est calculé par profil
  - Les scores récents ont plus de poids (temporal decay, λ = 0.05/day)
  - Ces scores alimentent la Couche 3 (ranker.py) comme feature

Storage : JSON simple (extensible vers SQLite ou PostgreSQL).
"""

import json
import math
import time
from pathlib import Path
from typing import Literal, List, Optional

DATA_DIR = Path(__file__).parent.parent / "data"
FEEDBACK_FILE = DATA_DIR / "feedback.json"

# Decay constant: feedback older than 20 days is half-weighted
DECAY_LAMBDA = 0.05  # per day

FeedbackType = Literal["positive", "negative", "neutral"]


# ─────────────────────────────────────────────
# Storage helpers
# ─────────────────────────────────────────────

def _load_feedback() -> dict:
    """Load feedback store from disk, initialize if missing."""
    try:
        if FEEDBACK_FILE.exists():
            with open(FEEDBACK_FILE, "r", encoding="utf-8") as f:
                return json.load(f)
    except Exception:
        pass
    return {"entries": []}


def _save_feedback(store: dict) -> None:
    """Persist feedback store to disk."""
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with open(FEEDBACK_FILE, "w", encoding="utf-8") as f:
        json.dump(store, f, ensure_ascii=False, indent=2)


# ─────────────────────────────────────────────
# Core operations
# ─────────────────────────────────────────────

def record_feedback(
    profile_id: str,
    feedback_type: FeedbackType,
    tender_context: Optional[dict] = None,
    comment: str = "",
) -> dict:
    """
    Record a user feedback for a profile.

    Args:
        profile_id:     ID of the expert profile
        feedback_type:  "positive" | "negative" | "neutral"
        tender_context: Optional info about the tender (domain, role, etc.)
        comment:        Optional free-text note
    """
    store = _load_feedback()

    entry = {
        "profile_id":    profile_id,
        "feedback_type": feedback_type,
        "timestamp":     time.time(),
        "comment":       comment,
        "tender_domain": tender_context.get("primary_domain", "") if tender_context else "",
        "tender_role":   tender_context.get("role", "") if tender_context else "",
    }
    store["entries"].append(entry)
    _save_feedback(store)

    return {"status": "recorded", "entry": entry}


def get_profile_feedback_score(profile_id: str) -> float:
    """
    Compute a normalized [0, 1] feedback score for a profile.
    Uses exponential time decay so recent feedback matters more.

    Returns 0.5 (neutral) if no feedback exists.
    """
    store = _load_feedback()
    entries = [e for e in store["entries"] if e["profile_id"] == profile_id]

    if not entries:
        return 0.5  # neutral default

    now = time.time()
    pos_weight = 0.0
    neg_weight = 0.0

    for e in entries:
        age_days = (now - e.get("timestamp", now)) / 86400
        weight = math.exp(-DECAY_LAMBDA * age_days)  # temporal decay

        if e["feedback_type"] == "positive":
            pos_weight += weight
        elif e["feedback_type"] == "negative":
            neg_weight += weight
        # neutral: skip

    total = pos_weight + neg_weight
    if total == 0:
        return 0.5

    raw_score = pos_weight / total  # 0 to 1
    # Blend toward 0.5 (neutral) to avoid extreme scores from sparse data
    blended = 0.5 + (raw_score - 0.5) * min(1.0, total / 5)
    return round(blended, 3)


def get_all_feedback_stats() -> dict:
    """
    Global feedback statistics for the dashboard.
    """
    store = _load_feedback()
    entries = store["entries"]

    if not entries:
        return {
            "total_feedbacks": 0,
            "positive_rate": 0,
            "profiles_with_feedback": 0,
            "top_profiles": [],
            "recent_feedbacks": [],
        }

    total = len(entries)
    positives = sum(1 for e in entries if e["feedback_type"] == "positive")
    positive_rate = round(positives / total * 100, 1)

    # Aggregate per profile
    profile_scores: dict = {}
    for e in entries:
        pid = e["profile_id"]
        if pid not in profile_scores:
            profile_scores[pid] = {"positive": 0, "negative": 0, "total": 0}
        profile_scores[pid][e["feedback_type"]] = profile_scores[pid].get(e["feedback_type"], 0) + 1
        profile_scores[pid]["total"] += 1

    top_profiles = sorted(
        [
            {
                "profile_id": pid,
                "score": get_profile_feedback_score(pid),
                "total": data["total"],
                "positive": data.get("positive", 0),
                "negative": data.get("negative", 0),
            }
            for pid, data in profile_scores.items()
        ],
        key=lambda x: -x["score"],
    )[:10]

    recent = sorted(entries, key=lambda e: -e.get("timestamp", 0))[:20]

    return {
        "total_feedbacks": total,
        "positive_rate": positive_rate,
        "profiles_with_feedback": len(profile_scores),
        "top_profiles": top_profiles,
        "recent_feedbacks": [
            {
                "profile_id": e["profile_id"],
                "type": e["feedback_type"],
                "comment": e.get("comment", ""),
                "tender_domain": e.get("tender_domain", ""),
                "tender_role": e.get("tender_role", ""),
                "timestamp": e.get("timestamp", 0),
            }
            for e in recent
        ],
    }


def delete_profile_feedback(profile_id: str) -> dict:
    """Remove all feedback entries for a specific profile (admin use)."""
    store = _load_feedback()
    before = len(store["entries"])
    store["entries"] = [e for e in store["entries"] if e["profile_id"] != profile_id]
    _save_feedback(store)
    removed = before - len(store["entries"])
    return {"status": "ok", "removed_entries": removed}


def delete_all_feedback() -> dict:
    """Remove ALL feedback entries — resets the Couche 4 learning loop (admin use)."""
    store = _load_feedback()
    removed = len(store["entries"])
    store["entries"] = []
    _save_feedback(store)
    return {"status": "ok", "removed_entries": removed, "message": "Feedback loop reset successfully"}
