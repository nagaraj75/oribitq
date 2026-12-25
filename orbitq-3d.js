import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInCubic = t => t * t * t;
const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const seg = (t, a, b) => clamp01((t - a) / (b - a));

/* -------------------------------------------------------------------------
   Shared Procedural Textures (zero external image dependencies)
   ------------------------------------------------------------------------- */
function makeOrbTexture(hexCore, hexMid, hexEdge, seed = 1) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  ctx.fillStyle = hexEdge;
  ctx.fillRect(0, 0, 512, 256);

  // Flowing planetary / energy bands
  for (let i = 0; i < 64; i++) {
    const x = rand() * 512;
    const y = rand() * 256;
    const r = 18 + rand() * 58;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const col = i % 3 === 0 ? hexCore : i % 3 === 1 ? hexMid : 'rgba(255,255,255,0.28)';
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.25 + rand() * 0.45;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Crisp glowing filaments & surface energy specks
  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = `rgba(240,252,255,${(0.2 + rand() * 0.7).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(rand() * 512, rand() * 256, 0.7 + rand() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function makeGlowSpriteTexture(inner = '#ffffff', mid = '#4bd7ff', outer = 'rgba(80,60,255,0)') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, inner);
  g.addColorStop(0.2, mid);
  g.addColorStop(0.55, 'rgba(110, 110, 255, 0.16)');
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePedestalGridTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  const cx = 256, cy = 256;

  const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 240);
  g.addColorStop(0, 'rgba(235, 252, 255, 0.96)');
  g.addColorStop(0.18, 'rgba(75, 215, 255, 0.72)');
  g.addColorStop(0.46, 'rgba(112, 92, 255, 0.28)');
  g.addColorStop(1, 'rgba(10, 18, 42, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  [62, 108, 158, 206, 232].forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(125, 230, 255, 0.72)' : 'rgba(168, 120, 255, 0.58)';
    ctx.lineWidth = idx === 4 ? 3 : 1.5;
    if (idx === 1 || idx === 3) ctx.setLineDash([14, 10]);
    else ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(140, 225, 255, 0.36)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 66, cy + Math.sin(a) * 66);
    ctx.lineTo(cx + Math.cos(a) * 204, cy + Math.sin(a) * 204);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeVerticalGatewayOutlinePoints(w, h, z = 0) {
  const pts = [];
  const r = w * 0.5;
  const segs = 40;
  pts.push(new THREE.Vector3(-r, -h / 2, z));
  pts.push(new THREE.Vector3(-r, h / 2 - r, z));
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI - (i / segs) * Math.PI;
    pts.push(new THREE.Vector3(Math.cos(a) * r, h / 2 - r + Math.sin(a) * r, z));
  }
  pts.push(new THREE.Vector3(r, -h / 2, z));
  pts.push(new THREE.Vector3(-r, -h / 2, z));
  return pts;
}

function makeLitWorldOrbs(configs) {
  const group = new THREE.Group();
  const orbs = [];
  configs.forEach((cfg, idx) => {
    const orbGroup = new THREE.Group();
    const tex = makeOrbTexture(cfg.c1, cfg.c2, cfg.edge, idx + 7);
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.r, 40, 40),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color(cfg.emissive),
        emissiveIntensity: cfg.emissiveIntensity ?? 0.78,
        metalness: 0.15,
        roughness: 0.28,
        transparent: true,
        opacity: 0.96
      })
    );
    orbGroup.add(mesh);

    // Subtle atmospheric fresnel rim shell
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.r * 1.12, 32, 32),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color(cfg.c1) } },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying vec3 vNormal;
          varying vec3 vView;
          void main() {
            float fres = pow(1.0 - max(0.0, dot(vNormal, vView)), 2.6);
            gl_FragColor = vec4(uColor, fres * 0.85);
          }
        `
      })
    );
    orbGroup.add(shell);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowSpriteTexture('#ffffff', cfg.c1, 'rgba(20,30,90,0)'),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.42
      })
    );
    halo.scale.setScalar(cfg.r * 3.8);
    orbGroup.add(halo);

    group.add(orbGroup);
    orbs.push({ ...cfg, orbGroup, mesh, shell, halo });
  });
  return { group, orbs };
}

/* =========================================================================
   1. INTRO PAGE — Apple-Style Minimal Keynote Reveal (~6.8s + 0.9s dissolve)
      Pure OLED black. Razor-sharp glass ring. Effortless depth glide.
      Sculptural ORBITQ wordmark. Zero visual clutter.
   ========================================================================= */
function initIntro3D() {
  const root = document.getElementById('gateway-intro');
  const mount = document.getElementById('gateway-3d-mount');
  if (!root || !mount) return false;

  const progressBar = root.querySelector('.gateway-progress i');
  const skipBtn = root.querySelector('#gateway-skip');
  const soundBtn = root.querySelector('#gateway-sound');
  const audio = root.querySelector('#gateway-intro-audio');
  const brand = root.querySelector('.gateway-brand');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DURATION = 6800;

  let W = window.innerWidth;
  let H = window.innerHeight;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false });
  } catch (e) {
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  mount.innerHTML = '';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 120);
  camera.position.set(0, 0, 9.5);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // Subtle optical bloom — velvety silver-cyan halo, never harsh neon
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.34, 0.55, 0.78);
  composer.addPass(bloom);

  // Beat 1: Single quiet point of silver-white light
  const spark = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowSpriteTexture('#ffffff', '#9ee6ff', 'rgba(120,120,255,0)'),
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );
  scene.add(spark);

  // Beat 2: Precision optical glass ring with animated cyan-violet caustic shader
  const ringMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uDraw: { value: 0 },
      uOpacity: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uDraw;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        // Smooth radial sweep drawing the ring around the circle
        float head = uDraw;
        float dist = abs(vUv.x - 0.5) * 2.0;
        float mask = smoothstep(head + 0.04, head - 0.06, dist);
        // Subtle specular caustic gliding around the rim
        float glint = 0.5 + 0.5 * sin(vUv.x * 6.28318 * 2.0 - uTime * 1.4);
        vec3 silver = vec3(0.86, 0.94, 1.0);
        vec3 cyan = vec3(0.36, 0.84, 1.0);
        vec3 violet = vec3(0.68, 0.50, 1.0);
        vec3 col = mix(silver, mix(cyan, violet, sin(vUv.x * 6.28318 + uTime * 0.6) * 0.5 + 0.5), 0.55);
        col += vec3(0.45) * pow(glint, 3.0);
        gl_FragColor = vec4(col, mask * uOpacity);
      }
    `
  });
  const primaryRing = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.024, 24, 160), ringMat);
  primaryRing.rotation.z = Math.PI / 2;
  scene.add(primaryRing);

  // Delicate secondary outer hairline ring (Apple Watch / Vision Pro precision)
  const hairMat = new THREE.MeshBasicMaterial({
    color: 0xb8d4ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const hairRing = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.008, 12, 160), hairMat);
  scene.add(hairRing);

  // Soft diffused interior veil that blooms briefly during the glide-through
  const veil = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowSpriteTexture('#eef6ff', '#4ea8ff', 'rgba(90,70,220,0)'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  veil.scale.setScalar(8.5);
  veil.position.z = -1.2;
  scene.add(veil);

  // Beat 3: Ultra-refined sparse star dust (quiet luxury, no arcade lasers)
  const dustCount = W < 640 ? 180 : 320;
  const dPos = new Float32Array(dustCount * 3);
  const dSpd = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.4 + Math.random() * 10;
    dPos[i * 3] = Math.cos(a) * r;
    dPos[i * 3 + 1] = Math.sin(a) * r;
    dPos[i * 3 + 2] = -Math.random() * 34 + 6;
    dSpd[i] = 0.5 + Math.random() * 0.9;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xdcecff,
    size: 0.036,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  scene.add(new THREE.Points(dustGeo, dustMat));

  // Audio & UI state
  let soundOn = false;
  let finished = false;
  let rafId = null;
  let startTime = null;

  function stopAudio() { try { audio.pause(); audio.currentTime = 0; } catch (e) { } }
  function setSoundUI(on, unavailable) {
    soundOn = on;
    soundBtn.setAttribute('aria-pressed', String(on));
    soundBtn.textContent = unavailable ? '♫ Sound unavailable' : on ? '♫ Sound on' : '♫ Sound off';
    soundBtn.setAttribute('aria-label', unavailable ? 'Intro sound unavailable' : on ? 'Mute intro sound' : 'Unmute intro sound');
  }
  audio.muted = true;
  setSoundUI(false);
  soundBtn.addEventListener('click', () => {
    if (!soundOn) {
      audio.muted = false;
      audio.loop = true;
      audio.volume = 0.6;
      audio.play().then(() => setSoundUI(true)).catch(() => setSoundUI(false, true));
    } else {
      stopAudio();
      setSoundUI(false);
    }
  });

  function onResize() {
    W = window.innerWidth;
    H = window.innerHeight;
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
    composer.setSize(W, H);
    bloom.setSize(W, H);
  }
  window.addEventListener('resize', onResize);

  function end() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(rafId);
    stopAudio();
    window.removeEventListener('resize', onResize);
    root.classList.add('is-exiting');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('intro-active');
    document.body.classList.remove('intro-active');
    document.body.classList.add('portal-arrived');
    setTimeout(() => { composer.dispose(); renderer.dispose(); root.remove(); }, 950);
  }

  skipBtn.addEventListener('click', end);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !finished) end(); });

  function renderFrame(now) {
    if (finished) return;
    if (startTime === null) startTime = now;
    const elapsed = now - startTime;
    const sec = elapsed / 1000;
    if (progressBar) progressBar.style.width = (clamp01(elapsed / DURATION) * 100).toFixed(2) + '%';

    const portraitScale = W / H < 0.8 ? 0.65 : 1.0;

    // Beat timings
    const sparkIn = easeOutCubic(seg(sec, 0.1, 0.9));
    const sparkOut = easeInCubic(seg(sec, 2.2, 3.3));
    const drawP = easeInOutCubic(seg(sec, 0.85, 2.85));
    const glideP = easeInOutCubic(seg(sec, 2.9, 4.75));
    const ringFade = 1 - easeOutCubic(seg(sec, 4.2, 5.1));
    const revealP = seg(sec, 4.35, 5.6);

    // Beat 1: Precision spark breathes into existence
    spark.material.opacity = sparkIn * (1 - sparkOut) * 0.92;
    spark.scale.setScalar(lerp(0.25, 1.35, sparkIn) + Math.sin(sec * 3.2) * 0.06);

    // Beat 2: Optical glass ring traces cleanly around the center
    ringMat.uniforms.uTime.value = sec;
    ringMat.uniforms.uDraw.value = drawP;
    ringMat.uniforms.uOpacity.value = clamp01(drawP * 1.4) * ringFade * 0.95;
    primaryRing.scale.setScalar(portraitScale * lerp(0.92, 1.0, drawP));
    hairRing.scale.setScalar(portraitScale * lerp(0.88, 1.0, drawP));
    hairMat.opacity = seg(sec, 1.5, 2.8) * ringFade * 0.24;

    // Beat 3: Effortless camera glide through the ring into velvet depth
    camera.position.z = lerp(9.5, 2.0, glideP) - seg(sec, 4.7, 6.8) * 1.2;
    camera.fov = 44 + Math.sin(glideP * Math.PI) * 10;
    camera.updateProjectionMatrix();

    // Soft atmospheric veil during glide
    veil.material.opacity = Math.sin(seg(sec, 3.0, 4.9) * Math.PI) * 0.28;

    // Quiet drifting star dust
    const posArr = dustGeo.attributes.position.array;
    const speed = 0.015 + Math.sin(glideP * Math.PI) * 0.28;
    for (let i = 0; i < dustCount; i++) {
      const idx = i * 3 + 2;
      posArr[idx] += speed * dSpd[i];
      if (posArr[idx] > camera.position.z + 1) posArr[idx] = -28;
    }
    dustGeo.attributes.position.needsUpdate = true;
    dustMat.opacity = seg(sec, 1.6, 3.2) * (1 - seg(sec, 5.2, 6.8)) * 0.65;

    // Beat 4: Sculptural ORBITQ wordmark arrives in silence & symmetry
    if (brand) brand.classList.toggle('is-revealed', revealP > 0.01);

    composer.render();
    if (elapsed >= DURATION) { progressBar.style.width = '100%'; end(); return; }
    rafId = requestAnimationFrame(renderFrame);
  }

  document.documentElement.classList.add('intro-active');
  document.body.classList.add('intro-active');
  if (reduced) {
    if (brand) brand.classList.add('is-revealed');
    setTimeout(end, 1100);
  } else {
    rafId = requestAnimationFrame(renderFrame);
  }
  return true;
}

/* =========================================================================
   2. HOME PAGE — Holographic Projector Pedestal + Orbiting Luminous Worlds
      Modeled directly on screendesign.jpeg (NO giant gateway arch!)
   ========================================================================= */
function initHero3D() {
  const mount = document.getElementById('hero-3d-mount');
  if (!mount) return false;
  const box = mount.parentElement;
  const nodeEls = Array.from(box.querySelectorAll('.node'));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let rect = box.getBoundingClientRect();
  let W = Math.max(1, rect.width);
  let H = Math.max(1, rect.height);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) {
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(W, H);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  mount.innerHTML = '';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 80);
  camera.position.set(0, 1.35, 9.8);
  camera.lookAt(0, 0.1, 0);

  // Studio-quality lighting for textured planets & metallic pedestal
  scene.add(new THREE.AmbientLight(0x4f78d8, 0.9));
  const lCyan = new THREE.PointLight(0x4be0ff, 6.5, 32);
  lCyan.position.set(-5, 3.5, 5);
  scene.add(lCyan);
  const lWarm = new THREE.PointLight(0xffb45c, 5.2, 26);
  lWarm.position.set(0, 4.5, 4);
  scene.add(lWarm);
  const lViolet = new THREE.PointLight(0xb275ff, 6.0, 32);
  lViolet.position.set(5, 2.5, 5);
  scene.add(lViolet);

  const stage = new THREE.Group();
  stage.position.y = -0.15;
  scene.add(stage);

  // Holographic circular metallic projector pedestal (screendesign.jpeg centerpiece!)
  const pedY = -1.95;
  const pedBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.45, 2.85, 0.36, 64),
    new THREE.MeshStandardMaterial({ color: 0x0b1222, metalness: 0.92, roughness: 0.25 })
  );
  pedBase.position.y = pedY;
  stage.add(pedBase);

  const pedPlate = new THREE.Mesh(
    new THREE.CircleGeometry(2.22, 64),
    new THREE.MeshBasicMaterial({
      map: makePedestalGridTexture(),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  pedPlate.rotation.x = -Math.PI / 2;
  pedPlate.position.y = pedY + 0.19;
  stage.add(pedPlate);

  const pedRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.44, 0.028, 12, 96),
    new THREE.MeshBasicMaterial({ color: 0x5be2ff })
  );
  pedRim.rotation.x = Math.PI / 2;
  pedRim.position.y = pedY + 0.17;
  stage.add(pedRim);

  // Feathered volumetric upward holographic light cone
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float vertical = pow(1.0 - vUv.y, 1.65) * smoothstep(0.0, 0.08, vUv.y);
        float edgeFade = pow(abs(dot(vNormal, vViewDir)), 1.4);
        float shimmer = 0.86 + 0.14 * sin(vUv.y * 20.0 - uTime * 2.2);
        vec3 col = mix(vec3(0.32, 0.86, 1.0), vec3(0.62, 0.42, 1.0), vUv.y);
        gl_FragColor = vec4(col, vertical * edgeFade * shimmer * 0.42);
      }
    `
  });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 1.15, 3.8, 56, 1, true), coneMat);
  cone.position.y = pedY + 2.02;
  stage.add(cone);

  // 3 Angled Glowing Orbital Rings with moving sparks
  const orbits = [
    { rx: 3.45, ry: 1.05, tiltX: 0.34, tiltZ: -0.18, color: 0x56d4ff, speed: 0.5 },
    { rx: 3.05, ry: 1.38, tiltX: -0.25, tiltZ: 0.24, color: 0xa474ff, speed: -0.4 },
    { rx: 3.85, ry: 1.55, tiltX: 0.16, tiltZ: -0.04, color: 0xffb868, speed: 0.28 }
  ];
  const orbitSparks = [];
  orbits.forEach((tr, i) => {
    const g = new THREE.Group();
    g.rotation.set(tr.tiltX, 0, tr.tiltZ);
    const pts = [];
    for (let k = 0; k <= 96; k++) {
      const a = (k / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * tr.rx, Math.sin(a) * tr.ry, 0));
    }
    g.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: tr.color, transparent: true, opacity: 0.46 })
    ));
    const spark = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: makeGlowSpriteTexture('#ffffff', i === 2 ? '#ffcb7a' : i === 1 ? '#b27cff' : '#58e4ff'),
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false
      })
    );
    spark.scale.setScalar(0.36);
    g.add(spark);
    stage.add(g);
    orbitSparks.push({ spark, tr, offset: i * 2.1 });
  });

  // Hero Worlds echoing screendesign.jpeg's iconic trio (Sol amber, Terra cyan, Luna violet) + 4 outer worlds = all 7 ORBITQ nodes!
  const heroWorldConfigs = [
    // 3 hero focal glowing planets (Build=amber Sol, Audit=cyan Terra, Evaluate=violet Luna)
    { pos: [-1.85, 0.15, 0.55], r: 0.88, c1: '#86f2ff', c2: '#2d8eff', edge: '#071c3d', emissive: 0x3eb8ff, bob: 0.0 }, // Audit (Terra)
    { pos: [0.0, 1.12, -0.15], r: 0.96, c1: '#ffe6a3', c2: '#ff9635', edge: '#331405', emissive: 0xff9e3c, bob: 1.2 }, // Build (Sol)
    { pos: [1.88, 0.05, 0.50], r: 0.84, c1: '#e6ccff', c2: '#9a5cff', edge: '#1e0b3d', emissive: 0xa46eff, bob: 2.3 }, // Secure (Luna)
    // 4 crisp orbiting satellite worlds
    { pos: [-2.85, 1.45, -0.65], r: 0.30, c1: '#c6fbff', c2: '#3ec8ff', edge: '#082038', emissive: 0x4dd6ff, bob: 3.1 }, // Evaluate
    { pos: [3.05, 1.20, -0.55], r: 0.28, c1: '#cfe4ff', c2: '#5587ff', edge: '#0a1842', emissive: 0x6192ff, bob: 4.0 }, // Operate
    { pos: [2.65, -0.95, 0.90], r: 0.27, c1: '#f0d0ff', c2: '#be63ff', edge: '#260c3d', emissive: 0xc270ff, bob: 4.9 }, // Simulate
    { pos: [-2.65, -0.95, 0.85], r: 0.28, c1: '#c7fff4', c2: '#39d8c0', edge: '#072b28', emissive: 0x49e2c8, bob: 5.7 }  // Learn
  ];
  const { group: orbsGroup, orbs } = makeLitWorldOrbs(heroWorldConfigs);
  stage.add(orbsGroup);

  // Floating star dust rising from projector
  const dustCount = 150;
  const dPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dPos[i * 3] = (Math.random() - 0.5) * 10;
    dPos[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
    dPos[i * 3 + 2] = (Math.random() - 0.5) * 5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dustPts = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: 0x8adfff, size: 0.045, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending })
  );
  stage.add(dustPts);

  let pointerX = 0, pointerY = 0;
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / r.width - 0.5) * 2;
    pointerY = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  box.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; });

  function onResize() {
    rect = box.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    camera.aspect = W / H;
    const isNarrow = W < 520;
    camera.position.z = isNarrow ? 11.2 : 9.4;
    stage.scale.setScalar(isNarrow ? 0.80 : 1.0);
    camera.updateProjectionMatrix();
    renderer.setSize(W, H);
  }
  onResize();
  window.addEventListener('resize', onResize);

  const proj = new THREE.Vector3();

  function animate(now) {
    const t = now * 0.001;
    coneMat.uniforms.uTime.value = t;
    pedPlate.rotation.z = t * 0.14;
    stage.rotation.y = lerp(stage.rotation.y, pointerX * 0.14, 0.06);
    stage.rotation.x = lerp(stage.rotation.x, pointerY * 0.05, 0.06);
    dustPts.rotation.y = t * 0.03;

    orbitSparks.forEach(s => {
      const a = t * s.tr.speed + s.offset;
      s.spark.position.set(Math.cos(a) * s.tr.rx, Math.sin(a) * s.tr.ry, 0);
    });

    const isNarrow = W < 520;
    orbs.forEach((o, idx) => {
      o.orbGroup.position.set(
        o.pos[0] * (isNarrow ? 0.82 : 1.0),
        o.pos[1] + Math.sin(t * 1.15 + o.bob) * 0.12,
        o.pos[2]
      );
      o.mesh.rotation.y += idx < 3 ? 0.003 : 0.008;

      const label = nodeEls[idx];
      if (label) {
        proj.copy(o.orbGroup.position).applyMatrix4(stage.matrixWorld).project(camera);
        const sx = (proj.x * 0.5 + 0.5) * W;
        const sy = (-proj.y * 0.5 + 0.5) * H + (idx < 3 ? 0 : (isNarrow ? 18 : 22));
        const padX = isNarrow ? 34 : 46;
        label.style.left = Math.max(padX, Math.min(W - padX, sx)).toFixed(1) + 'px';
        label.style.top = Math.max(20, Math.min(H - 22, sy)).toFixed(1) + 'px';
        label.style.right = 'auto';
        label.style.bottom = 'auto';
        label.style.transform = 'translate(-50%, -50%)';
      }
    });

    renderer.render(scene, camera);
    if (!reduced) requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  return true;
}

const introOk = initIntro3D();
if (!introOk) {
  const root = document.getElementById('gateway-intro');
  if (root) {
    document.documentElement.classList.remove('intro-active');
    document.body.classList.remove('intro-active');
    root.remove();
  }
}
initHero3D();
