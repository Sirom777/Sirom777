(() => {
  const STORAGE_KEY = "golingua.state.v1";

  const defaultState = {
    activeLang: "en",
    conversations: [],
    vocabulary: [],
    patterns: [],
    impulses: []
  };

  let state = load();

  // ---------- persistence ----------
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      return { ...structuredClone(defaultState), ...JSON.parse(raw) };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  // ---------- tabs ----------
  document.querySelectorAll(".tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("view-" + btn.dataset.view).classList.add("active");
      renderAll();
    });
  });

  // ---------- language switcher ----------
  const langSelect = document.getElementById("activeLang");
  langSelect.value = state.activeLang;
  langSelect.addEventListener("change", () => {
    state.activeLang = langSelect.value;
    save();
    renderAll();
  });

  // ---------- analysis logic ----------
  function analyzeConversation(topic, text) {
    const lowered = text.toLowerCase();
    const targetLang = state.activeLang;
    const lexicon = SEED_VOCAB[targetLang] || {};

    // detect vocab from seed lexicon
    const vocabHits = [];
    Object.keys(lexicon).forEach((key) => {
      const regex = new RegExp("\\b" + key + "\\w*\\b", "i");
      if (regex.test(lowered)) vocabHits.push(key);
    });

    // derive topic classification
    const topicsScore = {};
    Object.entries(TOPIC_KEYWORDS).forEach(([name, keys]) => {
      topicsScore[name] = keys.filter((k) => lowered.includes(k)).length;
    });
    const topicMatches = Object.entries(topicsScore)
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([k]) => k);
    const inferredTopic = topicMatches[0] || (topic || "Allgemein");

    // pattern detection
    const patternHits = PATTERN_DETECTORS.filter((p) => p.test(text)).map((p) => ({
      id: p.id,
      label: p.label,
      severity: p.severity
    }));

    return { vocabHits, inferredTopic, topicMatches, patternHits };
  }

  // ---------- conversation handling ----------
  document.getElementById("btn-analyze").addEventListener("click", () => {
    const topic = document.getElementById("conv-topic").value.trim();
    const partner = document.getElementById("conv-partner").value.trim();
    const duration = parseInt(document.getElementById("conv-duration").value, 10) || 0;
    const text = document.getElementById("conv-text").value.trim();
    const consentDoc = document.getElementById("consent-doc").checked;
    const consentAnalysis = document.getElementById("consent-analysis").checked;
    const consentPartner = document.getElementById("consent-partner").checked;
    const feedback = document.getElementById("conv-feedback");

    if (!consentDoc || !consentAnalysis || !consentPartner) {
      feedback.textContent = "Dokumentation nur mit vollständiger Zustimmung möglich.";
      feedback.classList.add("error");
      return;
    }
    if (!text) {
      feedback.textContent = "Bitte füge zumindest eine Gesprächsnotiz hinzu.";
      feedback.classList.add("error");
      return;
    }
    feedback.classList.remove("error");

    const { vocabHits, inferredTopic, patternHits } = analyzeConversation(topic, text);
    const id = "c" + Date.now();
    const createdAt = new Date().toISOString();
    const lang = state.activeLang;

    const entry = {
      id,
      createdAt,
      lang,
      topic: topic || inferredTopic,
      inferredTopic,
      partner,
      duration,
      text,
      vocabHits,
      patternIds: patternHits.map((p) => p.id)
    };
    state.conversations.unshift(entry);

    // merge vocabulary
    const lexicon = SEED_VOCAB[lang] || {};
    vocabHits.forEach((key) => {
      const existing = state.vocabulary.find((v) => v.key === key && v.lang === lang);
      if (existing) {
        existing.occurrences += 1;
        existing.lastSeen = createdAt;
        if (!existing.topics.includes(inferredTopic)) existing.topics.push(inferredTopic);
      } else {
        state.vocabulary.push({
          key,
          lang,
          term: key.charAt(0).toUpperCase() + key.slice(1),
          translation: lexicon[key]?.translation || key,
          example: lexicon[key]?.example || "",
          topics: [inferredTopic],
          confidence: 1,
          occurrences: 1,
          firstSeen: createdAt,
          lastSeen: createdAt
        });
      }
    });

    // merge patterns
    patternHits.forEach((p) => {
      const existing = state.patterns.find((x) => x.id === p.id && x.lang === lang);
      if (existing) {
        existing.count += 1;
        existing.lastSeen = createdAt;
      } else {
        state.patterns.push({
          ...p,
          lang,
          count: 1,
          firstSeen: createdAt,
          lastSeen: createdAt
        });
      }
    });

    // derive adaptive impulses (unique per pattern+lang)
    patternHits.forEach((p) => {
      const tpl = TRAINING_TEMPLATES[p.id];
      if (!tpl || !tpl[lang]) return;
      const already = state.impulses.find((i) => i.patternId === p.id && i.lang === lang && !i.resolved);
      if (already) return;
      state.impulses.push({
        id: "i" + Date.now() + "-" + p.id,
        patternId: p.id,
        lang,
        createdAt,
        resolved: false
      });
    });

    save();
    document.getElementById("conv-text").value = "";
    document.getElementById("consent-doc").checked = false;
    document.getElementById("consent-analysis").checked = false;
    document.getElementById("consent-partner").checked = false;

    const hits = patternHits.length;
    feedback.textContent =
      "Gespräch dokumentiert. " +
      vocabHits.length + " Wortschatzeinträge, " +
      hits + " Muster erkannt.";
    renderAll();
  });

  document.getElementById("btn-clear").addEventListener("click", () => {
    ["conv-topic", "conv-partner", "conv-text"].forEach((id) => (document.getElementById(id).value = ""));
    document.getElementById("conv-duration").value = 10;
    document.getElementById("consent-doc").checked = false;
    document.getElementById("consent-analysis").checked = false;
    document.getElementById("consent-partner").checked = false;
    document.getElementById("conv-feedback").textContent = "";
  });

  // ---------- rendering ----------
  function renderDashboard() {
    const lang = state.activeLang;
    const convs = state.conversations.filter((c) => c.lang === lang);
    const vocab = state.vocabulary.filter((v) => v.lang === lang);
    const patterns = state.patterns.filter((p) => p.lang === lang);
    const impulses = state.impulses.filter((i) => i.lang === lang);

    document.getElementById("kpi-conversations").textContent = convs.length;
    document.getElementById("kpi-vocab").textContent = vocab.length;
    document.getElementById("kpi-patterns").textContent = patterns.length;
    document.getElementById("kpi-impulses").textContent = impulses.length;

    // topic chart (for current lang)
    const topicCounts = {};
    convs.forEach((c) => {
      const t = c.inferredTopic || c.topic || "Allgemein";
      topicCounts[t] = (topicCounts[t] || 0) + 1;
    });
    const topicEl = document.getElementById("topic-chart");
    const maxTopic = Math.max(1, ...Object.values(topicCounts));
    topicEl.innerHTML = Object.keys(topicCounts).length
      ? Object.entries(topicCounts)
          .sort((a, b) => b[1] - a[1])
          .map(([name, count]) => `
            <div class="bar-row">
              <span class="name">${escapeHtml(name)}</span>
              <span class="track"><span class="fill" style="width:${(count / maxTopic) * 100}%"></span></span>
              <span class="count">${count}</span>
            </div>
          `).join("")
      : '<p class="muted">Noch keine Gespräche dokumentiert.</p>';

    // progress per language (relative to a soft goal of 50 vocab items)
    const progressEl = document.getElementById("progress-chart");
    progressEl.innerHTML = Object.keys(LANG_NAMES)
      .map((code) => {
        const count = state.vocabulary.filter((v) => v.lang === code).length;
        const pct = Math.min(100, Math.round((count / 50) * 100));
        return `
          <div class="progress-row">
            <span class="lang-name">${LANG_NAMES[code]}</span>
            <span class="track"><span class="fill" style="width:${pct}%"></span></span>
            <span class="pct">${pct}%</span>
          </div>
        `;
      })
      .join("");

    // recent patterns
    const patternEl = document.getElementById("recent-patterns");
    const recent = [...patterns].sort((a, b) => (b.lastSeen || "").localeCompare(a.lastSeen || "")).slice(0, 6);
    patternEl.innerHTML = recent.length
      ? recent.map((p) => `
          <li>
            <span>${escapeHtml(p.label)} <span class="muted">· ${p.count}× beobachtet</span></span>
            <span class="tag ${p.severity === "strong" ? "strong" : ""}">${p.severity === "strong" ? "wiederkehrend" : "situativ"}</span>
          </li>
        `).join("")
      : '<li class="muted" style="background:none;border:none;">Es wurden bislang keine Muster erkannt.</li>';
  }

  function renderConversationList() {
    const list = document.getElementById("conv-list");
    const lang = state.activeLang;
    const convs = state.conversations.filter((c) => c.lang === lang).slice(0, 10);
    list.innerHTML = convs.length
      ? convs.map((c) => `
          <li>
            <div class="row">
              <strong>${escapeHtml(c.topic || c.inferredTopic)}</strong>
              <span class="meta">${formatDate(c.createdAt)} · ${c.duration || 0} Min.${c.partner ? " · " + escapeHtml(c.partner) : ""}</span>
            </div>
            <div class="snippet">${escapeHtml(truncate(c.text, 180))}</div>
            <div class="row" style="margin-top:6px;">
              <span class="meta">${c.vocabHits.length} Vokabeln · ${c.patternIds.length} Muster</span>
              <button class="btn-del" data-id="${c.id}">Eintrag widerrufen</button>
            </div>
          </li>
        `).join("")
      : '<li class="muted" style="background:none;border:none;">Noch keine Einträge.</li>';

    list.querySelectorAll(".btn-del").forEach((btn) =>
      btn.addEventListener("click", () => deleteConversation(btn.dataset.id))
    );
  }

  function deleteConversation(id) {
    state.conversations = state.conversations.filter((c) => c.id !== id);
    save();
    renderAll();
  }

  function renderArchive() {
    const lang = state.activeLang;
    const search = document.getElementById("archive-search").value.toLowerCase();
    const topicFilter = document.getElementById("archive-topic").value;

    // populate topic filter options
    const allTopics = Array.from(
      new Set(
        state.vocabulary
          .filter((v) => v.lang === lang)
          .flatMap((v) => v.topics)
      )
    );
    const topicSelect = document.getElementById("archive-topic");
    const current = topicSelect.value;
    topicSelect.innerHTML =
      '<option value="">Alle Themen</option>' +
      allTopics.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("");
    if (allTopics.includes(current)) topicSelect.value = current;

    const vocab = state.vocabulary.filter((v) => {
      if (v.lang !== lang) return false;
      if (topicFilter && !v.topics.includes(topicFilter)) return false;
      if (search) {
        const hay = (v.term + " " + v.translation + " " + v.example).toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    // group by topic
    const groups = {};
    vocab.forEach((v) => {
      v.topics.forEach((t) => {
        if (!groups[t]) groups[t] = [];
        if (!groups[t].find((x) => x.key === v.key)) groups[t].push(v);
      });
    });

    const container = document.getElementById("archive-groups");
    const topicNames = Object.keys(groups);
    container.innerHTML = topicNames.length
      ? topicNames
          .sort((a, b) => groups[b].length - groups[a].length)
          .map((t) => `
            <div class="archive-group">
              <h3>
                <span>${escapeHtml(t)}</span>
                <span class="count-badge">${groups[t].length} Einträge</span>
              </h3>
              <div class="vocab-grid">
                ${groups[t]
                  .sort((a, b) => b.occurrences - a.occurrences)
                  .map((v) => renderVocabCard(v))
                  .join("")}
              </div>
            </div>
          `).join("")
      : '<p class="muted">Das Archiv ist noch leer. Dokumentiere ein Gespräch, um hier Einträge zu sehen.</p>';
  }

  function renderVocabCard(v) {
    const dots = Array.from({ length: 5 })
      .map((_, i) => `<span class="dot ${i < Math.min(5, v.occurrences) ? "on" : ""}"></span>`)
      .join("");
    return `
      <div class="vocab-card">
        <div class="term">${escapeHtml(v.translation)}</div>
        <div class="trans">DE: ${escapeHtml(v.term)}</div>
        ${v.example ? `<div class="ex">„${escapeHtml(v.example)}“</div>` : ""}
        <div class="footer">
          <span>${v.occurrences}× real verwendet</span>
          <span class="confidence" title="Wiederkehr">${dots}</span>
        </div>
      </div>
    `;
  }

  document.getElementById("archive-search").addEventListener("input", renderArchive);
  document.getElementById("archive-topic").addEventListener("change", renderArchive);

  // ---------- training ----------
  let currentImpulse = null;

  function pickImpulse() {
    const lang = state.activeLang;
    const open = state.impulses.filter((i) => i.lang === lang && !i.resolved);
    if (!open.length) return null;
    return open[Math.floor(Math.random() * open.length)];
  }

  function renderTraining() {
    const empty = document.getElementById("training-empty");
    const active = document.getElementById("training-active");
    currentImpulse = pickImpulse();
    if (!currentImpulse) {
      empty.classList.remove("hidden");
      active.classList.add("hidden");
      return;
    }
    empty.classList.add("hidden");
    active.classList.remove("hidden");

    const tpl = TRAINING_TEMPLATES[currentImpulse.patternId];
    const data = tpl[currentImpulse.lang];
    document.getElementById("training-chip").textContent =
      LANG_NAMES[currentImpulse.lang] + " · aus realem Gespräch abgeleitet";
    document.getElementById("training-context").textContent = tpl.context;
    document.getElementById("training-prompt").textContent = data.prompt;

    const optionsEl = document.getElementById("training-options");
    optionsEl.innerHTML = data.options
      .map((opt) => `<button class="option" data-value="${escapeHtml(opt)}">${escapeHtml(opt)}</button>`)
      .join("");
    optionsEl.querySelectorAll(".option").forEach((btn) => {
      btn.addEventListener("click", () => {
        const fb = document.getElementById("training-feedback");
        const chosen = btn.dataset.value;
        optionsEl.querySelectorAll(".option").forEach((b) => {
          b.disabled = true;
          if (b.dataset.value === data.answer) b.classList.add("correct");
          if (b === btn && chosen !== data.answer) b.classList.add("wrong");
        });
        if (chosen === data.answer) {
          fb.textContent = "Korrekt. Impuls als bearbeitet markiert.";
          fb.classList.remove("error");
          const imp = state.impulses.find((i) => i.id === currentImpulse.id);
          if (imp) imp.resolved = true;
          save();
          renderDashboard();
        } else {
          fb.textContent = "Nicht ganz. Die korrekte Lösung ist hervorgehoben.";
          fb.classList.add("error");
        }
      });
    });
    document.getElementById("training-feedback").textContent = "";
  }

  document.getElementById("btn-next").addEventListener("click", renderTraining);
  document.getElementById("btn-skip").addEventListener("click", renderTraining);

  // ---------- consent / data ----------
  document.getElementById("btn-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "golingua-export.json";
    a.click();
    URL.revokeObjectURL(url);
    document.getElementById("consent-feedback").textContent = "Export erstellt.";
  });

  document.getElementById("btn-wipe").addEventListener("click", () => {
    if (!confirm("Möchtest du wirklich alle lokalen Daten löschen? Dies widerruft alle dokumentierten Inhalte.")) return;
    state = structuredClone(defaultState);
    save();
    document.getElementById("consent-feedback").textContent = "Alle Daten wurden widerrufen und gelöscht.";
    renderAll();
  });

  // ---------- utils ----------
  function escapeHtml(s) {
    return String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
  function truncate(s, n) { return s.length > n ? s.slice(0, n - 1) + "…" : s; }
  function formatDate(iso) {
    const d = new Date(iso);
    return d.toLocaleDateString("de-AT", { day: "2-digit", month: "short", year: "numeric" }) +
      " " + d.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" });
  }

  function renderAll() {
    renderDashboard();
    renderConversationList();
    renderArchive();
    renderTraining();
  }

  renderAll();
})();
