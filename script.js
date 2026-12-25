// ORBITQ 13-scene cinematic intro: safe completion, skip, user-triggered audio.
(()=>{
 const root=document.getElementById('gateway-intro'); if(!root)return;
 const img=root.querySelector('#gateway-scene-image'),caption=root.querySelector('.gateway-scene-caption');
 const progress=root.querySelector('.gateway-progress i'),skip=root.querySelector('#gateway-skip');
 const sound=root.querySelector('#gateway-sound'),audio=root.querySelector('#gateway-intro-audio');
 const prefersReduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const durations=[850,700,650,650,650,650,650,650,650,650,650,650,1000];
 const captions=['THE QUANTUM GATEWAY','THE THRESHOLD OPENS','ENERGY IGNITION','ENTER THE PORTAL','HYPERSPACE TRANSIT','BEYOND THE THRESHOLD','THE INTELLIGENCE FRONTIER','A UNIVERSE OF MANY INTELLIGENCES','AUDITING & AUTONOMY','AGENTIC EVALUATORS','BUILD • SECURE • OPERATE','SIMULATE • LEARN • EVALUATE','ORBITQ — ONE DESTINATION. MANY INTELLIGENCES.'];
 let ended=false, soundEnabled=false, timer=null, sceneIndex=0;
 const total=durations.reduce((a,b)=>a+b,0);
 function stopAudio(){try{audio.pause();audio.currentTime=0}catch(e){}}
 function finish(){if(ended)return;ended=true;clearTimeout(timer);stopAudio();root.classList.add('is-exiting');root.setAttribute('aria-hidden','true');document.body.classList.remove('intro-active');setTimeout(()=>{root.remove()},850)}
 function soundToggle(){soundEnabled=!soundEnabled;sound.setAttribute('aria-pressed',String(soundEnabled));sound.textContent=soundEnabled?'♫ Sound on':'♫ Sound off';if(soundEnabled){audio.volume=.7;audio.currentTime=0;audio.play().catch(()=>{soundEnabled=false;sound.textContent='♫ Sound unavailable';sound.setAttribute('aria-pressed','false')})}else stopAudio()}
 function showScene(n){if(ended)return;sceneIndex=n;img.classList.remove('scene-visible');const next='intro-scenes/scene'+String(n+1).padStart(2,'0')+'.webp';img.onload=()=>{img.classList.add('scene-visible')};img.onerror=()=>{caption.textContent='WELCOME TO ORBITQ';setTimeout(finish,900)};img.src=next;if(img.complete&&img.naturalWidth)img.classList.add('scene-visible');caption.textContent=captions[n]||'';progress.style.width=(durations.slice(0,n).reduce((a,b)=>a+b,0)/total*100)+'%';timer=setTimeout(()=>{if(n===12){progress.style.width='100%';setTimeout(finish,500)}else showScene(n+1)},durations[n])}
 skip.addEventListener('click',finish);sound.addEventListener('click',soundToggle);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!ended)finish()});
 // Watchdog: always uncover homepage if intro JS/assets fail.
 timer=setTimeout(finish,14500);
 if(prefersReduced){caption.textContent='WELCOME TO ORBITQ';setTimeout(finish,1300);return}
 for(let n=2;n<=13;n++){const preload=new Image();preload.src='intro-scenes/scene'+String(n).padStart(2,'0')+'.webp'}
 showScene(0);
})();
const agents = [
 {name:'ValuePilot',url:'https://valuepilot-nine.vercel.app/',group:'audit',tags:['Audit','Value','Governance'],domains:['audit','operations'],icon:'↗',color:'#63e0c5',desc:'Multi-agent business value auditing with evidence, challenge and verdicts.'},
 {name:'VEYRAxis',url:'https://veyraxis.vercel.app/',group:'audit',tags:['Autonomy','Workflow','Control'],domains:['operations'],icon:'V',color:'#b49bff',desc:'An autonomous AI operator for workflow execution within defined rules.'},
 {name:'Taskflow One',url:'https://taskflow-one-eosin.vercel.app/',group:'audit',tags:['Tasks','Planning','Execution'],domains:['engineering','operations'],icon:'⇢',color:'#64caff',desc:'Agent-led task flow to organize work, coordinate steps and move goals toward completion.'},
 {name:'AutoEvalAI',url:'https://autoevalai.vercel.app/',group:'audit',tags:['Evaluate','Improve','Adapt'],domains:['evaluation','knowledge'],icon:'∞',color:'#a4a0ff',desc:'An agentic evaluation experience focused on assessing outcomes and enabling continuous improvement.'},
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
document.querySelector('.menu-toggle').addEventListener('click',()=>document.querySelector('.topbar nav').classList.toggle('open'));document.querySelector('#year').textContent=new Date().getFullYear();
