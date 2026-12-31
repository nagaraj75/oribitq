/* Agent Universe: One Spark — Real-time WebGL particle film + synthesized Web Audio score.
   Scoped strictly to #onespark-intro so the ORBITQ Homepage remains untouched. */
(() => {
  const root = document.getElementById('onespark-intro');
  if (!root) return;

  const $ = id => document.getElementById(id);
  const cv = $('os-cv');
  const gl = cv.getContext('webgl', { alpha: false, antialias: false });
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const N = window.innerWidth < 700 ? 14000 : 28000;
  const TAU = Math.PI * 2;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const g = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;

  /* ---------- shapes: each returns [x,y,z,brightness] per particle ---------- */
  const R = Array.from({ length: N }, () => [rnd(), rnd(), rnd(), g(), g(), g()]);
  const spark = i => {
    const r = R[i], k = r[0] < 0.93 ? 0.05 : 1.1;
    return [r[3] * k, r[4] * k, r[5] * k, r[0] < 0.93 ? 0.5 : 0.25];
  };
  const GEARS = [[-0.62, -0.12, 1.15, 16, 0.35], [1.02, 0.5, 0.72, 10, -0.56], [0.82, -0.78, 0.42, 8, 0.9]];
  function gearPoint(r, cx, cy, rad, teeth, a0) {
    let a = r[1] * TAU, d, z = r[5] * 0.05;
    const q = r[2];
    if (q < 0.55) { const tooth = Math.sin(a * teeth) > 0 ? 1 : 0.86; d = rad * tooth * (1 - r[0] * r[0] * 0.07); }
    else if (q < 0.72) d = rad * 0.66 * (1 + r[3] * 0.015);
    else if (q < 0.85) d = rad * 0.2 * (1 + r[3] * 0.04);
    else { a = Math.floor(r[1] * 6) * TAU / 6 + r[3] * 0.035; d = rad * (0.2 + r[0] * 0.46); }
    return [cx + Math.cos(a + a0) * d, cy + Math.sin(a + a0) * d, z, 0.75];
  }
  const gears = (i, t) => {
    const r = R[i], w = (i % 10 < 6) ? 0 : (i % 10 < 9) ? 1 : 2;
    const [cx, cy, rad, teeth, sp] = GEARS[w];
    return gearPoint(r, cx, cy, rad, teeth, t * sp);
  };
  const rows = (i, t) => {
    const c = i % 35, col = c % 7, row = Math.floor(c / 7);
    return gearPoint(R[i], (col - 3) * 0.62, (row - 2) * 0.55, 0.23, 8, t * ((col + row) % 2 ? 1.4 : -1.4));
  };
  const flow = (i, t) => {
    const r = R[i], band = i % 6, u = r[0] * TAU;
    const m = 1.15 + 0.45 * Math.sin(u * 3 + band + t * 0.9);
    return [Math.cos(u + band * 0.52 + t * 0.15) * m * 1.25 + r[3] * 0.03, Math.sin(u * 2 + band * 1.05 + t * 0.5) * 0.55 + Math.sin(u + t) * 0.35 + r[4] * 0.03, Math.sin(u + band * 1.05 + t * 0.15) * m * 0.6, 0.7];
  };
  function orb(r, cx, cy, cz, rad) {
    const th = r[1] * TAU, ph = Math.acos(2 * r[2] - 1), d = rad * (r[0] < 0.6 ? 1 : Math.pow(r[0] - 0.6, 0.5));
    return [cx + Math.sin(ph) * Math.cos(th) * d, cy + Math.cos(ph) * d, cz + Math.sin(ph) * Math.sin(th) * d, 0.65];
  }
  const hero = t => [Math.sin(t * 1.1) * 1.25, Math.sin(t * 2.2) * 0.45, Math.cos(t * 1.1) * 0.5];
  const agent = (i, t) => {
    const r = R[i];
    if (i % 10 < 6) {
      const lag = r[0] < 0.55 ? 0 : (r[0] - 0.55) * 2.2, p = hero(t - lag), s = lag ? 0.03 + lag * 0.04 : 0.34;
      return lag ? [p[0] + r[3] * s, p[1] + r[4] * s, p[2] + r[5] * s, 0.55 * (1 - lag)] : orb(r, p[0], p[1], p[2], s);
    }
    return [r[3] * 3.2, r[4] * 2, r[5] * 2, 0.18];
  };
  const goal = (i, t) => {
    const r = R[i], q = i % 10;
    if (q < 3) return orb(r, 0, 0, 0, 0.26 + 0.04 * Math.sin(t * 6));
    if (q < 6) { const a = r[1] * TAU, ring = (i % 3 + 1) * 0.45; return [Math.cos(a) * ring, Math.sin(a) * ring * (0.9 - (i % 3) * 0.08), r[5] * 0.02, 0.3]; }
    const lag = r[0] * 1.4, u = t * 2.6 - lag, rad = 1.45 * Math.max(0.22, 1 - ((t % 3) / 3.4));
    return [Math.cos(u) * rad + r[3] * 0.04 * lag, Math.sin(u) * rad * 0.85 + r[4] * 0.04 * lag, r[5] * 0.05, 0.8 * (1 - lag / 1.5)];
  };
  const NODES = [[0, 0, 0]];
  for (let k = 0; k < 6; k++) NODES.push([Math.cos(k * TAU / 6) * 1.55, Math.sin(k * TAU / 6) * 0.95, Math.sin(k * 2.1) * 0.5]);
  for (let k = 0; k < 5; k++) NODES.push([Math.cos(k * TAU / 5 + 0.4) * 0.8, Math.sin(k * TAU / 5 + 0.4) * 0.55, -Math.sin(k * 1.7) * 0.8]);
  const LINKS = [];
  NODES.forEach((a, i) => NODES.forEach((b, j) => {
    if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.6) LINKS.push([a, b]);
  }));
  const net = (i, t) => {
    const r = R[i];
    if (i % 10 < 5) { const k = i % NODES.length, n = NODES[k]; return orb(r, n[0], n[1], n[2], k ? 0.13 : 0.26); }
    const [a, b] = LINKS[i % LINKS.length], pulse = i % 10 > 7, u = pulse ? (t * 0.55 + (i % LINKS.length) * 0.13 + r[0] * 0.07) % 1 : r[0];
    return [a[0] + (b[0] - a[0]) * u + r[3] * 0.012, a[1] + (b[1] - a[1]) * u + r[4] * 0.012, a[2] + (b[2] - a[2]) * u, pulse ? 1 : 0.22];
  };
  const galaxy = (i, t) => {
    if (i % 9 === 1) { const q = R[i]; return [q[3] * 6, q[4] * 2.5, q[5] * 6, 0.3 + 0.5 * q[0] * q[0]]; }
    if (i % 8 === 0) { const p = net(i, t); return [p[0] * 0.3, p[2] * 0.3, p[1] * 0.3, p[3] * 0.7]; }
    const r = R[i], d = 0.25 + Math.pow(r[0], 1.4) * 3.6, arm = (i % 4) * TAU / 4, a = arm + d * 1.55 - t * 0.13 / (0.4 + d * 0.3) + r[3] * (i % 3 ? 0.55 : 1.5);
    return [Math.cos(a) * d + r[4] * 0.16, r[5] * 0.16 / (0.6 + d), Math.sin(a) * d + r[2] * 0.2 - 0.1, i % 31 === 0 ? 1 : 0.45];
  };

  /* ---------- timeline: start, shape, colour A, colour B, title, line ---------- */
  const S = [
    [0, spark, [1, 0.85, 0.6], [1, 1, 1]],
    [4, gears, [1, 0.55, 0.14], [1, 0.82, 0.45], 'Machines', 'We gave metal the strength to move.'],
    [8, rows, [0.3, 0.6, 1], [0.75, 0.9, 1], 'Automation', 'It learned to repeat without us.'],
    [11, flow, [0.65, 0.3, 1], [1, 0.45, 0.8], 'Generative AI', 'Then it began to create.'],
    [15, agent, [0.15, 0.95, 0.8], [0.8, 1, 0.95], 'Agents', 'One spark woke up and acted.'],
    [18, goal, [0.1, 0.85, 0.75], [1, 0.85, 0.5], 'Agentic AI', 'It chased a goal of its own.'],
    [21, net, [0.35, 0.7, 1], [1, 0.55, 0.75], 'Multi-Agents', 'Then it found others.'],
    [25, spark, [1, 0.85, 0.6], [1, 1, 1]],
    [26.4, galaxy, [1, 0.78, 0.45], [0.55, 0.45, 1]]
  ];
  const DONE = 30.5;

  /* ---------- WebGL: particles, then bloom ---------- */
  function prog(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const h = gl.createShader(t);
      gl.shaderSource(h, s);
      gl.compileShader(h);
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    return p;
  }
  let P, B, buf, quad, targets = [], data, W, H;
  if (gl) {
    P = prog(
      `attribute vec3 p;attribute vec4 c;uniform vec4 cam;uniform vec2 asp;uniform float px;varying vec4 v;
       void main(){float cy=cos(cam.x),sy=sin(cam.x),cp=cos(cam.y),sp=sin(cam.y);
       vec3 q=vec3(cy*p.x-sy*p.z,p.y,sy*p.x+cy*p.z);q=vec3(q.x,cp*q.y-sp*q.z,sp*q.y+cp*q.z);
       float z=cam.z-q.z;gl_Position=vec4(q.x*asp.x,q.y*asp.y+cam.w*z,0.,z);
       if(z<.15)gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=clamp(px/z,1.,26.);v=c;}`,
      `precision mediump float;varying vec4 v;void main(){vec2 d=gl_PointCoord-.5;float r2=dot(d,d);if(r2>.25)discard;float a=exp(-r2*18.)*smoothstep(.25,.12,r2);gl_FragColor=vec4(v.rgb*v.a*a,1.);}`
    );
    B = prog(
      `attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`,
      `precision mediump float;uniform sampler2D s;uniform vec2 d;uniform float k;varying vec2 u;
       void main(){vec3 c=texture2D(s,u).rgb*.2;for(int i=1;i<5;i++){float f=float(i),w=.2-f*.035;c+=(texture2D(s,u+d*f).rgb+texture2D(s,u-d*f).rgb)*w;}gl_FragColor=vec4(c*k,1.);}`
    );
    buf = gl.createBuffer();
    quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    data = new Float32Array(N * 7);
  }
  function target() {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    }
    return { t, f, w: 0, h: 0 };
  }
  function fit(o, w, h) {
    o.w = w; o.h = h;
    gl.bindTexture(gl.TEXTURE_2D, o.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
  }
  function size() {
    const d = Math.min(window.devicePixelRatio || 1, 1.75);
    W = cv.width = window.innerWidth * d;
    H = cv.height = window.innerHeight * d;
    if (!gl) return;
    if (!targets.length) targets = [target(), target(), target()];
    fit(targets[0], W | 0, H | 0);
    fit(targets[1], Math.max(1, W >> 2), Math.max(1, H >> 2));
    fit(targets[2], Math.max(1, W >> 2), Math.max(1, H >> 2));
  }
  window.addEventListener('resize', size);
  size();

  const ease = x => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
  const mix = (a, b, k) => a + (b - a) * k;

  function render(t, real, dive) {
    let n = S.length - 1;
    while (n && t < S[n][0]) n--;
    const cur = S[n], prev = S[n - 1] || cur, u = t - cur[0], dur = n === 7 ? 1.1 : n === 8 ? 2.6 : 1.7;
    for (let i = 0, o = 0; i < N; i++, o += 7) {
      const r = R[i], k = n ? ease((u / dur - r[2] * 0.35) / 0.65) : 1;
      const b = cur[1](i, n === 0 ? real : t);
      let x = b[0], y = b[1], z = b[2], a = b[3];
      const col = r[1] < 0.6 ? cur[2] : cur[3];
      let cr = col[0], cg = col[1], cb = col[2];
      if (k < 1) {
        const q = prev[1](i, t), pc = r[1] < 0.6 ? prev[2] : prev[3], swirl = Math.sin(k * Math.PI) * (n === 8 || n === 7 ? 0.15 : 0.55);
        x = mix(q[0], x, k) + Math.sin(r[1] * 40 + k * 3) * swirl * r[0];
        y = mix(q[1], y, k) + Math.cos(r[2] * 40 + k * 3) * swirl * r[0];
        z = mix(q[2], z, k) + r[5] * swirl;
        a = mix(q[3], a, k);
        cr = mix(pc[0], cr, k); cg = mix(pc[1], cg, k); cb = mix(pc[2], cb, k);
      }
      if (n === 7) a *= 1 - ease(u / 1.3) * 0.85;
      data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = cr; data[o + 4] = cg; data[o + 5] = cb; data[o + 6] = a;
    }
    const asp = W / H, fitD = Math.max(1, 1.35 / asp), f = 2.1;
    const pull = ease((t - 26.4) / 4.2);
    let yaw = Math.sin(t * 0.23) * 0.22, pitch = 0.06, dist = (4.5 - Math.sin(t * 0.4) * 0.2) * fitD, shift = 0.19;
    if (t >= 26.4) { yaw = mix(yaw, (t - 26.4) * 0.05, pull); pitch = mix(0.06, 0.62, pull); dist = mix(1.6, 7, pull) * Math.max(1, 1.05 / asp); shift = mix(0, -0.06, pull); }
    if (dive) { const d = ease(dive / 2.0); dist = mix(dist, 0.5, d); shift = mix(shift, 0, d); }

    gl.bindFramebuffer(gl.FRAMEBUFFER, targets[0].f);
    gl.viewport(0, 0, targets[0].w, targets[0].h);
    gl.clearColor(0.004, 0.004, 0.022, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(P);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const ap = gl.getAttribLocation(P, 'p'), ac_ = gl.getAttribLocation(P, 'c');
    gl.enableVertexAttribArray(ap);
    gl.enableVertexAttribArray(ac_);
    gl.vertexAttribPointer(ap, 3, gl.FLOAT, false, 28, 0);
    gl.vertexAttribPointer(ac_, 4, gl.FLOAT, false, 28, 12);
    gl.uniform4f(gl.getUniformLocation(P, 'cam'), yaw, pitch, dist, shift);
    gl.uniform2f(gl.getUniformLocation(P, 'asp'), f / asp, f);
    gl.uniform1f(gl.getUniformLocation(P, 'px'), H * 0.022);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.disableVertexAttribArray(ac_);

    gl.useProgram(B);
    const bp = gl.getAttribLocation(B, 'p');
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(bp);
    gl.vertexAttribPointer(bp, 2, gl.FLOAT, false, 0, 0);
    const pass = (src, dst, dx, dy, k, add) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null);
      gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H);
      if (add) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, src.t);
      gl.uniform2f(gl.getUniformLocation(B, 'd'), dx, dy);
      gl.uniform1f(gl.getUniformLocation(B, 'k'), k);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const [a0, a1, a2] = targets;
    pass(a0, a1, 1.5 / a1.w, 0, 1);
    pass(a1, a2, 0, 1.5 / a1.h, 1);
    pass(a0, null, 0, 0, 1 / 0.2 / 1 * 0.55, false);
    pass(a2, null, 0.5 / a2.w, 0.5 / a2.h, 1.1, true);
    return n;
  }

  /* ---------- sound, synthesized (starts muted on auto-play; click enables) ---------- */
  let ac, out, muted = true;
  function tone(at, f, dur, vol, type = 'sine', to) {
    if (!ac || !out) return;
    const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + at;
    o.type = type;
    o.frequency.setValueAtTime(f, s);
    if (to) o.frequency.exponentialRampToValueAtTime(to, s + dur);
    v.gain.setValueAtTime(0.0001, s);
    v.gain.exponentialRampToValueAtTime(vol, s + Math.min(dur * 0.3, type === 'sine' && dur < 1 ? 0.01 : 1.2));
    v.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(v).connect(out);
    o.start(s);
    o.stop(s + dur + 0.05);
  }
  function score() {
    try {
      if (ac) ac.close();
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) { ac = null; return; }
      ac = new AudioCtx();
      if (ac.state === 'suspended' && typeof ac.resume === 'function') {
        ac.resume().catch(() => {});
      }
      out = ac.createGain();
      out.gain.value = muted ? 0 : 0.8;
      const comp = ac.createDynamicsCompressor();
      out.connect(comp).connect(ac.destination);
      tone(0, 38, 4.8, 0.5);
      tone(0, 1760, 3, 0.03);
      for (let s = 4; s < 8; s += 1) { tone(s, 520, 0.5, 0.12, 'triangle', 180); tone(s, 1310, 0.35, 0.05, 'square', 900); tone(s, 70, 0.6, 0.4, 'sine', 40); }
      for (let s = 8; s < 15; s += 0.5) tone(s, 90, 0.3, 0.4, 'sine', 40);
      [220, 277, 330, 440].forEach((f, i) => tone(11 + i * 0.5, f, 5 - i * 0.5, 0.07, 'sawtooth', f * 1.5));
      for (let s = 15, d = 0.6; s < 24.6; s += d, d = Math.max(0.16, d * 0.93)) { tone(s, 110, 0.22, 0.35, 'sine', 55); tone(s, 880, 0.12, 0.03); }
      [220, 330, 440, 554, 659].forEach((f, i) => tone(21 + i * 0.35, f, 4 - i * 0.35, 0.08, 'triangle'));
      tone(26.4, 120, 4, 0.9, 'sine', 28);
      [110, 220, 277, 330, 440, 660].forEach(f => tone(26.4, f, 9, 0.08, 'triangle'));
    } catch (e) { ac = null; }
  }

  /* ---------- controls & clean handoff to existing ORBITQ Homepage ---------- */
  let mode = 'play', t0 = 0, dive0 = 0, shown = -1, exiting = false, rafId = null;
  const show = (id, on) => { const el = $(id); if (el) el.classList.toggle('off', !on); };
  function setMode(m) {
    mode = m;
    show('os-final', m === 'end');
    show('os-cap', false);
    show('os-skip', m === 'play');
    show('os-sound', true);
  }
  const now = () => performance.now() / 1000;

  function exitToHomepage() {
    if (exiting) return;
    exiting = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', size);
    if (ac) { try { ac.close(); } catch (e) {} ac = null; }
    if (document.activeElement && root.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    root.classList.add('os-exiting');
    root.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('intro-active');
    document.body.classList.remove('intro-active');
    setTimeout(() => root.remove(), 800);
  }

  $('os-skip').addEventListener('click', () => {
    if (ac) { try { ac.close(); } catch (e) {} ac = null; }
    exitToHomepage();
  });
  $('os-skip').addEventListener('touchend', e => {
    e.preventDefault();
    if (ac) { try { ac.close(); } catch (err) {} ac = null; }
    exitToHomepage();
  }, { passive: false });
  $('os-enter').onclick = () => {
    if (still.matches) { exitToHomepage(); return; }
    dive0 = now();
    setMode('dive');
    if (ac && !muted) tone(0, 80, 2.0, 0.6, 'sine', 600);
  };
  const toggleSound = e => {
    if (e && e.type === 'touchend') e.preventDefault();
    muted = !muted;
    const btn = $('os-sound');
    if (!muted) {
      if (!ac) { try { score(); } catch (err) { ac = null; } }
      else if (ac.state === 'suspended' && typeof ac.resume === 'function') ac.resume().catch(() => {});
      if (out) out.gain.value = 0.8;
    } else if (out) {
      out.gain.value = 0;
    }
    if (btn) {
      btn.textContent = muted ? 'Sound off' : 'Sound on';
      btn.setAttribute('aria-pressed', String(!muted));
    }
  };
  $('os-sound').addEventListener('click', toggleSound);
  $('os-sound').addEventListener('touchend', toggleSound, { passive: false });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !exiting) exitToHomepage();
  });

  function frame() {
    if (exiting) return;
    const real = now();
    const t = real - t0;
    let dive = 0, fl = 0;

    if (mode === 'dive') {
      dive = real - dive0;
      fl = ease((dive - 1.15) / 0.65);
      if (dive > 1.85) {
        if (gl) render(t, real, dive);
        $('os-flash').style.opacity = String(fl);
        exitToHomepage();
        return;
      }
    } else if (t > 26.3 && t < 28.4 && !still.matches) {
      fl = t < 26.5 ? (t - 26.3) / 0.2 : 1 - ease((t - 26.5) / 1.9);
    }

    if (gl) render(t, still.matches ? 0 : real, dive);
    $('os-flash').style.opacity = String(fl);

    if (mode === 'play') {
      let n = S.length - 1;
      while (n && t < S[n][0]) n--;
      if (n !== shown) {
        shown = n;
        if (S[n][4]) {
          $('os-cap').querySelector('h2').textContent = S[n][4];
          $('os-cap').querySelector('p').textContent = S[n][5];
        }
      }
      show('os-cap', !!S[n][4] && t - S[n][0] > 0.7 && (S[n + 1] ? S[n + 1][0] - t > 0.2 : true));
      if (t > DONE) setMode('end');
    }
    rafId = requestAnimationFrame(frame);
  }

  document.documentElement.classList.add('intro-active');
  document.body.classList.add('intro-active');
  if (!gl) {
    exitToHomepage();
    return;
  }
  // Auto-start immediately (muted by default; user can unmute with Sound off toggle).
  t0 = now();
  if (still.matches) t0 -= DONE + 2;
  setMode('play');
  frame();
})();
