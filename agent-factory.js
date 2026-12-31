/* ORBITQ Agent Factory — Auto-Scaling Photoreal 2.5D Lab Controller
   Automatically pages/moves lab screens as the agent catalog grows (13, 17, 30+ agents).
   Works cleanly on http://localhost, Vercel, AND double-clicked file:// URLs. */
(() => {
  const AGENTS = window.ORBITQ_AGENTS || [];
  if (!AGENTS.length) return;

  const stage = document.getElementById('lab-stage');
  const hotspotsWrap = document.getElementById('lab-hotspots');
  const mobileWrap = document.getElementById('lab-mobile-stations');
  const visibleCountEl = document.getElementById('lab-visible-count');
  const listViewEl = document.getElementById('lab-list-view');
  const listToggleBtn = document.getElementById('lab-view-toggle');
  const resetBtn = document.getElementById('lab-reset-view');

  const sectorNav = document.getElementById('lab-sector-nav');
  const sectorLabel = document.getElementById('lab-sector-label');
  const sectorPrev = document.getElementById('lab-sector-prev');
  const sectorNext = document.getElementById('lab-sector-next');

  const liPrev = document.getElementById('li-prev');
  const liNext = document.getElementById('li-next');

  // Top Holographic Curtain elements (single unified detail screen)
  const curtain = document.getElementById('lab-spotlight');
  const lsIcon = document.getElementById('ls-icon');
  const lsName = document.getElementById('ls-name');
  const lsGroup = document.getElementById('ls-group');
  const lsActivity = document.getElementById('ls-activity');
  const lsDetails = document.getElementById('ls-details');
  const lsTags = document.getElementById('ls-tags');
  const lsVisit = document.getElementById('ls-visit');

  // Physical monitor slots on assets/agent-factory-lab-bg.jpg (9 cyan bays + 4 violet pods)
  const AUDIT_SLOTS = [
    { left: 8.6,  top: 63.0, far: false, sub: 'BAY 01' },
    { left: 16.9, top: 61.8, far: false, sub: 'BAY 02' },
    { left: 22.8, top: 60.8, far: true,  sub: 'BAY 03' },
    { left: 28.6, top: 61.6, far: true,  sub: 'BAY 04' },
    { left: 34.4, top: 60.6, far: true,  sub: 'BAY 05' },
    { left: 40.3, top: 60.2, far: true,  sub: 'BAY 06' },
    { left: 46.2, top: 59.8, far: true,  sub: 'BAY 07' },
    { left: 52.0, top: 59.6, far: true,  sub: 'BAY 08' },
    { left: 57.6, top: 60.0, far: true,  sub: 'BAY 09' }
  ];
  const EVAL_SLOTS = [
    { left: 64.2, top: 58.2, far: true,  sub: 'POD 01' },
    { left: 68.5, top: 59.6, far: true,  sub: 'POD 02' },
    { left: 73.8, top: 61.2, far: false, sub: 'POD 03' },
    { left: 83.2, top: 63.6, far: false, sub: 'POD 04' }
  ];

  // Auto-sync all counts from window.ORBITQ_AGENTS so adding agents never leaves stale numbers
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
  let activeFilter = 'all';
  let selectedIndex = 0;
  let hoveredIndex = -1;
  let zoomed = false;
  let auditSector = 0;
  let evalSector = 0;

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

  function getSectorStats() {
    const auditIdx = [];
    const evalIdx = [];
    AGENTS.forEach((a, i) => {
      if (a.group === 'audit') auditIdx.push(i);
      else evalIdx.push(i);
    });
    const auditPages = Math.max(1, Math.ceil(auditIdx.length / AUDIT_SLOTS.length));
    const evalPages = Math.max(1, Math.ceil(evalIdx.length / EVAL_SLOTS.length));
    const totalSectors = Math.max(auditPages, evalPages);
    return { auditIdx, evalIdx, auditPages, evalPages, totalSectors };
  }

  function renderSpotlight(idx) {
    const a = AGENTS[idx];
    if (!a || !curtain) return;
    const isEval = a.group === 'evaluation';
    const list = a.activity || ['Running…'];
    curtain.classList.toggle('is-eval', isEval);
    curtain.classList.remove('is-switching');
    void curtain.offsetWidth;
    curtain.classList.add('is-switching');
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

  function updateInspector(idx) {
    const a = AGENTS[idx];
    if (!a) return;
    selectedIndex = idx;
    if (hoveredIndex === -1) renderSpotlight(idx);
    document.querySelectorAll('.lab-station').forEach(btn => {
      btn.classList.toggle('is-selected', Number(btn.dataset.idx) === idx);
    });
    mobileButtons.forEach((btn, i) => btn.classList.toggle('is-selected', i === idx));
  }

  function renderFloorStations(animate = false) {
    if (!hotspotsWrap) return;
    const { auditIdx, evalIdx, auditPages, evalPages, totalSectors } = getSectorStats();
    auditSector = Math.min(auditSector, auditPages - 1);
    evalSector = Math.min(evalSector, evalPages - 1);
    const activeSector = Math.max(auditSector, evalSector);

    if (sectorNav) sectorNav.hidden = totalSectors <= 1;
    if (sectorLabel) sectorLabel.textContent = `Sector ${activeSector + 1} / ${totalSectors}`;

    hotspotsWrap.innerHTML = '';
    Object.keys(activityEls).forEach(k => delete activityEls[k]);

    const mountGroup = (indices, slots, page) => {
      const start = page * slots.length;
      const slice = indices.slice(start, start + slots.length);
      slice.forEach((agentIdx, slotIdx) => {
        const a = AGENTS[agentIdx];
        const pos = slots[slotIdx];
        const isEval = a.group === 'evaluation';
        const ok = matchesFilter(a);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.idx = String(agentIdx);
        btn.dataset.left = String(pos.left);
        btn.dataset.top = String(pos.top);
        btn.className = `lab-station${isEval ? ' is-eval' : ''}${pos.far ? ' is-far' : ''}${ok ? '' : ' is-dimmed'}${agentIdx === selectedIndex ? ' is-selected' : ''}`;
        btn.style.left = `${pos.left}%`;
        btn.style.top = `${pos.top}%`;
        btn.setAttribute('aria-label', `${a.name} — ${isEval ? 'Agentic AI Evaluator' : 'Auditing & Autonomous'}`);
        const task = (a.activity && a.activity[activityStep[agentIdx] % a.activity.length]) || 'Running…';
        btn.innerHTML = `<span class="lab-station-top"><i class="lab-station-dot"></i><span class="lab-station-name">${a.name}</span></span><span class="lab-station-task">${task}</span><span class="lab-station-bar"><i style="animation-delay:-${(agentIdx * 0.37).toFixed(2)}s"></i></span>`;
        btn.addEventListener('click', () => focusStation(agentIdx, true));
        btn.addEventListener('pointerenter', () => {
          hoveredIndex = agentIdx;
          renderSpotlight(agentIdx);
        });
        btn.addEventListener('pointerleave', () => {
          hoveredIndex = -1;
          renderSpotlight(selectedIndex);
        });
        hotspotsWrap.appendChild(btn);
        activityEls[agentIdx] = btn.querySelector('.lab-station-task');
      });
    };

    mountGroup(auditIdx, AUDIT_SLOTS, auditSector);
    mountGroup(evalIdx, EVAL_SLOTS, evalSector);

    if (animate) {
      hotspotsWrap.classList.remove('is-paging');
      void hotspotsWrap.offsetWidth;
      hotspotsWrap.classList.add('is-paging');
    }
  }

  function ensureAgentOnFloor(idx) {
    const a = AGENTS[idx];
    if (!a) return false;
    const { auditIdx, evalIdx } = getSectorStats();
    let changed = false;
    if (a.group === 'audit') {
      const pos = auditIdx.indexOf(idx);
      const targetPage = Math.floor(pos / AUDIT_SLOTS.length);
      if (pos !== -1 && targetPage !== auditSector) { auditSector = targetPage; changed = true; }
    } else {
      const pos = evalIdx.indexOf(idx);
      const targetPage = Math.floor(pos / EVAL_SLOTS.length);
      if (pos !== -1 && targetPage !== evalSector) { evalSector = targetPage; changed = true; }
    }
    if (changed) renderFloorStations(true);
    return changed;
  }

  function focusStation(idx, shouldZoom = true) {
    ensureAgentOnFloor(idx);
    updateInspector(idx);
    const activeBtn = hotspotsWrap?.querySelector(`.lab-station[data-idx="${idx}"]`);
    if (!activeBtn || !stage || window.innerWidth <= 900) return;
    if (!shouldZoom) { resetView(); return; }
    zoomed = true;
    const left = Number(activeBtn.dataset.left);
    const top = Number(activeBtn.dataset.top);
    const z = 1.24;
    const px = Math.max(-110, Math.min(110, (50 - left) * 0.48 * 4.2));
    const py = Math.max(-58, Math.min(58, (50 - top) * 0.36 * 3.8));
    stage.style.setProperty('--zoom', String(z));
    stage.style.setProperty('--pan-x', `${px.toFixed(1)}px`);
    stage.style.setProperty('--pan-y', `${py.toFixed(1)}px`);
  }

  function resetView() {
    zoomed = false;
    if (!stage) return;
    stage.style.setProperty('--zoom', '1');
    stage.style.setProperty('--pan-x', '0px');
    stage.style.setProperty('--pan-y', '0px');
  }

  function shiftSector(delta) {
    const { totalSectors, auditPages, evalPages } = getSectorStats();
    if (totalSectors <= 1) return;
    const next = (Math.max(auditSector, evalSector) + delta + totalSectors) % totalSectors;
    auditSector = Math.min(next, auditPages - 1);
    evalSector = Math.min(next, evalPages - 1);
    renderFloorStations(true);
    resetView();
  }

  if (sectorPrev) sectorPrev.addEventListener('click', () => shiftSector(-1));
  if (sectorNext) sectorNext.addEventListener('click', () => shiftSector(1));

  // Build mobile quick-selector strip for ALL agents
  if (mobileWrap) {
    AGENTS.forEach((a, idx) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `lab-m-chip${a.group === 'evaluation' ? ' is-eval' : ''}`;
      chip.textContent = a.name;
      chip.addEventListener('click', () => updateInspector(idx));
      mobileWrap.appendChild(chip);
      mobileButtons.push(chip);
    });
  }

  function cardHTML(a) {
    const task = (a.activity && a.activity[0]) || 'Active';
    return `<article class="agent-card" style="--icon:${a.color};--icon-bg:${a.color}18;--glow:${a.color}"><div class="card-top"><div class="agent-icon">${a.icon}</div><h3>${a.name}</h3></div><p>${a.desc}</p><div class="lab-card-live"><i></i><span>${task}</span></div><div class="tags">${a.tags.map(t => `<span>${t}</span>`).join('')}</div><a class="visit" href="${a.url}" target="_blank" rel="noopener noreferrer">Visit Agent ↗</a></article>`;
  }

  function applyFilter() {
    let count = 0;
    AGENTS.forEach((a, i) => {
      const ok = matchesFilter(a);
      if (ok) count++;
      if (mobileButtons[i]) mobileButtons[i].classList.toggle('is-dimmed', !ok);
    });
    const liveCountEl = document.getElementById('lab-visible-count') || visibleCountEl;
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

    const visIdx = getVisibleIndices();
    if (visIdx.length && !visIdx.includes(selectedIndex)) selectedIndex = visIdx[0];
    ensureAgentOnFloor(selectedIndex);
    renderFloorStations(false);
    updateInspector(selectedIndex);
  }

  document.querySelectorAll('.lab-filters .filter').forEach(btn => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      document.querySelectorAll('.lab-filters .filter').forEach(b => b.classList.toggle('active', b === btn));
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

  if (resetBtn) resetBtn.addEventListener('click', resetView);
  if (liPrev) liPrev.addEventListener('click', () => {
    const vis = getVisibleIndices();
    if (!vis.length) return;
    const pos = Math.max(0, vis.indexOf(selectedIndex));
    focusStation(vis[(pos - 1 + vis.length) % vis.length], zoomed);
  });
  if (liNext) liNext.addEventListener('click', () => {
    const vis = getVisibleIndices();
    if (!vis.length) return;
    const pos = vis.indexOf(selectedIndex);
    focusStation(vis[(pos + 1) % vis.length], zoomed);
  });

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') resetView();
    if (e.key === 'ArrowRight' && liNext) liNext.click();
    if (e.key === 'ArrowLeft' && liPrev) liPrev.click();
  });

  // Subtle ambient parallax when exploring the wide establishing view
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
})();
