/* ORBITQ cinematic intro + existing agent catalog. Intro changes are isolated; catalog logic remains intact. */
(()=>{
 const root=document.getElementById('gateway-intro'); if(!root)return;
 const images=[root.querySelector('#gateway-scene-image'),root.querySelector('#gateway-scene-image-next')];
 const caption=root.querySelector('.gateway-scene-caption'),progress=root.querySelector('.gateway-progress i');
 const skip=root.querySelector('#gateway-skip'),sound=root.querySelector('#gateway-sound'),audio=root.querySelector('#gateway-intro-audio');
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const durations=reduced?Array(13).fill(100):[1050,950,1050,950,1050,950,950,950,950,950,950,950,1250];
 const captions=['THE QUANTUM GATEWAY','THE THRESHOLD OPENS','HYPERSPACE TRANSIT','ENTERING THE INTELLIGENCE FRONTIER','A UNIVERSE OF MANY INTELLIGENCES','','','','','','','','ORBITQ — ONE DESTINATION. MANY INTELLIGENCES.'];
 const total=durations.reduce((a,b)=>a+b,0); let index=0,front=0,finished=false,soundOn=false,timer=null,watchdog=null;
 function stopAudio(){try{audio.pause();audio.currentTime=0}catch(e){}}
 function end(){if(finished)return;finished=true;clearTimeout(timer);clearTimeout(watchdog);stopAudio();root.classList.add('is-exiting');root.setAttribute('aria-hidden','true');document.body.classList.remove('intro-active');setTimeout(()=>root.remove(),850)}
 function setSoundLabel(label){sound.textContent=label;sound.setAttribute('aria-label',label)}
 function soundToggle(){soundOn=!soundOn;sound.setAttribute('aria-pressed',String(soundOn));setSoundLabel(soundOn?'♫ Sound on':'♫ Sound off');if(soundOn){audio.loop=true;audio.volume=.72;audio.play().then(()=>setSoundLabel('♫ Sound on')).catch(()=>{soundOn=false;sound.setAttribute('aria-pressed','false');setSoundLabel('♫ Tap for sound')})}else stopAudio()}
 sound.addEventListener('click',soundToggle);skip.addEventListener('click',end);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!finished)end()});
 function showScene(n){if(finished)return;index=n;const back=1-front,old=images[front],next=images[back];next.onload=()=>{if(finished)return;old.classList.remove('scene-visible');next.classList.add('scene-visible');front=back};next.onerror=()=>{caption.textContent='WELCOME TO ORBITQ';setTimeout(end,900)};next.src='intro-scenes/scene'+String(n+1).padStart(2,'0')+'.webp';if(next.complete&&next.naturalWidth){old.classList.remove('scene-visible');next.classList.add('scene-visible');front=back}caption.textContent=captions[n]||'';progress.style.width=(durations.slice(0,n).reduce((a,b)=>a+b,0)/total*100)+'%';timer=setTimeout(()=>{if(n===12){progress.style.width='100%';setTimeout(end,650)}else showScene(n+1)},durations[n])}
 // Preload all scenes; two stacked images crossfade instead of fading through a blank frame.
 for(let n=1;n<=13;n++){const pre=new Image();pre.src='intro-scenes/scene'+String(n).padStart(2,'0')+'.webp'}
 watchdog=setTimeout(end,Math.max(total+5000,18000));
 // Attempt soundtrack on entry; browsers may block audible autoplay until visitor taps the sound pill.
 audio.loop=true;audio.volume=.72;audio.play().then(()=>{soundOn=true;sound.setAttribute('aria-pressed','true');setSoundLabel('♫ Sound on')}).catch(()=>{setSoundLabel('♫ Tap for sound')});
 if(reduced){caption.textContent='WELCOME TO ORBITQ';setTimeout(end,1400);return}showScene(0);
})();
