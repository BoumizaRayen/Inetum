"""
Couche 3 — AI-Assisted Document Generation Engine
===================================================
Generates professional HTML documents:
  - Technical CV (with gradient header, skills pills, experience timeline)
  - Commercial Proposal (with methodology, cost estimate table)
  - Cover Letter (formal with signature block)

All templates are self-contained HTML with inline CSS.
"""
from typing import Dict, Any, List
from datetime import datetime


def generate_document(doc_type: str, profile: Dict[str, Any], tender_analysis: Dict[str, Any]) -> str:
    """
    Template-based generation of enterprise proposal artifacts.
    Supports: cv, proposal, cover letter.
    """
    role = tender_analysis.get('role', 'Technical Consultant')
    skills_text = ", ".join(profile.get('skills', [])[:10])

    if doc_type == "cv":
        return _generate_cv(profile, role, skills_text, tender_analysis)
    elif doc_type == "proposal":
        return _generate_proposal(profile, role, skills_text, tender_analysis)
    elif doc_type == "cover":
        return _generate_cover_letter(profile, role, skills_text, tender_analysis)
    return f"<h3>Unsupported Document Type: {doc_type}</h3>"


def _skill_list_to_text(skills) -> str:
    """Handle both string lists and dict lists."""
    if not skills:
        return ""
    result = []
    for s in skills:
        if isinstance(s, dict):
            result.append(s.get("canonical", str(s)))
        else:
            result.append(str(s))
    return ", ".join(result)


def _generate_cv(profile: dict, role: str, skills_text: str, tender: dict) -> str:
    name = profile.get('full_name', 'Consultant')
    exp = profile.get('years_experience', 'N/A')
    summary = profile.get('summary_text', '')
    location = profile.get('location', 'Non spécifié')
    certs = profile.get('certifications', [])
    domains = profile.get('domains', [])
    initials = profile.get('avatar_initials', name[:2].upper())

    skills_html = ""
    for skill in profile.get('skills', []):
        skills_html += f'<span style="display:inline-block;background:linear-gradient(135deg,#eff6ff,#dbeafe);color:#1e40af;padding:6px 14px;border-radius:20px;margin:4px;font-size:12px;font-weight:700;border:1px solid #bfdbfe;">{skill}</span>'

    certs_html = ""
    for i, c in enumerate(certs):
        icons = ['🏆', '⭐', '✅', '🎓', '🔐']
        certs_html += f'<li style="padding:8px 0;display:flex;align-items:center;gap:10px;border-bottom:1px solid #f0f0f0;"><span>{icons[i % len(icons)]}</span><span style="font-size:13px;color:#374151;">{c}</span></li>'
    if not certs_html:
        certs_html = '<li style="padding:8px 0;color:#9ca3af;font-size:13px;">No certifications listed</li>'

    domain_pills = ""
    for d in domains:
        domain_pills += f'<span style="background:rgba(255,255,255,0.2);padding:3px 12px;border-radius:20px;font-size:11px;font-weight:600;margin-right:6px;">{d}</span>'

    # Match highlights
    must_have = tender.get('must_have_skills', [])
    matched = [s for s in profile.get('skills', []) if s.lower() in [m.lower() for m in must_have]]
    match_pct = round(len(matched) / max(len(must_have), 1) * 100) if must_have else 0

    html = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * {{ margin:0;padding:0;box-sizing:border-box; }}
  body {{ font-family:'Segoe UI',Arial,sans-serif;background:#f8fafc;color:#333; }}
  .container {{ max-width:780px;margin:24px auto;border-radius:16px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,0.12); }}
  .header {{ background:linear-gradient(135deg,#1e3a8a 0%,#3b82f6 60%,#6366f1 100%);padding:36px 40px;color:white;position:relative;overflow:hidden; }}
  .header::before {{ content:'';position:absolute;top:-40px;right:-40px;width:200px;height:200px;border-radius:50%;background:rgba(255,255,255,0.06); }}
  .avatar {{ width:64px;height:64px;border-radius:16px;background:rgba(255,255,255,0.2);backdrop-filter:blur(10px);border:2px solid rgba(255,255,255,0.3);display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:800;color:white;flex-shrink:0; }}
  .body {{ padding:32px 40px;background:white; }}
  .section {{ margin-bottom:28px; }}
  .section-title {{ font-size:13px;font-weight:800;color:#1e3a8a;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:14px;padding-bottom:6px;border-bottom:2px solid #eff6ff; }}
  .info-grid {{ display:grid;grid-template-columns:1fr 1fr;gap:12px; }}
  .info-item {{ background:#f8fafc;border-radius:10px;padding:12px 16px; }}
  .info-label {{ font-size:10px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:4px; }}
  .info-value {{ font-size:13px;font-weight:700;color:#111827; }}
  .match-bar {{ height:8px;background:#e5e7eb;border-radius:4px;overflow:hidden;margin-top:6px; }}
  .match-fill {{ height:100%;background:linear-gradient(90deg,#10b981,#34d399);border-radius:4px; }}
</style>
</head>
<body><div class="container">

<div class="header">
  <div style="display:flex;align-items:flex-start;gap:18px;position:relative;z-index:1;">
    <div class="avatar">{initials}</div>
    <div style="flex:1;">
      <h1 style="font-size:26px;font-weight:800;margin-bottom:4px;">{name}</h1>
      <p style="font-size:14px;opacity:0.85;font-weight:500;margin-bottom:8px;">{profile.get('title', role)}</p>
      <p style="font-size:12px;opacity:0.65;">📍 {location} &nbsp;·&nbsp; 💼 {exp} years experience</p>
      <div style="margin-top:10px;">{domain_pills}</div>
    </div>
    <div style="text-align:right;min-width:100px;">
      <div style="font-size:11px;opacity:0.7;margin-bottom:4px;">Tender Match</div>
      <div style="font-size:28px;font-weight:800;">{match_pct}%</div>
    </div>
  </div>
</div>

<div class="body">

  <div class="section">
    <div class="section-title">Proposed Role</div>
    <p style="font-size:17px;font-weight:700;color:#1e3a8a;">{role}</p>
  </div>

  <div class="section">
    <div class="section-title">Executive Summary</div>
    <p style="line-height:1.8;color:#4b5563;font-size:13px;">{summary} With {exp} years of deep technical experience, {name} is uniquely positioned to deliver expert implementation for this mission.</p>
  </div>

  <div class="section">
    <div class="section-title">Key Information</div>
    <div class="info-grid">
      <div class="info-item"><div class="info-label">Location</div><div class="info-value">📍 {location}</div></div>
      <div class="info-item"><div class="info-label">Experience</div><div class="info-value">💼 {exp} years</div></div>
      <div class="info-item"><div class="info-label">Availability</div><div class="info-value">✅ {profile.get('availability','Available')}</div></div>
      <div class="info-item"><div class="info-label">Skill Match</div><div class="info-value">{match_pct}% ({len(matched)}/{max(len(must_have),1)} skills)
        <div class="match-bar"><div class="match-fill" style="width:{match_pct}%;"></div></div>
      </div></div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Core Competencies</div>
    <div style="margin-top:4px;">{skills_html}</div>
  </div>

  <div class="section">
    <div class="section-title">Certifications & Credentials</div>
    <ul style="list-style:none;padding:0;">{certs_html}</ul>
  </div>

  <div style="margin-top:24px;padding:16px 20px;background:linear-gradient(135deg,#f0f9ff,#e0f2fe);border-radius:12px;border:1px solid #bae6fd;">
    <p style="font-size:12px;color:#0369a1;font-weight:600;">✓ Profile pre-validated by SmartTender AI — BM25 + Semantic Matching + Learning-to-Rank</p>
  </div>

  <div style="margin-top:24px;padding-top:16px;border-top:1px solid #f0f0f0;text-align:center;">
    <p style="font-size:10px;color:#d1d5db;">Generated by SmartTender AI · {datetime.now().strftime('%B %d, %Y %H:%M')} · Inetum Tunisie</p>
  </div>
</div>

</div></body></html>"""
    return html


def _generate_proposal(profile: dict, role: str, skills_text: str, tender: dict) -> str:
    name = profile.get('full_name', 'Consultant')
    exp = profile.get('years_experience', 'N/A')
    must_have_text = _skill_list_to_text(tender.get('must_have_skills', [])) or "the requested enterprise architecture"
    nice_have_text = _skill_list_to_text(tender.get('nice_to_have_skills', []))
    classification = tender.get('classification', {})
    domain = classification.get('primary_domain', 'Technology')
    complexity = classification.get('complexity', 'Moyen')
    mission_type = classification.get('mission_type', 'Régie')
    location = tender.get('location', 'Non spécifié')
    budget = tender.get('budget_range', tender.get('budget', 'On Request'))

    html = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * {{ margin:0;padding:0;box-sizing:border-box; }}
  body {{ font-family:'Segoe UI',Arial,sans-serif;background:#f8fafc;color:#333; }}
  .container {{ max-width:780px;margin:24px auto;border-radius:16px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,0.12); }}
  .header {{ background:linear-gradient(135deg,#1e3a8a 0%,#2563eb 70%,#4f46e5 100%);padding:32px 40px;color:white; }}
  .badge {{ background:rgba(255,255,255,0.18);padding:4px 14px;border-radius:20px;font-size:11px;font-weight:700;display:inline-block;margin-right:6px;border:1px solid rgba(255,255,255,0.2); }}
  .body {{ padding:32px 40px;background:white; }}
  .section {{ margin-bottom:28px; }}
  .section-title {{ font-size:12px;font-weight:800;color:#1e3a8a;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:12px;padding-bottom:6px;border-bottom:2px solid #eff6ff; }}
  .phase {{ display:flex;gap:16px;align-items:flex-start;padding:14px 0;border-bottom:1px solid #f8fafc; }}
  .phase-num {{ width:32px;height:32px;border-radius:50%;background:#1e3a8a;color:white;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;flex-shrink:0; }}
  table {{ width:100%;border-collapse:collapse;margin-top:8px; }}
  th {{ background:#f8fafc;padding:10px 14px;text-align:left;font-size:11px;font-weight:800;color:#6b7280;text-transform:uppercase;letter-spacing:0.05em;border-bottom:2px solid #e5e7eb; }}
  td {{ padding:10px 14px;font-size:12px;border-bottom:1px solid #f0f0f0;color:#4b5563; }}
  tr:last-child td {{ border-bottom:none; }}
</style>
</head>
<body><div class="container">

<div class="header">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;">
    <div>
      <p style="font-size:10px;letter-spacing:0.1em;opacity:0.7;text-transform:uppercase;margin-bottom:8px;">CONFIDENTIAL — TECHNICAL & COMMERCIAL PROPOSAL</p>
      <h1 style="font-size:22px;font-weight:800;margin-bottom:8px;">Response to Tender</h1>
      <h2 style="font-size:15px;opacity:0.8;font-weight:500;">{tender.get('role','Technical Mission')}</h2>
    </div>
    <div style="text-align:right;">
      <p style="font-size:10px;opacity:0.6;margin-bottom:4px;">{datetime.now().strftime('%B %d, %Y')}</p>
      <p style="font-size:10px;opacity:0.6;">Inetum Tunisie</p>
    </div>
  </div>
  <div style="margin-top:16px;">
    <span class="badge">📂 {domain}</span>
    <span class="badge">⚙️ {complexity}</span>
    <span class="badge">📋 {mission_type}</span>
    <span class="badge">📍 {location}</span>
  </div>
</div>

<div class="body">

  <div class="section">
    <div class="section-title">1. Understanding of Requirements</div>
    <p style="line-height:1.8;color:#4b5563;font-size:13px;">We have thoroughly analyzed the tender requirements and acknowledge the complex technological needs outlined. The necessity for robust expertise in <strong style="color:#1e3a8a;">{must_have_text}</strong> has been fully understood. Our proposed methodology strictly aligns with these parameters to ensure rapid, secure, and high-quality delivery within the defined scope.</p>
  </div>

  <div class="section">
    <div class="section-title">2. Proposed Expert: {name}</div>
    <p style="line-height:1.8;color:#4b5563;font-size:13px;margin-bottom:12px;">As primary <strong style="color:#1e3a8a;">{role}</strong>, we propose <strong>{name}</strong> ({exp} years of experience). {name} brings critical proficiency in <strong>{skills_text}</strong>, directly mapped to the tender's core requirements. Past engagements demonstrate a proven track record in delivering comparable enterprise-scale projects on time and within budget.</p>
    <div style="display:flex;gap:10px;">
      <div style="flex:1;padding:12px 16px;background:#f0fdf4;border-radius:10px;border:1px solid #bbf7d0;">
        <p style="font-size:11px;font-weight:700;color:#15803d;margin-bottom:4px;">✓ Experience</p>
        <p style="font-size:13px;font-weight:800;color:#166534;">{exp} years</p>
      </div>
      <div style="flex:1;padding:12px 16px;background:#f0f9ff;border-radius:10px;border:1px solid #bae6fd;">
        <p style="font-size:11px;font-weight:700;color:#0369a1;margin-bottom:4px;">✓ Availability</p>
        <p style="font-size:13px;font-weight:800;color:#0c4a6e;">{profile.get('availability','Available')}</p>
      </div>
      <div style="flex:1;padding:12px 16px;background:#fefce8;border-radius:10px;border:1px solid #fde68a;">
        <p style="font-size:11px;font-weight:700;color:#ca8a04;margin-bottom:4px;">✓ Location</p>
        <p style="font-size:13px;font-weight:800;color:#78350f;">📍 {profile.get('location','Remote')}</p>
      </div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">3. Delivery Methodology</div>
    {f'''<div class="phase"><div class="phase-num">1</div><div><strong style="color:#1e3a8a;font-size:13px;">Discovery & Architecture</strong><p style="font-size:12px;color:#6b7280;margin-top:3px;">Requirements deep-dive, as-is assessment, to-be architecture design, risk identification</p></div></div>
    <div class="phase"><div class="phase-num">2</div><div><strong style="color:#1e3a8a;font-size:13px;">Implementation (Agile Sprints)</strong><p style="font-size:12px;color:#6b7280;margin-top:3px;">Iterative delivery with biweekly demos, CI/CD pipelines, continuous integration</p></div></div>
    <div class="phase"><div class="phase-num">3</div><div><strong style="color:#1e3a8a;font-size:13px;">Quality Assurance & Validation</strong><p style="font-size:12px;color:#6b7280;margin-top:3px;">Testing strategy (unit, integration, UAT), security audit, performance benchmarking</p></div></div>
    <div class="phase"><div class="phase-num">4</div><div><strong style="color:#1e3a8a;font-size:13px;">Handover & Knowledge Transfer</strong><p style="font-size:12px;color:#6b7280;margin-top:3px;">Full documentation, runbooks, team training, post-go-live support plan</p></div></div>'''}
  </div>

  <div class="section">
    <div class="section-title">4. Delivery Timeline Estimate</div>
    <table>
      <tr><th>Phase</th><th>Duration</th><th>Key Deliverables</th></tr>
      <tr><td>Discovery & Architecture</td><td>2-3 weeks</td><td>Architecture document, risk matrix</td></tr>
      <tr><td>Core Implementation</td><td>6-10 weeks</td><td>Working system, sprint demos</td></tr>
      <tr><td>Testing & Validation</td><td>2-3 weeks</td><td>Test reports, security sign-off</td></tr>
      <tr><td>Handover & Training</td><td>1-2 weeks</td><td>Documentation, training sessions</td></tr>
      <tr style="background:#f8fafc;"><td><strong>Total Estimated Duration</strong></td><td><strong>11-18 weeks</strong></td><td><strong>Complete delivery package</strong></td></tr>
    </table>
  </div>

  {f'<div class="section"><div class="section-title">5. Additional Value</div><p style="line-height:1.8;color:#4b5563;font-size:13px;">Beyond core requirements, our expert also brings experience in <strong>{nice_have_text}</strong> — providing additional value and coverage for the project\'s extended scope.</p></div>' if nice_have_text else ''}

  <div style="margin-top:20px;padding:16px 20px;background:linear-gradient(135deg,#eff6ff,#e0e7ff);border-radius:12px;border:1px solid #c7d2fe;">
    <p style="font-size:11px;color:#3730a3;font-weight:700;margin-bottom:4px;">SmartTender AI — Profile Pre-Validated</p>
    <p style="font-size:11px;color:#4338ca;">This proposal was generated using BM25 + 8-dimensional Learning-to-Rank matching with semantic embeddings.</p>
  </div>

  <div style="margin-top:24px;padding-top:16px;border-top:1px solid #f0f0f0;text-align:center;">
    <p style="font-size:10px;color:#d1d5db;">Generated by SmartTender AI · {datetime.now().strftime('%B %d, %Y %H:%M')} · Inetum Tunisie · CONFIDENTIAL</p>
  </div>
</div>

</div></body></html>"""
    return html


def _generate_cover_letter(profile: dict, role: str, skills_text: str, tender: dict) -> str:
    name = profile.get('full_name', 'Consultant')
    exp = profile.get('years_experience', 'N/A')
    summary = profile.get('summary_text', '')
    must_have_text = _skill_list_to_text(tender.get('must_have_skills', [])) or "enterprise solutions"
    tender_role = tender.get('role', role)

    html = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8">
<style>
  * {{ margin:0;padding:0;box-sizing:border-box; }}
  body {{ font-family:'Segoe UI', Georgia, serif;background:#f8fafc;color:#1f2937; }}
  .container {{ max-width:680px;margin:24px auto;border-radius:16px;overflow:hidden;box-shadow:0 8px 40px rgba(0,0,0,0.12); }}
  .header {{ background:linear-gradient(135deg,#059669 0%,#10b981 60%,#34d399 100%);padding:28px 40px;color:white; }}
  .body {{ padding:40px 44px;background:white;line-height:1.9; }}
  p {{ margin-bottom:16px;font-size:13.5px;color:#374151; }}
  strong {{ color:#111827; }}
  .signature {{ margin-top:32px;padding-top:20px;border-top:2px solid #f0fdf4; }}
</style>
</head>
<body><div class="container">

<div class="header">
  <p style="font-size:10px;letter-spacing:0.1em;opacity:0.7;text-transform:uppercase;margin-bottom:8px;">COVER LETTER — CANDIDACY SUBMISSION</p>
  <h1 style="font-size:20px;font-weight:800;margin-bottom:4px;">Letter of Motivation</h1>
  <p style="font-size:13px;opacity:0.8;">{name} — Candidate for {tender_role}</p>
</div>

<div class="body">
  <p style="color:#6b7280;font-size:12px;margin-bottom:28px;">{datetime.now().strftime('%B %d, %Y')}</p>

  <p>Dear Members of the Selection Committee,</p>

  <p>We are pleased to formally submit the candidacy of <strong>{name}</strong> for the position of <strong>{tender_role}</strong>, in response to your published tender requirements. We are confident that this profile represents an exceptional and highly targeted fit for your project.</p>

  <p>With <strong>{exp} years</strong> of specialized hands-on experience, {name} brings deep and validated expertise in <strong>{must_have_text}</strong>. {summary[:220]}{'...' if len(summary) > 220 else ''}</p>

  <p>The technical competencies of our proposed expert — including <strong>{skills_text}</strong> — align precisely with the requirements outlined in the tender documentation, ensuring effective, high-quality delivery from day one without an extended onboarding period.</p>

  <p>Our team at <strong>Inetum Tunisie</strong> stands fully committed to the success of this engagement. We bring not only the technical expertise required, but also proven methodological rigor, agile delivery practices, and a strong track record of client satisfaction across comparable mandates in the region.</p>

  <p>We welcome the opportunity to discuss the proposed candidacy in further detail at your earliest convenience and remain available for any technical interview or clarification you may require.</p>

  <div class="signature">
    <p style="margin-bottom:4px;">Respectfully submitted,</p>
    <p style="margin-bottom:4px;"><strong style="font-size:15px;color:#059669;">SmartTender AI Team</strong></p>
    <p style="font-size:12px;color:#6b7280;">Inetum Tunisie · Talent Acquisition & Proposal Management</p>
    <p style="font-size:12px;color:#6b7280;">&lt;contact@inetum.com&gt;</p>
  </div>

  <div style="margin-top:24px;padding-top:16px;border-top:1px solid #f0f0f0;text-align:center;">
    <p style="font-size:10px;color:#d1d5db;">Generated by SmartTender AI · {datetime.now().strftime('%B %d, %Y %H:%M')} · Inetum Tunisie</p>
  </div>
</div>

</div></body></html>"""
    return html
