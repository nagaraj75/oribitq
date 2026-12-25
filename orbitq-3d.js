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
   1. INTRO PAGE — Pure Cinema 5-Scene Dimensional Portal Journey (~9.5s)
      Strictly follows user's 5 scenes:
      Scene 1 (0–2s): The Awakening
      Scene 2 (2–4s): The Gateway Opens (two energy layers separate)
      Scene 3 (4–6s): Hyperspace Journey
      Scene 4 (6–8s): Agent Universe Reveal (7 worlds illuminate one by one)
      Scene 5 (8–9.5s + dissolve): Smooth handoff into Home Page
   ========================================================================= */
function initIntro3D() {
  const root = document.getElementById('gateway-intro');
  const mount = document.getElementById('gateway-3d-mount');
  if (!root || !mount) return false;

  const caption = root.querySelector('.gateway-scene-caption');
  const progressBar = root.querySelector('.gateway-progress i');
  const skipBtn = root.querySelector('#gateway-skip');
  const soundBtn = root.querySelector('#gateway-sound');
  const audio = root.querySelector('#gateway-intro-audio');
  const worldsWrap = root.querySelector('.gateway-worlds-reveal');
  const worldEls = Array.from(root.querySelectorAll('.gw-world'));
  const brand = root.querySelector('.gateway-brand');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DURATION = 9500;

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
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  mount.innerHTML = '';
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040a);
  scene.fog = new THREE.FogExp2(0x030612, 0.02);

  const camera = new THREE.PerspectiveCamera(52, W / H, 0.1, 180);
  camera.position.set(0, 0, 12.2);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.42, 0.42, 0.72);
  composer.addPass(bloom);

  scene.add(new THREE.AmbientLight(0x4b74cc, 0.65));
  const key = new THREE.PointLight(0x6adfff, 4.2, 42);
  key.position.set(-4, 5, 7);
  scene.add(key);
  const rim = new THREE.PointLight(0x9a6eff, 4.0, 42);
  rim.position.set(5, -2, 5);
  scene.add(rim);

  // Scene 1 — Tiny blue-white spark & radiating pulse rings
  const spark = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowSpriteTexture('#ffffff', '#6fe8ff'),
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false
    })
  );
  scene.add(spark);

  const shockRings = [];
  for (let i = 0; i < 4; i++) {
    const rMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.02, 12, 96),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x5fe2ff : 0x9b75ff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    scene.add(rMesh);
    shockRings.push(rMesh);
  }

  // Scene 1–2 — Monumental vertical gateway outline + TWO separating energy layers
  const gatewayGroup = new THREE.Group();
  gatewayGroup.position.z = 1.6;
  const outlineCurve = new THREE.CatmullRomCurve3(makeVerticalGatewayOutlinePoints(3.8, 5.8, 0), true);
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x5eeaff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
  const outlineTube = new THREE.Mesh(new THREE.TubeGeometry(outlineCurve, 96, 0.042, 10, true), outlineMat);
  gatewayGroup.add(outlineTube);

  const violetCurve = new THREE.CatmullRomCurve3(makeVerticalGatewayOutlinePoints(4.15, 6.2, -0.15), true);
  const violetOutlineMat = new THREE.MeshBasicMaterial({ color: 0xa474ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
  gatewayGroup.add(new THREE.Mesh(new THREE.TubeGeometry(violetCurve, 96, 0.028, 8, true), violetOutlineMat));

  // Two separating luminous energy layers revealing the deep bright opening
  const layerGeo = new THREE.PlaneGeometry(1.92, 5.7);
  const makeLayerMat = (c1, c2) => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uOpacity;
      uniform float uTime;
      uniform vec3 uC1;
      uniform vec3 uC2;
      varying vec2 vUv;
      void main() {
        float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
        float vert = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
        float flow = 0.5 + 0.5 * sin(vUv.y * 14.0 - uTime * 3.0 + vUv.x * 6.0);
        vec3 col = mix(uC1, uC2, flow);
        float seam = exp(-pow((vUv.x - 0.5) * 4.5, 2.0));
        col += vec3(0.5, 0.9, 1.0) * seam * 0.4;
        gl_FragColor = vec4(col, edge * vert * uOpacity * 0.68);
      }
    `
  });
  const leftLayerMat = makeLayerMat('#1848aa', '#4bd7ff');
  const rightLayerMat = makeLayerMat('#4624aa', '#b07aff');
  const leftLayer = new THREE.Mesh(layerGeo, leftLayerMat);
  const rightLayer = new THREE.Mesh(layerGeo, rightLayerMat);
  gatewayGroup.add(leftLayer, rightLayer);

  // Deep bright core emerging from behind the parted layers
  const deepLight = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowSpriteTexture('#e8fbff', '#58c8ff', 'rgba(120,70,255,0)'),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  deepLight.position.z = -0.5;
  deepLight.scale.setScalar(3.4);
  gatewayGroup.add(deepLight);
  scene.add(gatewayGroup);

  // Scene 3 — First-person hyperspace streaks & stars
  const starCount = W < 640 ? 500 : 980;
  const streakPositions = new Float32Array(starCount * 6);
  const streakColors = new Float32Array(starCount * 6);
  const starMeta = [];
  const cCyan = new THREE.Color(0x5eeaff);
  const cBlue = new THREE.Color(0x4b7eff);
  const cViolet = new THREE.Color(0xb27aff);

  for (let i = 0; i < starCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 1.6 + Math.random() * 14;
    starMeta.push({ x: Math.cos(ang) * rad, y: Math.sin(ang) * rad, z: -Math.random() * 82 + 12, spd: 0.6 + Math.random() * 1.1 });
    const col = i % 3 === 0 ? cCyan : i % 3 === 1 ? cViolet : cBlue;
    for (let k = 0; k < 2; k++) {
      const idx = i * 6 + k * 3;
      streakColors[idx] = col.r;
      streakColors[idx + 1] = col.g;
      streakColors[idx + 2] = col.b;
    }
  }
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPositions, 3));
  streakGeo.setAttribute('color', new THREE.BufferAttribute(streakColors, 3));
  scene.add(new THREE.LineSegments(
    streakGeo,
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
  ));

  // Scene 4 — Agent Universe Reveal: 7 distinct glowing 3D worlds + ORBITQ hub
  const worldConfigs = [
    { angle: -2.62, rx: 4.4, ry: 1.9, z: -12.0, r: 0.36, c1: '#8ef2ff', c2: '#2d7dff', edge: '#071433', emissive: 0x3eb4ff }, // Audit
    { angle: -2.02, rx: 3.6, ry: 2.4, z: -12.6, r: 0.32, c1: '#ffe0a8', c2: '#ff8f3a', edge: '#2b1206', emissive: 0xffa44c }, // Build (warm accent echoing Sol!)
    { angle: -0.60, rx: 4.3, ry: 2.0, z: -11.6, r: 0.36, c1: '#e4ccff', c2: '#8d57ff', edge: '#1a0b3a', emissive: 0x9b66ff }, // Secure
    { angle:  1.57, rx: 1.0, ry: 2.55, z: -13.0, r: 0.32, c1: '#c6fbff', c2: '#3cc8ff', edge: '#072238', emissive: 0x4dd6ff }, // Evaluate
    { angle:  0.04, rx: 4.5, ry: 1.1, z: -12.2, r: 0.34, c1: '#cfe4ff', c2: '#4d7eff', edge: '#0a1842', emissive: 0x5c8eff }, // Operate
    { angle:  0.76, rx: 3.9, ry: 1.9, z: -11.9, r: 0.32, c1: '#f0d0ff', c2: '#b25cff', edge: '#260c3d', emissive: 0xba6cff }, // Simulate
    { angle:  2.36, rx: 4.0, ry: 1.9, z: -12.1, r: 0.34, c1: '#c7fff4', c2: '#32d2ba', edge: '#072b28', emissive: 0x46e0c8 }  // Learn
  ];
  const universeGroup = new THREE.Group();
  const { group: orbsGroup, orbs } = makeLitWorldOrbs(worldConfigs);
  universeGroup.add(orbsGroup);

  const hubGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeGlowSpriteTexture('#e8fbff', '#5ad6ff', 'rgba(80,60,255,0)'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  hubGlow.scale.setScalar(2.6);
  hubGlow.position.set(0, 0, -12.2);
  universeGroup.add(hubGlow);

  const filaments = orbs.map(o => {
    const pos = new THREE.Vector3(Math.cos(o.angle) * o.rx, Math.sin(o.angle) * o.ry, o.z);
    const mid = pos.clone().multiplyScalar(0.5);
    mid.z = -12.2 + 0.8;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, -12.2), mid, pos);
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.014, 6, false),
      new THREE.MeshBasicMaterial({ color: 0x62dcff, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending })
    );
    universeGroup.add(mesh);
    o.basePos = pos;
    return mesh;
  });
  universeGroup.visible = false;
  scene.add(universeGroup);

  // Audio & UI controls
  let soundOn = false;
  let finished = false;
  let rafId = null;
  let startTime = null;
  let lastCaption = '';

  const acts = [
    { start: 0.0, text: 'SCENE 1 · THE AWAKENING' },
    { start: 2.0, text: 'SCENE 2 · THE GATEWAY OPENS' },
    { start: 4.0, text: 'SCENE 3 · HYPERSPACE JOURNEY' },
    { start: 6.0, text: 'SCENE 4 · AGENT UNIVERSE REVEAL' },
    { start: 8.0, text: 'ENTER ORBITQ' }
  ];

  function stopAudio() { try { audio.pause(); audio.currentTime = 0; } catch (e) {} }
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
      audio.volume = 0.65;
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

  const proj = new THREE.Vector3();

  function renderFrame(now) {
    if (finished) return;
    if (startTime === null) startTime = now;
    const elapsed = now - startTime;
    const sec = elapsed / 1000;
    if (progressBar) progressBar.style.width = (clamp01(elapsed / DURATION) * 100).toFixed(2) + '%';

    let capText = acts[0].text;
    for (const a of acts) if (sec >= a.start) capText = a.text;
    if (capText !== lastCaption && caption) {
      lastCaption = capText;
      caption.textContent = capText;
    }

    const awakenP = seg(sec, 0.0, 2.0);
    const openP = easeInOutCubic(seg(sec, 2.0, 4.0));
    const warp = clamp01(easeInCubic(seg(sec, 3.8, 4.7)) * (1 - easeOutCubic(seg(sec, 5.7, 6.4))));
    const uniP = easeOutCubic(seg(sec, 5.95, 7.3));
    const arriveP = easeInOutCubic(seg(sec, 8.0, 9.5));

    // Camera trajectory through portal -> hyperspace -> universe
    const camZ = sec < 4.0
      ? lerp(12.2, 6.8, easeInOutCubic(seg(sec, 0, 4.0)))
      : sec < 6.2
      ? lerp(6.8, -2.0, easeInOutCubic(seg(sec, 4.0, 6.2)))
      : lerp(-2.0, -4.6, arriveP);
    camera.position.set(Math.sin(sec * 0.45) * 0.14, Math.cos(sec * 0.35) * 0.1, camZ);
    camera.fov = 52 + warp * 28;
    camera.updateProjectionMatrix();
    camera.lookAt(0, 0, camZ - 8);

    // Scene 1: Spark & concentric shockwave rings
    const sparkVis = clamp01(seg(sec, 0.05, 0.4) * (1 - seg(sec, 3.8, 4.6)));
    spark.material.opacity = sparkVis * 0.8;
    spark.scale.setScalar(lerp(0.45, 2.2, easeOutCubic(awakenP)) + Math.sin(sec * 7) * 0.12);
    shockRings.forEach((rm, i) => {
      const ct = (sec * 0.72 + i * 0.25) % 1;
      rm.scale.setScalar(0.4 + ct * 5.2);
      rm.material.opacity = (1 - ct) * sparkVis * 0.52;
    });

    // Scene 1–2: Monumental gateway outline + two separating energy layers
    const gateVis = clamp01(seg(sec, 0.7, 1.9) * (1 - seg(sec, 4.2, 5.0)));
    gatewayGroup.visible = gateVis > 0.01;
    outlineMat.opacity = gateVis * 0.92;
    violetOutlineMat.opacity = gateVis * 0.72;
    leftLayerMat.uniforms.uOpacity.value = gateVis * (1 - openP * 0.2);
    rightLayerMat.uniforms.uOpacity.value = gateVis * (1 - openP * 0.2);
    leftLayerMat.uniforms.uTime.value = sec;
    rightLayerMat.uniforms.uTime.value = sec;
    const sep = 0.96 + openP * 2.15;
    leftLayer.position.x = -sep;
    rightLayer.position.x = sep;
    deepLight.material.opacity = gateVis * openP * 0.85;
    deepLight.scale.setScalar(2.4 + openP * 2.8);

    // Scene 3: Hyperspace streaks
    const posArr = streakGeo.attributes.position.array;
    const zSpeed = 0.08 + warp * 2.4;
    const len = 0.4 + warp * 7.2;
    for (let i = 0; i < starCount; i++) {
      const m = starMeta[i];
      m.z += zSpeed * m.spd;
      if (m.z > camera.position.z + 2) m.z = camera.position.z - 75 - Math.random() * 15;
      const idx = i * 6;
      posArr[idx] = m.x; posArr[idx + 1] = m.y; posArr[idx + 2] = m.z;
      posArr[idx + 3] = m.x; posArr[idx + 4] = m.y; posArr[idx + 5] = m.z - len;
    }
    streakGeo.attributes.position.needsUpdate = true;

    // Scene 4: 7 Agent Universe worlds illuminate one by one
    const showUni = uniP > 0.01 && arriveP < 0.48;
    universeGroup.visible = showUni;
    if (worldsWrap) worldsWrap.classList.toggle('is-active', showUni && sec >= 6.1);
    if (showUni) {
      const uniFade = 1 - clamp01(arriveP / 0.48);
      const isPortrait = W / H < 0.85;
      const spreadX = isPortrait ? 0.42 : 0.96;
      const spreadY = isPortrait ? 0.78 : 0.96;
      hubGlow.material.opacity = 0.8 * uniFade;
      orbs.forEach((o, idx) => {
        const wp = easeOutCubic(seg(sec, 6.0 + idx * 0.16, 7.05 + idx * 0.16)) * uniFade;
        o.orbGroup.position.set(o.basePos.x * spreadX, o.basePos.y * spreadY + Math.sin(sec * 1.4 + idx) * 0.12, o.basePos.z);
        o.orbGroup.scale.setScalar(Math.max(0.01, wp * (isPortrait ? 0.78 : 1.0)));
        o.mesh.rotation.y += 0.01;
        filaments[idx].scale.set(spreadX, spreadY, 1);
        filaments[idx].material.opacity = wp * 0.36;

        const pill = worldEls[idx];
        if (pill) {
          proj.copy(o.orbGroup.position).project(camera);
          const sx = (proj.x * 0.5 + 0.5) * W;
          const sy = (-proj.y * 0.5 + 0.5) * H + (isPortrait ? 24 : 32);
          const padX = isPortrait ? 48 : 68;
          pill.style.left = Math.max(padX, Math.min(W - padX, sx)).toFixed(1) + 'px';
          pill.style.top = Math.max(92, Math.min(H - 96, sy)).toFixed(1) + 'px';
          pill.style.right = 'auto'; pill.style.bottom = 'auto';
          pill.style.transform = 'translate(-50%, -50%)';
          pill.classList.toggle('is-lit', wp > 0.25);
        }
      });
    }

    // Scene 5: ORBITQ reveal only after Act IV pills fade out → zero collision
    if (brand) brand.classList.toggle('is-revealed', arriveP >= 0.45);

    composer.render();
    if (elapsed >= DURATION) { progressBar.style.width = '100%'; end(); return; }
    rafId = requestAnimationFrame(renderFrame);
  }

  document.documentElement.classList.add('intro-active');
  document.body.classList.add('intro-active');
  if (reduced) {
    caption.textContent = 'WELCOME TO ORBITQ';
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
    { pos: [-1.85,  0.15,  0.55], r: 0.88, c1: '#86f2ff', c2: '#2d8eff', edge: '#071c3d', emissive: 0x3eb8ff, bob: 0.0 }, // Audit (Terra)
    { pos: [ 0.0,   1.12, -0.15], r: 0.96, c1: '#ffe6a3', c2: '#ff9635', edge: '#331405', emissive: 0xff9e3c, bob: 1.2 }, // Build (Sol)
    { pos: [ 1.88,  0.05,  0.50], r: 0.84, c1: '#e6ccff', c2: '#9a5cff', edge: '#1e0b3d', emissive: 0xa46eff, bob: 2.3 }, // Secure (Luna)
    // 4 crisp orbiting satellite worlds
    { pos: [-2.85,  1.45, -0.65], r: 0.30, c1: '#c6fbff', c2: '#3ec8ff', edge: '#082038', emissive: 0x4dd6ff, bob: 3.1 }, // Evaluate
    { pos: [ 3.05,  1.20, -0.55], r: 0.28, c1: '#cfe4ff', c2: '#5587ff', edge: '#0a1842', emissive: 0x6192ff, bob: 4.0 }, // Operate
    { pos: [ 2.65, -0.95,  0.90], r: 0.27, c1: '#f0d0ff', c2: '#be63ff', edge: '#260c3d', emissive: 0xc270ff, bob: 4.9 }, // Simulate
    { pos: [-2.65, -0.95,  0.85], r: 0.28, c1: '#c7fff4', c2: '#39d8c0', edge: '#072b28', emissive: 0x49e2c8, bob: 5.7 }  // Learn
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
