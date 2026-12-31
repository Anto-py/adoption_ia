// Orchestration de adoption_IA : machine d'étapes 0-6, clavier, compteur, panneaux, partage, embed

(() => {
  const MAX_STEP = 6;
  const ANIM_DURATION_MS = 1800;

  let step = 0;
  let isAnimating = false;
  let isPaused = false;
  let animProgress = 0;
  let lastFrameTime = 0;
  let rafId = null;
  let lastTriggerEl = null;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const els = {
    dataError: document.getElementById("data-error"),
    svg: document.getElementById("adoption-chart"),
    liveTech: document.querySelector("#live-counter .counter-tech"),
    liveValue: document.querySelector("#live-counter .counter-value"),
    stepIndicator: document.getElementById("step-indicator"),
    recapPanel: document.getElementById("recap-panel"),
    recapTbody: document.getElementById("recap-tbody"),
    btnPrev: document.getElementById("btn-prev"),
    btnPlayPause: document.getElementById("btn-play-pause"),
    btnNext: document.getElementById("btn-next"),
    btnReset: document.getElementById("btn-reset"),
    btnSources: document.getElementById("btn-sources"),
    btnShare: document.getElementById("btn-share"),
    sourcesModal: document.getElementById("sources-modal"),
    sourcesUnitNote: document.getElementById("sources-unit-note"),
    sourcesList: document.getElementById("sources-list"),
    shareModal: document.getElementById("share-modal"),
    btnCopyLink: document.getElementById("btn-copy-link"),
    btnCopyEmbed: document.getElementById("btn-copy-embed"),
    copyLinkFeedback: document.getElementById("copy-link-feedback"),
    copyEmbedFeedback: document.getElementById("copy-embed-feedback"),
    clipboardFallback: document.getElementById("clipboard-fallback"),
    clipboardFallbackInput: document.getElementById("clipboard-fallback-input")
  };

  function validateData(data) {
    if (!data || !Array.isArray(data.technologies) || data.technologies.length !== 5) {
      return false;
    }
    const ids = new Set();
    for (const tech of data.technologies) {
      if (!tech.id || !tech.name || !Array.isArray(tech.points) || tech.points.length < 2) {
        return false;
      }
      ids.add(tech.id);
      for (let i = 1; i < tech.points.length; i++) {
        if (tech.points[i].year_offset <= tech.points[i - 1].year_offset) {
          return false;
        }
      }
    }
    if (!Array.isArray(data.sources)) return false;
    for (const src of data.sources) {
      if (!ids.has(src.technology_id)) return false;
    }
    return true;
  }

  function applyEmbedMode() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("embed") === "1") {
      document.body.classList.add("embed");
    }
  }

  function populateSources() {
    els.sourcesUnitNote.textContent = ADOPTION_DATA.unit_note;
    els.sourcesList.innerHTML = "";
    const techMap = new Map(ADOPTION_DATA.technologies.map((t) => [t.id, t]));

    ADOPTION_DATA.sources.forEach((src) => {
      const tech = techMap.get(src.technology_id);
      const li = document.createElement("li");

      const title = document.createElement("p");
      title.className = "sources-tech-title";
      title.textContent = `${tech.name} (${tech.launch_year})`;
      li.appendChild(title);

      const metric = document.createElement("p");
      metric.className = "sources-metric";
      metric.textContent = src.metric_detail;
      li.appendChild(metric);

      const links = document.createElement("div");
      links.className = "sources-links";
      src.references.forEach((ref) => {
        const a = document.createElement("a");
        a.href = ref.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = ref.label;
        links.appendChild(a);
      });
      li.appendChild(links);
      els.sourcesList.appendChild(li);
    });
  }

  function populateRecap() {
    els.recapTbody.innerHTML = "";
    ADOPTION_DATA.technologies.forEach((tech) => {
      const tr = document.createElement("tr");
      if (tech.id === "genai") tr.className = "is-highlight";

      const tdName = document.createElement("td");
      const dot = document.createElement("span");
      dot.className = "recap-dot";
      dot.style.backgroundColor = tech.color;
      tdName.appendChild(dot);
      tdName.appendChild(document.createTextNode(tech.name));

      const tdLaunch = document.createElement("td");
      tdLaunch.textContent = String(tech.launch_year);

      const tdResult = document.createElement("td");
      tdResult.textContent = tech.reached_50
        ? `${tech.badge_label} (50 %)`
        : `${tech.badge_label} (UE 2026)`;

      tr.appendChild(tdName);
      tr.appendChild(tdLaunch);
      tr.appendChild(tdResult);
      els.recapTbody.appendChild(tr);
    });
  }

  function updateCounter(tech, progress) {
    if (!tech) {
      els.liveTech.textContent = "Prêt à comparer cinq technologies";
      els.liveValue.textContent = "";
      return;
    }
    const years = Math.round(tech.latest_years * progress);
    els.liveTech.textContent = `${tech.name} (${tech.launch_year})`;
    if (progress >= 1) {
      els.liveValue.textContent = tech.badge_label;
    } else {
      els.liveValue.textContent = `${years} ans…`;
    }
  }

  function updateControls() {
    els.stepIndicator.textContent = `Étape ${step} / ${MAX_STEP}`;
    els.btnPrev.disabled = step === 0;
    els.btnNext.disabled = step === MAX_STEP;

    if (step === 0) {
      els.btnPlayPause.textContent = "Démarrer";
      els.btnPlayPause.disabled = false;
    } else if (isAnimating && !isPaused) {
      els.btnPlayPause.textContent = "Pause";
      els.btnPlayPause.disabled = false;
    } else if (isAnimating && isPaused) {
      els.btnPlayPause.textContent = "Reprendre";
      els.btnPlayPause.disabled = false;
    } else if (step < MAX_STEP) {
      els.btnPlayPause.textContent = step === 5 ? "Voir le bilan" : "Suivant";
      els.btnPlayPause.disabled = false;
    } else {
      els.btnPlayPause.textContent = "Terminé";
      els.btnPlayPause.disabled = true;
    }
  }

  function stopAnimationLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function finishCurrentCurve() {
    if (step < 1 || step > 5) return;
    stopAnimationLoop();
    const idx = step - 1;
    const tech = ADOPTION_DATA.technologies[idx];
    isAnimating = false;
    isPaused = false;
    animProgress = 1;
    AdoptionChart.drawCurve(idx, 1, true);
    AdoptionChart.freezeBadge(idx);
    updateCounter(tech, 1);
    updateControls();
  }

  function runAnimationFrame(timestamp) {
    if (!isAnimating || isPaused) return;
    if (!lastFrameTime) lastFrameTime = timestamp;
    const delta = timestamp - lastFrameTime;
    lastFrameTime = timestamp;

    animProgress = Math.min(1, animProgress + delta / ANIM_DURATION_MS);
    const idx = step - 1;
    const tech = ADOPTION_DATA.technologies[idx];
    AdoptionChart.drawCurve(idx, animProgress, false);
    updateCounter(tech, animProgress);

    if (animProgress >= 1) {
      finishCurrentCurve();
    } else {
      rafId = requestAnimationFrame(runAnimationFrame);
    }
  }

  function startCurve(index) {
    stopAnimationLoop();
    const tech = ADOPTION_DATA.technologies[index];
    if (prefersReducedMotion) {
      isAnimating = false;
      isPaused = false;
      animProgress = 1;
      AdoptionChart.drawCurve(index, 1, true);
      AdoptionChart.freezeBadge(index);
      updateCounter(tech, 1);
      updateControls();
      return;
    }

    isAnimating = true;
    isPaused = false;
    animProgress = 0;
    lastFrameTime = 0;
    updateCounter(tech, 0);
    updateControls();
    rafId = requestAnimationFrame(runAnimationFrame);
  }

  function next() {
    if (isAnimating) {
      finishCurrentCurve();
      return;
    }
    if (step < 5) {
      step += 1;
      els.recapPanel.hidden = true;
      startCurve(step - 1);
    } else if (step === 5) {
      step = 6;
      els.recapPanel.hidden = false;
      els.liveTech.textContent = "Bilan comparatif en Europe";
      els.liveValue.textContent = "IA générative : 47,9 % en 4 ans";
      updateControls();
    }
  }

  function prev() {
    stopAnimationLoop();
    isAnimating = false;
    isPaused = false;
    if (step === 0) return;

    if (step === 6) {
      els.recapPanel.hidden = true;
      step = 5;
      AdoptionChart.setCompletedCount(5);
      updateCounter(ADOPTION_DATA.technologies[4], 1);
    } else {
      step -= 1;
      AdoptionChart.setCompletedCount(step);
      if (step === 0) {
        updateCounter(null, 0);
      } else {
        updateCounter(ADOPTION_DATA.technologies[step - 1], 1);
      }
    }
    updateControls();
  }

  function togglePause() {
    if (step === 0) {
      next();
      return;
    }
    if (isAnimating) {
      isPaused = !isPaused;
      if (!isPaused) {
        lastFrameTime = 0;
        rafId = requestAnimationFrame(runAnimationFrame);
      }
      updateControls();
      return;
    }
    if (step < MAX_STEP) {
      next();
    }
  }

  function reset() {
    stopAnimationLoop();
    isAnimating = false;
    isPaused = false;
    animProgress = 0;
    step = 0;
    els.recapPanel.hidden = true;
    AdoptionChart.reset();
    updateCounter(null, 0);
    updateControls();
  }

  function isAnyModalOpen() {
    return !els.sourcesModal.hidden || !els.shareModal.hidden;
  }

  function openModal(modalEl, triggerEl) {
    if (isAnimating && !isPaused) {
      isPaused = true;
      updateControls();
    }
    lastTriggerEl = triggerEl;
    modalEl.hidden = false;
    const closeBtn = modalEl.querySelector(".modal-close");
    if (closeBtn) closeBtn.focus();
  }

  function closePanels() {
    els.sourcesModal.hidden = true;
    els.shareModal.hidden = true;
    els.clipboardFallback.hidden = true;
    if (lastTriggerEl) {
      lastTriggerEl.focus();
      lastTriggerEl = null;
    }
  }

  async function copyText(text, feedbackEl) {
    els.copyLinkFeedback.textContent = "";
    els.copyEmbedFeedback.textContent = "";
    els.clipboardFallback.hidden = true;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        feedbackEl.textContent = "Copié dans le presse-papiers";
        setTimeout(() => {
          feedbackEl.textContent = "";
        }, 2200);
        return;
      }
      throw new Error("Clipboard API indisponible");
    } catch {
      els.clipboardFallback.hidden = false;
      els.clipboardFallbackInput.value = text;
      els.clipboardFallbackInput.focus();
      els.clipboardFallbackInput.select();
    }
  }

  function bindEvents() {
    els.btnNext.addEventListener("click", next);
    els.btnPrev.addEventListener("click", prev);
    els.btnPlayPause.addEventListener("click", togglePause);
    els.btnReset.addEventListener("click", reset);

    els.btnSources.addEventListener("click", () => openModal(els.sourcesModal, els.btnSources));
    els.btnShare.addEventListener("click", () => openModal(els.shareModal, els.btnShare));

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", closePanels);
    });

    [els.sourcesModal, els.shareModal].forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) closePanels();
      });
    });

    els.btnCopyLink.addEventListener("click", () => {
      const directUrl = window.location.href.split("?")[0];
      copyText(directUrl, els.copyLinkFeedback);
    });

    els.btnCopyEmbed.addEventListener("click", () => {
      const directUrl = window.location.href.split("?")[0];
      const iframeCode = `<iframe src="${directUrl}?embed=1" width="100%" height="560" style="border:0;" loading="lazy" title="Vitesse d'adoption des technologies en Europe"></iframe>`;
      copyText(iframeCode, els.copyEmbedFeedback);
    });

    document.addEventListener("keydown", (e) => {
      if (isAnyModalOpen()) {
        if (e.key === "Escape") {
          e.preventDefault();
          closePanels();
        }
        return;
      }

      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === "Enter") {
        // Évite de doubler l'action si le focus est déjà sur un bouton de contrôle
        if (e.key === "Enter" && document.activeElement && document.activeElement.tagName === "BUTTON") {
          return;
        }
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        prev();
      } else if (e.key === " ") {
        if (document.activeElement && document.activeElement.tagName === "BUTTON") {
          return;
        }
        e.preventDefault();
        togglePause();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        reset();
      }
    });
  }

  function boot() {
    applyEmbedMode();
    if (typeof ADOPTION_DATA === "undefined" || !validateData(ADOPTION_DATA)) {
      els.dataError.hidden = false;
      els.btnPlayPause.disabled = true;
      els.btnNext.disabled = true;
      els.btnPrev.disabled = true;
      return;
    }

    AdoptionChart.init(els.svg, ADOPTION_DATA);
    populateSources();
    populateRecap();
    updateCounter(null, 0);
    updateControls();
    bindEvents();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
