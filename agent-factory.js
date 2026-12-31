/* ORBITQ Agent Factory — Interactive Photoreal 2.5D Lab Controller
   - Static, crisp agent badges positioned directly on top of the Lab monitor screens.
   - Zero auto-scrolling.
   - Top holographic curtain starts CLOSED; opens on hover/click, closes on Reset/Esc/empty click.
   - Filtered views show ONLY matching agents clearly lit (no ghosted transparent cards). */
(() => {
  const AGENTS = window.ORBITQ_AGENTS || [];
  if (!AGENTS.length) return;

  const stage = document.getElementById('lab-stage');
  const hotspotsWrap = document.getElementById('lab-hotspots');
  const mobileWrap = document.getElementById('lab-mobile-stations');
  const listViewEl = document.getElementById('lab-list-view');
  const listToggleBtn = document.getElementById('lab-view-toggle');
  const resetBtn = document.getElementById('lab-reset-view');

  const liPrev = document.getElementById('li-prev');
  const liNext = document.getElementById('li-next');

  const curtain = document.getElementById('lab-spotlight');
  const lsIcon = document.getElementById('ls-icon');
  const lsName = document.getElementById('ls-name');
  const lsGroup = document.getElementById('ls-group');
  const lsActivity = document.getElementById('ls-activity');
  const lsDetails = document.getElementById('ls-details');
  const lsTags = document.getElementById('ls-tags');
  const lsVisit = document.getElementById('ls-visit');

  // Screen positions (%) mapped directly onto the glowing blank monitors in assets/agent-factory-lab-bg.jpg
  const AUDIT_SLOTS = [
    // 8 physical cyan bay monitors (nested directly onto each glowing screen)
    { left: 8.3,  top: 67.6, far: false, mounted: false }, // 0 ValuePilot
    { left: 16.9, top: 66.2, far: false, mounted: false }, // 1 VEYRAxis
    { left: 22.8, top: 65.4, far: true,  mounted: false }, // 2 Taskflow One
    { left: 28.9, top: 65.0, far: true,  mounted: false }, // 3 AutoEvalAI
    { left: 34.4, top: 64.4, far: true,  mounted: false }, // 4 SandboxGuard AI
    { left: 40.3, top: 64.0, far: true,  mounted: false }, // 5 TeamNexus AI
    { left: 46.2, top: 63.9, far: true,  mounted: false }, // 6 Incidenta AI
    { left: 52.0, top: 63.8, far: true,  mounted: false }, // 7 TwinForge AI
    // Glass-wall mounted holographic displays (framed with subtle mount bezel)
    { left: 57.6, top: 58.6, far: true,  mounted: true  }, // 8 Mnemora AI
    { left: 10.5, top: 50.8, far: true,  mounted: true  }, // 9 AxiomGuard AI
    { left: 22.8, top: 50.8, far: true,  mounted: true  }, // 10 Localex AI
    { left: 35.1, top: 50.8, far: true,  mounted: true  }, // 11 Vytrax AI
    { left: 47.4, top: 50.8, far: true,  mounted: true  }, // 12 Nexora AI
    { left: 18.8, top: 41.2, far: true,  mounted: true  }, // 13 CodeTraceIQ
    { left: 39.2, top: 41.2, far: true,  mounted: true  }  // 14 Nexus Exit AI
  ];

  // 4 Violet Evaluator Pod front displays (nested inside each glowing violet screen)
  const EVAL_SLOTS = [
    { left: 64.4, top: 61.8, far: true,  mounted: false }, // AI Interviewer
    { left: 69.0, top: 63.0, far: true,  mounted: false }, // PyAIEvalX
    { left: 74.6, top: 64.8, far: false, mounted: false }, // AgentForge
    { left: 83.2, top: 66.8, far: false, mounted: false }  // ProfileX AI
  ];

  function syncDynamicCounts() {
    const total = AGENTS.length;
    const auditTotal = AGENTS.filter(a => a.group === 'audit').length;
    const evalTotal = AGENTS.filter(a => a.group === 'evaluation').length;
    const allBtn = document.querySelector('.lab-filters .filter[data-filter="all"] b');
    const audBtn = document.querySelector('.lab-filters .filter[data-filter="audit"] b');
    const evlBtn = document.querySelector('.lab-filters .filter[data-filter="evaluation"] b');
    if (allBtn) allBtn.textContent = String(total);
    if (audBtn) audBtn.textContent = String(auditTotal);
    if (evlBtn) evlBtn.textContent = String(evalTotal);
    const statusLine = document.querySelector('.lab-status-line');
    if (statusLine) {
      statusLine.innerHTML = `<span class="lab-wing-dot cyan"></span> Auditing (${auditTotal}) <span class="lab-sep">·</span> <span class="lab-wing-dot violet"></span> Evaluators (${evalTotal}) <span class="lab-sep">·</span> <span id="lab-visible-count">${total} visible</span>`;
    }
  }
  syncDynamicCounts();

  const activityStep = AGENTS.map(() => 0);
  const activityEls = {};
  const mobileButtons = [];
  const hotspotButtons = [];

  const params = new URLSearchParams(window.location.search);
  const urlFilter = params.get('filter');
  let activeFilter = urlFilter && ['all', 'audit', 'evaluation'].includes(urlFilter) ? urlFilter : 'all';

  let selectedIndex = -1; // Curtain starts CLOSED until hover/click
  let hoveredIndex = -1;
  let zoomed = false;

  function matchesFilter(a) {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'audit' || activeFilter === 'evaluation') return a.group === activeFilter;
    if (activeFilter.startsWith('domain:')) return a.domains.includes(activeFilter.slice(7));
    return a.group === activeFilter || a.domains.includes(activeFilter);
  }

  function getVisibleIndices() {
    const out = [];
    AGENTS.forEach((a, i) => { if (matchesFilter(a)) out.push(i); });
    return out;
  }

  function openCurtain(idx) {
    const a = AGENTS[idx];
    if (!a || !curtain) return;
    const isEval = a.group === 'evaluation';
    const list = a.activity || ['Running…'];
    const wasClosed = curtain.classList.contains('is-closed');
    curtain.classList.remove('is-closed');
    curtain.setAttribute('aria-hidden', 'false');
    curtain.classList.toggle('is-eval', isEval);
    if (!wasClosed) {
      curtain.classList.remove('is-switching');
      void curtain.offsetWidth;
      curtain.classList.add('is-switching');
    }
    if (lsIcon) {
      lsIcon.textContent = a.icon;
      lsIcon.style.color = a.color;
      lsIcon.style.background = `${a.color}22`;
      lsIcon.style.borderColor = `${a.color}66`;
    }
    if (lsName) lsName.textContent = a.name;
    if (lsGroup) lsGroup.textContent = isEval ? 'Agentic AI Evaluator' : 'Auditing & Autonomous';
    if (lsActivity) lsActivity.textContent = list[activityStep[idx] % list.length];
    if (lsDetails) lsDetails.textContent = a.details || a.desc;
    if (lsTags) lsTags.innerHTML = a.tags.map(t => `<span>${t}</span>`).join('');
    if (lsVisit) lsVisit.href = a.url;
  }

  function closeCurtain() {
    if (!curtain) return;
    curtain.classList.add('is-closed');
    curtain.setAttribute('aria-hidden', 'true');
  }

  function syncSelectionHighlights() {
    hotspotButtons.forEach((btn, i) => {
      if (btn) btn.classList.toggle('is-selected', i === selectedIndex);
    });
    mobileButtons.forEach((btn, i) => {
      if (btn) btn.classList.toggle('is-selected', i === selectedIndex);
    });
  }

  function focusStation(idx, shouldZoom = true) {
    selectedIndex = idx;
    openCurtain(idx);
    syncSelectionHighlights();
    const btn = hotspotButtons[idx];
    if (!btn || !stage || window.innerWidth <= 900) return;
    if (!shouldZoom) { resetStageZoom(); return; }
    zoomed = true;
    const left = Number(btn.dataset.left);
    const top = Number(btn.dataset.top);
    const px = Math.max(-110, Math.min(110, (50 - left) * 0.48 * 4.2));
    const py = Math.max(-58, Math.min(58, (50 - top) * 0.36 * 3.8));
    stage.style.setProperty('--zoom', '1.22');
    stage.style.setProperty('--pan-x', `${px.toFixed(1)}px`);
    stage.style.setProperty('--pan-y', `${py.toFixed(1)}px`);
  }

  function resetStageZoom() {
    zoomed = false;
    if (!stage) return;
    stage.style.setProperty('--zoom', '1');
    stage.style.setProperty('--pan-x', '0px');
    stage.style.setProperty('--pan-y', '0px');
  }

  function clearSelection() {
    selectedIndex = -1;
    hoveredIndex = -1;
    closeCurtain();
    syncSelectionHighlights();
    resetStageZoom();
  }

  // Build static interactive monitor badges directly over the Lab screens
  let auditPtr = 0;
  let evalPtr = 0;
  AGENTS.forEach((a, idx) => {
    const isEval = a.group === 'evaluation';
    let pos;
    if (isEval) {
      pos = EVAL_SLOTS[evalPtr] || { left: 64 + (evalPtr % 4) * 7, top: 48 - Math.floor(evalPtr / 4) * 9, far: true };
      evalPtr++;
    } else {
      pos = AUDIT_SLOTS[auditPtr] || { left: 12 + (auditPtr % 5) * 11, top: 42 - Math.floor((auditPtr - AUDIT_SLOTS.length) / 5) * 9, far: true };
      auditPtr++;
    }

    if (hotspotsWrap) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.idx = String(idx);
      btn.dataset.left = String(pos.left);
      btn.dataset.top = String(pos.top);
      btn.className = `lab-station${isEval ? ' is-eval' : ''}${pos.far ? ' is-far' : ''}${pos.mounted ? ' is-mounted' : ''}`;
      btn.style.left = `${pos.left}%`;
      btn.style.top = `${pos.top}%`;
      btn.setAttribute('aria-label', `${a.name} — ${isEval ? 'Agentic AI Evaluator' : 'Auditing & Autonomous'}`);
      const task = (a.activity && a.activity[0]) || 'Running…';
      btn.innerHTML = `<span class="lab-station-top"><i class="lab-station-dot"></i><span class="lab-station-name">${a.name}</span></span><span class="lab-station-task">${task}</span><span class="lab-station-bar"><i style="animation-delay:-${(idx * 0.37).toFixed(2)}s"></i></span>`;

      btn.addEventListener('pointerenter', () => {
        hoveredIndex = idx;
        openCurtain(idx);
      });
      btn.addEventListener('pointerleave', () => {
        hoveredIndex = -1;
        if (selectedIndex !== -1) openCurtain(selectedIndex);
        else closeCurtain();
      });
      btn.addEventListener('click', e => {
        e.stopPropagation();
        focusStation(idx, true);
      });

      hotspotsWrap.appendChild(btn);
      hotspotButtons[idx] = btn;
      activityEls[idx] = btn.querySelector('.lab-station-task');
    }

    if (mobileWrap) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `lab-m-chip${isEval ? ' is-eval' : ''}`;
      chip.textContent = a.name;
      chip.addEventListener('click', e => {
        e.stopPropagation();
        focusStation(idx, false);
      });
      mobileWrap.appendChild(chip);
      mobileButtons[idx] = chip;
    }
  });

  function cardHTML(a) {
    const task = (a.activity && a.activity[0]) || 'Active';
    return `<article class="agent-card" style="--icon:${a.color};--icon-bg:${a.color}18;--glow:${a.color}"><div class="card-top"><div class="agent-icon">${a.icon}</div><h3>${a.name}</h3></div><p>${a.desc}</p><div class="lab-card-live"><i></i><span>${task}</span></div><div class="tags">${a.tags.map(t => `<span>${t}</span>`).join('')}</div><a class="visit" href="${a.url}" target="_blank" rel="noopener noreferrer">Visit Agent ↗</a></article>`;
  }

  function applyFilter() {
    let count = 0;
    AGENTS.forEach((a, i) => {
      const ok = matchesFilter(a);
      if (ok) count++;
      if (hotspotButtons[i]) hotspotButtons[i].classList.toggle('is-dimmed', !ok);
      if (mobileButtons[i]) mobileButtons[i].classList.toggle('is-dimmed', !ok);
    });
    const liveCountEl = document.getElementById('lab-visible-count');
    if (liveCountEl) liveCountEl.textContent = `${count} visible`;

    const vis = AGENTS.filter(matchesFilter);
    const auditVis = vis.filter(a => a.group === 'audit');
    const evalVis = vis.filter(a => a.group === 'evaluation');
    const auditGrid = document.getElementById('lab-audit-grid');
    const evalGrid = document.getElementById('lab-eval-grid');
    const auditCount = document.getElementById('list-audit-count');
    const evalCount = document.getElementById('list-eval-count');
    const empty = document.getElementById('lab-empty-state');
    if (auditGrid) auditGrid.innerHTML = auditVis.map(cardHTML).join('');
    if (evalGrid) evalGrid.innerHTML = evalVis.map(cardHTML).join('');
    if (auditCount) auditCount.textContent = `(${auditVis.length})`;
    if (evalCount) evalCount.textContent = `(${evalVis.length})`;
    if (empty) empty.style.display = vis.length ? 'none' : 'block';

    document.querySelectorAll('.lab-filters .filter').forEach(b => {
      b.classList.toggle('active', b.dataset.filter === activeFilter);
    });

    if (selectedIndex !== -1 && !matchesFilter(AGENTS[selectedIndex])) {
      clearSelection();
    }
  }

  document.querySelectorAll('.lab-filters .filter').forEach(btn => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      applyFilter();
    });
  });

  if (listToggleBtn && listViewEl) {
    listToggleBtn.addEventListener('click', () => {
      const open = listViewEl.hasAttribute('hidden');
      if (open) {
        listViewEl.removeAttribute('hidden');
        listToggleBtn.setAttribute('aria-pressed', 'true');
        listToggleBtn.textContent = 'Lab view';
      } else {
        listViewEl.setAttribute('hidden', '');
        listToggleBtn.setAttribute('aria-pressed', 'false');
        listToggleBtn.textContent = 'List view';
      }
    });
  }

  const viewport = document.querySelector('.lab-viewport');
  if (viewport) viewport.addEventListener('click', () => clearSelection());
  if (resetBtn) resetBtn.addEventListener('click', clearSelection);

  if (liPrev) liPrev.addEventListener('click', e => {
    e.stopPropagation();
    const vis = getVisibleIndices();
    if (!vis.length) return;
    const pos = selectedIndex === -1 ? 0 : Math.max(0, vis.indexOf(selectedIndex));
    focusStation(vis[(pos - 1 + vis.length) % vis.length], zoomed);
  });
  if (liNext) liNext.addEventListener('click', e => {
    e.stopPropagation();
    const vis = getVisibleIndices();
    if (!vis.length) return;
    const pos = selectedIndex === -1 ? -1 : vis.indexOf(selectedIndex);
    focusStation(vis[(pos + 1) % vis.length], zoomed);
  });

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') clearSelection();
    if (e.key === 'ArrowRight' && liNext) liNext.click();
    if (e.key === 'ArrowLeft' && liPrev) liPrev.click();
  });

  // Subtle ambient parallax
  document.addEventListener('pointermove', e => {
    if (zoomed || window.innerWidth <= 900 || !stage) return;
    const dx = (e.clientX / window.innerWidth - 0.5) * -14;
    const dy = (e.clientY / window.innerHeight - 0.5) * -8;
    stage.style.setProperty('--pan-x', `${dx.toFixed(1)}px`);
    stage.style.setProperty('--pan-y', `${dy.toFixed(1)}px`);
  });

  // Staggered live activity rotation (~4.2s per station)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) {
    AGENTS.forEach((a, idx) => {
      const list = a.activity;
      if (!list || list.length < 2) return;
      setTimeout(() => {
        setInterval(() => {
          activityStep[idx] = (activityStep[idx] + 1) % list.length;
          const phrase = list[activityStep[idx]];
          if (activityEls[idx]) activityEls[idx].textContent = phrase;
          const activeSpotlightIdx = hoveredIndex !== -1 ? hoveredIndex : selectedIndex;
          if (idx === activeSpotlightIdx && lsActivity) lsActivity.textContent = phrase;
        }, 4200);
      }, idx * 420);
    });
  }

  applyFilter();
  closeCurtain(); // Always start clean with NO agent pre-selected
})();
