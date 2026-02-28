# 🏢 SmartTender AI

> **Inetum Challenge** — Intelligent tendering workflow automation platform.

SmartTender AI automates the entire tendering process: **smart tender detection**, **automated CV-to-requirement matching**, and **AI-assisted document generation** — powered by a 4-layer AI architecture.

---

## 🚀 Quick Start

### Prerequisites
- **Python 3.9+** with pip
- **Node.js 18+** with npm

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```
> ⚡ The SentenceTransformer model (`all-MiniLM-L6-v2`) will be downloaded automatically on first start.

### Frontend Setup
```bash
npm install
npm run dev
```
> Then open **http://localhost:5173** in your browser.

---

## 🧠 System Architecture

```
┌──────────────────────────────────────────────────────────┐
│                 FRONTEND (React 19 + Vite 7)             │
│   Dashboard · TenderDetection · CVMatching · DocGen      │
└─────────────────────────┬────────────────────────────────┘
                          │ REST API (JSON)
┌─────────────────────────┼────────────────────────────────┐
│                 BACKEND (FastAPI + Python)                │
│                                                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │ Layer 1  │ │ Layer 2  │ │ Layer 3  │ │  Layer 4   │  │
│  │   NER    │→│Classifier│→│  LTR     │←│ Feedback   │  │
│  │ Engine   │ │  TF-IDF  │ │ Ranker   │ │  Learning  │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘  │
│                      │                                   │
│  ┌───────────────────┴──────────────────────────────┐   │
│  │           Shared: Embeddings + Taxonomy           │   │
│  │   SentenceTransformer · ALIAS_MAP · Synonyms      │   │
│  └───────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

### Layer 1 — NER Extraction (`ner_engine.py`)
- **LLM mode**: Groq/OpenAI API for structured JSON extraction (if key is set)
- **Heuristic mode**: Regex + taxonomy matching (fully offline)
- Extracts: role, seniority, skills (must-have/nice-to-have), location, contract type, budget, duration

### Layer 2 — Classification (`classifier.py`)
- TF-IDF cosine similarity vs domain centroïdes
- Multi-axis: domain, mission type (Régie/Forfait/Build/Run), complexity, Inetum relevance score

### Layer 3 — Learning-to-Rank (`ranker.py`)
- **7-dimension feature vector** per profile: exact_score, semantic_score, experience, certification, location, availability, feedback
- Sentence-level semantic similarity via **all-MiniLM-L6-v2**
- Natural language explainability for each ranking decision

### Layer 4 — Feedback Learning (`feedback.py`)
- User feedback (👍/👎) recorded with timestamp
- Exponential temporal decay (λ = 0.05/day) — recent feedback matters more
- Scores injected into Layer 3 as a ranking feature

---

## 📂 Project Structure

```
├── backend/
│   ├── main.py                 # FastAPI app (17 endpoints)
│   ├── requirements.txt        # Python dependencies
│   ├── services/
│   │   ├── ner_engine.py       # Layer 1: NER extraction
│   │   ├── classifier.py       # Layer 2: Classification
│   │   ├── ranker.py           # Layer 3: LTR matching
│   │   ├── feedback.py         # Layer 4: Feedback learning
│   │   ├── matching_engine.py  # Legacy matching (backward compat)
│   │   ├── generation_engine.py # Document generation (CV, Proposal, Cover)
│   │   └── tender_engine.py    # Legacy tender analysis
│   ├── utils/
│   │   ├── embeddings.py       # SentenceTransformer engine
│   │   └── text_normalize.py   # Text normalization + taxonomy
│   └── data/
│       ├── profiles.json       # 8 expert profiles
│       ├── tenders.json        # 4 sample tenders
│       ├── skills_taxonomy.json # Skills taxonomy tree
│       ├── synonyms.json       # Alias mappings
│       └── feedback.json       # Stored feedback entries
│
├── src/
│   ├── App.jsx                 # Main app shell
│   ├── main.jsx                # React entry point
│   ├── index.css               # Design system (Tailwind theme)
│   ├── pages/
│   │   ├── Dashboard.jsx       # Pipeline overview + stats
│   │   ├── TenderDetection.jsx # NER + Classification UI
│   │   ├── CVMatching.jsx      # LTR matching + feedback
│   │   ├── DocumentGeneration.jsx # CV/Proposal/Cover gen
│   │   └── Settings.jsx        # Platform config
│   ├── components/
│   │   ├── ui/UIComponents.jsx # Design system components
│   │   └── layout/Header.jsx   # Page header
│   └── services/
│       └── api.js              # API client (all endpoints)
│
├── package.json                # Node dependencies
├── vite.config.js              # Vite configuration
└── README.md                   # This file
```

---

## 🔧 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 19, Vite 7, TailwindCSS 4 | SPA with modern design system |
| Backend | FastAPI, Python 3.9+ | REST API with auto-docs |
| Embeddings | SentenceTransformer (all-MiniLM-L6-v2) | Semantic profile matching |
| NLP | Custom TF-IDF, Regex, Taxonomy | Offline NER + Classification |
| LLM (optional) | Groq / OpenAI API | Enhanced extraction (free tier) |
| Data | JSON files | Lightweight MVP storage |

---

## 🎯 AI Techniques Used

1. **Named Entity Recognition (NER)** — Hybrid LLM + heuristic extraction of structured data from unstructured tender text
2. **TF-IDF Cosine Similarity** — Domain classification using term frequency vectors vs domain centroïdes
3. **Semantic Embeddings** — Sentence-transformers for deep profile-tender similarity
4. **Learning-to-Rank (LTR)** — Linear weighted combination of 7 features (extensible to gradient boosting)
5. **Temporal Decay Feedback** — Exponential weighting of user feedback over time

---

## ⚠️ Limitations & Next Steps

### Current Limitations
- JSON file storage (not production-ready)
- No user authentication
- LLM extraction requires API key (falls back to heuristic)
- 8 profiles and 4 tenders (demo data)

### Roadmap
- [ ] PostgreSQL/SQLite for persistent storage
- [ ] SpaCy NER for improved entity extraction
- [ ] Cross-encoder re-ranking for top-K precision
- [ ] PDF export via WeasyPrint
- [ ] User authentication (JWT)
- [ ] Real-time tender scraping from public platforms
- [ ] GradientBoosting ranker trained on feedback data

---

## 👥 Team

**Inetum Tunisie** — Challenge AI 2026

---

*Built with ❤️ and AI by the SmartTender team.*
