/* ORBITQ — 13-Agent Catalog, Strict Filtering, Navigation & Year */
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
function matchesFilter(a) {
  if (active === 'all') return true;
  if (active === 'audit' || active === 'evaluation') return a.group === active;
  if (active.startsWith('domain:')) {
    const domain = active.slice(7);
    return a.domains.includes(domain);
  }
  return a.group === active || a.domains.includes(active);
}

function filterAgents() {
  const query = (document.querySelector('#search')?.value || '').toLowerCase();
  const visible = agents.filter(a => matchesFilter(a) && (`${a.name} ${a.desc} ${a.tags.join(' ')}`).toLowerCase().includes(query));
  const auditVisible = visible.filter(a => a.group === 'audit');
  const evalVisible = visible.filter(a => a.group === 'evaluation');
  if (auditGrid) auditGrid.innerHTML = auditVisible.map(card).join('');
  if (evalGrid) evalGrid.innerHTML = evalVisible.map(card).join('');
  const auditHeading = document.querySelector('.section-heading:not(.evaluator-heading)');
  const evalHeading = document.querySelector('.evaluator-heading');
  if (auditHeading) {
    auditHeading.style.display = auditVisible.length ? 'flex' : 'none';
    const countEl = auditHeading.querySelector('h2 em');
    if (countEl) countEl.textContent = `(${auditVisible.length})`;
  }
  if (evalHeading) {
    evalHeading.style.display = evalVisible.length ? 'flex' : 'none';
    const countEl = evalHeading.querySelector('h2 em');
    if (countEl) countEl.textContent = `(${evalVisible.length})`;
  }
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

// Sync dynamic agent counts on index.html from agents-data.js
if (Array.isArray(window.ORBITQ_AGENTS)) {
  const list = window.ORBITQ_AGENTS;
  const auditN = list.filter(a => a.group === 'audit').length;
  const evalN = list.filter(a => a.group === 'evaluation').length;
  const statTotal = document.querySelector('.stats div:first-child strong');
  if (statTotal) statTotal.textContent = String(list.length);
  const wingAudit = document.querySelector('[data-count-group="audit"]');
  if (wingAudit) wingAudit.textContent = String(auditN);
  const wingEval = document.querySelector('[data-count-group="evaluation"]');
  if (wingEval) wingEval.textContent = String(evalN);
  const holoAud = document.querySelector('.hf-blue b');
  if (holoAud) holoAud.textContent = String(auditN);
  const holoEvl = document.querySelector('.hf-violet b');
  if (holoEvl) holoEvl.textContent = String(evalN);
  const holoTotal = document.querySelector('.holo-metrics div:first-child strong');
  if (holoTotal) holoTotal.textContent = String(list.length);
}

// Safety fallback: if Three.js CDN or WebGL is blocked/offline, uncover homepage gracefully.
setTimeout(() => {
  const intro = document.getElementById('gateway-intro');
  const mount = document.getElementById('gateway-3d-mount');
  if (intro && mount && !mount.querySelector('canvas')) {
    document.documentElement.classList.remove('intro-active');
    document.body.classList.remove('intro-active');
    intro.remove();
  }
}, 2600);
