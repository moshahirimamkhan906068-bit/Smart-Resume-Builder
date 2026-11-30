import html
import re
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

app = FastAPI(title="ATS Resume Builder API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

STRONG_ACTION_VERBS = {
    "accelerated", "architected", "automated", "built", "collaborated",
    "created", "decreased", "delivered", "deployed", "designed",
    "developed", "engineered", "enhanced", "established", "executed",
    "implemented", "improved", "increased", "integrated", "launched",
    "led", "migrated", "optimized", "orchestrated", "reduced",
    "refactored", "scaled", "spearheaded", "streamlined", "tested"
}

STOP_WORDS = {
    "the", "and", "for", "with", "that", "this", "from", "are", "was",
    "were", "will", "have", "has", "had", "not", "but", "what", "all",
    "when", "your", "can", "said", "there", "use", "each", "which",
    "she", "how", "their", "if", "other", "about", "out", "many",
    "then", "them", "these", "so", "some", "her", "would", "make",
    "like", "him", "into", "time", "look", "two", "more", "write",
    "go", "see", "number", "no", "way", "could", "people", "my",
    "than", "first", "water", "been", "call", "who", "oil", "its",
    "now", "find", "long", "down", "day", "did", "get", "come",
    "made", "may", "part", "experience", "work", "team", "role",
    "skills", "required", "preferred", "including", "using", "ability"
}


def sanitize_text(value: Optional[str]) -> str:
    if not value:
        return ""
    cleaned = html.escape(value.strip(), quote=False)
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", cleaned)
    return cleaned


class PersonalInfo(BaseModel):
    full_name: str = Field(default="", max_length=120)
    target_title: str = Field(default="", max_length=120)
    email: str = Field(default="", max_length=120)
    phone: str = Field(default="", max_length=40)
    location: str = Field(default="", max_length=120)
    linkedin: str = Field(default="", max_length=200)
    github_or_portfolio: str = Field(default="", max_length=200)

    @field_validator("*")
    @classmethod
    def clean_fields(cls, v: str) -> str:
        return sanitize_text(v)


class ExperienceItem(BaseModel):
    role: str = Field(default="", max_length=120)
    company: str = Field(default="", max_length=120)
    location: str = Field(default="", max_length=100)
    dates: str = Field(default="", max_length=80)
    bullets: List[str] = Field(default_factory=list)

    @field_validator("role", "company", "location", "dates")
    @classmethod
    def clean_str(cls, v: str) -> str:
        return sanitize_text(v)

    @field_validator("bullets")
    @classmethod
    def clean_bullets(cls, v: List[str]) -> List[str]:
        return [sanitize_text(b) for b in v if sanitize_text(b)]


class ProjectItem(BaseModel):
    name: str = Field(default="", max_length=120)
    tech_stack: str = Field(default="", max_length=200)
    link: str = Field(default="", max_length=200)
    bullets: List[str] = Field(default_factory=list)

    @field_validator("name", "tech_stack", "link")
    @classmethod
    def clean_str(cls, v: str) -> str:
        return sanitize_text(v)

    @field_validator("bullets")
    @classmethod
    def clean_bullets(cls, v: List[str]) -> List[str]:
        return [sanitize_text(b) for b in v if sanitize_text(b)]


class EducationItem(BaseModel):
    degree: str = Field(default="", max_length=150)
    institution: str = Field(default="", max_length=150)
    dates: str = Field(default="", max_length=80)
    gpa_or_details: str = Field(default="", max_length=120)

    @field_validator("*")
    @classmethod
    def clean_str(cls, v: str) -> str:
        return sanitize_text(v)


class SkillsBlock(BaseModel):
    languages: str = Field(default="", max_length=300)
    frameworks: str = Field(default="", max_length=300)
    tools: str = Field(default="", max_length=300)

    @field_validator("*")
    @classmethod
    def clean_str(cls, v: str) -> str:
        return sanitize_text(v)


class ResumePayload(BaseModel):
    personal: PersonalInfo = Field(default_factory=PersonalInfo)
    summary: str = Field(default="", max_length=1500)
    experience: List[ExperienceItem] = Field(default_factory=list)
    projects: List[ProjectItem] = Field(default_factory=list)
    education: List[EducationItem] = Field(default_factory=list)
    skills: SkillsBlock = Field(default_factory=SkillsBlock)
    certifications: List[str] = Field(default_factory=list)
    job_description: str = Field(default="", max_length=6000)

    @field_validator("summary", "job_description")
    @classmethod
    def clean_text(cls, v: str) -> str:
        return sanitize_text(v)

    @field_validator("certifications")
    @classmethod
    def clean_certs(cls, v: List[str]) -> List[str]:
        return [sanitize_text(c) for c in v if sanitize_text(c)]


def extract_keywords(text: str) -> set:
    words = re.findall(r"[a-zA-Z][a-zA-Z0-9+#.-]{1,}", text.lower())
    return {w for w in words if w not in STOP_WORDS and len(w) > 2}


def build_plain_text(data: ResumePayload) -> str:
    lines: List[str] = []
    p = data.personal

    if p.full_name:
        lines.append(p.full_name.upper())
    if p.target_title:
        lines.append(p.target_title)

    contact_parts = [
        item for item in [p.location, p.phone, p.email, p.linkedin, p.github_or_portfolio] if item
    ]
    if contact_parts:
        lines.append(" | ".join(contact_parts))
    lines.append("")

    if data.summary:
        lines.append("SUMMARY")
        lines.append("-" * 40)
        lines.append(data.summary)
        lines.append("")

    if data.experience:
        lines.append("EXPERIENCE")
        lines.append("-" * 40)
        for exp in data.experience:
            header = f"{exp.role} — {exp.company}".strip(" —")
            meta = " | ".join([x for x in [exp.location, exp.dates] if x])
            lines.append(f"{header} ({meta})" if meta else header)
            for b in exp.bullets:
                lines.append(f"  • {b}")
            lines.append("")

    if data.projects:
        lines.append("PROJECTS")
        lines.append("-" * 40)
        for proj in data.projects:
            title = proj.name
            if proj.tech_stack:
                title += f" | Tech: {proj.tech_stack}"
            if proj.link:
                title += f" | {proj.link}"
            lines.append(title)
            for b in proj.bullets:
                lines.append(f"  • {b}")
            lines.append("")

    if data.education:
        lines.append("EDUCATION")
        lines.append("-" * 40)
        for edu in data.education:
            edu_line = f"{edu.degree} — {edu.institution}".strip(" —")
            extras = " | ".join([x for x in [edu.dates, edu.gpa_or_details] if x])
            lines.append(f"{edu_line} ({extras})" if extras else edu_line)
        lines.append("")

    skill_lines = []
    if data.skills.languages:
        skill_lines.append(f"Languages: {data.skills.languages}")
    if data.skills.frameworks:
        skill_lines.append(f"Frameworks & Libraries: {data.skills.frameworks}")
    if data.skills.tools:
        skill_lines.append(f"Tools & Platforms: {data.skills.tools}")

    if skill_lines:
        lines.append("SKILLS")
        lines.append("-" * 40)
        lines.extend(skill_lines)
        lines.append("")

    if data.certifications:
        lines.append("CERTIFICATIONS")
        lines.append("-" * 40)
        for cert in data.certifications:
            lines.append(f"  • {cert}")
        lines.append("")

    return "\n".join(lines).strip()


def evaluate_ats(data: ResumePayload) -> dict:
    score = 0
    checks = []

    # 1. Contact Completeness (20 pts)
    p = data.personal
    has_name = bool(p.full_name)
    has_email = bool(re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", p.email))
    has_phone = len(re.sub(r"\D", "", p.phone)) >= 7
    has_link = bool(p.linkedin or p.github_or_portfolio)

    contact_pts = (5 if has_name else 0) + (6 if has_email else 0) + (5 if has_phone else 0) + (4 if has_link else 0)
    score += contact_pts
    checks.append({
        "category": "Contact Info",
        "score": contact_pts,
        "max": 20,
        "passed": contact_pts >= 16,
        "tip": "Complete contact header detected." if contact_pts >= 16 else "Include full name, valid email, phone number, and LinkedIn/GitHub URL."
    })

    # 2. Core Sections & Summary (20 pts)
    section_pts = 0
    if 40 <= len(data.summary) <= 600:
        section_pts += 7
    elif data.summary:
        section_pts += 4
    if data.experience or data.projects:
        section_pts += 7
    if data.education:
        section_pts += 3
    if any([data.skills.languages, data.skills.frameworks, data.skills.tools]):
        section_pts += 3
    score += section_pts
    checks.append({
        "category": "Section Structure",
        "score": section_pts,
        "max": 20,
        "passed": section_pts >= 17,
        "tip": "All standard ATS sections present." if section_pts >= 17 else "Add a concise 2–3 line Summary, Skills, Education, and Experience/Projects."
    })

    # 3. Action Verbs & Bullet Quality (20 pts)
    all_bullets = []
    for exp in data.experience:
        all_bullets.extend(exp.bullets)
    for proj in data.projects:
        all_bullets.extend(proj.bullets)

    verb_hits = 0
    for b in all_bullets:
        first_word = re.sub(r"[^a-zA-Z]", "", b.split()[0]).lower() if b.split() else ""
        if first_word in STRONG_ACTION_VERBS:
            verb_hits += 1

    if all_bullets:
        ratio = verb_hits / len(all_bullets)
        verb_pts = min(20, round(ratio * 20))
    else:
        verb_pts = 0
    score += verb_pts
    checks.append({
        "category": "Action Verbs",
        "score": verb_pts,
        "max": 20,
        "passed": verb_pts >= 14,
        "tip": f"{verb_hits}/{len(all_bullets)} bullets start with strong action verbs." if all_bullets else "Add bullet points starting with strong action verbs (e.g., Built, Reduced, Architected)."
    })

    # 4. Quantifiable Metrics (20 pts)
    metric_pattern = re.compile(r"(\d+%|\$\d+|\d+\+|\d+x|\d+\s*(ms|sec|users|requests|clients|hrs|hours|days|projects))", re.I)
    metric_hits = sum(1 for b in all_bullets if metric_pattern.search(b))
    if all_bullets:
        metric_pts = min(20, round((metric_hits / max(1, len(all_bullets) * 0.6)) * 20))
    else:
        metric_pts = 0
    score += metric_pts
    checks.append({
        "category": "Measurable Impact",
        "score": metric_pts,
        "max": 20,
        "passed": metric_pts >= 14,
        "tip": f"{metric_hits} bullet(s) contain quantifiable metrics." if metric_hits else "Add numbers, percentages, or scale metrics (e.g., 'Reduced latency by 35%')."
    })

    # 5. Keyword Match vs Job Description (20 pts)
    plain_resume = build_plain_text(data)
    resume_words = extract_keywords(plain_resume)
    matched_keywords = []
    missing_keywords = []

    if data.job_description.strip():
        jd_words = extract_keywords(data.job_description)
        if jd_words:
            matched_keywords = sorted(list(jd_words.intersection(resume_words)))[:20]
            missing_keywords = sorted(list(jd_words - resume_words))[:12]
            match_ratio = len(jd_words.intersection(resume_words)) / len(jd_words)
            kw_pts = min(20, round(match_ratio * 28))
        else:
            kw_pts = 15
    else:
        # Baseline technical/skill richness when no JD is supplied
        skill_tokens = len(resume_words)
        kw_pts = 20 if skill_tokens >= 35 else round((skill_tokens / 35) * 20)

    score += kw_pts
    checks.append({
        "category": "Keyword Alignment",
        "score": kw_pts,
        "max": 20,
        "passed": kw_pts >= 14,
        "tip": (
            f"Matched {len(matched_keywords)} JD keywords."
            if data.job_description.strip()
            else "Paste a target Job Description to measure exact keyword alignment."
        )
    })

    return {
        "total_score": min(100, score),
        "checks": checks,
        "matched_keywords": matched_keywords,
        "missing_keywords": missing_keywords,
        "plain_text": plain_resume,
    }


from pathlib import Path
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
_PUBLIC_DIR = Path(__file__).resolve().parent.parent / 'public'

@app.get('/')
def _serve_index():
    return FileResponse(_PUBLIC_DIR / 'index.html')

@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "ATS Resume Builder API"}


@app.post("/api/score")
def score_resume(payload: ResumePayload):
    try:
        result = evaluate_ats(payload)
        return {"ok": True, "analysis": result}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/export")
def export_resume(payload: ResumePayload):
    try:
        plain_text = build_plain_text(payload)
        return {
            "ok": True,
            "sanitized_data": payload.model_dump(),
            "plain_text": plain_text,
        }
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))
if _PUBLIC_DIR.exists():
    app.mount('/', StaticFiles(directory=str(_PUBLIC_DIR), html=True), name='public')
