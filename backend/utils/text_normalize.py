import json
import re
from pathlib import Path

# Load Taxonomy and Synonyms
DATA_DIR = Path(__file__).parent.parent / "data"

try:
    with open(DATA_DIR / "skills_taxonomy.json", "r") as f:
        TAXONOMY = json.load(f)
except Exception:
    TAXONOMY = {}

try:
    with open(DATA_DIR / "synonyms.json", "r") as f:
        SYNONYMS = json.load(f)
except Exception:
    SYNONYMS = {}

# Build Alias Map
ALIAS_MAP = {}
for canonical, aliases in SYNONYMS.items():
    for alias in aliases:
        ALIAS_MAP[alias.lower()] = canonical.lower()

# Merge taxonomy aliases into the map
for domain, skills in TAXONOMY.items():
    for skill in skills:
        canonical = skill["canonical"].lower()
        for alias in skill.get("aliases", []):
            ALIAS_MAP[alias.lower()] = canonical

def normalize_text(text: str) -> str:
    """
    Normalizes text by lowercasing, removing extra punctuation,
    and replacing known aliases with their canonical terms.
    """
    if not text:
        return ""
        
    text = text.lower()
    
    # Remove excessive punctuation but keep some basic structure (-.)
    text = re.sub(r'[^a-z0-9\s.-]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()
    
    # Replace aliases utilizing word boundaries
    # Sort aliases by length descending so longer phrases match first
    sorted_aliases = sorted(ALIAS_MAP.keys(), key=len, reverse=True)
    
    for alias in sorted_aliases:
        canonical = ALIAS_MAP[alias]
        # Regex for word boundary matching
        pattern = re.compile(rf'\b{re.escape(alias)}\b')
        text = pattern.sub(canonical, text)
        
    return text

def get_taxonomy_flat():
    """Returns a flat dictionary mapping canonical names to their full node"""
    flat = {}
    for domain, skills in TAXONOMY.items():
        for skill in skills:
            flat[skill["canonical"]] = skill
            flat[skill["canonical"]]["domain"] = domain
    return flat
