/* ORBITQ Agent Factory — Interactive Photoreal 2.5D Lab Controller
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

  const liIcon = document.getElementById('li-icon');
  const liName = document.getElementById('li-name');
  const liGroup = document.getElementById('li-group');
  const liDesc = document.getElementById('li-desc');
  const liTags = document.getElementById('li-tags');
  const liActivity = document.getElementById('li-activity');
  const liVisit = document.getElementById('li-visit');
  const liPrev = document.getElementById('li-prev');
  const liNext = document.getElementById('li-next');

  // Upper-middle Spotlight Screen elements
  const spotlight = document.getElementById('lab-spotlight');
  const lsIcon = document.getElementById('ls-icon');
  const lsName = document.getElementById('ls-name');
  const lsGroup = document.getElementById('ls-group');
  const lsActivity = document.getElementById('ls-activity');
  const lsDetails = document.getElementById('ls-details');
  const lsTags = document.getElementById('ls-tags');
  const lsVisit = document.getElementById('ls-visit');

  const activityStep = AGENTS.map(() => 0);
  const activityEls = [];
  let hoveredIndex = -1;

  // Exact monitor coordinates (%) mapped to assets/agent-factory-lab-bg.jpg (16:9)
  const POSITIONS = [
    // 9 Auditing & Autonomous bays (curved cyan glass wing, left → center)
    { left: 8.6,  top: 63.0, far: false, sub: 'BAY 01' }, // ValuePilot
    { left: 16.9, top: 61.8, far: false, sub: 'BAY 02' }, // VEYRAxis
    { left: 22.8, top: 60.8, far: true,  sub: 'BAY 03' }, // Taskflow One
    { left: 28.4, top: 60.6, far: true,  sub: 'BAY 04' }, // AutoEvalAI
    { left: 34.2, top: 60.2, far: true,  sub: 'BAY 05' }, // SandboxGuard AI
    { left: 40.3, top: 59.8, far: true,  sub: 'BAY 06' }, // TeamNexus AI
    { left: 46.2, top: 59.5, far: true,  sub: 'BAY 07' }, // Incidenta AI
    { left: 52.0, top: 59.4, far: true,  sub: 'BAY 08' }, // TwinForge AI
    { left: 56.8, top: 59.0, far: true,  sub: 'BAY 09' }, // Mnemora AI
    // 4 Agentic AI Evaluator pods (towering violet glass cylinders, right wing)
    { left: 64.2, top: 57.6, far: true,  sub: 'POD 01' }, // AI Interviewer
    { left: 68.5, top: 59.2, far: true,  sub: 'POD 02' }, // PyAIEvalX
    { left: 73.6, top: 61.2, far: false, sub: 'POD 03' }, // AgentForge
    { left: 82.8, top: 56.5, far: false, sub: 'POD 04' }  // ProfileX AI (clear above compact switcher)
  ];

  let activeFilter = 'all';
  let selectedIndex = 0;
  let zoomed = false;

  const hotspotButtons = [];
  const mobileButtons = [];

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

  function renderSpotlight(idx) {
    const a = AGENTS[idx];
    if (!a || !spotlight) return;
    const isEval = a.group === 'evaluation';
    const list = a.activity || ['Running…'];
    spotlight.classList.toggle('is-eval', isEval);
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
    liIcon.textContent = a.icon;
    liIcon.style.color = a.color;
    liIcon.style.background = `${a.color}22`;
    liIcon.style.borderColor = `${a.color}66`;
    liName.textContent = a.name;
    liGroup.textContent = a.group === 'audit' ? 'Auditing & Autonomous' : 'Agentic AI Evaluator';
    liDesc.textContent = a.details || a.desc;
    if (liActivity) {
      const list = a.activity || ['Running…'];
      liActivity.textContent = list[activityStep[idx] % list.length];
    }
    liTags.innerHTML = a.tags.map(t => `<span>${t}</span>`).join('');
    liVisit.href = a.url;

    if (hoveredIndex === -1) renderSpotlight(idx);
    hotspotButtons.forEach((btn, i) => btn.classList.toggle('is-selected', i === idx));
    mobileButtons.forEach((btn, i) => btn.classList.toggle('is-selected', i === idx));
  }

  function focusStation(idx, shouldZoom = true) {
    updateInspector(idx);
    const pos = POSITIONS[idx];
    if (!pos || !stage || window.innerWidth <= 900) return;
    if (!shouldZoom) {
      resetView();
      return;
    }
    zoomed = true;
    const z = 1.24;
    // Pan gently toward selected screen, clamped so image edges never expose black gap
    const rawX = (50 - pos.left) * 0.48;
    const rawY = (50 - pos.top) * 0.36;
    const maxX = 110;
    const maxY = 58;
    const px = Math.max(-maxX, Math.min(maxX, rawX * 4.2));
    const py = Math.max(-maxY, Math.min(maxY, rawY * 3.8));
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

  // Build interactive monitor hotspot overlays & mobile chips
  AGENTS.forEach((a, idx) => {
    const pos = POSITIONS[idx] || { left: 50, top: 50, far: false, sub: '' };
    const isEval = a.group === 'evaluation';

    if (hotspotsWrap) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lab-station${isEval ? ' is-eval' : ''}${pos.far ? ' is-far' : ''}`;
      btn.style.left = `${pos.left}%`;
      btn.style.top = `${pos.top}%`;
      btn.setAttribute('aria-label', `${a.name} — ${isEval ? 'Agentic AI Evaluator' : 'Auditing & Autonomous'}`);
      const firstTask = (a.activity && a.activity[0]) || 'Running…';
      btn.innerHTML = `<span class="lab-station-top"><i class="lab-station-dot"></i><span class="lab-station-name">${a.name}</span></span><span class="lab-station-task">${firstTask}</span><span class="lab-station-bar"><i style="animation-delay:-${(idx * 0.37).toFixed(2)}s"></i></span>`;
      btn.addEventListener('click', () => focusStation(idx, true));
      btn.addEventListener('pointerenter', () => {
        hoveredIndex = idx;
        renderSpotlight(idx);
      });
      btn.addEventListener('pointerleave', () => {
        hoveredIndex = -1;
        renderSpotlight(selectedIndex);
      });
      hotspotsWrap.appendChild(btn);
      hotspotButtons.push(btn);
      activityEls[idx] = btn.querySelector('.lab-station-task');
    }

    if (mobileWrap) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `lab-m-chip${isEval ? ' is-eval' : ''}`;
      chip.textContent = a.name;
      chip.addEventListener('click', () => updateInspector(idx));
      mobileWrap.appendChild(chip);
      mobileButtons.push(chip);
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
    if (visibleCountEl) visibleCountEl.textContent = `${count} visible`;

    // Sync List View grids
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
    if (visIdx.length && !visIdx.includes(selectedIndex)) updateInspector(visIdx[0]);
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

  // Staggered live activity rotation (~4s per station) so screens feel organically busy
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
          if (idx === selectedIndex && liActivity) liActivity.textContent = phrase;
          if (idx === activeSpotlightIdx && lsActivity) lsActivity.textContent = phrase;
        }, 4200);
      }, idx * 420);
    });
  }

  updateInspector(0);
  applyFilter();
})();
