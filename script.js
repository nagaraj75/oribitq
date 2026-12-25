const agents = [
 {name:'ValuePilot',url:'https://valuepilot-nine.vercel.app/',group:'audit',tags:['Audit','Value','Governance'],domains:['audit','operations'],icon:'↗',color:'#63e0c5',desc:'Multi-agent business value auditing with evidence, challenge and verdicts.'},
 {name:'VEYRAxis',url:'https://veyraxis.vercel.app/',group:'audit',tags:['Autonomy','Workflow','Control'],domains:['operations'],icon:'V',color:'#b49bff',desc:'An autonomous AI operator for workflow execution within defined rules.'},
 {name:'TaskFlow',url:'https://taskflow-one-eosin.vercel.app/',group:'audit',tags:['Tasks','Planning','Execution'],domains:['engineering','operations'],icon:'⇢',color:'#64caff',desc:'Agent-led task flow to organize work, coordinate steps and move goals toward completion.'},
 {name:'AutoEval AI',url:'https://autoevalai.vercel.app/',group:'audit',tags:['Evaluate','Improve','Adapt'],domains:['evaluation','knowledge'],icon:'∞',color:'#a4a0ff',desc:'An agentic evaluation experience focused on assessing outcomes and enabling continuous improvement.'},
 {name:'SandboxGuard AI',url:'https://sandboxgaurdai.vercel.app/',group:'audit',tags:['Security','Isolation','Policy'],domains:['security','engineering'],icon:'⬡',color:'#8ad7ff',desc:'A security and governance layer to isolate, scan and approve agent actions.'},
 {name:'TeamNexus AI',url:'https://teamnexusai.vercel.app/',group:'audit',tags:['Team','Governance','Scale'],domains:['operations','knowledge'],icon:'♧',color:'#b49bff',desc:'An enterprise agent control plane for shared, governed and measurable AI adoption.'},
 {name:'Incidenta AI',url:'https://incidentaai.vercel.app/',group:'audit',tags:['Incident','RCA','Resolve'],domains:['engineering','operations'],icon:'⌁',color:'#ffbd73',desc:'Autonomous incident investigation and resolution with root-cause analysis.'},
 {name:'TwinForge AI',url:'https://twinforgeai.vercel.app/',group:'audit',tags:['Simulation','Impact','Risk'],domains:['engineering','security'],icon:'◇',color:'#60ddf4',desc:'Engineering simulation with a living digital twin to assess impact and risk before execution.'},
 {name:'Mnemora AI',url:'https://mnemoraai.vercel.app/',group:'audit',tags:['Memory','Knowledge','Continuity'],domains:['knowledge','operations'],icon:'▱',color:'#9c9bff',desc:'Multi-agent organizational memory for preserving, verifying and retrieving trusted knowledge.'},
 {name:'AI Interviewer',url:'https://ai-interviewer-psi-eight.vercel.app/',group:'evaluation',tags:['Interview','Assessment','Talent'],domains:['evaluation'],icon:'◉',color:'#b49bff',desc:'AI-driven interviewing and assessment for evaluating candidate skills and responses.'},
 {name:'PyAIEvalX',url:'https://pyaievalx.vercel.app/',group:'evaluation',tags:['Python','Analytics','Skills'],domains:['evaluation','engineering'],icon:'⌘',color:'#71caff',desc:'Python and data analytics self-assessment with structured evaluation.'},
 {name:'AgentForge',url:'https://agentforge-murex.vercel.app/',group:'evaluation',tags:['Coding','Assessment','Practice'],domains:['evaluation','engineering'],icon:'⬡',color:'#b49bff',desc:'An agentic Python mock assessment for evaluating coding ability.'},
 {name:'ProfileX AI',url:'https://profilexai.vercel.app/',group:'evaluation',tags:['Profile','Evaluation','Insights'],domains:['evaluation','operations'],icon:'▣',color:'#71baff',desc:'Universal profile evaluation with structured and actionable insights.'}
];
const iconBg = color => `${color}18`;
function card(a){return `<article class="agent-card" style="--icon:${a.color};--icon-bg:${iconBg(a.color)};--glow:${a.color}"><div class="card-top"><div class="agent-icon">${a.icon}</div><h3>${a.name}</h3></div><p>${a.desc}</p><div class="tags">${a.tags.map(t=>`<span>${t}</span>`).join('')}</div><a class="visit" href="${a.url}" target="_blank" rel="noopener noreferrer">Visit Agent ↗</a></article>`}
const auditGrid=document.querySelector('#audit-grid'), evalGrid=document.querySelector('#evaluation-grid'), empty=document.querySelector('#empty-state');
auditGrid.innerHTML=agents.filter(a=>a.group==='audit').map(card).join('');evalGrid.innerHTML=agents.filter(a=>a.group==='evaluation').map(card).join('');
let active='all';function filterAgents(){const query=(document.querySelector('#search')?.value||'').toLowerCase();const visible=agents.filter(a=>(active==='all'||a.group===active||a.domains.includes(active))&&(`${a.name} ${a.desc} ${a.tags.join(' ')}`).toLowerCase().includes(query));auditGrid.innerHTML=visible.filter(a=>a.group==='audit').map(card).join('');evalGrid.innerHTML=visible.filter(a=>a.group==='evaluation').map(card).join('');document.querySelector('.section-heading:not(.evaluator-heading)').style.display=visible.some(a=>a.group==='audit')?'flex':'none';document.querySelector('.evaluator-heading').style.display=visible.some(a=>a.group==='evaluation')?'flex':'none';empty.style.display=visible.length?'none':'block';}
document.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{active=btn.dataset.filter;document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b===btn));filterAgents();}));document.querySelectorAll('[data-filter-link]').forEach(link=>link.addEventListener('click',()=>{active=link.dataset.filter;document.querySelectorAll('.filter').forEach(b=>b.classList.toggle('active',b.dataset.filter===active));filterAgents();}));
document.querySelector('.menu-toggle').addEventListener('click',()=>{const nav=document.querySelector('.topbar nav');const open=nav.classList.toggle('open');document.querySelector('.menu-toggle').setAttribute('aria-expanded',String(open));});
document.querySelector('#search')?.addEventListener('input',filterAgents);
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();document.querySelector('#search')?.focus();}});document.querySelector('#year').textContent=new Date().getFullYear();

// Quantum Gateway intro: brief cinematic portal, hyperspace burst, then the original homepage.
(() => {
  const intro = document.getElementById('gateway-intro');
  const skip = document.getElementById('gateway-skip');
  if (!intro) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visited = false;
  try { visited = sessionStorage.getItem('orbitq-gateway-seen') === '1'; } catch (_) {}
  const finish = () => {
    if (!intro.isConnected || intro.classList.contains('gateway-flight')) return;
    intro.classList.add('gateway-flight');
    try { sessionStorage.setItem('orbitq-gateway-seen', '1'); } catch (_) {}
    window.setTimeout(() => intro.classList.add('gateway-exit'), reduced ? 0 : 1250);
    window.setTimeout(() => intro.remove(), reduced ? 50 : 2400);
  };
  if (visited || reduced) { intro.remove(); return; }
  window.setTimeout(finish, 6900);
  if (skip) skip.addEventListener('click', finish);
  document.addEventListener('keydown', event => { if (event.key === 'Escape') finish(); });
})();
