/* ORBITQ — Real-time Procedural 5-Act Cinematic Portal Intro + Live Holographic Hero + 13-Agent Catalog */

(() => {
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const easeInCubic = t => t * t * t;
  const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const seg = (t, a, b) => clamp01((t - a) / (b - a));

  /* =========================================================================
     1. PROCEDURAL 5-ACT CINEMATIC INTRO (~10.5s + 0.95s smooth dissolve)
     Blends: Awakening + Cosmic Doors + Quantum Gateway + Infinite Zoom +
             Starship Warp + Agent Universe Reveal + Smooth Arrival
     ========================================================================= */
  const root = document.getElementById('gateway-intro');
  if (root) {
    const canvas = document.getElementById('gateway-canvas');
    const ctx = canvas.getContext('2d');
    const caption = root.querySelector('.gateway-scene-caption');
    const progressBar = root.querySelector('.gateway-progress i');
    const skipBtn = root.querySelector('#gateway-skip');
    const soundBtn = root.querySelector('#gateway-sound');
    const audio = root.querySelector('#gateway-intro-audio');
    const worldsWrap = root.querySelector('.gateway-worlds-reveal');
    const worldEls = Array.from(root.querySelectorAll('.gw-world'));
    const brand = root.querySelector('.gateway-brand');

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DURATION = 10500; // 10.5s narrative + 0.95s crossfade exit

    let W = 0, H = 0, DPR = 1;
    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(W * DPR));
      canvas.height = Math.max(1, Math.floor(H * DPR));
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize);

    // Deterministic pseudo-random for silky consistent visuals
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // 420 3D warp stars & data streaks
    const stars = Array.from({ length: 420 }, () => ({
      x: (rand() - 0.5) * 2.4,
      y: (rand() - 0.5) * 2.4,
      z: rand() * 1.4 + 0.05,
      size: rand() * 1.7 + 0.4,
      hue: rand() > 0.62 ? 255 : rand() > 0.28 ? 196 : 218,
      speed: 0.65 + rand() * 0.9
    }));

    // 7 distinct AI world nodes for Act IV reveal (angles balanced so labels never overlap)
    const universeWorlds = [
      { angle: -2.55, distX: 0.34, distY: 0.25, r: 15, c1: '#8ef2ff', c2: '#2d7dff' }, // Audit
      { angle: -1.98, distX: 0.24, distY: 0.31, r: 13, c1: '#d8e6ff', c2: '#6b8bff' }, // Build
      { angle: -0.62, distX: 0.33, distY: 0.26, r: 15, c1: '#e4ccff', c2: '#9a63ff' }, // Secure
      { angle: -1.57, distX: 0.10, distY: 0.33, r: 12, c1: '#c6fbff', c2: '#42c8ff' }, // Evaluate
      { angle:  0.02, distX: 0.36, distY: 0.20, r: 14, c1: '#cfe4ff', c2: '#5587ff' }, // Operate
      { angle:  0.72, distX: 0.30, distY: 0.24, r: 13, c1: '#f0d0ff', c2: '#be63ff' }, // Simulate
      { angle:  2.42, distX: 0.31, distY: 0.24, r: 14, c1: '#c7fff4', c2: '#39d8c0' }  // Learn
    ];

    // Background ambient dust particles
    const ambientNodes = Array.from({ length: 58 }, () => ({
      x: (rand() - 0.5) * 1.7,
      y: (rand() - 0.5) * 1.3,
      r: rand() * 2 + 0.7,
      phase: rand() * Math.PI * 2,
      hue: rand() > 0.5 ? 198 : 262
    }));

    const acts = [
      { start: 0.0, text: 'THE AWAKENING' },
      { start: 2.0, text: 'COSMIC DOORS · QUANTUM GATEWAY' },
      { start: 4.6, text: 'HYPERSPACE TRANSIT' },
      { start: 7.1, text: 'AGENT UNIVERSE REVEAL' },
      { start: 9.4, text: 'WELCOME TO ORBITQ' }
    ];

    let finished = false;
    let rafId = null;
    let startTime = null;
    let lastCaption = '';
    let soundOn = false;
    let worldsLit = false;
    let worldTimers = [];

    function stopAudio() {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch (e) {}
    }

    function setSoundUI(on, unavailable) {
      soundOn = on;
      soundBtn.setAttribute('aria-pressed', String(on));
      if (unavailable) {
        soundBtn.textContent = '♫ Sound unavailable';
        soundBtn.setAttribute('aria-label', 'Intro sound unavailable');
        return;
      }
      soundBtn.textContent = on ? '♫ Sound on' : '♫ Sound off';
      soundBtn.setAttribute('aria-label', on ? 'Mute intro sound' : 'Unmute intro sound');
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

    // Muted by default, zero autoplay attempt
    audio.muted = true;
    setSoundUI(false);
    soundBtn.addEventListener('click', toggleSound);

    function end() {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(rafId);
      worldTimers.forEach(clearTimeout);
      worldTimers = [];
      stopAudio();
      window.removeEventListener('resize', resize);
      root.classList.add('is-exiting');
      root.setAttribute('aria-hidden', 'true');
      document.documentElement.classList.remove('intro-active');
      document.body.classList.remove('intro-active');
      document.body.classList.add('portal-arrived');
      setTimeout(() => root.remove(), 950);
    }

    skipBtn.addEventListener('click', end);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !finished) end();
    });

    function triggerWorlds() {
      if (worldsLit) return;
      worldsLit = true;
      if (worldsWrap) worldsWrap.classList.add('is-active');
      worldEls.forEach((el, idx) => {
        worldTimers.push(setTimeout(() => {
          if (!finished) el.classList.add('is-lit');
        }, idx * 190));
      });
    }

    function drawFrame(now) {
      if (finished) return;
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const sec = elapsed / 1000;
      const prog = clamp01(elapsed / DURATION);

      if (progressBar) progressBar.style.width = (prog * 100).toFixed(2) + '%';

      // Smooth caption update (no blank gap between acts)
      let activeCaption = acts[0].text;
      for (let i = 0; i < acts.length; i++) {
        if (sec >= acts[i].start) activeCaption = acts[i].text;
      }
      if (activeCaption !== lastCaption && caption) {
        lastCaption = activeCaption;
        caption.textContent = activeCaption;
      }

      if (sec >= 7.15) triggerWorlds();
      if (brand) brand.classList.toggle('is-revealed', sec >= 8.95);

      const cx = W * 0.5;
      const cy = H * 0.49;
      const minDim = Math.min(W, H);

      // Compute phase envelopes
      const awakenP = seg(sec, 0.0, 2.0);
      const doorP = easeInOutCubic(seg(sec, 2.0, 4.7));
      const warpIn = easeInCubic(seg(sec, 4.3, 5.7));
      const warpOut = easeOutCubic(seg(sec, 6.7, 7.6));
      const warp = clamp01(warpIn * (1 - warpOut));
      const universeP = easeOutCubic(seg(sec, 6.95, 8.7));
      const arriveP = easeInOutCubic(seg(sec, 9.4, 10.5));

      // Background cosmic fill (deep dark -> rich indigo -> subtle deep space)
      const bgGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.85);
      const glowAlpha = 0.08 + 0.28 * doorP + 0.25 * warp + 0.22 * universeP;
      bgGrad.addColorStop(0, `rgba(26, 52, 128, ${glowAlpha.toFixed(3)})`);
      bgGrad.addColorStop(0.45, `rgba(10, 16, 44, ${(0.5 + 0.45 * universeP).toFixed(3)})`);
      bgGrad.addColorStop(1, '#02040a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // 1. Starfield & Hyperspace Streaks
      const starSpeed = 0.002 + warp * 0.068 + doorP * 0.006;
      const streakFactor = 1 + warp * 24;
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= starSpeed * s.speed;
        if (s.z <= 0.04) {
          s.z = 1.45;
        }
        const px = (s.x / s.z) * W * 0.45;
        const py = (s.y / s.z) * H * 0.45;
        const prevZ = s.z + starSpeed * s.speed * streakFactor;
        const ox = (s.x / prevZ) * W * 0.45;
        const oy = (s.y / prevZ) * H * 0.45;
        const alpha = clamp01((1.45 - s.z) / 1.1) * (0.35 + 0.65 * Math.max(awakenP, warp, universeP));
        if (warp > 0.08) {
          ctx.strokeStyle = `hsla(${s.hue}, 96%, 76%, ${(alpha * (0.5 + warp * 0.5)).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, (1.4 - s.z) * 1.9);
          ctx.beginPath();
          ctx.moveTo(ox, oy);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else {
          ctx.fillStyle = `hsla(${s.hue}, 92%, 86%, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.5, s.size * (1.2 - s.z * 0.6)), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 2. Act III Concentric Neural / Warp Tunnel Rings
      if (warp > 0.02) {
        ctx.save();
        ctx.translate(cx, cy);
        const ringCount = 9;
        for (let i = 0; i < ringCount; i++) {
          const cycle = ((sec * 2.4 + i / ringCount) % 1);
          const rr = Math.pow(cycle, 2.2) * Math.max(W, H) * 0.82;
          const a = Math.sin(cycle * Math.PI) * warp * 0.58;
          ctx.strokeStyle = i % 2 === 0 ? `rgba(74, 212, 255, ${a.toFixed(3)})` : `rgba(154, 110, 255, ${a.toFixed(3)})`;
          ctx.lineWidth = 1 + cycle * 2.6;
          ctx.beginPath();
          ctx.ellipse(0, 0, rr, rr * 0.72, sec * 0.35 + i * 0.25, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Act I — Awakening Spark & Radiating Pulses
      const sparkVis = clamp01(seg(sec, 0.05, 0.5) * (1 - seg(sec, 4.4, 5.2)));
      if (sparkVis > 0.01) {
        ctx.save();
        ctx.translate(cx, cy);
        // Radiating pulses
        for (let p = 0; p < 3; p++) {
          const pt = ((sec * 0.75 + p * 0.33) % 1);
          const pr = pt * minDim * 0.48;
          const pa = (1 - pt) * sparkVis * 0.55;
          ctx.strokeStyle = `rgba(98, 218, 255, ${pa.toFixed(3)})`;
          ctx.lineWidth = 1.6 * (1 - pt * 0.6);
          ctx.beginPath();
          ctx.arc(0, 0, pr, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Central spark glow
        const coreR = lerp(10, 96, easeOutCubic(awakenP)) + Math.sin(sec * 6) * 4;
        const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, coreR);
        sg.addColorStop(0, `rgba(255,255,255,${(sparkVis * 0.95).toFixed(3)})`);
        sg.addColorStop(0.18, `rgba(116,232,255,${(sparkVis * 0.8).toFixed(3)})`);
        sg.addColorStop(0.52, `rgba(104,98,255,${(sparkVis * 0.38).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(60,40,180,0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(0, 0, coreR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 4. Act II — Monumental Cosmic Doors + Synchronizing Quantum Gateway Rings
      const gateVis = clamp01(seg(sec, 1.5, 2.3) * (1 - seg(sec, 5.1, 6.0)));
      if (gateVis > 0.01) {
        const zoomScale = 1 + easeInCubic(seg(sec, 3.8, 5.8)) * 3.4;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(zoomScale, zoomScale);

        const baseR = minDim * 0.29;
        // Parting monumental cosmic doors (feathered gradients + beveled rim glow, no harsh wireframe)
        const doorW = minDim * 0.26;
        const doorH = minDim * 0.62;
        const split = doorP * minDim * 0.24;
        const doorAlpha = gateVis * (1 - seg(sec, 4.5, 5.4));
        if (doorAlpha > 0.01) {
          // Left door panel
          const lg = ctx.createLinearGradient(-split - doorW, 0, -split, 0);
          lg.addColorStop(0, `rgba(4, 7, 18, ${(doorAlpha * 0.0).toFixed(3)})`);
          lg.addColorStop(0.32, `rgba(8, 14, 34, ${(doorAlpha * 0.86).toFixed(3)})`);
          lg.addColorStop(1, `rgba(18, 30, 68, ${(doorAlpha * 0.96).toFixed(3)})`);
          ctx.fillStyle = lg;
          ctx.fillRect(-split - doorW, -doorH / 2, doorW, doorH);

          // Right door panel
          const rg = ctx.createLinearGradient(split, 0, split + doorW, 0);
          rg.addColorStop(0, `rgba(18, 30, 68, ${(doorAlpha * 0.96).toFixed(3)})`);
          rg.addColorStop(0.68, `rgba(8, 14, 34, ${(doorAlpha * 0.86).toFixed(3)})`);
          rg.addColorStop(1, `rgba(4, 7, 18, ${(doorAlpha * 0.0).toFixed(3)})`);
          ctx.fillStyle = rg;
          ctx.fillRect(split, -doorH / 2, doorW, doorH);

          // Glowing inner vertical edge accents (feathered top & bottom)
          [-split, split].forEach(edgeX => {
            const eg = ctx.createLinearGradient(0, -doorH / 2, 0, doorH / 2);
            eg.addColorStop(0, 'rgba(90, 210, 255, 0)');
            eg.addColorStop(0.25, `rgba(116, 228, 255, ${(doorAlpha * 0.75).toFixed(3)})`);
            eg.addColorStop(0.5, `rgba(235, 252, 255, ${(doorAlpha * 0.98).toFixed(3)})`);
            eg.addColorStop(0.75, `rgba(154, 110, 255, ${(doorAlpha * 0.75).toFixed(3)})`);
            eg.addColorStop(1, 'rgba(154, 110, 255, 0)');
            ctx.strokeStyle = eg;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(edgeX, -doorH / 2);
            ctx.lineTo(edgeX, doorH / 2);
            ctx.stroke();
          });

          // Soft feathered radial light escaping through the parting seam
          const beamW = 28 + doorP * minDim * 0.28;
          const beamH = doorH * 0.92;
          ctx.save();
          ctx.scale(1, beamH / beamW);
          const seam = ctx.createRadialGradient(0, 0, 1, 0, 0, beamW * 0.65);
          seam.addColorStop(0, `rgba(235, 252, 255, ${(doorAlpha * 0.9).toFixed(3)})`);
          seam.addColorStop(0.25, `rgba(92, 206, 255, ${(doorAlpha * 0.52).toFixed(3)})`);
          seam.addColorStop(0.62, `rgba(130, 92, 255, ${(doorAlpha * 0.18).toFixed(3)})`);
          seam.addColorStop(1, 'rgba(80, 60, 200, 0)');
          ctx.fillStyle = seam;
          ctx.beginPath();
          ctx.arc(0, 0, beamW * 0.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Segmented rotating Quantum Gateway rings
        for (let r = 0; r < 3; r++) {
          const rad = baseR * (0.72 + r * 0.17);
          const rot = sec * (r % 2 === 0 ? 0.55 : -0.42) + r * 1.1;
          ctx.save();
          ctx.rotate(rot);
          ctx.strokeStyle = r === 1
            ? `rgba(164, 118, 255, ${(gateVis * 0.85).toFixed(3)})`
            : `rgba(88, 222, 255, ${(gateVis * 0.9).toFixed(3)})`;
          ctx.lineWidth = r === 0 ? 2.6 : 1.7;
          ctx.setLineDash(r === 2 ? [16, 12] : [48, 16, 10, 14]);
          ctx.beginPath();
          ctx.arc(0, 0, rad, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // 5. Act III Exit Bloom
      const exitBloom = Math.exp(-Math.pow((sec - 6.85) / 0.34, 2));
      if (exitBloom > 0.02) {
        const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.58);
        bg.addColorStop(0, `rgba(230, 250, 255, ${(exitBloom * 0.72).toFixed(3)})`);
        bg.addColorStop(0.35, `rgba(92, 180, 255, ${(exitBloom * 0.42).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(92, 80, 255, 0)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
      }

      // 6. Act IV & V — Vast Interconnected Agent Universe
      if (universeP > 0.01) {
        ctx.save();
        ctx.translate(cx, cy);
        const scale = lerp(1.18, 1.0, arriveP);
        ctx.scale(scale, scale);

        // Soft ambient neural nodes
        ambientNodes.forEach(n => {
          const nx = n.x * W * 0.48;
          const ny = n.y * H * 0.46 + Math.sin(sec * 0.9 + n.phase) * 6;
          const a = universeP * (0.18 + 0.16 * Math.sin(sec * 1.4 + n.phase));
          ctx.fillStyle = `hsla(${n.hue}, 90%, 76%, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(nx, ny, n.r, 0, Math.PI * 2);
          ctx.fill();
        });

        // Subtle orbital network rings
        ctx.strokeStyle = `rgba(98, 182, 255, ${(universeP * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, minDim * 0.37, minDim * 0.19, -0.18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(164, 118, 255, ${(universeP * 0.24).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, minDim * 0.31, minDim * 0.24, 0.28, 0, Math.PI * 2);
        ctx.stroke();

        // Data streams & 7 glowing world orbs anchored directly to their HTML pills
        const maxRadX = Math.min(W * 0.40, minDim * 0.52);
        const maxRadY = Math.min(H * 0.34, minDim * 0.36);
        universeWorlds.forEach((w, idx) => {
          const wp = easeOutCubic(seg(sec, 7.05 + idx * 0.16, 8.2 + idx * 0.16));
          if (wp <= 0.01) return;
          const ang = w.angle + (sec - 7.0) * 0.03;
          const rx = Math.min(maxRadX, W * w.distX);
          const ry = Math.min(maxRadY, H * w.distY);
          const wx = Math.cos(ang) * rx;
          const wy = Math.sin(ang) * ry;

          // Curved data beam connecting orb to central hub
          const cpx = wx * 0.45 + Math.sin(sec + idx) * 14;
          const cpy = wy * 0.45 - 20;
          ctx.strokeStyle = `rgba(108, 214, 255, ${(wp * 0.38).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(cpx, cpy, wx, wy);
          ctx.stroke();

          // Traveling spark along the filament
          const st = (sec * 0.65 + idx * 0.17) % 1;
          const sx = (1 - st) * (1 - st) * 0 + 2 * (1 - st) * st * cpx + st * st * wx;
          const sy = (1 - st) * (1 - st) * 0 + 2 * (1 - st) * st * cpy + st * st * wy;
          ctx.fillStyle = `rgba(220, 250, 255, ${(wp * 0.9).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
          ctx.fill();

          // World orb
          const og = ctx.createRadialGradient(wx - w.r * 0.3, wy - w.r * 0.3, 1, wx, wy, w.r * 1.8);
          og.addColorStop(0, '#ffffff');
          og.addColorStop(0.28, w.c1);
          og.addColorStop(0.58, w.c2);
          og.addColorStop(1, 'rgba(60, 40, 180, 0)');
          ctx.globalAlpha = wp;
          ctx.fillStyle = og;
          ctx.beginPath();
          ctx.arc(wx, wy, w.r * 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;

          // Sync matching HTML pill directly below its orb (zero overlap, clamped inside viewport)
          const pill = worldEls[idx];
          if (pill) {
            const screenX = cx + wx * scale;
            const screenY = cy + wy * scale + (w.r * 1.5 + 16);
            const padX = W < 600 ? 52 : 68;
            const clampedX = Math.max(padX, Math.min(W - padX, screenX));
            const clampedY = Math.max(92, Math.min(H - 135, screenY));
            pill.style.left = clampedX.toFixed(1) + 'px';
            pill.style.top = clampedY.toFixed(1) + 'px';
            pill.style.right = 'auto';
            pill.style.bottom = 'auto';
            pill.style.transform = wp > 0.05 ? 'translate(-50%, -50%) scale(1)' : 'translate(-50%, -50%) scale(0.86)';
          }
        });

        // Luminous central ORBITQ hub
        const hr = minDim * 0.12;
        const hg = ctx.createRadialGradient(0, 0, 2, 0, 0, hr * 1.6);
        hg.addColorStop(0, `rgba(255,255,255,${(universeP * 0.92).toFixed(3)})`);
        hg.addColorStop(0.22, `rgba(98,220,255,${(universeP * 0.65).toFixed(3)})`);
        hg.addColorStop(0.52, `rgba(128,92,255,${(universeP * 0.32).toFixed(3)})`);
        hg.addColorStop(1, 'rgba(20,16,68,0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(0, 0, hr * 1.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      if (elapsed >= DURATION) {
        progressBar.style.width = '100%';
        end();
        return;
      }
      rafId = requestAnimationFrame(drawFrame);
    }

    document.documentElement.classList.add('intro-active');
    document.body.classList.add('intro-active');
    if (reduced) {
      caption.textContent = 'WELCOME TO ORBITQ';
      if (brand) brand.classList.add('is-revealed');
      triggerWorlds();
      setTimeout(end, 1300);
    } else {
      rafId = requestAnimationFrame(drawFrame);
    }
  }

  /* =========================================================================
     2. LIVE HOLOGRAPHIC HERO CANVAS (inspired by screendesign.jpeg)
     Monumental vertical gateway + glowing projector pedestal + 3D orbital rings
     ========================================================================= */
  const heroCanvas = document.getElementById('hero-universe-canvas');
  if (heroCanvas) {
    const hctx = heroCanvas.getContext('2d');
    const heroBox = heroCanvas.parentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let hw = 0, hh = 0, hdpr = 1;
    let pointerX = 0, pointerY = 0;

    function resizeHero() {
      const rect = heroBox.getBoundingClientRect();
      hdpr = Math.min(window.devicePixelRatio || 1, 2);
      hw = Math.max(1, rect.width);
      hh = Math.max(1, rect.height);
      heroCanvas.width = Math.floor(hw * hdpr);
      heroCanvas.height = Math.floor(hh * hdpr);
      hctx.setTransform(hdpr, 0, 0, hdpr, 0, 0);
    }
    resizeHero();
    window.addEventListener('resize', resizeHero);

    heroBox.addEventListener('pointermove', e => {
      const r = heroBox.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointerY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    heroBox.addEventListener('pointerleave', () => {
      pointerX = 0;
      pointerY = 0;
    });

    const dust = Array.from({ length: 48 }, (_, i) => ({
      x: (Math.sin(i * 12.9898) * 43758.5453) % 1,
      y: (Math.sin(i * 78.233) * 43758.5453) % 1,
      r: 0.7 + (i % 3) * 0.55,
      s: 0.4 + (i % 5) * 0.16,
      hue: i % 2 === 0 ? 196 : 262
    })).map(p => ({ ...p, x: Math.abs(p.x), y: Math.abs(p.y) }));

    function drawHero(now) {
      const t = now * 0.001;
      hctx.clearRect(0, 0, hw, hh);

      const cx = hw * 0.5 + pointerX * 8;
      const cy = hh * 0.46 + pointerY * 5;
      const scale = Math.min(hw / 560, hh / 420);
      const pedY = hh - 26 * scale;

      // Ambient holographic radial bloom
      const amb = hctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(hw, hh) * 0.58);
      amb.addColorStop(0, 'rgba(66, 146, 255, 0.24)');
      amb.addColorStop(0.45, 'rgba(120, 74, 255, 0.12)');
      amb.addColorStop(1, 'rgba(7, 11, 22, 0)');
      hctx.fillStyle = amb;
      hctx.fillRect(0, 0, hw, hh);

      // Rising subtle star/data particles
      dust.forEach((p, idx) => {
        const px = p.x * hw;
        const py = ((p.y - t * 0.03 * p.s) % 1 + 1) % 1 * hh;
        const a = 0.18 + 0.22 * Math.sin(t * 2 + idx);
        hctx.fillStyle = `hsla(${p.hue}, 95%, 78%, ${a.toFixed(3)})`;
        hctx.beginPath();
        hctx.arc(px, py, p.r, 0, Math.PI * 2);
        hctx.fill();
      });

      // Feathered volumetric upward light cone from pedestal (screendesign.jpeg signature)
      const coneTopW = 205 * scale;
      const coneBotW = 90 * scale;
      hctx.save();
      const coneV = hctx.createLinearGradient(cx, pedY, cx, cy - 130 * scale);
      coneV.addColorStop(0, 'rgba(92, 212, 255, 0.28)');
      coneV.addColorStop(0.45, 'rgba(98, 128, 255, 0.12)');
      coneV.addColorStop(1, 'rgba(140, 88, 255, 0)');
      hctx.filter = `blur(${Math.max(4, Math.round(10 * scale))}px)`;
      hctx.fillStyle = coneV;
      hctx.beginPath();
      hctx.moveTo(cx - coneBotW, pedY);
      hctx.lineTo(cx + coneBotW, pedY);
      hctx.lineTo(cx + coneTopW, cy - 130 * scale);
      hctx.lineTo(cx - coneTopW, cy - 130 * scale);
      hctx.closePath();
      hctx.fill();
      hctx.restore();

      // 3 crisp angled 3D orbital rings with moving data sparks
      const orbits = [
        { rx: 245 * scale, ry: 72 * scale, rot: -0.22, color: 'rgba(84, 200, 255, 0.44)', speed: 0.55 },
        { rx: 205 * scale, ry: 108 * scale, rot: 0.32, color: 'rgba(164, 118, 255, 0.40)', speed: -0.42 },
        { rx: 268 * scale, ry: 128 * scale, rot: -0.06, color: 'rgba(96, 174, 255, 0.25)', speed: 0.31 }
      ];
      orbits.forEach((o, i) => {
        hctx.save();
        hctx.translate(cx, cy + 6 * scale);
        hctx.rotate(o.rot);
        hctx.strokeStyle = o.color;
        hctx.lineWidth = 1.2;
        hctx.beginPath();
        hctx.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2);
        hctx.stroke();

        // Orbiting glowing spark dot
        const a = t * o.speed + i * 2.1;
        const sx = Math.cos(a) * o.rx;
        const sy = Math.sin(a) * o.ry;
        const sp = hctx.createRadialGradient(sx, sy, 0, sx, sy, 11 * scale);
        sp.addColorStop(0, '#ffffff');
        sp.addColorStop(0.35, i === 1 ? '#b68aff' : '#64e2ff');
        sp.addColorStop(1, 'rgba(80,140,255,0)');
        hctx.fillStyle = sp;
        hctx.beginPath();
        hctx.arc(sx, sy, 11 * scale, 0, Math.PI * 2);
        hctx.fill();
        hctx.restore();
      });

      // Monumental vertical dimensional portal arch
      const pw = 186 * scale;
      const ph = 248 * scale;
      const px = cx - pw / 2;
      const py = cy - ph / 2 - 4 * scale;
      const topR = pw / 2;
      const botR = 24 * scale;

      function traceArch(inset) {
        const x = px + inset;
        const y = py + inset;
        const w = pw - inset * 2;
        const h = ph - inset * 2;
        const tr = Math.max(12, topR - inset);
        const br = Math.max(8, botR - inset);
        hctx.beginPath();
        hctx.moveTo(x, y + h - br);
        hctx.lineTo(x, y + tr);
        hctx.arc(x + w / 2, y + tr, tr, Math.PI, 0, false);
        hctx.lineTo(x + w, y + h - br);
        hctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
        hctx.lineTo(x + br, y + h);
        hctx.quadraticCurveTo(x, y + h, x, y + h - br);
        hctx.closePath();
      }

      // Outer obsidian glow frame
      hctx.save();
      traceArch(0);
      const frameGrad = hctx.createLinearGradient(px, py, px + pw, py + ph);
      frameGrad.addColorStop(0, '#7ef0ff');
      frameGrad.addColorStop(0.4, '#4472ff');
      frameGrad.addColorStop(0.75, '#9f6cff');
      frameGrad.addColorStop(1, '#4cd2ff');
      hctx.fillStyle = 'rgba(6, 12, 30, 0.88)';
      hctx.fill();
      hctx.strokeStyle = frameGrad;
      hctx.lineWidth = 2.6 * scale;
      hctx.shadowColor = 'rgba(72, 186, 255, 0.55)';
      hctx.shadowBlur = 22 * scale;
      hctx.stroke();
      hctx.restore();

      // Inner swirling dimensional core
      hctx.save();
      traceArch(11 * scale);
      hctx.clip();
      const coreGrad = hctx.createRadialGradient(cx, cy - 10 * scale, 6, cx, cy, ph * 0.62);
      coreGrad.addColorStop(0, 'rgba(130, 226, 255, 0.52)');
      coreGrad.addColorStop(0.28, 'rgba(70, 92, 232, 0.48)');
      coreGrad.addColorStop(0.68, 'rgba(18, 18, 60, 0.94)');
      coreGrad.addColorStop(1, '#040816');
      hctx.fillStyle = coreGrad;
      hctx.fillRect(px, py, pw, ph);

      // Rotating energy swirl inside portal
      hctx.translate(cx, cy);
      hctx.rotate(t * 0.32);
      for (let k = 0; k < 4; k++) {
        hctx.rotate(Math.PI / 2);
        const sg = hctx.createLinearGradient(0, 0, pw * 0.7, 0);
        sg.addColorStop(0, 'rgba(120, 232, 255, 0.28)');
        sg.addColorStop(0.6, 'rgba(154, 108, 255, 0.14)');
        sg.addColorStop(1, 'rgba(100, 120, 255, 0)');
        hctx.fillStyle = sg;
        hctx.beginPath();
        hctx.moveTo(0, 0);
        hctx.arc(0, 0, pw * 0.85, -0.35, 0.35);
        hctx.closePath();
        hctx.fill();
      }
      hctx.restore();

      // Dark center scrim behind ORBITQ wordmark for razor-sharp readability
      const scrim = hctx.createRadialGradient(cx, cy - 6 * scale, 8 * scale, cx, cy - 6 * scale, 72 * scale);
      scrim.addColorStop(0, 'rgba(4, 8, 24, 0.82)');
      scrim.addColorStop(0.62, 'rgba(4, 8, 24, 0.45)');
      scrim.addColorStop(1, 'rgba(4, 8, 24, 0)');
      hctx.fillStyle = scrim;
      hctx.beginPath();
      hctx.arc(cx, cy - 6 * scale, 72 * scale, 0, Math.PI * 2);
      hctx.fill();

      // Crisp inner rim highlight
      hctx.save();
      traceArch(11 * scale);
      hctx.strokeStyle = 'rgba(176, 238, 255, 0.45)';
      hctx.lineWidth = 1.2 * scale;
      hctx.stroke();
      hctx.restore();

      // Grounded Holographic Projector Pedestal (screendesign.jpeg)
      const pedW = 148 * scale;
      const pedH = 22 * scale;
      // Floor shadow
      const shGrad = hctx.createRadialGradient(cx, pedY + 8 * scale, 4, cx, pedY + 8 * scale, pedW * 1.15);
      shGrad.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
      shGrad.addColorStop(0.65, 'rgba(16, 42, 108, 0.25)');
      shGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      hctx.fillStyle = shGrad;
      hctx.beginPath();
      hctx.ellipse(cx, pedY + 8 * scale, pedW * 1.15, pedH * 1.35, 0, 0, Math.PI * 2);
      hctx.fill();

      // Outer base plate
      hctx.fillStyle = 'rgba(10, 18, 42, 0.94)';
      hctx.strokeStyle = 'rgba(92, 200, 255, 0.65)';
      hctx.lineWidth = 1.6 * scale;
      hctx.beginPath();
      hctx.ellipse(cx, pedY, pedW, pedH, 0, 0, Math.PI * 2);
      hctx.fill();
      hctx.stroke();

      // Middle glowing ring
      hctx.strokeStyle = 'rgba(164, 118, 255, 0.78)';
      hctx.lineWidth = 1.4 * scale;
      hctx.beginPath();
      hctx.ellipse(cx, pedY, pedW * 0.68, pedH * 0.68, 0, 0, Math.PI * 2);
      hctx.stroke();

      // Hot glowing emitter core
      const pulse = 0.9 + 0.1 * Math.sin(t * 3.2);
      const em = hctx.createRadialGradient(cx, pedY, 1, cx, pedY, pedW * 0.42 * pulse);
      em.addColorStop(0, 'rgba(235, 252, 255, 0.98)');
      em.addColorStop(0.35, 'rgba(92, 214, 255, 0.82)');
      em.addColorStop(0.7, 'rgba(130, 88, 255, 0.35)');
      em.addColorStop(1, 'rgba(130, 88, 255, 0)');
      hctx.fillStyle = em;
      hctx.beginPath();
      hctx.ellipse(cx, pedY, pedW * 0.42 * pulse, pedH * 0.46 * pulse, 0, 0, Math.PI * 2);
      hctx.fill();

      if (!reduced) requestAnimationFrame(drawHero);
    }

    requestAnimationFrame(drawHero);
  }
})();

/* =========================================================================
   3. RESTORED ORBITQ 13-AGENT CATALOG & FILTER LOGIC (exact URLs & metadata)
   ========================================================================= */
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
