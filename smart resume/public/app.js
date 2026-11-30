const STORAGE_KEY = "ats_resume_builder_state_v1";

const STRONG_ACTION_VERBS = new Set([
  "accelerated", "architected", "automated", "built", "collaborated",
  "created", "decreased", "delivered", "deployed", "designed",
  "developed", "engineered", "enhanced", "established", "executed",
  "implemented", "improved", "increased", "integrated", "launched",
  "led", "migrated", "optimized", "orchestrated", "reduced",
  "refactored", "scaled", "spearheaded", "streamlined", "tested"
]);

const STOP_WORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "are", "was",
  "were", "will", "have", "has", "had", "not", "but", "what", "all",
  "when", "your", "can", "there", "use", "each", "which", "how",
  "their", "other", "about", "out", "many", "then", "them", "these",
  "some", "would", "make", "like", "into", "time", "two", "more",
  "see", "number", "way", "could", "people", "than", "first", "been",
  "call", "who", "its", "now", "find", "long", "down", "day", "did",
  "get", "come", "made", "may", "part", "experience", "work", "team",
  "role", "skills", "required", "preferred", "including", "using", "ability"
]);

const SAMPLE_DATA = {
  personal: {
    full_name: "Rohan Verma",
    target_title: "Full-Stack Software Engineer",
    email: "rohan.verma@example.com",
    phone: "+91 98201 44510",
    location: "Bengaluru, India",
    linkedin: "linkedin.com/in/rohanverma-dev",
    github_or_portfolio: "github.com/rohanverma-dev"
  },
  summary:
    "Full-Stack Software Engineer with 3+ years of experience designing, building, and deploying scalable REST APIs and React web applications. Proven track record of cutting API response latency by 42% and automating CI/CD workflows across production environments.",
  experience: [
    {
      role: "Software Engineer",
      company: "CloudScale Technologies",
      location: "Bengaluru, India",
      dates: "Jul 2024 – Present",
      bullets: [
        "Architected high-throughput FastAPI microservices serving 120,000+ daily active users with 99.95% uptime.",
        "Optimized PostgreSQL indexing and Redis caching strategies, reducing average API latency by 42%.",
        "Automated containerized deployments using Docker and GitHub Actions, cutting release cycle time by 60%."
      ]
    },
    {
      role: "Junior Web Developer",
      company: "NexaDigital Solutions",
      location: "Pune, India",
      dates: "Jan 2023 – Jun 2024",
      bullets: [
        "Built modular React.js dashboard components used by 45+ enterprise clients for real-time analytics.",
        "Integrated role-based JWT authentication and OAuth2 login flows, decreasing unauthorized access incidents by 100%."
      ]
    }
  ],
  projects: [
    {
      name: "ATS-Friendly Resume Builder",
      tech_stack: "Python, FastAPI, JavaScript, HTML5, CSS3, Vercel",
      link: "github.com/rohanverma-dev/ats-resume-builder",
      bullets: [
        "Developed a real-time resume parser and keyword scorer supporting A4/Letter PDF export and plain-text synthesis.",
        "Engineered serverless API endpoints with Pydantic validation, processing payloads in under 35ms."
      ]
    }
  ],
  education: [
    {
      degree: "B.Tech in Computer Science & Engineering",
      institution: "National Institute of Technology, Bhopal",
      dates: "2019 – 2023",
      gpa_or_details: "CGPA: 8.7 / 10.0"
    }
  ],
  skills: {
    languages: "Python, Java, JavaScript (ES6+), TypeScript, SQL",
    frameworks: "FastAPI, Flask, React.js, Node.js, Express.js",
    tools: "PostgreSQL, MongoDB, Redis, Docker, Git, AWS, Vercel"
  },
  certifications: [
    "AWS Certified Cloud Practitioner (CLF-C02)",
    "Postman API Fundamentals Student Expert"
  ],
  job_description:
    "Seeking a Full-Stack Software Engineer proficient in Python, FastAPI, React.js, PostgreSQL, Docker, REST APIs, and cloud deployment on AWS or Vercel."
};

const EMPTY_DATA = {
  personal: {
    full_name: "",
    target_title: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    github_or_portfolio: ""
  },
  summary: "",
  experience: [
    { role: "", company: "", location: "", dates: "", bullets: [""] }
  ],
  projects: [
    { name: "", tech_stack: "", link: "", bullets: [""] }
  ],
  education: [
    { degree: "", institution: "", dates: "", gpa_or_details: "" }
  ],
  skills: {
    languages: "",
    frameworks: "",
    tools: ""
  },
  certifications: [],
  job_description: ""
};

let state = loadState();
let serverDebounceTimer = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return structuredClone(SAMPLE_DATA);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function bindStaticInputs() {
  const personalFields = [
    "full_name",
    "target_title",
    "email",
    "phone",
    "location",
    "linkedin",
    "github_or_portfolio"
  ];

  personalFields.forEach((key) => {
    const el = document.getElementById(key);
    el.value = state.personal[key] || "";
    el.addEventListener("input", (e) => {
      state.personal[key] = e.target.value;
      onStateChange();
    });
  });

  const summaryEl = document.getElementById("summary");
  summaryEl.value = state.summary || "";
  summaryEl.addEventListener("input", (e) => {
    state.summary = e.target.value;
    onStateChange();
  });

  const jdEl = document.getElementById("job_description");
  jdEl.value = state.job_description || "";
  jdEl.addEventListener("input", (e) => {
    state.job_description = e.target.value;
    onStateChange();
  });

  ["languages", "frameworks", "tools"].forEach((key) => {
    const el = document.getElementById(`skills_${key}`);
    el.value = state.skills[key] || "";
    el.addEventListener("input", (e) => {
      state.skills[key] = e.target.value;
      onStateChange();
    });
  });

  const certEl = document.getElementById("certifications");
  certEl.value = (state.certifications || []).join("\n");
  certEl.addEventListener("input", (e) => {
    state.certifications = e.target.value
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    onStateChange();
  });
}

function renderDynamicEditors() {
  renderExperienceEditor();
  renderProjectsEditor();
  renderEducationEditor();
}

function renderExperienceEditor() {
  const container = document.getElementById("experience-list");
  container.innerHTML = "";

  state.experience.forEach((exp, idx) => {
    const card = document.createElement("div");
    card.className = "dynamic-item";
    card.innerHTML = `
      <div class="item-header">
        <span>Role #${idx + 1}</span>
        <button type="button" class="btn-remove" data-remove-exp="${idx}">Remove</button>
      </div>
      <div class="grid-2">
        <div class="field">
          <label>Job Title / Role</label>
          <input type="text" data-exp-field="role" data-idx="${idx}" value="${escapeHtml(exp.role)}" placeholder="Software Engineer" />
        </div>
        <div class="field">
          <label>Company</label>
          <input type="text" data-exp-field="company" data-idx="${idx}" value="${escapeHtml(exp.company)}" placeholder="Acme Corp" />
        </div>
        <div class="field">
          <label>Location</label>
          <input type="text" data-exp-field="location" data-idx="${idx}" value="${escapeHtml(exp.location)}" placeholder="Bengaluru, India" />
        </div>
        <div class="field">
          <label>Dates</label>
          <input type="text" data-exp-field="dates" data-idx="${idx}" value="${escapeHtml(exp.dates)}" placeholder="Jan 2024 – Present" />
        </div>
        <div class="field span-2">
          <label>Impact Bullet Points (one per line — start with an action verb + metric)</label>
          <textarea rows="3" data-exp-bullets="${idx}" placeholder="Built REST APIs serving 50k daily users...">${escapeHtml((exp.bullets || []).join("\n"))}</textarea>
        </div>
      </div>
    `;
    container.appendChild(card);
  });

  container.querySelectorAll("[data-exp-field]").forEach((input) => {
    input.addEventListener("input", (e) => {
      const i = Number(e.target.dataset.idx);
      const field = e.target.dataset.expField;
      state.experience[i][field] = e.target.value;
      onStateChange();
    });
  });

  container.querySelectorAll("[data-exp-bullets]").forEach((ta) => {
    ta.addEventListener("input", (e) => {
      const i = Number(e.target.dataset.expBullets);
      state.experience[i].bullets = e.target.value
        .split("\n")
        .map((line) => line.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean);
      onStateChange();
    });
  });

  container.querySelectorAll("[data-remove-exp]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const i = Number(e.target.dataset.removeExp);
      state.experience.splice(i, 1);
      renderExperienceEditor();
      onStateChange();
    });
  });
}

function renderProjectsEditor() {
  const container = document.getElementById("projects-list");
  container.innerHTML = "";

  state.projects.forEach((proj, idx) => {
    const card = document.createElement("div");
    card.className = "dynamic-item";
    card.innerHTML = `
      <div class="item-header">
        <span>Project #${idx + 1}</span>
        <button type="button" class="btn-remove" data-remove-proj="${idx}">Remove</button>
      </div>
      <div class="grid-2">
        <div class="field">
          <label>Project Name</label>
          <input type="text" data-proj-field="name" data-idx="${idx}" value="${escapeHtml(proj.name)}" placeholder="AI Notes Summarizer" />
        </div>
        <div class="field">
          <label>Tech Stack</label>
          <input type="text" data-proj-field="tech_stack" data-idx="${idx}" value="${escapeHtml(proj.tech_stack)}" placeholder="Python, FastAPI, React" />
        </div>
        <div class="field span-2">
          <label>Repository / Live Link</label>
          <input type="text" data-proj-field="link" data-idx="${idx}" value="${escapeHtml(proj.link)}" placeholder="github.com/username/project" />
        </div>
        <div class="field span-2">
          <label>Project Bullet Points (one per line)</label>
          <textarea rows="2" data-proj-bullets="${idx}" placeholder="Engineered full-stack pipeline reducing processing time by 40%...">${escapeHtml((proj.bullets || []).join("\n"))}</textarea>
        </div>
      </div>
    `;
    container.appendChild(card);
  });

  container.querySelectorAll("[data-proj-field]").forEach((input) => {
    input.addEventListener("input", (e) => {
      const i = Number(e.target.dataset.idx);
      const field = e.target.dataset.projField;
      state.projects[i][field] = e.target.value;
      onStateChange();
    });
  });

  container.querySelectorAll("[data-proj-bullets]").forEach((ta) => {
    ta.addEventListener("input", (e) => {
      const i = Number(e.target.dataset.projBullets);
      state.projects[i].bullets = e.target.value
        .split("\n")
        .map((line) => line.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean);
      onStateChange();
    });
  });

  container.querySelectorAll("[data-remove-proj]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const i = Number(e.target.dataset.removeProj);
      state.projects.splice(i, 1);
      renderProjectsEditor();
      onStateChange();
    });
  });
}

function renderEducationEditor() {
  const container = document.getElementById("education-list");
  container.innerHTML = "";

  state.education.forEach((edu, idx) => {
    const card = document.createElement("div");
    card.className = "dynamic-item";
    card.innerHTML = `
      <div class="item-header">
        <span>Education #${idx + 1}</span>
        <button type="button" class="btn-remove" data-remove-edu="${idx}">Remove</button>
      </div>
      <div class="grid-2">
        <div class="field">
          <label>Degree / Program</label>
          <input type="text" data-edu-field="degree" data-idx="${idx}" value="${escapeHtml(edu.degree)}" placeholder="B.Tech in Computer Science" />
        </div>
        <div class="field">
          <label>Institution</label>
          <input type="text" data-edu-field="institution" data-idx="${idx}" value="${escapeHtml(edu.institution)}" placeholder="University Name" />
        </div>
        <div class="field">
          <label>Graduation Year / Dates</label>
          <input type="text" data-edu-field="dates" data-idx="${idx}" value="${escapeHtml(edu.dates)}" placeholder="2020 – 2024" />
        </div>
        <div class="field">
          <label>CGPA / Grade / Honors</label>
          <input type="text" data-edu-field="gpa_or_details" data-idx="${idx}" value="${escapeHtml(edu.gpa_or_details)}" placeholder="CGPA: 8.8 / 10" />
        </div>
      </div>
    `;
    container.appendChild(card);
  });

  container.querySelectorAll("[data-edu-field]").forEach((input) => {
    input.addEventListener("input", (e) => {
      const i = Number(e.target.dataset.idx);
      const field = e.target.dataset.eduField;
      state.education[i][field] = e.target.value;
      onStateChange();
    });
  });

  container.querySelectorAll("[data-remove-edu]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      const i = Number(e.target.dataset.removeEdu);
      state.education.splice(i, 1);
      renderEducationEditor();
      onStateChange();
    });
  });
}

function renderResumePreview() {
  const sheet = document.getElementById("resume-sheet");
  const p = state.personal;

  const contactItems = [
    p.location,
    p.phone,
    p.email,
    p.linkedin,
    p.github_or_portfolio
  ].filter(Boolean);

  let html = `
    <header class="res-header">
      <h1 class="res-name">${escapeHtml(p.full_name || "YOUR FULL NAME")}</h1>
      ${p.target_title ? `<p class="res-title">${escapeHtml(p.target_title)}</p>` : ""}
      <p class="res-contact">${escapeHtml(contactItems.join(" | ") || "City, Country | +91 00000 00000 | email@example.com")}</p>
    </header>
  `;

  if (state.summary.trim()) {
    html += `
      <section class="res-section">
        <h2 class="res-section-title">Summary</h2>
        <p class="res-summary">${escapeHtml(state.summary)}</p>
      </section>
    `;
  }

  const validExp = state.experience.filter(
    (e) => e.role || e.company || (e.bullets && e.bullets.length)
  );
  if (validExp.length) {
    html += `<section class="res-section"><h2 class="res-section-title">Experience</h2>`;
    validExp.forEach((exp) => {
      const roleCompany = [exp.role, exp.company].filter(Boolean).join(" — ");
      html += `
        <div class="res-entry">
          <div class="res-entry-top">
            <span class="res-entry-primary">${escapeHtml(roleCompany)}</span>
            <span class="res-entry-dates">${escapeHtml(exp.dates)}</span>
          </div>
          ${exp.location ? `<div class="res-entry-sub">${escapeHtml(exp.location)}</div>` : ""}
          ${
            exp.bullets && exp.bullets.length
              ? `<ul class="res-bullets">${exp.bullets
                  .map((b) => `<li>${escapeHtml(b)}</li>`)
                  .join("")}</ul>`
              : ""
          }
        </div>
      `;
    });
    html += `</section>`;
  }

  const validProj = state.projects.filter(
    (pr) => pr.name || pr.tech_stack || (pr.bullets && pr.bullets.length)
  );
  if (validProj.length) {
    html += `<section class="res-section"><h2 class="res-section-title">Projects</h2>`;
    validProj.forEach((proj) => {
      html += `
        <div class="res-entry">
          <div class="res-entry-top">
            <span class="res-entry-primary">${escapeHtml(proj.name)}${
        proj.tech_stack ? ` | ${escapeHtml(proj.tech_stack)}` : ""
      }</span>
            <span class="res-entry-dates">${escapeHtml(proj.link)}</span>
          </div>
          ${
            proj.bullets && proj.bullets.length
              ? `<ul class="res-bullets">${proj.bullets
                  .map((b) => `<li>${escapeHtml(b)}</li>`)
                  .join("")}</ul>`
              : ""
          }
        </div>
      `;
    });
    html += `</section>`;
  }

  const validEdu = state.education.filter((ed) => ed.degree || ed.institution);
  if (validEdu.length) {
    html += `<section class="res-section"><h2 class="res-section-title">Education</h2>`;
    validEdu.forEach((edu) => {
      const degInst = [edu.degree, edu.institution].filter(Boolean).join(" — ");
      html += `
        <div class="res-entry">
          <div class="res-entry-top">
            <span class="res-entry-primary">${escapeHtml(degInst)}</span>
            <span class="res-entry-dates">${escapeHtml(edu.dates)}</span>
          </div>
          ${edu.gpa_or_details ? `<div class="res-entry-sub">${escapeHtml(edu.gpa_or_details)}</div>` : ""}
        </div>
      `;
    });
    html += `</section>`;
  }

  const hasSkills =
    state.skills.languages || state.skills.frameworks || state.skills.tools;
  if (hasSkills) {
    html += `<section class="res-section"><h2 class="res-section-title">Skills</h2>`;
    if (state.skills.languages) {
      html += `<p class="res-skill-line"><strong>Languages:</strong> ${escapeHtml(state.skills.languages)}</p>`;
    }
    if (state.skills.frameworks) {
      html += `<p class="res-skill-line"><strong>Frameworks &amp; Libraries:</strong> ${escapeHtml(state.skills.frameworks)}</p>`;
    }
    if (state.skills.tools) {
      html += `<p class="res-skill-line"><strong>Tools &amp; Platforms:</strong> ${escapeHtml(state.skills.tools)}</p>`;
    }
    html += `</section>`;
  }

  if (state.certifications && state.certifications.length) {
    html += `
      <section class="res-section">
        <h2 class="res-section-title">Certifications</h2>
        <ul class="res-bullets">
          ${state.certifications.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}
        </ul>
      </section>
    `;
  }

  sheet.innerHTML = html;
}

function extractKeywordsClient(text) {
  const matches = text.toLowerCase().match(/[a-zA-Z][a-zA-Z0-9+#.-]{1,}/g) || [];
  return new Set(matches.filter((w) => !STOP_WORDS.has(w) && w.length > 2));
}

function generatePlainTextClient() {
  const p = state.personal;
  const lines = [];
  if (p.full_name) lines.push(p.full_name.toUpperCase());
  if (p.target_title) lines.push(p.target_title);
  const contact = [p.location, p.phone, p.email, p.linkedin, p.github_or_portfolio].filter(Boolean);
  if (contact.length) lines.push(contact.join(" | "));
  lines.push("");

  if (state.summary) {
    lines.push("SUMMARY", "----------------------------------------", state.summary, "");
  }

  if (state.experience.length) {
    lines.push("EXPERIENCE", "----------------------------------------");
    state.experience.forEach((exp) => {
      if (!exp.role && !exp.company) return;
      lines.push(`${exp.role} — ${exp.company} (${[exp.location, exp.dates].filter(Boolean).join(" | ")})`);
      (exp.bullets || []).forEach((b) => lines.push(`  • ${b}`));
      lines.push("");
    });
  }

  if (state.projects.length) {
    lines.push("PROJECTS", "----------------------------------------");
    state.projects.forEach((proj) => {
      if (!proj.name) return;
      lines.push(`${proj.name}${proj.tech_stack ? ` | Tech: ${proj.tech_stack}` : ""}${proj.link ? ` | ${proj.link}` : ""}`);
      (proj.bullets || []).forEach((b) => lines.push(`  • ${b}`));
      lines.push("");
    });
  }

  if (state.education.length) {
    lines.push("EDUCATION", "----------------------------------------");
    state.education.forEach((edu) => {
      if (!edu.degree && !edu.institution) return;
      lines.push(`${edu.degree} — ${edu.institution} (${[edu.dates, edu.gpa_or_details].filter(Boolean).join(" | ")})`);
    });
    lines.push("");
  }

  if (state.skills.languages || state.skills.frameworks || state.skills.tools) {
    lines.push("SKILLS", "----------------------------------------");
    if (state.skills.languages) lines.push(`Languages: ${state.skills.languages}`);
    if (state.skills.frameworks) lines.push(`Frameworks & Libraries: ${state.skills.frameworks}`);
    if (state.skills.tools) lines.push(`Tools & Platforms: ${state.skills.tools}`);
    lines.push("");
  }

  if (state.certifications.length) {
    lines.push("CERTIFICATIONS", "----------------------------------------");
    state.certifications.forEach((c) => lines.push(`  • ${c}`));
  }

  return lines.join("\n").trim();
}

function evaluateAtsClient() {
  let score = 0;
  const checks = [];
  const p = state.personal;

  // 1. Contact Info (20 pts)
  const hasName = Boolean(p.full_name.trim());
  const hasEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email.trim());
  const hasPhone = p.phone.replace(/\D/g, "").length >= 7;
  const hasLink = Boolean(p.linkedin.trim() || p.github_or_portfolio.trim());
  const contactPts = (hasName ? 5 : 0) + (hasEmail ? 6 : 0) + (hasPhone ? 5 : 0) + (hasLink ? 4 : 0);
  score += contactPts;
  checks.push({
    category: "Contact Info",
    score: contactPts,
    max: 20,
    passed: contactPts >= 16,
    tip: contactPts >= 16 ? "Complete header" : "Add name, email, phone & LinkedIn/GitHub"
  });

  // 2. Section Structure (20 pts)
  let secPts = 0;
  if (state.summary.trim().length >= 40) secPts += 7;
  else if (state.summary.trim().length > 0) secPts += 4;
  if (state.experience.some((e) => e.role || e.company) || state.projects.some((pr) => pr.name)) secPts += 7;
  if (state.education.some((ed) => ed.degree || ed.institution)) secPts += 3;
  if (state.skills.languages || state.skills.frameworks || state.skills.tools) secPts += 3;
  score += secPts;
  checks.push({
    category: "Standard Sections",
    score: secPts,
    max: 20,
    passed: secPts >= 17,
    tip: secPts >= 17 ? "All standard headings active" : "Complete Summary, Skills, Education & Experience"
  });

  // 3. Action Verbs (20 pts)
  const allBullets = [
    ...state.experience.flatMap((e) => e.bullets || []),
    ...state.projects.flatMap((pr) => pr.bullets || [])
  ];
  let verbHits = 0;
  allBullets.forEach((b) => {
    const first = (b.trim().split(/\s+/)[0] || "").replace(/[^a-zA-Z]/g, "").toLowerCase();
    if (STRONG_ACTION_VERBS.has(first)) verbHits += 1;
  });
  const verbPts = allBullets.length ? Math.min(20, Math.round((verbHits / allBullets.length) * 20)) : 0;
  score += verbPts;
  checks.push({
    category: "Action Verbs",
    score: verbPts,
    max: 20,
    passed: verbPts >= 14,
    tip: allBullets.length ? `${verbHits}/${allBullets.length} bullets lead with action verbs` : "Add experience/project bullets"
  });

  // 4. Quantifiable Metrics (20 pts)
  const metricRegex = /(\d+%|\$\d+|\d+\+|\d+x|\d+\s*(ms|sec|users|requests|clients|hrs|hours|days|projects))/i;
  const metricHits = allBullets.filter((b) => metricRegex.test(b)).length;
  const metricPts = allBullets.length
    ? Math.min(20, Math.round((metricHits / Math.max(1, allBullets.length * 0.6)) * 20))
    : 0;
  score += metricPts;
  checks.push({
    category: "Measurable Impact",
    score: metricPts,
    max: 20,
    passed: metricPts >= 14,
    tip: metricHits ? `${metricHits} bullet(s) include metrics` : "Quantify impact with %, $, or numbers"
  });

  // 5. Keyword Match (20 pts)
  const resumeText = generatePlainTextClient();
  const resumeWords = extractKeywordsClient(resumeText);
  let matched = [];
  let missing = [];
  let kwPts = 0;

  if (state.job_description.trim()) {
    const jdWords = extractKeywordsClient(state.job_description);
    if (jdWords.size > 0) {
      matched = [...jdWords].filter((w) => resumeWords.has(w)).sort().slice(0, 18);
      missing = [...jdWords].filter((w) => !resumeWords.has(w)).sort().slice(0, 10);
      const ratio = matched.length / jdWords.size;
      kwPts = Math.min(20, Math.round(ratio * 28));
    } else {
      kwPts = 15;
    }
  } else {
    kwPts = resumeWords.size >= 35 ? 20 : Math.round((resumeWords.size / 35) * 20);
  }
  score += kwPts;
  checks.push({
    category: "Keyword Match",
    score: kwPts,
    max: 20,
    passed: kwPts >= 14,
    tip: state.job_description.trim()
      ? `${matched.length} JD keywords matched`
      : "Paste a job description below for targeted matching"
  });

  renderAtsUI({
    total_score: Math.min(100, score),
    checks,
    matched_keywords: matched,
    missing_keywords: missing
  });
}

function renderAtsUI(analysis) {
  const badge = document.getElementById("ats-score-badge");
  const bar = document.getElementById("ats-progress-bar");
  const list = document.getElementById("ats-checklist");
  const kwBox = document.getElementById("keyword-results");

  const total = analysis.total_score;
  badge.textContent = `${total}/100`;
  bar.style.width = `${total}%`;

  if (total >= 80) {
    bar.style.background = "var(--success)";
  } else if (total >= 55) {
    bar.style.background = "var(--warning)";
  } else {
    bar.style.background = "var(--danger)";
  }

  list.innerHTML = analysis.checks
    .map(
      (c) => `
      <li>
        <span><strong>${escapeHtml(c.category)}:</strong> ${escapeHtml(c.tip)}</span>
        <span class="${c.passed ? "pass-tag" : "warn-tag"}">${c.score}/${c.max}</span>
      </li>
    `
    )
    .join("");

  if (state.job_description.trim()) {
    kwBox.innerHTML = `
      <div><strong>Matched:</strong> ${
        analysis.matched_keywords.length
          ? escapeHtml(analysis.matched_keywords.join(", "))
          : "None yet"
      }</div>
      <div><strong>Missing:</strong> ${
        analysis.missing_keywords.length
          ? escapeHtml(analysis.missing_keywords.join(", "))
          : "All key terms covered!"
      }</div>
    `;
  } else {
    kwBox.innerHTML = "";
  }
}

async function syncWithBackend() {
  const statusEl = document.getElementById("ats-sync-status");
  try {
    const res = await fetch("/api/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state)
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.ok && data.analysis) {
      renderAtsUI(data.analysis);
      statusEl.textContent = "Server-verified ATS score synced";
    }
  } catch (_) {
    statusEl.textContent = "Offline / local client ATS scoring active";
  }
}

function onStateChange() {
  saveState();
  renderResumePreview();
  evaluateAtsClient();

  clearTimeout(serverDebounceTimer);
  serverDebounceTimer = setTimeout(syncWithBackend, 600);
}

function initActions() {
  document.getElementById("btn-add-exp").addEventListener("click", () => {
    state.experience.push({ role: "", company: "", location: "", dates: "", bullets: [""] });
    renderExperienceEditor();
    onStateChange();
  });

  document.getElementById("btn-add-proj").addEventListener("click", () => {
    state.projects.push({ name: "", tech_stack: "", link: "", bullets: [""] });
    renderProjectsEditor();
    onStateChange();
  });

  document.getElementById("btn-add-edu").addEventListener("click", () => {
    state.education.push({ degree: "", institution: "", dates: "", gpa_or_details: "" });
    renderEducationEditor();
    onStateChange();
  });

  document.getElementById("btn-sample").addEventListener("click", () => {
    state = structuredClone(SAMPLE_DATA);
    bindStaticInputs();
    renderDynamicEditors();
    onStateChange();
    showToast("Sample ATS resume loaded");
  });

  document.getElementById("btn-reset").addEventListener("click", () => {
    state = structuredClone(EMPTY_DATA);
    bindStaticInputs();
    renderDynamicEditors();
    onStateChange();
    showToast("Form reset");
  });

  document.getElementById("btn-copy-txt").addEventListener("click", async () => {
    const plain = generatePlainTextClient();
    await navigator.clipboard.writeText(plain);
    showToast("Plain-text ATS resume copied to clipboard");
  });

  document.getElementById("btn-download-txt").addEventListener("click", () => {
    const plain = generatePlainTextClient();
    const blob = new Blob([plain], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (state.personal.full_name || "resume")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_");
    a.href = url;
    a.download = `${slug}_ats_resume.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Downloaded plain-text resume (.txt)");
  });

  document.getElementById("btn-print").addEventListener("click", () => {
    window.print();
  });

  document.getElementById("paper-size").addEventListener("change", (e) => {
    const sheet = document.getElementById("resume-sheet");
    sheet.classList.remove("size-a4", "size-letter");
    sheet.classList.add(e.target.value === "letter" ? "size-letter" : "size-a4");
  });
}

// Bootstrap
bindStaticInputs();
renderDynamicEditors();
initActions();
onStateChange();

// Template Switcher & URL Query Loader
(function initTemplateSelector() {
  const sheet = document.getElementById("resume-sheet");
  const select = document.getElementById("template-select");
  if (!sheet || !select) return;

  const valid = new Set(["classic", "modern", "minimal"]);
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get("template");
  const saved = localStorage.getItem("ats_resume_template_v1");
  const active = valid.has(fromUrl) ? fromUrl : (valid.has(saved) ? saved : "modern");

  function applyTemplate(name) {
    sheet.classList.remove("tpl-classic", "tpl-modern", "tpl-minimal");
    sheet.classList.add(`tpl-${name}`);
    select.value = name;
    localStorage.setItem("ats_resume_template_v1", name);
  }

  applyTemplate(active);
  select.addEventListener("change", (e) => applyTemplate(e.target.value));
})();

// === 8-TEMPLATE JS START ===
(function initEightTemplates() {
  const sheet = document.getElementById("resume-sheet");
  const select = document.getElementById("template-select");
  if (!sheet || !select) return;

  const allTemplates = ["classic", "modern", "minimal", "slate", "editorial", "nordic", "compact", "executive"];
  const valid = new Set(allTemplates);
  const params = new URLSearchParams(window.location.search);
  const fromUrl = params.get("template");
  const saved = localStorage.getItem("ats_resume_template_v1");
  const active = valid.has(fromUrl) ? fromUrl : (valid.has(saved) ? saved : "modern");

  function applyTemplate(name) {
    allTemplates.forEach((t) => sheet.classList.remove(`tpl-${t}`));
    sheet.classList.add(`tpl-${name}`);
    select.value = name;
    localStorage.setItem("ats_resume_template_v1", name);
  }

  applyTemplate(active);
  select.addEventListener("change", (e) => applyTemplate(e.target.value));
})();
// === 8-TEMPLATE JS END ===
