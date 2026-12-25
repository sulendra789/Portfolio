/* =========================================================
   Indu Bhushan — Interactive Portfolio & Add Studio Engine
   Zero dependencies · localStorage persistence · Export ready
   ========================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "indu_portfolio_data_v1";
  const THEME_KEY = "indu_portfolio_theme";
  const VISITOR_KEY = "indu_portfolio_visitor";

  const STUDIO_TYPES = [
    {
      id: "project",
      icon: "🚀",
      label: "Project",
      hint: "Apps, campaigns, sites",
      title: "Add a New Project",
      subtitle: "Showcase a website, digital marketing campaign, or GitHub repository."
    },
    {
      id: "certification",
      icon: "🎓",
      label: "Certification",
      hint: "Courses & badges",
      title: "Add a Certification",
      subtitle: "Record completed courses, workshops, or verified credentials."
    },
    {
      id: "experience",
      icon: "💼",
      label: "Experience",
      hint: "Jobs, internships, roles",
      title: "Add Experience",
      subtitle: "Include internships, freelance work, volunteering, or full-time roles."
    },
    {
      id: "achievement",
      icon: "🏆",
      label: "Achievement",
      hint: "Awards & milestones",
      title: "Add an Achievement",
      subtitle: "Highlight awards, competitions, recognitions, or key results."
    },
    {
      id: "post",
      icon: "✍️",
      label: "Post / Case Study",
      hint: "Articles & breakdowns",
      title: "Add a Post or Case Study",
      subtitle: "Share marketing analyses, learnings, blogs, or campaign notes."
    },
    {
      id: "skill",
      icon: "⚡",
      label: "Skill",
      hint: "Tech, marketing, language",
      title: "Add a Skill",
      subtitle: "Add a new tool, marketing competency, technical skill, or language."
    },
    {
      id: "education",
      icon: "📚",
      label: "Education",
      hint: "Degrees & schools",
      title: "Add Education",
      subtitle: "Add a degree, diploma, school, or structured training program."
    },
    {
      id: "custom",
      icon: "🧩",
      label: "Custom Section",
      hint: "Create any new section",
      title: "Create or Add to a Custom Section",
      subtitle: "Invent a brand-new section (e.g. Workshops, Services, Testimonials, Tools) and add items to it."
    },
    {
      id: "profile",
      icon: "👤",
      label: "Profile & Links",
      hint: "Bio, LinkedIn, photo",
      title: "Update Profile & Links",
      subtitle: "Keep your headline, bio, LinkedIn URL, contact details, or portrait up to date."
    }
  ];

  const LEVEL_WIDTH = {
    "Core Focus": 95,
    Expert: 92,
    Native: 100,
    Professional: 85,
    Proficient: 82,
    Intermediate: 64,
    Beginner: 42
  };

  // App state
  let data = loadData();
  let activeSkillFilter = "All";
  let activeShowcaseTab = "all";
  let activeStudioType = "project";
  let editingTarget = null; // { collection, id, sectionId? }
  let pendingImageDataUrl = "";
  let confirmCallback = null;

  // Helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(raw) {
    if (!raw || typeof raw !== "string") return "";
    const trimmed = raw.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("#") || trimmed.startsWith("assets/") || trimmed.startsWith("./") || trimmed.startsWith("data:image/")) {
      return trimmed;
    }
    if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
    if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return "https://" + trimmed;
    return "";
  }

  function genId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function initials(name) {
    const parts = (name || "IB").trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "IB";
  }

  function parseTags(str) {
    return (str || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12);
  }

  function loadData() {
    const seed = clone(window.DEFAULT_PORTFOLIO_DATA || {});
    const defaults = {
      profile: {},
      education: [],
      experiences: [],
      skills: [],
      projects: [],
      certifications: [],
      achievements: [],
      posts: [],
      customSections: [],
      ...seed
    };

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return defaults;
      const parsed = JSON.parse(saved);
      return {
        ...defaults,
        ...parsed,
        profile: { ...defaults.profile, ...(parsed.profile || {}) }
      };
    } catch {
      return defaults;
    }
  }

  function saveData(message) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      updateStudioStatus("Saved just now");
      if (message) showToast(message);
    } catch (err) {
      updateStudioStatus("Storage nearly full — export JSON!");
      showToast("Could not save locally (storage limit). Please remove large images or export JSON.");
    }
  }

  function updateStudioStatus(text) {
    const el = $("#studioStatusText");
    if (!el) return;
    const total = countAddedShowcase();
    el.textContent = `${text} · ${total} showcase item${total === 1 ? "" : "s"}`;
  }

  function countAddedShowcase() {
    const customCount = (data.customSections || []).reduce((acc, s) => acc + (s.items ? s.items.length : 0), 0);
    return (
      (data.projects || []).length +
      (data.certifications || []).length +
      (data.achievements || []).length +
      (data.posts || []).length +
      customCount
    );
  }

  // Toast & Modal
  function showToast(msg) {
    const region = $("#toastRegion");
    if (!region) return;
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    region.appendChild(t);
    setTimeout(() => {
      t.style.opacity = "0";
      t.style.transition = "opacity 0.25s ease";
      setTimeout(() => t.remove(), 260);
    }, 2800);
  }

  function openConfirm(title, message, onConfirm, okLabel = "Delete") {
    $("#confirmTitle").textContent = title;
    $("#confirmMessage").textContent = message;
    $("#confirmOkBtn").textContent = okLabel;
    confirmCallback = onConfirm;
    $("#confirmModal").hidden = false;
    $("#confirmOkBtn").focus();
  }

  function closeConfirm() {
    $("#confirmModal").hidden = true;
    confirmCallback = null;
  }

  // Copy to clipboard helper
  async function copyText(text, label = "Copied to clipboard") {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast(label);
      } catch {
        showToast("Please copy manually: " + text);
      }
      ta.remove();
    }
  }

  // Compress uploaded images for lean localStorage
  function compressImage(file, maxWidth = 960, quality = 0.82) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) {
        reject(new Error("Please select an image file."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed to read file."));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image."));
        img.onload = () => {
          const ratio = img.width > maxWidth ? maxWidth / img.width : 1;
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * ratio);
          canvas.height = Math.round(img.height * ratio);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", quality));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // =========================================================
  // RENDERING
  // =========================================================

  function renderAll() {
    renderProfile();
    renderSkills();
    renderTimelines();
    renderShowcase();
    renderCustomSections();
    renderContact();
    renderStudioTypes();
    renderManager();
    updateStudioStatus("Auto-saved locally");
    observeReveals();
  }

  function renderProfile() {
    const p = data.profile;
    document.title = `${p.name || "Portfolio"} — ${p.role || "Portfolio"}`;
    $("#brandInitials").textContent = initials(p.name);
    $("#brandName").textContent = p.name;
    $("#heroName").textContent = p.name;
    $("#heroRole").textContent = p.role;
    $("#heroTagline").textContent = p.tagline;
    $("#heroSummary").textContent = p.summary;
    $("#aboutNarrative").textContent = p.summary;
    $("#heroAvailability").querySelector("span:last-child").textContent = p.availability || "Open to Opportunities";

    const avatarSrc = safeUrl(p.avatar) || "assets/profile.png";
    $("#heroAvatar").src = avatarSrc;
    $("#heroAvatar").alt = `Portrait of ${p.name}`;

    const cvHref = safeUrl(p.cvUrl) || "assets/Indu-Bhushan-CV.pdf";
    $("#navCvBtn").href = cvHref;
    $("#heroCvBtn").href = cvHref;

    // Metrics
    const primaryEdu = data.education[0];
    $("#metricEdu").textContent = primaryEdu ? primaryEdu.period.replace(/\s+/g, "") : "—";
    $("#metricSkills").textContent = String((data.skills || []).length);
    $("#statSkills").textContent = String((data.skills || []).length);
    $("#metricRoles").textContent = String((data.experiences || []).length);
    $("#metricShowcase").textContent = String(countAddedShowcase());

    // Footer
    $("#footerName").textContent = p.name;
    $("#footerSub").textContent = `${p.role} · ${p.location}`;
    $("#footerYear").textContent = String(new Date().getFullYear());

    // Hero socials
    const socials = [];
    if (p.email) {
      socials.push(
        `<a class="social-pill" href="mailto:${escapeHtml(p.email)}">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-10 6L2 7"/></svg>
          ${escapeHtml(p.email)}
        </a>`
      );
    }
    if (p.gitLabel) {
      const url = safeUrl(p.gitUrl);
      socials.push(
        url
          ? `<a class="social-pill" href="${escapeHtml(url)}" target="_blank" rel="noopener">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
              Git: ${escapeHtml(p.gitLabel)}
            </a>`
          : `<span class="social-pill">Git: ${escapeHtml(p.gitLabel)}</span>`
      );
    }
    if (p.linkedinLabel) {
      const url = safeUrl(p.linkedinUrl);
      socials.push(
        url
          ? `<a class="social-pill" href="${escapeHtml(url)}" target="_blank" rel="noopener">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
              LinkedIn: ${escapeHtml(p.linkedinLabel)}
            </a>`
          : `<button type="button" class="social-pill" data-open-profile="true" title="Click to add your LinkedIn URL">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
              LinkedIn: ${escapeHtml(p.linkedinLabel)}
            </button>`
      );
    }
    $("#heroSocials").innerHTML = socials.join("");
    $$("[data-open-profile]").forEach((btn) => {
      btn.addEventListener("click", () => jumpToStudio("profile"));
    });

    // Quick facts grid
    const langSkills = (data.skills || [])
      .filter((s) => s.category === "Languages")
      .map((s) => s.name)
      .join(", ");
    const facts = [
      {
        label: "Location",
        value: p.location || "India",
        icon: `<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`
      },
      {
        label: "Education",
        value: primaryEdu ? primaryEdu.institution : "Add in Studio",
        icon: `<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>`
      },
      {
        label: "Languages",
        value: langSkills || "English, Hindi",
        icon: `<path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>`
      },
      {
        label: "Status",
        value: p.tagline || "Fresher",
        icon: `<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>`
      }
    ];
    $("#factsGrid").innerHTML = facts
      .map(
        (f) => `
      <div class="fact-card">
        <div class="fact-icon">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${f.icon}</svg>
        </div>
        <span class="fact-label">${escapeHtml(f.label)}</span>
        <span class="fact-value">${escapeHtml(f.value)}</span>
      </div>`
      )
      .join("");
  }

  function renderSkills() {
    const skills = data.skills || [];
    const cats = ["All", ...Array.from(new Set(skills.map((s) => s.category || "General")))];
    if (!cats.includes(activeSkillFilter)) activeSkillFilter = "All";

    $("#skillFilters").innerHTML = cats
      .map((cat) => {
        const count = cat === "All" ? skills.length : skills.filter((s) => (s.category || "General") === cat).length;
        return `<button type="button" role="tab" aria-selected="${cat === activeSkillFilter}" class="filter-pill ${cat === activeSkillFilter ? "active" : ""}" data-skill-cat="${escapeHtml(cat)}">
          ${escapeHtml(cat)} <span class="pill-count">${count}</span>
        </button>`;
      })
      .join("");

    $$("[data-skill-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeSkillFilter = btn.dataset.skillCat;
        renderSkills();
      });
    });

    const filtered = activeSkillFilter === "All"
      ? skills
      : skills.filter((s) => (s.category || "General") === activeSkillFilter);

    $("#skillsGrid").innerHTML = filtered
      .map((s) => {
        const width = LEVEL_WIDTH[s.level] || 75;
        return `
        <div class="skill-card">
          <div class="skill-top">
            <span class="skill-name">${escapeHtml(s.name)}</span>
            <span class="skill-cat" data-cat="${escapeHtml(s.category)}">${escapeHtml(s.category || "General")}</span>
          </div>
          <div class="skill-meter" aria-hidden="true">
            <div class="skill-meter-fill" style="width:${width}%"></div>
          </div>
          <span class="skill-level-text">${escapeHtml(s.level || "Proficient")}</span>
        </div>`;
      })
      .join("");
  }

  function renderTimelines() {
    const expEl = $("#experienceTimeline");
    const eduEl = $("#educationTimeline");

    const exps = data.experiences || [];
    expEl.innerHTML = exps.length
      ? exps
          .map((e) => {
            const highlights = (e.highlights || []).filter(Boolean);
            const link = safeUrl(e.link);
            return `
          <article class="timeline-item">
            <div class="timeline-meta">
              <span class="chip ${e.type === "Volunteer" ? "chip-accent" : ""}">${escapeHtml(e.type || "Experience")}</span>
              <span class="timeline-period">${escapeHtml(e.period || "")}</span>
            </div>
            <h4 class="timeline-title">${escapeHtml(e.role)}</h4>
            <p class="timeline-org">${escapeHtml(e.organization)}</p>
            <p class="timeline-desc">${escapeHtml(e.description)}</p>
            ${
              highlights.length
                ? `<ul class="timeline-highlights">${highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>`
                : ""
            }
            ${
              link
                ? `<div class="showcase-footer" style="border-top:none;padding-bottom:0;"><a class="card-link" href="${escapeHtml(link)}" target="_blank" rel="noopener">View reference ↗</a></div>`
                : ""
            }
          </article>`;
          })
          .join("")
      : `<div class="timeline-item"><p class="muted" style="margin:0;">No experience entries added yet.</p></div>`;

    const edus = data.education || [];
    eduEl.innerHTML = edus.length
      ? edus
          .map(
            (ed) => `
        <article class="timeline-item">
          <div class="timeline-meta">
            <span class="chip">Education</span>
            <span class="timeline-period">${escapeHtml(ed.period || "")}</span>
          </div>
          <h4 class="timeline-title">${escapeHtml(ed.degree)}</h4>
          <p class="timeline-org">${escapeHtml(ed.institution)}${ed.location ? " · " + escapeHtml(ed.location) : ""}</p>
          ${ed.description ? `<p class="timeline-desc">${escapeHtml(ed.description)}</p>` : ""}
        </article>`
          )
          .join("")
      : `<div class="timeline-item"><p class="muted" style="margin:0;">No education entries added yet.</p></div>`;
  }

  function getShowcaseItems(tab) {
    const groups = [
      { key: "projects", type: "project", label: "Project" },
      { key: "certifications", type: "certification", label: "Certification" },
      { key: "achievements", type: "achievement", label: "Achievement" },
      { key: "posts", type: "post", label: "Post" }
    ];
    let list = [];
    groups.forEach((g) => {
      if (tab === "all" || tab === g.key) {
        (data[g.key] || []).forEach((item) => {
          list.push({ ...item, _collection: g.key, _type: g.type, _badge: g.label });
        });
      }
    });
    return list;
  }

  function renderShowcase() {
    const tabs = [
      { id: "all", label: "All", count: getShowcaseItems("all").length },
      { id: "projects", label: "Projects", count: (data.projects || []).length },
      { id: "certifications", label: "Certifications", count: (data.certifications || []).length },
      { id: "achievements", label: "Achievements", count: (data.achievements || []).length },
      { id: "posts", label: "Posts / Case Studies", count: (data.posts || []).length }
    ];

    $("#showcaseTabs").innerHTML = tabs
      .map(
        (t) => `<button type="button" role="tab" aria-selected="${t.id === activeShowcaseTab}" class="filter-pill ${t.id === activeShowcaseTab ? "active" : ""}" data-showcase-tab="${t.id}">
        ${escapeHtml(t.label)} <span class="pill-count">${t.count}</span>
      </button>`
      )
      .join("");

    $$("[data-showcase-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeShowcaseTab = btn.dataset.showcaseTab;
        renderShowcase();
      });
    });

    const items = getShowcaseItems(activeShowcaseTab);
    const host = $("#showcaseContainer");

    if (!items.length) {
      const quickOptions = [
        { type: "project", title: "Projects & Campaigns", desc: "Websites, ad campaigns, or Git repos" },
        { type: "certification", title: "Certifications", desc: "Google, Meta, HubSpot, or tech courses" },
        { type: "achievement", title: "Achievements", desc: "Awards, hackathons, or milestones" },
        { type: "post", title: "Case Studies & Posts", desc: "Campaign breakdowns or articles" }
      ];
      host.innerHTML = `
        <div class="empty-showcase">
          <h3>Ready for your next milestone</h3>
          <p>
            No items are in this category yet. Use the <strong>Add New</strong> section below anytime to showcase your growing work — everything appears right here automatically.
          </p>
          <div class="empty-quick-grid" data-edit-only>
            ${quickOptions
              .map(
                (q) => `
              <button type="button" class="empty-quick-card" data-quick-add="${q.type}">
                <strong>${escapeHtml(q.title)}</strong>
                <span>${escapeHtml(q.desc)}</span>
                <em>+ Add ${escapeHtml(q.title.split(" ")[0])}</em>
              </button>`
              )
              .join("")}
          </div>
        </div>`;
      bindQuickAddButtons(host);
      return;
    }

    host.innerHTML = `<div class="showcase-grid">${items.map((item) => renderShowcaseCard(item)).join("")}</div>`;
    bindCardActions(host);
  }

  function renderShowcaseCard(item, customSectionId = null) {
    const img = safeUrl(item.image);
    const tags = Array.isArray(item.tags) ? item.tags : [];
    const primaryLink = safeUrl(item.link || item.liveUrl || item.credentialUrl);
    const secondaryLink = safeUrl(item.repoUrl);
    const subtitle = item.subtitle || item.issuer || item.organizer || item.topic || "";
    const metaRight = [item.date, item.readTime].filter(Boolean).join(" · ");
    const collection = customSectionId ? "customItem" : item._collection;

    return `
      <article class="showcase-card">
        ${
          img
            ? `<div class="showcase-media"><img src="${escapeHtml(img)}" alt="${escapeHtml(item.title)}" loading="lazy" /></div>`
            : ""
        }
        <div class="showcase-body">
          <div class="showcase-top">
            <span class="chip ${item.featured ? "chip-accent" : ""}">${escapeHtml(item.featured ? "Featured " + (item._badge || "Item") : item._badge || item.category || "Entry")}</span>
            ${metaRight ? `<span class="showcase-date">${escapeHtml(metaRight)}</span>` : ""}
          </div>
          <h3 class="showcase-title">${escapeHtml(item.title)}</h3>
          ${subtitle ? `<p class="showcase-subtitle">${escapeHtml(subtitle)}</p>` : ""}
          ${item.description ? `<p class="showcase-desc">${escapeHtml(item.description)}</p>` : ""}
          ${
            tags.length
              ? `<div class="showcase-tags">${tags.map((t) => `<span class="chip chip-neutral">${escapeHtml(t)}</span>`).join("")}</div>`
              : ""
          }
          <div class="showcase-footer">
            <div class="card-links">
              ${primaryLink ? `<a class="card-link" href="${escapeHtml(primaryLink)}" target="_blank" rel="noopener">View ↗</a>` : ""}
              ${secondaryLink ? `<a class="card-link" href="${escapeHtml(secondaryLink)}" target="_blank" rel="noopener">Code ↗</a>` : ""}
              ${!primaryLink && !secondaryLink && item.credentialId ? `<span class="showcase-date">ID: ${escapeHtml(item.credentialId)}</span>` : ""}
            </div>
            <div class="card-admin-btns" data-edit-only>
              <button type="button" class="mini-btn" data-edit-col="${collection}" data-edit-id="${escapeHtml(item.id)}" ${customSectionId ? `data-section-id="${escapeHtml(customSectionId)}"` : ""}>Edit</button>
              <button type="button" class="mini-btn danger" data-del-col="${collection}" data-del-id="${escapeHtml(item.id)}" ${customSectionId ? `data-section-id="${escapeHtml(customSectionId)}"` : ""}>Delete</button>
            </div>
          </div>
        </div>
      </article>`;
  }

  function renderCustomSections() {
    const sections = data.customSections || [];
    const host = $("#customSectionsHost");
    if (!sections.length) {
      host.innerHTML = "";
      return;
    }

    host.innerHTML = sections
      .map((sec, idx) => {
        const items = sec.items || [];
        const altClass = idx % 2 === 0 ? "" : "section-alt";
        return `
        <section class="section ${altClass}" id="custom-${escapeHtml(sec.id)}">
          <div class="container">
            <div class="section-head row-between">
              <div>
                <span class="eyebrow">Custom Section</span>
                <h2 class="section-title">${escapeHtml(sec.icon ? sec.icon + " " : "")}${escapeHtml(sec.title)}</h2>
                ${sec.description ? `<p class="section-desc">${escapeHtml(sec.description)}</p>` : ""}
              </div>
              <div class="head-actions" data-edit-only>
                <button type="button" class="btn btn-secondary btn-sm" data-add-to-section="${escapeHtml(sec.id)}">+ Add Item</button>
                <button type="button" class="btn btn-danger-ghost btn-sm" data-delete-section="${escapeHtml(sec.id)}">Remove Section</button>
              </div>
            </div>
            ${
              items.length
                ? `<div class="showcase-grid">${items.map((it) => renderShowcaseCard({ ...it, _badge: sec.title }, sec.id)).join("")}</div>`
                : `<div class="empty-showcase"><p style="margin:0;">This section is ready for items. Click <strong>+ Add Item</strong> to populate it.</p></div>`
            }
          </div>
        </section>`;
      })
      .join("");

    bindCardActions(host);
    $$("[data-add-to-section]", host).forEach((btn) => {
      btn.addEventListener("click", () => {
        editingTarget = null;
        pendingImageDataUrl = "";
        activeStudioType = "custom";
        renderStudioTypes();
        renderStudioForm({ targetSectionId: btn.dataset.addToSection });
        scrollToStudio();
      });
    });
    $$("[data-delete-section]", host).forEach((btn) => {
      btn.addEventListener("click", () => {
        const secId = btn.dataset.deleteSection;
        const sec = data.customSections.find((s) => s.id === secId);
        if (!sec) return;
        openConfirm(
          "Remove Custom Section?",
          `This will remove "${sec.title}" and all ${sec.items.length} item(s) inside it.`,
          () => {
            data.customSections = data.customSections.filter((s) => s.id !== secId);
            saveData(`Removed "${sec.title}" section`);
            renderAll();
          }
        );
      });
    });
  }

  function renderContact() {
    const p = data.profile;
    const cards = [
      {
        label: "Email",
        value: p.email,
        href: p.email ? `mailto:${p.email}` : "",
        copy: p.email,
        icon: `<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-10 6L2 7"/>`
      },
      {
        label: "Phone",
        value: p.phone,
        href: p.phoneRaw ? `tel:${p.phoneRaw}` : "",
        copy: p.phone,
        icon: `<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>`
      },
      {
        label: "Location",
        value: p.location,
        href: "",
        copy: "",
        icon: `<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>`
      },
      {
        label: "Git Account",
        value: p.gitLabel,
        href: safeUrl(p.gitUrl),
        copy: "",
        icon: `<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>`
      },
      {
        label: "LinkedIn",
        value: p.linkedinLabel + (safeUrl(p.linkedinUrl) ? "" : " (add URL in Studio)"),
        href: safeUrl(p.linkedinUrl),
        copy: "",
        icon: `<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>`
      }
    ];

    $("#contactCards").innerHTML = cards
      .filter((c) => c.value)
      .map(
        (c) => `
      <div class="contact-card">
        <div class="contact-card-main">
          <div class="contact-icon">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${c.icon}</svg>
          </div>
          <div>
            <span class="contact-label">${escapeHtml(c.label)}</span>
            ${
              c.href
                ? `<a class="contact-value" href="${escapeHtml(c.href)}" ${c.href.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>${escapeHtml(c.value)}</a>`
                : `<span class="contact-value">${escapeHtml(c.value)}</span>`
            }
          </div>
        </div>
        ${
          c.copy
            ? `<button type="button" class="mini-btn" data-copy="${escapeHtml(c.copy)}" data-copy-label="${escapeHtml(c.label)} copied">Copy</button>`
            : ""
        }
      </div>`
      )
      .join("");

    $$("[data-copy]", $("#contactCards")).forEach((btn) => {
      btn.addEventListener("click", () => copyText(btn.dataset.copy, btn.dataset.copyLabel));
    });
  }

  // =========================================================
  // STUDIO (Add / Edit / Custom Sections / Profile)
  // =========================================================

  function renderStudioTypes() {
    $("#studioTypeList").innerHTML = STUDIO_TYPES.map(
      (t) => `
      <button type="button" class="type-btn ${t.id === activeStudioType ? "active" : ""}" data-studio-type="${t.id}">
        <span class="type-icon">${t.icon}</span>
        <span class="type-meta">
          <strong>${escapeHtml(t.label)}</strong>
          <small>${escapeHtml(t.hint)}</small>
        </span>
      </button>`
    ).join("");

    $$("[data-studio-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        editingTarget = null;
        pendingImageDataUrl = "";
        activeStudioType = btn.dataset.studioType;
        renderStudioTypes();
        renderStudioForm();
      });
    });
  }

  function renderStudioForm(options = {}) {
    const meta = STUDIO_TYPES.find((t) => t.id === activeStudioType) || STUDIO_TYPES[0];
    const isEdit = Boolean(editingTarget);
    const val = options.prefill || (isEdit ? getEditingItem() : null) || {};
    pendingImageDataUrl = val.image && val.image.startsWith("data:image/") ? val.image : "";

    $("#formTitle").textContent = isEdit ? `Edit ${meta.label}` : meta.title;
    $("#formSubtitle").textContent = meta.subtitle;
    $("#cancelEditBtn").hidden = !isEdit;
    $("#submitStudioBtn span").textContent =
      activeStudioType === "profile" ? "Save Profile Changes" : isEdit ? "Save Changes" : "Add to Portfolio";
    $("#resetFormBtn").hidden = isEdit || activeStudioType === "profile";
    hideFeedback($("#formFeedback"));

    const fields = buildFormFields(activeStudioType, val, options);
    $("#dynamicFormFields").innerHTML = fields;
    bindDynamicFormHelpers();
  }

  function fieldInput(name, label, value = "", opts = {}) {
    const full = opts.full ? "full" : "";
    const req = opts.required ? '<span class="req">*</span>' : "";
    const type = opts.type || "text";
    const placeholder = opts.placeholder || "";
    const hint = opts.hint ? `<span class="field-hint">${escapeHtml(opts.hint)}</span>` : "";

    if (type === "textarea") {
      return `
      <div class="form-group ${full}">
        <label for="f_${name}">${escapeHtml(label)} ${req}</label>
        <textarea id="f_${name}" name="${name}" class="input textarea" rows="${opts.rows || 3}" placeholder="${escapeHtml(placeholder)}" ${opts.required ? "required" : ""}>${escapeHtml(value)}</textarea>
        ${hint}
      </div>`;
    }

    if (type === "select") {
      return `
      <div class="form-group ${full}">
        <label for="f_${name}">${escapeHtml(label)} ${req}</label>
        <select id="f_${name}" name="${name}" class="input">
          ${(opts.choices || [])
            .map((c) => {
              const cv = typeof c === "string" ? c : c.value;
              const cl = typeof c === "string" ? c : c.label;
              return `<option value="${escapeHtml(cv)}" ${String(value) === String(cv) ? "selected" : ""}>${escapeHtml(cl)}</option>`;
            })
            .join("")}
        </select>
        ${hint}
      </div>`;
    }

    if (type === "checkbox") {
      return `
      <div class="form-group ${full}">
        <label class="checkbox-row">
          <input type="checkbox" id="f_${name}" name="${name}" ${value ? "checked" : ""} />
          <span>${escapeHtml(label)}</span>
        </label>
        ${hint}
      </div>`;
    }

    if (type === "image") {
      return `
      <div class="form-group ${full}">
        <label for="f_${name}">${escapeHtml(label)}</label>
        <div class="upload-row">
          <input type="text" id="f_${name}" name="${name}" class="input" style="flex:1;min-width:200px;" placeholder="${escapeHtml(placeholder || "Paste image URL or upload a photo")}" value="${escapeHtml(value && !value.startsWith("data:") ? value : "")}" />
          <label class="btn btn-secondary btn-sm file-label">
            Upload Photo
            <input type="file" id="f_${name}_file" accept="image/*" hidden data-img-upload="${name}" />
          </label>
        </div>
        <div id="f_${name}_preview" class="image-preview-box" ${value ? "" : "hidden"}>
          <img src="${escapeHtml(safeUrl(value) || "")}" alt="Preview" />
          <span class="field-hint">Image ready</span>
          <button type="button" class="mini-btn danger" data-clear-img="${name}">Remove</button>
        </div>
        ${hint}
      </div>`;
    }

    return `
      <div class="form-group ${full}">
        <label for="f_${name}">${escapeHtml(label)} ${req}</label>
        <input type="${type}" id="f_${name}" name="${name}" class="input" placeholder="${escapeHtml(placeholder)}" value="${escapeHtml(value)}" ${opts.required ? "required" : ""} />
        ${opts.tagsPreview ? `<div class="tag-preview" id="f_${name}_tags"></div>` : ""}
        ${hint}
      </div>`;
  }

  function buildFormFields(type, v, options = {}) {
    const tagsStr = Array.isArray(v.tags) ? v.tags.join(", ") : v.tags || "";

    switch (type) {
      case "project":
        return [
          fieldInput("title", "Project / Campaign Title", v.title, { required: true, placeholder: "e.g. Local Bakery Instagram Growth Campaign" }),
          fieldInput("subtitle", "Role or Category", v.subtitle, { placeholder: "e.g. Paid Ads · Web Development" }),
          fieldInput("date", "Date / Duration", v.date, { placeholder: "e.g. Jan 2027" }),
          fieldInput("tags", "Tools / Skills Tags", tagsStr, { placeholder: "Meta Ads, Canva, HTML, CSS", hint: "Separate tags with commas", tagsPreview: true }),
          fieldInput("description", "Description & Impact", v.description, { type: "textarea", full: true, required: true, placeholder: "Describe the goal, what you did, and the result or key takeaway..." }),
          fieldInput("liveUrl", "Live Demo / Campaign URL", v.liveUrl || v.link, { placeholder: "https://..." }),
          fieldInput("repoUrl", "GitHub / Reference URL", v.repoUrl, { placeholder: "https://github.com/sulendra789/..." }),
          fieldInput("image", "Cover Image (optional)", v.image, { type: "image", full: true, hint: "Uploaded images are automatically resized for fast saving." }),
          fieldInput("featured", "Highlight as Featured Project", Boolean(v.featured), { type: "checkbox", full: true })
        ].join("");

      case "certification":
        return [
          fieldInput("title", "Certification / Course Title", v.title, { required: true, placeholder: "e.g. Fundamentals of Digital Marketing" }),
          fieldInput("issuer", "Issuing Organization", v.issuer, { required: true, placeholder: "e.g. Google Digital Garage, HubSpot, Meta" }),
          fieldInput("date", "Completion Date", v.date, { placeholder: "e.g. Feb 2027" }),
          fieldInput("credentialId", "Credential ID (optional)", v.credentialId, { placeholder: "e.g. ABC-12345" }),
          fieldInput("credentialUrl", "Certificate / Verification URL", v.credentialUrl || v.link, { placeholder: "https://...", full: true }),
          fieldInput("tags", "Skills Learned", tagsStr, { placeholder: "SEO, Analytics, Email Marketing", hint: "Comma-separated", full: true, tagsPreview: true }),
          fieldInput("description", "Short Summary (optional)", v.description, { type: "textarea", full: true, rows: 2, placeholder: "Key modules or hands-on projects completed..." }),
          fieldInput("image", "Certificate Thumbnail (optional)", v.image, { type: "image", full: true })
        ].join("");

      case "experience":
        return [
          fieldInput("role", "Job / Volunteer Role", v.role, { required: true, placeholder: "e.g. Digital Marketing Intern" }),
          fieldInput("organization", "Company / Organization", v.organization, { required: true, placeholder: "e.g. GrowthLab Agency" }),
          fieldInput("type", "Role Type", v.type || "Internship", { type: "select", choices: ["Internship", "Full-Time", "Part-Time", "Freelance", "Volunteer", "Training"] }),
          fieldInput("period", "Duration / Period", v.period, { required: true, placeholder: "e.g. Jun 2027 – Aug 2027" }),
          fieldInput("description", "Role Summary", v.description, { type: "textarea", full: true, required: true, placeholder: "What were your responsibilities and focus?" }),
          fieldInput("highlights", "Key Highlights (one per line)", Array.isArray(v.highlights) ? v.highlights.join("\n") : v.highlights || "", { type: "textarea", full: true, rows: 3, placeholder: "Managed weekly social calendar\nIncreased engagement by ..." }),
          fieldInput("link", "Reference / Company URL (optional)", v.link, { full: true, placeholder: "https://..." })
        ].join("");

      case "achievement":
        return [
          fieldInput("title", "Achievement / Award Title", v.title, { required: true, placeholder: "e.g. Best Marketing Pitch — College Tech Fest" }),
          fieldInput("organizer", "Organizer / Platform", v.organizer, { placeholder: "e.g. Ambition Institute of Technology" }),
          fieldInput("date", "Date", v.date, { placeholder: "e.g. Mar 2027" }),
          fieldInput("tags", "Tags", tagsStr, { placeholder: "Award, Leadership, Competition", tagsPreview: true }),
          fieldInput("description", "Description", v.description, { type: "textarea", full: true, required: true, placeholder: "What did you accomplish and why was it meaningful?" }),
          fieldInput("link", "Proof / News Link (optional)", v.link, { full: true, placeholder: "https://..." }),
          fieldInput("image", "Photo / Badge (optional)", v.image, { type: "image", full: true })
        ].join("");

      case "post":
        return [
          fieldInput("title", "Post / Case Study Title", v.title, { required: true, placeholder: "e.g. How Small Brands Can Run High-ROI Local Ads" }),
          fieldInput("topic", "Topic / Category", v.topic, { placeholder: "e.g. Paid Advertising, SEO, Tech Note" }),
          fieldInput("date", "Publish Date", v.date, { placeholder: "e.g. Apr 2027" }),
          fieldInput("readTime", "Read Time", v.readTime, { placeholder: "e.g. 4 min read" }),
          fieldInput("description", "Summary / Key Takeaway", v.description, { type: "textarea", full: true, required: true, placeholder: "Share a concise summary or main insight from your post..." }),
          fieldInput("tags", "Tags", tagsStr, { placeholder: "Strategy, Growth, Social Media", tagsPreview: true }),
          fieldInput("link", "Article / LinkedIn Post URL", v.link, { placeholder: "https://..." }),
          fieldInput("image", "Cover Image (optional)", v.image, { type: "image", full: true })
        ].join("");

      case "skill":
        return [
          fieldInput("name", "Skill Name", v.name, { required: true, placeholder: "e.g. Google Ads, Canva, SEO, React" }),
          fieldInput("category", "Category", v.category || "Marketing", { type: "select", choices: ["Marketing", "Technical", "Tools", "Languages", "Soft Skills", "Other"] }),
          fieldInput("level", "Proficiency Level", v.level || "Proficient", { type: "select", choices: ["Core Focus", "Expert", "Professional", "Proficient", "Intermediate", "Beginner", "Native"] }),
          fieldInput("customCategory", "Or Custom Category Name (optional)", "", { placeholder: "e.g. Design, Analytics", hint: "Leave blank to use selected category above." })
        ].join("");

      case "education":
        return [
          fieldInput("degree", "Degree / Program", v.degree, { required: true, placeholder: "e.g. B.Tech in Computer Science" }),
          fieldInput("institution", "Institution Name", v.institution, { required: true, placeholder: "e.g. Ambition Institute of Technology" }),
          fieldInput("period", "Years / Period", v.period, { required: true, placeholder: "e.g. 2025 – 2028" }),
          fieldInput("location", "Location (optional)", v.location, { placeholder: "e.g. Chandauli, U.P." }),
          fieldInput("description", "Notes / Focus (optional)", v.description, { type: "textarea", full: true, rows: 2, placeholder: "Coursework, grade, or activities..." })
        ].join("");

      case "custom": {
        const secs = data.customSections || [];
        const preselected = options.targetSectionId || (editingTarget && editingTarget.sectionId) || (secs.length ? secs[0].id : "__new__");
        const choices = [
          ...secs.map((s) => ({ value: s.id, label: `Add to: ${s.icon ? s.icon + " " : ""}${s.title}` })),
          { value: "__new__", label: "✨ Create a Brand-New Section" }
        ];
        return [
          editingTarget && editingTarget.collection === "customItem"
            ? `<input type="hidden" name="targetSection" value="${escapeHtml(editingTarget.sectionId)}" />`
            : fieldInput("targetSection", "Choose Section", preselected, { type: "select", full: true, choices }),
          `<div id="newSectionFields" class="form-grid" style="grid-column:1/-1;" ${preselected === "__new__" && !editingTarget ? "" : "hidden"}>
            ${fieldInput("newSectionTitle", "New Section Heading", "", { placeholder: "e.g. Workshops, Testimonials, Services, Tools" })}
            ${fieldInput("newSectionIcon", "Section Emoji / Icon (optional)", "", { placeholder: "e.g. 🛠️  ⭐  🎤" })}
            ${fieldInput("newSectionDesc", "Short Section Description (optional)", "", { full: true, placeholder: "What will visitors find in this section?" })}
          </div>`,
          fieldInput("title", "Item Title", v.title, { required: true, placeholder: "e.g. Canva Brand Kit Workshop" }),
          fieldInput("subtitle", "Subtitle / Label (optional)", v.subtitle, { placeholder: "e.g. Speaker / Client / Platform" }),
          fieldInput("date", "Date (optional)", v.date, { placeholder: "e.g. May 2027" }),
          fieldInput("tags", "Tags (optional)", tagsStr, { placeholder: "Design, Branding", tagsPreview: true }),
          fieldInput("description", "Item Description", v.description, { type: "textarea", full: true, placeholder: "Describe this entry..." }),
          fieldInput("link", "External Link (optional)", v.link, { full: true, placeholder: "https://..." }),
          fieldInput("image", "Image (optional)", v.image, { type: "image", full: true })
        ].join("");
      }

      case "profile": {
        const p = data.profile;
        return [
          fieldInput("name", "Full Name", p.name, { required: true }),
          fieldInput("role", "Primary Headline / Role", p.role, { required: true }),
          fieldInput("tagline", "Sub-headline / Status", p.tagline),
          fieldInput("availability", "Availability Pill Text", p.availability),
          fieldInput("summary", "Profile Summary / Bio", p.summary, { type: "textarea", full: true, rows: 3, required: true }),
          fieldInput("location", "Location", p.location),
          fieldInput("phone", "Display Phone", p.phone),
          fieldInput("email", "Email Address", p.email, { type: "email" }),
          fieldInput("gitLabel", "Git Account Username", p.gitLabel),
          fieldInput("gitUrl", "Git Profile URL", p.gitUrl, { placeholder: "https://github.com/sulendra789" }),
          fieldInput("linkedinLabel", "LinkedIn Display Name", p.linkedinLabel),
          fieldInput("linkedinUrl", "LinkedIn Profile URL", p.linkedinUrl, { placeholder: "https://linkedin.com/in/your-handle" }),
          fieldInput("cvUrl", "CV File Path or Link", p.cvUrl, { full: true }),
          fieldInput("avatar", "Profile Photo", p.avatar, { type: "image", full: true, hint: "Upload a new headshot anytime." })
        ].join("");
      }
      default:
        return "";
    }
  }

  function bindDynamicFormHelpers() {
    // Tags live chip preview
    $$("[id$='_tags']").forEach((previewEl) => {
      const inputId = previewEl.id.replace("_tags", "");
      const input = $("#" + inputId);
      if (!input) return;
      const update = () => {
        const tags = parseTags(input.value);
        previewEl.innerHTML = tags.map((t) => `<span class="chip chip-neutral">${escapeHtml(t)}</span>`).join("");
      };
      update();
      input.addEventListener("input", update);
    });

    // Custom section dropdown toggle
    const secSel = $("#f_targetSection");
    if (secSel) {
      secSel.addEventListener("change", () => {
        const box = $("#newSectionFields");
        if (box) box.hidden = secSel.value !== "__new__";
      });
    }

    // Image URL preview & file upload
    $$("[data-img-upload]").forEach((fileInput) => {
      const name = fileInput.dataset.imgUpload;
      const urlInput = $("#f_" + name);
      const preview = $("#f_" + name + "_preview");
      const previewImg = preview ? preview.querySelector("img") : null;

      if (urlInput && preview && previewImg) {
        urlInput.addEventListener("input", () => {
          const u = safeUrl(urlInput.value);
          if (u) {
            pendingImageDataUrl = "";
            previewImg.src = u;
            preview.hidden = false;
          } else if (!pendingImageDataUrl) {
            preview.hidden = true;
          }
        });
      }

      fileInput.addEventListener("change", async () => {
        const file = fileInput.files && fileInput.files[0];
        if (!file) return;
        try {
          const dataUrl = await compressImage(file);
          pendingImageDataUrl = dataUrl;
          if (urlInput) urlInput.value = "";
          if (previewImg && preview) {
            previewImg.src = dataUrl;
            preview.hidden = false;
          }
          showToast("Image attached & optimized");
        } catch (err) {
          showFeedback($("#formFeedback"), err.message || "Could not load image.", "error");
        }
      });
    });

    $$("[data-clear-img]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.dataset.clearImg;
        pendingImageDataUrl = "__CLEARED__";
        const urlInput = $("#f_" + name);
        if (urlInput) urlInput.value = "";
        const preview = $("#f_" + name + "_preview");
        if (preview) preview.hidden = true;
      });
    });
  }

  function showFeedback(el, msg, kind = "error") {
    if (!el) return;
    el.textContent = msg;
    el.className = "form-feedback" + (kind === "success" ? " success" : "");
    el.hidden = false;
  }

  function hideFeedback(el) {
    if (el) el.hidden = true;
  }

  function getEditingItem() {
    if (!editingTarget) return null;
    if (editingTarget.collection === "customItem") {
      const sec = (data.customSections || []).find((s) => s.id === editingTarget.sectionId);
      return sec ? (sec.items || []).find((i) => i.id === editingTarget.id) : null;
    }
    return (data[editingTarget.collection] || []).find((i) => i.id === editingTarget.id);
  }

  function resolveImageValue(formData, fieldName, fallback = "") {
    if (pendingImageDataUrl === "__CLEARED__") return "";
    if (pendingImageDataUrl) return pendingImageDataUrl;
    const urlVal = (formData.get(fieldName) || "").trim();
    if (urlVal) return urlVal;
    return fallback;
  }

  function handleStudioSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const fd = new FormData(form);
    const fb = $("#formFeedback");
    hideFeedback(fb);

    const existing = editingTarget ? getEditingItem() : null;

    if (activeStudioType === "profile") {
      const name = (fd.get("name") || "").trim();
      const role = (fd.get("role") || "").trim();
      if (!name || !role) {
        showFeedback(fb, "Please enter your name and primary role.");
        return;
      }
      const phone = (fd.get("phone") || "").trim();
      data.profile = {
        ...data.profile,
        name,
        role,
        tagline: (fd.get("tagline") || "").trim(),
        availability: (fd.get("availability") || "").trim(),
        summary: (fd.get("summary") || "").trim(),
        location: (fd.get("location") || "").trim(),
        phone,
        phoneRaw: phone.replace(/[^+\d]/g, ""),
        email: (fd.get("email") || "").trim(),
        gitLabel: (fd.get("gitLabel") || "").trim(),
        gitUrl: (fd.get("gitUrl") || "").trim(),
        linkedinLabel: (fd.get("linkedinLabel") || "").trim(),
        linkedinUrl: (fd.get("linkedinUrl") || "").trim(),
        cvUrl: (fd.get("cvUrl") || "").trim() || "assets/Indu-Bhushan-CV.pdf",
        avatar: resolveImageValue(fd, "avatar", data.profile.avatar)
      };
      pendingImageDataUrl = "";
      saveData("Profile updated!");
      renderAll();
      showFeedback(fb, "Your profile and links have been updated.", "success");
      return;
    }

    const titleOrName = (fd.get("title") || fd.get("role") || fd.get("degree") || fd.get("name") || "").trim();
    if (!titleOrName) {
      showFeedback(fb, "Please fill in the required title/name field.");
      return;
    }

    if (activeStudioType === "project") {
      const desc = (fd.get("description") || "").trim();
      if (!desc) return showFeedback(fb, "Please add a short description for the project.");
      const item = {
        id: existing ? existing.id : genId("proj"),
        title: titleOrName,
        subtitle: (fd.get("subtitle") || "").trim(),
        date: (fd.get("date") || "").trim(),
        tags: parseTags(fd.get("tags")),
        description: desc,
        liveUrl: (fd.get("liveUrl") || "").trim(),
        repoUrl: (fd.get("repoUrl") || "").trim(),
        image: resolveImageValue(fd, "image", existing ? existing.image : ""),
        featured: Boolean(fd.get("featured"))
      };
      upsertCollectionItem("projects", item);
      activeShowcaseTab = "projects";
    } else if (activeStudioType === "certification") {
      const issuer = (fd.get("issuer") || "").trim();
      if (!issuer) return showFeedback(fb, "Please enter the issuing organization.");
      const item = {
        id: existing ? existing.id : genId("cert"),
        title: titleOrName,
        issuer,
        date: (fd.get("date") || "").trim(),
        credentialId: (fd.get("credentialId") || "").trim(),
        credentialUrl: (fd.get("credentialUrl") || "").trim(),
        tags: parseTags(fd.get("tags")),
        description: (fd.get("description") || "").trim(),
        image: resolveImageValue(fd, "image", existing ? existing.image : "")
      };
      upsertCollectionItem("certifications", item);
      activeShowcaseTab = "certifications";
    } else if (activeStudioType === "experience") {
      const org = (fd.get("organization") || "").trim();
      const period = (fd.get("period") || "").trim();
      const desc = (fd.get("description") || "").trim();
      if (!org || !period || !desc) {
        return showFeedback(fb, "Please enter organization, duration, and description.");
      }
      const item = {
        id: existing ? existing.id : genId("exp"),
        role: titleOrName,
        organization: org,
        type: (fd.get("type") || "Experience").trim(),
        period,
        description: desc,
        highlights: (fd.get("highlights") || "")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
        link: (fd.get("link") || "").trim()
      };
      upsertCollectionItem("experiences", item);
    } else if (activeStudioType === "achievement") {
      const desc = (fd.get("description") || "").trim();
      if (!desc) return showFeedback(fb, "Please enter a brief description.");
      const item = {
        id: existing ? existing.id : genId("ach"),
        title: titleOrName,
        organizer: (fd.get("organizer") || "").trim(),
        date: (fd.get("date") || "").trim(),
        tags: parseTags(fd.get("tags")),
        description: desc,
        link: (fd.get("link") || "").trim(),
        image: resolveImageValue(fd, "image", existing ? existing.image : "")
      };
      upsertCollectionItem("achievements", item);
      activeShowcaseTab = "achievements";
    } else if (activeStudioType === "post") {
      const desc = (fd.get("description") || "").trim();
      if (!desc) return showFeedback(fb, "Please write a brief summary or takeaway.");
      const item = {
        id: existing ? existing.id : genId("post"),
        title: titleOrName,
        topic: (fd.get("topic") || "").trim(),
        date: (fd.get("date") || "").trim(),
        readTime: (fd.get("readTime") || "").trim(),
        description: desc,
        tags: parseTags(fd.get("tags")),
        link: (fd.get("link") || "").trim(),
        image: resolveImageValue(fd, "image", existing ? existing.image : "")
      };
      upsertCollectionItem("posts", item);
      activeShowcaseTab = "posts";
    } else if (activeStudioType === "skill") {
      const customCat = (fd.get("customCategory") || "").trim();
      const item = {
        id: existing ? existing.id : genId("sk"),
        name: titleOrName,
        category: customCat || fd.get("category") || "Marketing",
        level: fd.get("level") || "Proficient"
      };
      upsertCollectionItem("skills", item);
      activeSkillFilter = "All";
    } else if (activeStudioType === "education") {
      const institution = (fd.get("institution") || "").trim();
      const period = (fd.get("period") || "").trim();
      if (!institution || !period) return showFeedback(fb, "Please enter institution and period.");
      const item = {
        id: existing ? existing.id : genId("edu"),
        degree: titleOrName,
        institution,
        period,
        location: (fd.get("location") || "").trim(),
        description: (fd.get("description") || "").trim()
      };
      upsertCollectionItem("education", item);
    } else if (activeStudioType === "custom") {
      let targetId = fd.get("targetSection");
      let section = null;
      if (targetId === "__new__") {
        const secTitle = (fd.get("newSectionTitle") || "").trim();
        if (!secTitle) return showFeedback(fb, "Please enter a heading for your new custom section.");
        section = {
          id: genId("sec"),
          title: secTitle,
          icon: (fd.get("newSectionIcon") || "").trim(),
          description: (fd.get("newSectionDesc") || "").trim(),
          items: []
        };
        data.customSections.push(section);
        targetId = section.id;
      } else {
        section = (data.customSections || []).find((s) => s.id === targetId);
      }
      if (!section) return showFeedback(fb, "Please select or create a custom section.");

      const item = {
        id: existing ? existing.id : genId("cit"),
        title: titleOrName,
        subtitle: (fd.get("subtitle") || "").trim(),
        date: (fd.get("date") || "").trim(),
        tags: parseTags(fd.get("tags")),
        description: (fd.get("description") || "").trim(),
        link: (fd.get("link") || "").trim(),
        image: resolveImageValue(fd, "image", existing ? existing.image : "")
      };
      if (existing) {
        const idx = section.items.findIndex((i) => i.id === existing.id);
        if (idx >= 0) section.items[idx] = item;
      } else {
        section.items.unshift(item);
      }
    }

    const wasEdit = Boolean(editingTarget);
    editingTarget = null;
    pendingImageDataUrl = "";
    saveData(wasEdit ? "Changes saved!" : "Added to your portfolio!");
    renderAll();
    renderStudioForm();
    showFeedback($("#formFeedback"), wasEdit ? "Entry updated in your portfolio." : "Added! Scroll up to view it live on your portfolio.", "success");
  }

  function upsertCollectionItem(collection, item) {
    if (!Array.isArray(data[collection])) data[collection] = [];
    const idx = data[collection].findIndex((i) => i.id === item.id);
    if (idx >= 0) {
      data[collection][idx] = item;
    } else {
      data[collection].unshift(item);
    }
  }

  // =========================================================
  // MANAGER LIST
  // =========================================================

  function renderManager() {
    const query = ($("#managerSearch").value || "").trim().toLowerCase();
    const filter = $("#managerFilter").value || "all";

    const rows = [];
    const pushRows = (collection, type, label, items, sectionId = null) => {
      if (filter !== "all" && filter !== collection && !(filter === "customSections" && collection === "customItem")) return;
      (items || []).forEach((it, idx) => {
        const title = it.title || it.role || it.degree || it.name || "Untitled";
        const sub = [it.subtitle, it.organization, it.institution, it.issuer, it.organizer, it.category, it.period || it.date]
          .filter(Boolean)
          .join(" · ");
        if (query && !(title + " " + sub + " " + label).toLowerCase().includes(query)) return;
        rows.push({ collection, type, label, title, sub, id: it.id, idx, total: items.length, sectionId });
      });
    };

    pushRows("projects", "project", "Project", data.projects);
    pushRows("certifications", "certification", "Certification", data.certifications);
    pushRows("achievements", "achievement", "Achievement", data.achievements);
    pushRows("posts", "post", "Post", data.posts);
    pushRows("experiences", "experience", "Experience", data.experiences);
    pushRows("education", "education", "Education", data.education);
    pushRows("skills", "skill", "Skill", data.skills);
    (data.customSections || []).forEach((sec) => {
      pushRows("customItem", "custom", sec.title, sec.items, sec.id);
    });

    $("#managerSummary").textContent = `${rows.length} item${rows.length === 1 ? "" : "s"} shown — edit, reorder, or remove anytime.`;

    if (!rows.length) {
      $("#managerList").innerHTML = `<p class="muted" style="margin:8px 0;">No matching items found.</p>`;
      return;
    }

    $("#managerList").innerHTML = rows
      .map(
        (r) => `
      <div class="manager-row">
        <div class="manager-row-info">
          <div class="manager-row-title">
            <span class="chip chip-neutral" style="font-size:0.72rem;padding:2px 8px;">${escapeHtml(r.label)}</span>
            <span>${escapeHtml(r.title)}</span>
          </div>
          ${r.sub ? `<span class="manager-row-sub">${escapeHtml(r.sub)}</span>` : ""}
        </div>
        <div class="manager-row-actions">
          <button type="button" class="mini-btn" title="Move up" ${r.idx === 0 ? "disabled" : ""} data-move="up" data-col="${r.collection}" data-id="${escapeHtml(r.id)}" ${r.sectionId ? `data-sec="${escapeHtml(r.sectionId)}"` : ""}>↑</button>
          <button type="button" class="mini-btn" title="Move down" ${r.idx === r.total - 1 ? "disabled" : ""} data-move="down" data-col="${r.collection}" data-id="${escapeHtml(r.id)}" ${r.sectionId ? `data-sec="${escapeHtml(r.sectionId)}"` : ""}>↓</button>
          <button type="button" class="mini-btn" data-edit-col="${r.collection}" data-edit-id="${escapeHtml(r.id)}" ${r.sectionId ? `data-section-id="${escapeHtml(r.sectionId)}"` : ""}>Edit</button>
          <button type="button" class="mini-btn danger" data-del-col="${r.collection}" data-del-id="${escapeHtml(r.id)}" ${r.sectionId ? `data-section-id="${escapeHtml(r.sectionId)}"` : ""}>Delete</button>
        </div>
      </div>`
      )
      .join("");

    bindCardActions($("#managerList"));
    $$("[data-move]", $("#managerList")).forEach((btn) => {
      btn.addEventListener("click", () => {
        const col = btn.dataset.col;
        const id = btn.dataset.id;
        const dir = btn.dataset.move === "up" ? -1 : 1;
        const list =
          col === "customItem"
            ? ((data.customSections.find((s) => s.id === btn.dataset.sec) || {}).items || [])
            : data[col];
        if (!Array.isArray(list)) return;
        const idx = list.findIndex((i) => i.id === id);
        const swap = idx + dir;
        if (idx < 0 || swap < 0 || swap >= list.length) return;
        [list[idx], list[swap]] = [list[swap], list[idx]];
        saveData("Order updated");
        renderAll();
      });
    });
  }

  function bindCardActions(root) {
    $$("[data-edit-id]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const col = btn.dataset.editCol;
        const id = btn.dataset.editId;
        const sectionId = btn.dataset.sectionId || null;
        const typeMap = {
          projects: "project",
          certifications: "certification",
          achievements: "achievement",
          posts: "post",
          experiences: "experience",
          education: "education",
          skills: "skill",
          customItem: "custom"
        };
        activeStudioType = typeMap[col] || "project";
        editingTarget = { collection: col, id, sectionId };
        renderStudioTypes();
        renderStudioForm();
        scrollToStudio();
      });
    });

    $$("[data-del-id]", root).forEach((btn) => {
      btn.addEventListener("click", () => {
        const col = btn.dataset.delCol;
        const id = btn.dataset.delId;
        const sectionId = btn.dataset.sectionId || null;
        openConfirm("Delete this item?", "This will remove the entry from your portfolio. You can re-add it anytime or restore from a JSON backup.", () => {
          if (col === "customItem") {
            const sec = data.customSections.find((s) => s.id === sectionId);
            if (sec) sec.items = sec.items.filter((i) => i.id !== id);
          } else if (Array.isArray(data[col])) {
            data[col] = data[col].filter((i) => i.id !== id);
          }
          if (editingTarget && editingTarget.id === id) {
            editingTarget = null;
            renderStudioForm();
          }
          saveData("Item deleted");
          renderAll();
        });
      });
    });
  }

  function bindQuickAddButtons(root = document) {
    $$("[data-quick-add]", root).forEach((btn) => {
      btn.addEventListener("click", () => jumpToStudio(btn.dataset.quickAdd));
    });
  }

  function jumpToStudio(type) {
    if (document.body.classList.contains("visitor-mode")) {
      setVisitorMode(false);
    }
    editingTarget = null;
    pendingImageDataUrl = "";
    activeStudioType = type;
    renderStudioTypes();
    renderStudioForm();
    scrollToStudio();
  }

  function scrollToStudio() {
    const el = $("#add-section");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // =========================================================
  // EXPORT / IMPORT / RESET
  // =========================================================

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJson() {
    downloadFile(
      `indu-bhushan-portfolio-backup.json`,
      JSON.stringify(data, null, 2),
      "application/json"
    );
    showToast("Backup JSON downloaded");
  }

  function exportDataJs() {
    const fileContent = `/**\n * Indu Bhushan — Portfolio Data Seed (Exported ${new Date().toISOString().slice(0, 10)})\n * Replace the existing data.js in your portfolio folder with this file\n * to make all your additions permanent for every visitor.\n */\n\nwindow.DEFAULT_PORTFOLIO_DATA = ${JSON.stringify(data, null, 2)};\n`;
    downloadFile("data.js", fileContent, "application/javascript");
    showToast("Updated data.js downloaded!");
  }

  function importJson(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (!parsed || typeof parsed !== "object" || !parsed.profile) {
          throw new Error("Invalid portfolio backup format.");
        }
        data = {
          ...clone(window.DEFAULT_PORTFOLIO_DATA || {}),
          ...parsed,
          profile: { ...(window.DEFAULT_PORTFOLIO_DATA?.profile || {}), ...(parsed.profile || {}) }
        };
        saveData("Portfolio backup imported!");
        renderAll();
        renderStudioForm();
      } catch (err) {
        showToast("Import failed: " + (err.message || "invalid JSON file."));
      }
    };
    reader.readAsText(file);
  }

  // =========================================================
  // THEME, VISITOR MODE, SCROLL & INIT
  // =========================================================

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem(THEME_KEY, theme);
    const isDark = theme === "dark";
    $("#themeIconSun").hidden = isDark;
    $("#themeIconMoon").hidden = !isDark;
  }

  function setVisitorMode(enabled) {
    document.body.classList.toggle("visitor-mode", enabled);
    localStorage.setItem(VISITOR_KEY, enabled ? "1" : "0");
    $("#visitorToggle").classList.toggle("active", enabled);
    $("#exitVisitorFab").hidden = !enabled;
    $("#visitorToggle").title = enabled
      ? "Exit Visitor View (show Add & Edit tools)"
      : "Enter Visitor View (hide Add & Edit tools)";
    showToast(enabled ? "Visitor View ON — editing tools hidden" : "Editing tools visible");
  }

  let revealObserver;
  function observeReveals() {
    const els = $$(".reveal:not(.in-view)");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in-view"));
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08 }
      );
    }
    els.forEach((el) => revealObserver.observe(el));
  }

  function setupScrollEffects() {
    const progress = $("#scrollProgress");
    const header = $("#siteHeader");
    const navAnchors = $$(".nav-links a[href^='#']");

    window.addEventListener(
      "scroll",
      () => {
        const scrollTop = window.scrollY;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = max > 0 ? `${Math.min(100, (scrollTop / max) * 100)}%` : "0%";
        header.classList.toggle("scrolled", scrollTop > 16);

        let current = "";
        navAnchors.forEach((a) => {
          const target = $(a.getAttribute("href"));
          if (target && target.offsetTop - 130 <= scrollTop) {
            current = a.getAttribute("href");
          }
        });
        navAnchors.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === current));
      },
      { passive: true }
    );
  }

  function setupContactForm() {
    const form = $("#contactForm");
    const fb = $("#contactFeedback");

    const buildBody = () => {
      const name = ($("#cName").value || "").trim();
      const email = ($("#cEmail").value || "").trim();
      const subject = ($("#cSubject").value || "").trim() || "Portfolio Inquiry";
      const message = ($("#cMessage").value || "").trim();
      return { name, email, subject, message };
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      hideFeedback(fb);
      const { name, email, subject, message } = buildBody();
      if (!name || !email || !message) {
        return showFeedback(fb, "Please enter your name, email, and message.");
      }
      const to = data.profile.email || "sulendrakumar488@gmail.com";
      const body = `Hi ${data.profile.name},\n\n${message}\n\nFrom: ${name}\nEmail: ${email}`;
      window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      showFeedback(fb, "Opening your email app with the pre-filled message.", "success");
    });

    $("#copyMessageBtn").addEventListener("click", () => {
      const { name, email, subject, message } = buildBody();
      if (!message) return showFeedback(fb, "Type a message first to copy it.");
      copyText(`To: ${data.profile.email}\nSubject: ${subject}\nFrom: ${name} <${email}>\n\n${message}`, "Message copied to clipboard");
    });
  }

  function init() {
    // Theme
    const savedTheme = localStorage.getItem(THEME_KEY) || "light";
    applyTheme(savedTheme);
    $("#themeToggle").addEventListener("click", () => {
      applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });

    // Visitor mode
    if (localStorage.getItem(VISITOR_KEY) === "1") {
      document.body.classList.add("visitor-mode");
      $("#visitorToggle").classList.add("active");
      $("#exitVisitorFab").hidden = false;
    }
    $("#visitorToggle").addEventListener("click", () => {
      setVisitorMode(!document.body.classList.contains("visitor-mode"));
    });
    $("#exitVisitorFab").addEventListener("click", () => setVisitorMode(false));

    // Mobile menu
    const menuBtn = $("#mobileMenuBtn");
    const navLinks = $("#navLinks");
    menuBtn.addEventListener("click", () => {
      const open = navLinks.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    $$("a", navLinks).forEach((a) => {
      a.addEventListener("click", () => {
        navLinks.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });

    // Studio form bindings
    $("#studioForm").addEventListener("submit", handleStudioSubmit);
    $("#cancelEditBtn").addEventListener("click", () => {
      editingTarget = null;
      pendingImageDataUrl = "";
      renderStudioForm();
    });
    $("#resetFormBtn").addEventListener("click", () => {
      pendingImageDataUrl = "";
      setTimeout(() => renderStudioForm(), 0);
    });

    // Manager filters
    $("#managerSearch").addEventListener("input", renderManager);
    $("#managerFilter").addEventListener("change", renderManager);

    // Backup buttons
    $("#exportJsonBtn").addEventListener("click", exportJson);
    $("#exportDataJsBtn").addEventListener("click", exportDataJs);
    $("#importJsonInput").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) importJson(f);
      e.target.value = "";
    });
    $("#resetDataBtn").addEventListener("click", () => {
      openConfirm(
        "Reset to CV Defaults?",
        "This clears your browser-saved additions and restores the original CV portfolio. Export a JSON backup first if you want to keep your changes.",
        () => {
          localStorage.removeItem(STORAGE_KEY);
          data = loadData();
          editingTarget = null;
          pendingImageDataUrl = "";
          saveData("Restored CV defaults");
          renderAll();
          renderStudioForm();
        },
        "Reset Portfolio"
      );
    });

    // Modal handlers
    $("#confirmCancelBtn").addEventListener("click", closeConfirm);
    $("#confirmOkBtn").addEventListener("click", () => {
      const fn = confirmCallback;
      closeConfirm();
      if (fn) fn();
    });
    $("#confirmModal").addEventListener("click", (e) => {
      if (e.target.id === "confirmModal") closeConfirm();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("#confirmModal").hidden) closeConfirm();
    });

    bindQuickAddButtons(document);
    setupScrollEffects();
    setupContactForm();

    // First render
    renderAll();
    renderStudioForm();
  }

  init();
})();
