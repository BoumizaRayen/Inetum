import io
import importlib
import re
import time
from typing import Dict, List

from ..config import CV_MAX_UPLOAD_BYTES
from ..utils.text_normalize import TAXONOMY, normalize_text


ROLE_HINTS = [
    "data engineer",
    "data scientist",
    "cloud architect",
    "devops engineer",
    "backend developer",
    "frontend developer",
    "fullstack developer",
    "project manager",
    "scrum master",
    "security analyst",
]

LANG_HINTS = ["french", "english", "arabic", "german", "spanish", "italian"]
LOCATION_HINTS = ["tunis", "paris", "lyon", "marseille", "lille", "nantes", "remote", "hybrid", "nice", "sousse"]


def _extract_text_pdf(content: bytes) -> str:
    try:
        PdfReader = importlib.import_module("pypdf").PdfReader
    except ModuleNotFoundError as e:
        raise ValueError("Missing dependency 'pypdf'. Install backend requirements.") from e

    reader = PdfReader(io.BytesIO(content))
    parts = []
    for page in reader.pages:
        parts.append(page.extract_text() or "")
    return "\n".join(parts).strip()


def _extract_text_docx(content: bytes) -> str:
    try:
        Document = importlib.import_module("docx").Document
    except ModuleNotFoundError as e:
        raise ValueError("Missing dependency 'python-docx'. Install backend requirements.") from e

    doc = Document(io.BytesIO(content))
    return "\n".join(p.text for p in doc.paragraphs if p.text).strip()


def extract_cv_text(filename: str, content: bytes) -> str:
    validate_upload(filename, content)
    lower = filename.lower()
    if lower.endswith(".pdf"):
        return _extract_text_pdf(content)
    if lower.endswith(".docx"):
        return _extract_text_docx(content)
    raise ValueError("Unsupported file type. Only .pdf and .docx are allowed.")


def validate_upload(filename: str, content: bytes) -> None:
    lower = filename.lower()
    if not lower.endswith((".pdf", ".docx")):
        raise ValueError("Unsupported file type. Only .pdf and .docx are allowed.")
    if not content:
        raise ValueError("Uploaded file is empty.")
    if len(content) > CV_MAX_UPLOAD_BYTES:
        raise ValueError(f"Uploaded file is too large (max {CV_MAX_UPLOAD_BYTES // (1024 * 1024)} MB).")
    if lower.endswith(".pdf") and not content.startswith(b"%PDF"):
        raise ValueError("Invalid PDF signature.")
    if lower.endswith(".docx") and content[:2] != b"PK":
        raise ValueError("Invalid DOCX signature.")


def _extract_name(raw_text: str, filename: str) -> str:
    for line in raw_text.splitlines():
        s = line.strip()
        if not s:
            continue
        if re.fullmatch(r"[A-Za-z][A-Za-z\s\-']{3,60}", s):
            parts = s.split()
            if 2 <= len(parts) <= 4:
                return " ".join(p.capitalize() for p in parts)
            break
        break
    base = re.sub(r"\.[^.]+$", "", filename).replace("_", " ").replace("-", " ").strip()
    return base.title() if base else "Imported Candidate"


def _extract_years_experience(text: str) -> int:
    patterns = [
        r"(\d{1,2})\+?\s*(?:years|year|ans|an)\s+(?:of\s+)?experience",
        r"experience\s*[:\-]?\s*(\d{1,2})\+?\s*(?:years|year|ans|an)",
    ]
    for pat in patterns:
        m = re.search(pat, text, re.IGNORECASE)
        if m:
            try:
                return int(m.group(1))
            except ValueError:
                pass
    return 3


def _extract_email(text: str) -> str:
    m = re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text)
    return m.group(0) if m else ""


def _extract_phone(text: str) -> str:
    m = re.search(r"(\+?\d[\d\s().-]{7,}\d)", text)
    return m.group(1).strip() if m else ""


def _extract_location(text: str) -> str:
    lowered = text.lower()
    for loc in LOCATION_HINTS:
        if re.search(rf"\b{re.escape(loc)}\b", lowered):
            return loc.title()
    return "Non specifie"


def _extract_seniority(years: int, text: str) -> str:
    lowered = text.lower()
    if any(k in lowered for k in ["principal", "staff", "architect lead", "head of"]):
        return "Principal"
    if years >= 8:
        return "Senior"
    if years >= 4:
        return "Mid"
    return "Junior"


def _extract_title(text: str, skills: List[str]) -> str:
    lowered = text.lower()
    for hint in ROLE_HINTS:
        if hint in lowered:
            return " ".join(w.capitalize() for w in hint.split())
    if "python" in skills and "sql" in skills:
        return "Data Engineer"
    if "react" in skills and "node.js" in skills:
        return "Fullstack Developer"
    return "Technical Consultant"


def _extract_certifications(raw_text: str) -> List[str]:
    certs = []
    for line in raw_text.splitlines():
        s = line.strip()
        if not s:
            continue
        if re.search(r"(certif|certificate|aws|azure|gcp|scrum|itil|pmp|cissp|cka|kubernetes)", s, re.IGNORECASE):
            if 4 <= len(s) <= 120:
                certs.append(s)
    # dedupe while preserving order
    seen = set()
    out = []
    for c in certs:
        key = c.lower()
        if key not in seen:
            seen.add(key)
            out.append(c)
    return out[:8]


def _extract_languages(text: str) -> List[str]:
    found = []
    for lang in LANG_HINTS:
        if re.search(rf"\b{re.escape(lang)}\b", text, re.IGNORECASE):
            found.append(lang.capitalize())
    return found


def _extract_skills_and_domains(raw_text: str) -> Dict[str, List[str]]:
    normalized = normalize_text(raw_text)
    skills = []
    domains = set()

    for domain, entries in TAXONOMY.items():
        for node in entries:
            canonical = node.get("canonical", "").lower().strip()
            if not canonical:
                continue
            if re.search(rf"\b{re.escape(canonical)}\b", normalized):
                skills.append(canonical)
                domains.add(domain)

    # basic dedupe
    skills_unique = []
    seen = set()
    for s in skills:
        if s not in seen:
            seen.add(s)
            skills_unique.append(s)

    return {"skills": skills_unique[:40], "domains": sorted(domains)}


def parse_cv_to_profile(filename: str, raw_text: str) -> dict:
    if not raw_text or len(raw_text.strip()) < 20:
        raise ValueError("CV text extraction failed or document is empty.")

    name = _extract_name(raw_text, filename)
    initials = "".join(part[0] for part in name.split()[:2]).upper() or "CV"
    skill_domain = _extract_skills_and_domains(raw_text)
    skills = skill_domain["skills"]
    domains = skill_domain["domains"]
    years = _extract_years_experience(raw_text)
    title = _extract_title(raw_text, skills)
    certs = _extract_certifications(raw_text)
    languages = _extract_languages(raw_text)
    email = _extract_email(raw_text)
    phone = _extract_phone(raw_text)
    location = _extract_location(raw_text)
    seniority = _extract_seniority(years, raw_text)

    summary = " ".join(raw_text.split())[:900]
    profile_id = f"cv_{int(time.time() * 1000)}"

    return {
        "id": profile_id,
        "full_name": name,
        "title": title,
        "avatar_initials": initials,
        "skills": skills,
        "years_experience": years,
        "certifications": certs,
        "location": location,
        "availability": "Disponible",
        "domains": domains,
        "languages": languages,
        "seniority": seniority,
        "contact": {"email": email, "phone": phone},
        "summary_text": summary,
        "source": {"type": "upload", "filename": filename},
    }
