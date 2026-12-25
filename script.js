/* ORBITQ 5-scene dimensional portal intro (using all 13 existing assets) + restored agent catalog */
(() => {
  const root = document.getElementById('gateway-intro');
  if (root) {
    const images = [
      root.querySelector('#gateway-scene-image'),
      root.querySelector('#gateway-scene-image-next')
    ];
    const caption = root.querySelector('.gateway-scene-caption');
    const progress = root.querySelector('.gateway-progress i');
    const skip = root.querySelector('#gateway-skip');
    const sound = root.querySelector('#gateway-sound');
    const audio = root.querySelector('#gateway-intro-audio');
    const worldsWrap = root.querySelector('.gateway-worlds-reveal');
    const worlds = Array.from(root.querySelectorAll('.gw-world'));
    const brand = root.querySelector('.gateway-brand');
    const spark = root.querySelector('.gateway-spark');

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // All 13 supplied scene assets ordered into the 5-scene dimensional portal arc.
    const sequence = [
      // Scene 1 — The Awakening (0–2.8s)
      { file: 'scene05.webp', duration: 1300, phase: 'awaken', caption: 'THE AWAKENING' },
      { file: 'scene08.webp', duration: 1500, phase: 'awaken', caption: 'GATEWAY IGNITING' },
      // Scene 2 — The Gateway Opens (2.8–6.0s)
      { file: 'scene01.webp', duration: 1100, phase: 'open', caption: 'THE GATEWAY OPENS' },
      { file: 'scene04.webp', duration: 1050, phase: 'open', caption: 'DIMENSIONAL THRESHOLD' },
      { file: 'scene10.webp', duration: 1050, phase: 'open', caption: 'APPROACHING THE PORTAL' },
      // Scene 3 — Hyperspace Journey (6.0–9.2s)
      { file: 'scene02.webp', duration: 1050, phase: 'hyperspace', caption: 'CROSSING THE THRESHOLD' },
      { file: 'scene09.webp', duration: 1150, phase: 'hyperspace', caption: 'HYPERSPACE TRANSIT' },
      { file: 'scene12.webp', duration: 1000, phase: 'hyperspace', caption: 'EXIT APPROACHING' },
      // Scene 4 — Agent Universe Reveal (9.2–13.0s)
      { file: 'scene06.webp', duration: 900, phase: 'universe', caption: 'AGENT UNIVERSE REVEAL' },
      { file: 'scene07.webp', duration: 1000, phase: 'universe', caption: 'AUDITING & AUTONOMY' },
      { file: 'scene11.webp', duration: 900, phase: 'universe', caption: 'AGENTIC EVALUATORS' },
      { file: 'scene03.webp', duration: 1000, phase: 'universe', caption: 'INTELLIGENCE DOMAINS' },
      // Scene 5 — Smooth Arrival at Homepage (13.0–14.1s + smooth exit)
      { file: 'scene13.webp', duration: 1100, phase: 'arrival', caption: 'WELCOME TO ORBITQ' }
    ];

    const durations = reduced ? sequence.map(() => 110) : sequence.map(s => s.duration);
    const total = durations.reduce((a, b) => a + b, 0);

    let front = 0;
    let finished = false;
    let soundOn = false;
    let timer = null;
    let watchdog = null;
    let worldTimers = [];

    function stopAudio() {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch (e) {}
    }

    function clearTimers() {
      clearTimeout(timer);
      clearTimeout(watchdog);
      worldTimers.forEach(clearTimeout);
      worldTimers = [];
    }

    function end() {
      if (finished) return;
      finished = true;
      clearTimers();
      stopAudio();
      root.classList.add('is-exiting');
      root.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('intro-active');
      document.body.classList.add('portal-arrived');
      setTimeout(() => root.remove(), 950);
    }

    function setSoundUI(on, unavailable) {
      soundOn = on;
      sound.setAttribute('aria-pressed', String(on));
      if (unavailable) {
        sound.textContent = '♫ Sound unavailable';
        sound.setAttribute('aria-label', 'Intro sound unavailable');
        return;
      }
      sound.textContent = on ? '♫ Sound on' : '♫ Sound off';
      sound.setAttribute('aria-label', on ? 'Mute intro sound' : 'Unmute intro sound');
    }

    function toggleSound() {
      if (!soundOn) {
        audio.muted = false;
        audio.loop = true;
        audio.volume = 0.65;
        audio.play()
          .then(() => setSoundUI(true))
          .catch(() => setSoundUI(false, true));
      } else {
        stopAudio();
        setSoundUI(false);
      }
    }

    // Start muted by default (no autoplay attempt).
    audio.muted = true;
    setSoundUI(false);

    sound.addEventListener('click', toggleSound);
    skip.addEventListener('click', end);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !finished) end();
    });

    function revealWorldsSequentially() {
      if (!worldsWrap || worldsWrap.classList.contains('is-active')) return;
      worldsWrap.classList.add('is-active');
      worlds.forEach((el, idx) => {
        const t = setTimeout(() => {
          if (!finished) el.classList.add('is-lit');
        }, idx * 260);
        worldTimers.push(t);
      });
    }

    function showScene(n) {
      if (finished) return;
      const step = sequence[n];
      const back = 1 - front;
      const oldImg = images[front];
      const nextImg = images[back];

      root.dataset.phase = step.phase;
      if (spark) spark.classList.toggle('is-active', n === 0);
      if (step.phase === 'universe' || step.phase === 'arrival') {
        revealWorldsSequentially();
      }
      if (brand) {
        brand.classList.toggle('is-revealed', n >= sequence.length - 2);
      }

      const src = 'intro-scenes/' + step.file;
      const reveal = () => {
        if (finished) return;
        oldImg.classList.remove('scene-visible');
        nextImg.classList.add('scene-visible');
        front = back;
      };

      if (n === 0) {
        oldImg.src = src;
        oldImg.classList.add('scene-visible');
      } else {
        nextImg.onload = reveal;
        nextImg.onerror = () => {
          if (!finished) caption.textContent = 'WELCOME TO ORBITQ';
        };
        nextImg.src = src;
        if (nextImg.complete && nextImg.naturalWidth) reveal();
      }

      caption.textContent = step.caption;
      const elapsed = durations.slice(0, n).reduce((a, b) => a + b, 0);
      progress.style.width = ((elapsed / total) * 100) + '%';

      timer = setTimeout(() => {
        if (n === sequence.length - 1) {
          progress.style.width = '100%';
          timer = setTimeout(end, 650);
        } else {
          showScene(n + 1);
        }
      }, durations[n]);
    }

    // Preload all 13 scene assets so crossfades never stall.
    sequence.forEach(s => {
      const pre = new Image();
      pre.src = 'intro-scenes/' + s.file;
    });

    watchdog = setTimeout(end, Math.max(total + 5000, 20000));
    document.body.classList.add('intro-active');

    if (reduced) {
      root.dataset.phase = 'arrival';
      caption.textContent = 'WELCOME TO ORBITQ';
      if (brand) brand.classList.add('is-revealed');
      revealWorldsSequentially();
      timer = setTimeout(end, 1400);
    } else {
      showScene(0);
    }
  }
})();

// Restored ORBITQ agent catalog (exact existing agents, URLs, tags, and filter logic).
const agents = [
  { name: 'ValuePilot', url: 'https://valuepilot-nine.vercel.app/', group: 'audit', tags: ['Audit', 'Value', 'Governance'], domains: ['audit', 'operations'], icon: '↗', color: '#63e0c5', desc: 'Multi-agent business value auditing with evidence, challenge and verdicts.' },
  { name: 'VEYRAxis', url: 'https://veyraxis.vercel.app/', group: 'audit', tags: ['Autonomy', 'Workflow', 'Control'], domains: ['operations'], icon: 'V', color: '#b49bff', desc: 'An autonomous AI operator for workflow execution within defined rules.' },
  { name: 'Taskflow One', url: 'https://taskflow-one-eosin.vercel.app/', group: 'audit', tags: ['Tasks', 'Planning', 'Execution'], domains: ['engineering', 'operations'], icon: '⇢', color: '#64caff', desc: 'Agent-led task flow to organize work, coordinate steps and move goals toward completion.' },
  { name: 'AutoEvalAI', url: 'https://autoevalai.vercel.app/', group: 'audit', tags: ['Evaluate', 'Improve', 'Adapt'], domains: ['evaluation', 'knowledge'], icon: '∞', color: '#a4a0ff', desc: 'An agentic evaluation experience focused on assessing outcomes and enabling continuous improvement.' },
  { name: 'SandboxGuard AI', url: 'https://sandboxgaurdai.vercel.app/', group: 'audit', tags: ['Security', 'Isolation', 'Policy'], domains: ['security', 'engineering'], icon: '⬡', color: '#8ad7ff', desc: 'A security and governance layer to isolate, scan and approve agent actions.' },
  { name: 'TeamNexus AI', url: 'https://teamnexusai.vercel.app/', group: 'audit', tags: ['Team', 'Governance', 'Scale'], domains: ['operations', 'knowledge'], icon: '♧', color: '#b49bff', desc: 'An enterprise agent control plane for shared, governed and measurable AI adoption.' },
  { name: 'Incidenta AI', url: 'https://incidentaai.vercel.app/', group: 'audit', tags: ['Incident', 'RCA', 'Resolve'], domains: ['engineering', 'operations'], icon: '⌁', color: '#ffbd73', desc: 'Autonomous incident investigation and resolution with root-cause analysis.' },
  { name: 'TwinForge AI', url: 'https://twinforgeai.vercel.app/', group: 'audit', tags: ['Simulation', 'Impact', 'Risk'], domains: ['engineering', 'security'], icon: '◇', color: '#60ddf4', desc: 'Engineering simulation with a living digital twin to assess impact and risk before execution.' },
  { name: 'Mnemora AI', url: 'https://mnemoraai.vercel.app/', group: 'audit', tags: ['Memory', 'Knowledge', 'Continuity'], domains: ['knowledge', 'operations'], icon: '▱', color: '#9c9bff', desc: 'Multi-agent organizational memory for preserving, verifying and retrieving trusted knowledge.' },
  { name: 'AI Interviewer', url: 'https://ai-interviewer-psi-eight.vercel.app/', group: 'evaluation', tags: ['Interview', 'Assessment', 'Talent'], domains: ['evaluation'], icon: '◉', color: '#b49bff', desc: 'AI-driven interviewing and assessment for evaluating candidate skills and responses.' },
  { name: 'PyAIEvalX', url: 'https://pyaievalx.vercel.app/', group: 'evaluation', tags: ['Python', 'Analytics', 'Skills'], domains: ['evaluation', 'engineering'], icon: '⌘', color: '#71caff', desc: 'Python and data analytics self-assessment with structured evaluation.' },
  { name: 'AgentForge', url: 'https://agentforge-murex.vercel.app/', group: 'evaluation', tags: ['Coding', 'Assessment', 'Practice'], domains: ['evaluation', 'engineering'], icon: '⬡', color: '#b49bff', desc: 'An agentic Python mock assessment for evaluating coding ability.' },
  { name: 'ProfileX AI', url: 'https://profilexai.vercel.app/', group: 'evaluation', tags: ['Profile', 'Evaluation', 'Insights'], domains: ['evaluation', 'operations'], icon: '▣', color: '#71baff', desc: 'Universal profile evaluation with structured and actionable insights.' }
];

const iconBg = color => `${color}18`;
function card(a) {
  return `<article class="agent-card" style="--icon:${a.color};--icon-bg:${iconBg(a.color)};--glow:${a.color}"><div class="card-top"><div class="agent-icon">${a.icon}</div><h3>${a.name}</h3></div><p>${a.desc}</p><div class="tags">${a.tags.map(t => `<span>${t}</span>`).join('')}</div><a class="visit" href="${a.url}" target="_blank" rel="noopener noreferrer">Visit Agent ↗</a></article>`;
}

const auditGrid = document.querySelector('#audit-grid');
const evalGrid = document.querySelector('#evaluation-grid');
const empty = document.querySelector('#empty-state');

if (auditGrid && evalGrid) {
  auditGrid.innerHTML = agents.filter(a => a.group === 'audit').map(card).join('');
  evalGrid.innerHTML = agents.filter(a => a.group === 'evaluation').map(card).join('');
}

let active = 'all';
function filterAgents() {
  const query = (document.querySelector('#search')?.value || '').toLowerCase();
  const visible = agents.filter(a => (active === 'all' || a.group === active || a.domains.includes(active)) && (`${a.name} ${a.desc} ${a.tags.join(' ')}`).toLowerCase().includes(query));
  if (auditGrid) auditGrid.innerHTML = visible.filter(a => a.group === 'audit').map(card).join('');
  if (evalGrid) evalGrid.innerHTML = visible.filter(a => a.group === 'evaluation').map(card).join('');
  const auditHeading = document.querySelector('.section-heading:not(.evaluator-heading)');
  const evalHeading = document.querySelector('.evaluator-heading');
  if (auditHeading) auditHeading.style.display = visible.some(a => a.group === 'audit') ? 'flex' : 'none';
  if (evalHeading) evalHeading.style.display = visible.some(a => a.group === 'evaluation') ? 'flex' : 'none';
  if (empty) empty.style.display = visible.length ? 'none' : 'block';
}

document.querySelectorAll('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
  active = btn.dataset.filter;
  document.querySelectorAll('.filter').forEach(b => b.classList.toggle('active', b === btn));
  filterAgents();
}));

document.querySelectorAll('[data-filter-link]').forEach(link => link.addEventListener('click', () => {
  active = link.dataset.filterLink;
  document.querySelectorAll('.filter').forEach(b => b.classList.toggle('active', b.dataset.filter === active));
  filterAgents();
}));

const menuToggle = document.querySelector('.menu-toggle');
if (menuToggle) menuToggle.addEventListener('click', () => document.querySelector('.topbar nav')?.classList.toggle('open'));

const yearEl = document.querySelector('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
