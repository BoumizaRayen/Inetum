import json
from pathlib import Path

import numpy as np
from sentence_transformers import SentenceTransformer

from ..services.db_store import delete_imported_profile, list_imported_profiles, upsert_imported_profile

DATA_DIR = Path(__file__).parent.parent / "data"
BASE_PROFILES_FILE = DATA_DIR / "profiles.json"
IMPORTED_PROFILES_FILE = DATA_DIR / "imported_profiles.json"


class EmbeddingEngine:
    _instance = None
    profile_embeddings: dict = {}
    profiles: list = []
    model = None

    def __new__(cls):
        if cls._instance is None:
            print("[EMBEDDINGS] Loading SentenceTransformer model (all-MiniLM-L6-v2)...")
            cls._instance = super(EmbeddingEngine, cls).__new__(cls)
            cls._instance.model = SentenceTransformer("all-MiniLM-L6-v2")
            cls._instance.profile_embeddings = {}
            cls._instance.profiles = []
            cls._instance._load_and_embed_profiles()
        return cls._instance

    def _load_and_embed_profiles(self):
        try:
            base_profiles = self._load_json_file(BASE_PROFILES_FILE, default=[])
            imported_profiles = self._load_json_file(IMPORTED_PROFILES_FILE, default=[])
            db_profiles = list_imported_profiles()

            merged = {}
            for p in base_profiles + imported_profiles + db_profiles:
                pid = p.get("id")
                if pid:
                    merged[pid] = p
            self.profiles = list(merged.values())

            if self.model is None:
                print("[EMBEDDINGS] Model failed to load. Skipping profile embeddings.")
                return

            print(f"[EMBEDDINGS] Computing embeddings for {len(self.profiles)} profiles...")
            for profile in self.profiles:
                skills_text = " ".join(profile.get("skills", []))
                text_to_embed = f"{profile.get('title', '')}. {profile.get('summary_text', '')} Skills: {skills_text}"
                embedding = self.model.encode(text_to_embed)
                self.profile_embeddings[profile["id"]] = embedding
            print("[EMBEDDINGS] Profile embeddings cached.")
        except Exception as e:
            print(f"Error loading profiles: {e}")

    def _load_json_file(self, path: Path, default):
        if not path.exists():
            return default
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return default

    def _save_imported_profiles(self):
        imported = [p for p in self.profiles if p.get("source", {}).get("type") == "upload" or str(p.get("id", "")).startswith("cv_")]
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        with open(IMPORTED_PROFILES_FILE, "w", encoding="utf-8") as f:
            json.dump(imported, f, ensure_ascii=False, indent=2)

    def embed_text(self, text: str):
        if self.model is None:
            raise ValueError("Model is not initialized")
        return self.model.encode(text)

    def get_profiles(self):
        return self.profiles

    def get_profile_embedding(self, profile_id: str):
        return self.profile_embeddings.get(profile_id)

    def add_profile(self, profile: dict, persist: bool = True):
        """Add/update a profile in memory and compute its embedding."""
        profile_id = profile.get("id")
        if not profile_id:
            raise ValueError("Profile must include an 'id' field")

        existing_idx = next((i for i, p in enumerate(self.profiles) if p.get("id") == profile_id), None)
        if existing_idx is None:
            self.profiles.append(profile)
        else:
            self.profiles[existing_idx] = profile

        if self.model is None:
            if persist:
                self._save_imported_profiles()
            return

        skills_text = " ".join(profile.get("skills", []))
        text_to_embed = f"{profile.get('title', '')}. {profile.get('summary_text', '')} Skills: {skills_text}"
        self.profile_embeddings[profile_id] = self.model.encode(text_to_embed)
        if persist:
            self._save_imported_profiles()
            upsert_imported_profile(profile)

    def remove_imported_profile(self, profile_id: str) -> bool:
        idx = next((i for i, p in enumerate(self.profiles) if p.get("id") == profile_id), None)
        if idx is not None:
            self.profiles.pop(idx)
        self.profile_embeddings.pop(profile_id, None)
        self._save_imported_profiles()
        deleted = delete_imported_profile(profile_id)
        return bool(deleted or idx is not None)


def cosine_similarity(v1, v2):
    dot_product = np.dot(v1, v2)
    norm_v1 = np.linalg.norm(v1)
    norm_v2 = np.linalg.norm(v2)
    if norm_v1 == 0 or norm_v2 == 0:
        return 0.0
    return float(dot_product / (norm_v1 * norm_v2))
