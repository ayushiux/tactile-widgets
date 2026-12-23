/* global lucide */
(() => {
  const S = 720;

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function getCtx(id) {
    const el = document.getElementById(id);
    return el ? el.getContext('2d') : null;
  }

  function canvasCoords(canvas, e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * S,
      y: ((e.clientY - r.top) / r.height) * S,
    };
  }

  function pulseButton(btn) {
    btn.classList.add('pressed');
    if (!btn.querySelector('.tap-ring')) {
      const ring = document.createElement('span');
      ring.className = 'tap-ring';
      btn.appendChild(ring);
    }
    btn.classList.remove('ring-pop');
    void btn.offsetWidth;
    btn.classList.add('ring-pop');
    setTimeout(() => btn.classList.remove('pressed'), 210);
  }

  function getBtnCanvasPos(canvas, btn) {
    const cr = canvas.getBoundingClientRect();
    const br = btn.getBoundingClientRect();
    if (!cr.width || !br.width) return { x: 585, y: 112 };
    return {
      x: ((br.left + br.width * 0.5 - cr.left) / cr.width) * S,
      y: ((br.bottom - cr.top) / cr.height) * S,
    };
  }

  // =========================================================================
  // 1. MELTING ICE BLOCK — Focus Timer (Thermal melt + puddle ripples + frost)
  // =========================================================================
  const iceCanvas = document.getElementById('c-ice');
  const iceCtx = getCtx('c-ice');
  const iceBtn = document.getElementById('btn-ice');
  const iceSub = document.getElementById('sub-ice');

  const ice = {
    paused: false,
    frost: 0,
    secondsLeft: 18 * 60 + 42,
    totalSeconds: 25 * 60,
    meltRatio: 0.28,
    frostSparks: [],
    drops: [
      { x: 204, y: 340, vy: 58, r: 8.5 },
      { x: 332, y: 468, vy: 74, r: 9.5 },
      { x: 522, y: 310, vy: 64, r: 8.0 },
      { x: 446, y: 500, vy: 82, r: 9.0 },
    ],
    puddleRings: [
      { x: 212, y: 586, r: 22, life: 0.7 },
      { x: 454, y: 594, r: 44, life: 0.45 },
    ],
    flecks: [
      [90, 170, 5.5, '#b5c6d4'], [165, 220, 4, '#ffffff'], [590, 180, 6.5, '#b4c5d3'],
      [640, 290, 4, '#ffffff'], [80, 470, 5, '#acc0cf'], [620, 490, 7, '#b4c5d4'],
      [140, 610, 5, '#ffffff'], [540, 645, 6, '#a5bacb'], [310, 150, 4, '#b8c8d6'],
      [470, 200, 5, '#ffffff'], [610, 385, 4, '#a9bccb'], [115, 340, 6, '#c1d0dc'],
      [270, 665, 5, '#b6c7d5'], [652, 578, 5, '#ffffff'], [82, 260, 4.5, '#ffffff'],
    ],
  };

  function toggleIcePause() {
    ice.paused = !ice.paused;
    pulseButton(iceBtn);
    iceSub.textContent = ice.paused ? 'Frosted & paused' : 'Deep work block';
    iceBtn.innerHTML = `<i data-lucide="${ice.paused ? 'play' : 'pause'}"></i><span>${ice.paused ? 'Resume' : 'Pause'}</span>`;
    lucide.createIcons();
    const bp = getBtnCanvasPos(iceCanvas, iceBtn);
    for (let i = 0; i < 14; i++) {
      ice.frostSparks.push({
        x: bp.x + (Math.random() - 0.5) * 56,
        y: bp.y + 4,
        vx: -85 - Math.random() * 140,
        vy: 90 + Math.random() * 130,
        r: 4.5 + Math.random() * 5,
        life: 1,
        frost: ice.paused,
      });
    }
  }
  if (iceBtn && iceCanvas) {
    iceBtn.addEventListener('click', toggleIcePause);
    iceCanvas.addEventListener('pointerdown', (e) => {
      const pt = canvasCoords(iceCanvas, e);
      ice.puddleRings.push({ x: Math.max(150, Math.min(570, pt.x)), y: 586, r: 8, life: 1 });
    });
  }

  function traceIceBlock(ctx, t, topY, botY, inset) {
    const wave = Math.sin(t * 1.4) * 5;
    const lx = 152 + inset;
    const rx = 568 - inset;
    ctx.beginPath();
    ctx.moveTo(lx + 10, topY + 26);
    ctx.bezierCurveTo(lx + 24, topY - 4, 268, topY + 12 + wave, 356, topY + 2 - wave * 0.6);
    ctx.bezierCurveTo(446, topY - 10, rx - 24, topY + 2, rx - 8, topY + 30);
    ctx.bezierCurveTo(rx + 12, topY + 78, rx + 4, botY - 56, rx - 12, botY - 12);
    ctx.bezierCurveTo(rx - 30, botY + 26, 444, botY + 32, 360, botY + 32);
    ctx.bezierCurveTo(270, botY + 32, lx + 28, botY + 26, lx + 10, botY - 12);
    ctx.bezierCurveTo(lx - 8, botY - 56, lx - 10, topY + 78, lx + 10, topY + 26);
    ctx.closePath();
  }

  function updateAndDrawIce(t, dt) {
    const ctx = iceCtx;
    ice.frost += ((ice.paused ? 1 : 0) - ice.frost) * Math.min(1, dt * 5.5);
    if (!ice.paused) {
      ice.secondsLeft = Math.max(0, ice.secondsLeft - dt * 1.8);
      if (ice.secondsLeft <= 15) ice.secondsLeft = 24 * 60;
    }
    const progress = 1 - ice.secondsLeft / ice.totalSeconds;
    const meltVis = 0.24 + 0.14 * Math.sin(t * 0.55) + progress * 0.26;
    const topY = 212 + meltVis * 92;
    const botY = 562;
    const inset = meltVis * 22;

    // Sunlit pale slate-terrazzo stone backdrop
    const bg = ctx.createLinearGradient(0, 0, S, S);
    bg.addColorStop(0, '#f1f6fa');
    bg.addColorStop(0.55, '#dfe9f1');
    bg.addColorStop(1, '#cddbe6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    ice.flecks.forEach(([x, y, r, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.68, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Gently drifting sunlit window shaft
    ctx.save();
    ctx.translate(S * 0.5 + Math.sin(t * 0.4) * 14, S * 0.45);
    ctx.rotate(-0.55);
    const ray = ctx.createLinearGradient(0, -160, 0, 160);
    ray.addColorStop(0, 'rgba(255,255,255,0)');
    ray.addColorStop(0.5, 'rgba(255,255,255,0.52)');
    ray.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = ray;
    ctx.fillRect(-520, -150, 1040, 300);
    ctx.restore();

    // Glossy expanding melt puddle
    const puddleW = 266 + meltVis * 60 + Math.sin(t * 1.6) * 5;
    const puddle = ctx.createRadialGradient(360, 586, 36, 360, 594, puddleW + 18);
    puddle.addColorStop(0, 'rgba(98, 198, 246, 0.56)');
    puddle.addColorStop(0.62, 'rgba(156, 222, 252, 0.36)');
    puddle.addColorStop(1, 'rgba(195, 235, 255, 0)');
    ctx.fillStyle = puddle;
    ctx.beginPath();
    ctx.ellipse(360, 590, puddleW, 72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(360, 586, puddleW - 34, 48, 0, 0.14, Math.PI - 0.14);
    ctx.stroke();

    // Animated drip rings on puddle
    for (let i = ice.puddleRings.length - 1; i >= 0; i--) {
      const pr = ice.puddleRings[i];
      pr.r += dt * (ice.paused ? 16 : 62);
      pr.life -= dt * 0.9;
      if (pr.life <= 0) {
        ice.puddleRings.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(255, 255, 255, ${pr.life * 0.75})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(pr.x, pr.y, pr.r, pr.r * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sculptural carved ice block body
    ctx.save();
    ctx.shadowColor = 'rgba(20, 62, 102, 0.20)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 18;
    traceIceBlock(ctx, t, topY, botY, inset);
    const iceG = ctx.createLinearGradient(148, topY, 570, botY + 34);
    iceG.addColorStop(0, 'rgba(236, 251, 255, 0.94)');
    iceG.addColorStop(0.32, 'rgba(164, 224, 252, 0.76)');
    iceG.addColorStop(0.72, 'rgba(92, 180, 232, 0.68)');
    iceG.addColorStop(1, 'rgba(58, 142, 206, 0.80)');
    ctx.fillStyle = iceG;
    ctx.fill();
    ctx.restore();

    // Clipped internal ice details: caustic facets, suspended brass daisy, bubbles, frost glaze
    ctx.save();
    traceIceBlock(ctx, t, topY, botY, inset);
    ctx.clip();

    // Inner crystalline bevel bands
    const facet = ctx.createLinearGradient(150, topY, 440, botY);
    facet.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    facet.addColorStop(0.35, 'rgba(255, 255, 255, 0)');
    facet.addColorStop(0.68, 'rgba(210, 245, 255, 0.26)');
    facet.addColorStop(1, 'rgba(22, 86, 146, 0.14)');
    ctx.fillStyle = facet;
    ctx.fillRect(120, topY - 20, 480, botY - topY + 60);

    // Suspended warm golden brass daisy rotating slowly inside the ice
    const cx = 452 - inset * 0.4;
    const cy = (topY + botY) * 0.5 + 14 + Math.sin(t * 1.3) * 5;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * (ice.paused ? 0.04 : 0.26));
    const charmGlow = ctx.createRadialGradient(0, 0, 8, 0, 0, 74);
    charmGlow.addColorStop(0, 'rgba(255, 212, 92, 0.62)');
    charmGlow.addColorStop(1, 'rgba(255, 212, 92, 0)');
    ctx.fillStyle = charmGlow;
    ctx.beginPath();
    ctx.arc(0, 0, 74, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      const pg = ctx.createLinearGradient(8, -10, 44, 10);
      pg.addColorStop(0, '#ffe680');
      pg.addColorStop(1, '#e89d1c');
      ctx.fillStyle = pg;
      ctx.strokeStyle = 'rgba(164, 98, 8, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(26, 0, 18.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#dc7e12';
    ctx.beginPath();
    ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 248, 208, 0.85)';
    ctx.beginPath();
    ctx.arc(-4.5, -4.5, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Trapped micro air-bubbles gently shimmering
    [[236, 336, 6], [262, 354, 3.6], [322, 492, 5.2], [385, 325, 4.6], [510, 496, 5.4], [220, 514, 4.2]].forEach(([bx, by, br], idx) => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.56)';
      ctx.beginPath();
      ctx.arc(bx, by + Math.sin(t * 1.4 + idx) * 2.5, br, 0, Math.PI * 2);
      ctx.fill();
    });

    // Glossy left specular edge highlight
    const edgeL = ctx.createLinearGradient(164 + inset, topY + 30, 210 + inset, botY);
    edgeL.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    edgeL.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
    ctx.fillStyle = edgeL;
    roundRect(ctx, 168 + inset, topY + 38, 26, Math.max(80, botY - topY - 62), 13);
    ctx.fill();

    // Frost veil when paused
    if (ice.frost > 0.02) {
      ctx.fillStyle = `rgba(242, 251, 255, ${ice.frost * 0.45})`;
      ctx.fillRect(120, topY - 20, 480, botY - topY + 60);
    }
    ctx.restore();

    // Crisp top glossy ice rim
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(168 + inset, topY + 32);
    ctx.bezierCurveTo(222, topY + 6, 308, topY + 12, 378, topY + 6);
    ctx.bezierCurveTo(458, topY + 2, 522 - inset, topY + 12, 548 - inset, topY + 34);
    ctx.stroke();
    ctx.restore();

    // Animated melting droplets sliding down into the puddle
    ice.drops.forEach((d, idx) => {
      if (!ice.paused) {
        d.y += d.vy * dt;
        if (d.y >= 588) {
          ice.puddleRings.push({ x: d.x, y: 588, r: 8, life: 1 });
          d.y = topY + 46 + (idx * 37) % 60;
          d.x = 192 + inset + ((idx * 108 + Math.sin(t + idx) * 28) % Math.max(120, 330 - inset * 2));
        }
      }
      ctx.fillStyle = 'rgba(238, 252, 255, 0.92)';
      ctx.beginPath();
      ctx.moveTo(d.x, d.y - d.r * 1.55);
      ctx.quadraticCurveTo(d.x + d.r, d.y, d.x, d.y + d.r);
      ctx.quadraticCurveTo(d.x - d.r, d.y, d.x, d.y - d.r * 1.55);
      ctx.fill();
      ctx.strokeStyle = 'rgba(66, 146, 206, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Live two-tone countdown straddling the melting ice block
    const mins = Math.floor(ice.secondsLeft / 60);
    const secs = Math.floor(ice.secondsLeft % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    function drawIceTimer(col) {
      ctx.save();
      ctx.font = '900 116px "Trebuchet MS", system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = col;
      ctx.fillText(timeStr, 72, 414);
      ctx.restore();
    }
    drawIceTimer('#142842');
    ctx.save();
    traceIceBlock(ctx, t, topY, botY, inset);
    ctx.clip();
    ctx.shadowColor = 'rgba(18, 66, 114, 0.30)';
    ctx.shadowBlur = 10;
    drawIceTimer('#ffffff');
    ctx.restore();

    // Frost crystals / melt mist streaming down from the top Pause/Resume pill
    for (let i = ice.frostSparks.length - 1; i >= 0; i--) {
      const sp = ice.frostSparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 120 * dt;
      sp.life -= dt * 1.35;
      if (sp.life <= 0) { ice.frostSparks.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = sp.life;
      ctx.translate(sp.x, sp.y);
      ctx.strokeStyle = sp.frost ? '#ffffff' : '#6cc6f5';
      ctx.fillStyle = sp.frost ? '#e6f7ff' : '#8ed6fb';
      ctx.lineWidth = 2.2;
      if (sp.frost) {
        for (let k = 0; k < 3; k++) {
          ctx.rotate(Math.PI / 3);
          ctx.beginPath();
          ctx.moveTo(-sp.r, 0);
          ctx.lineTo(sp.r, 0);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, sp.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Bottom minimalist progress bar
    ctx.fillStyle = 'rgba(20, 38, 61, 0.14)';
    roundRect(ctx, 78, 650, 564, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#1b5d96';
    roundRect(ctx, 78, 650, Math.max(24, 564 * (1 - progress)), 10, 5);
    ctx.fill();
  }

  // =========================================================================
  // 2. SUNLIT LAVA LAMP — True real-time Metaball Wax Physics!
  // =========================================================================
  const lavaCanvas = document.getElementById('c-lava');
  const lavaCtx = getCtx('c-lava');
  const lavaBtn = document.getElementById('btn-lava');
  const lavaSub = document.getElementById('sub-lava');
  const lavaMoodBtns = Array.from(document.querySelectorAll('#lava-moods .mood-chip'));

  const LAVA_THEMES = {
    calm: {
      sub: 'Calm & golden',
      bg: ['#181934', '#263052', '#4c4654'],
      heat: 'rgba(255, 224, 128, 0.65)',
      wax: [[255, 244, 166], [244, 178, 78], [218, 114, 72]],
      score: 74,
      speed: 0.72,
      numDark: '#231c36',
    },
    warm: {
      sub: 'Warm & steady',
      bg: ['#1b112c', '#3c1b3e', '#7c2b2f'],
      heat: 'rgba(255, 198, 72, 0.78)',
      wax: [[255, 232, 108], [255, 142, 54], [232, 56, 76]],
      score: 82,
      speed: 1.0,
      numDark: '#361026',
    },
    spark: {
      sub: 'High spark',
      bg: ['#19102e', '#461547', '#8c2254'],
      heat: 'rgba(255, 148, 212, 0.72)',
      wax: [[255, 236, 120], [255, 96, 122], [204, 42, 126]],
      score: 94,
      speed: 1.38,
      numDark: '#300b2a',
    },
  };

  const metaRes = 180;
  const metaCanvas = document.createElement('canvas');
  metaCanvas.width = metaRes;
  metaCanvas.height = metaRes;
  const metaCtx = metaCanvas.getContext('2d');
  const metaImg = metaCtx.createImageData(metaRes, metaRes);

  const lava = {
    mood: 'warm',
    score: 82,
    displayScore: 82,
    heatPulse: 0,
    sparks: [],
    blobs: [
      { x: 0.23, y: 0.48, r: 0.095, vx: 0.025, vy: -0.06, phase: 0.4 },
      { x: 0.54, y: 0.64, r: 0.130, vx: -0.02, vy: -0.05, phase: 1.8 },
      { x: 0.72, y: 0.40, r: 0.105, vx: -0.025, vy: 0.05, phase: 3.1 },
      { x: 0.42, y: 0.78, r: 0.115, vx: 0.02, vy: -0.04, phase: 4.5 },
      { x: 0.80, y: 0.79, r: 0.110, vx: -0.02, vy: -0.03, phase: 5.2 },
    ],
  };

  function pulseLavaHeat() {
    pulseButton(lavaBtn);
    lava.heatPulse = 1.0;
    lava.score = Math.min(99, lava.score + 4);
    lava.blobs.forEach((b, i) => {
      b.vy -= 0.09 + (i % 3) * 0.03;
    });
    const bp = getBtnCanvasPos(lavaCanvas, lavaBtn);
    for (let i = 0; i < 12; i++) {
      lava.sparks.push({
        x: bp.x + (Math.random() - 0.5) * 44,
        y: bp.y + 4,
        vx: -40 + (Math.random() - 0.5) * 120,
        vy: 140 + Math.random() * 140,
        r: 5 + Math.random() * 6,
        life: 1,
      });
    }
  }

  if (lavaBtn && lavaCanvas) {
    lavaBtn.addEventListener('click', pulseLavaHeat);
    lavaCanvas.addEventListener('pointerdown', pulseLavaHeat);
    lavaMoodBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        lava.mood = btn.dataset.mood;
        lava.score = LAVA_THEMES[lava.mood].score;
        lava.heatPulse = 0.85;
        lavaSub.textContent = LAVA_THEMES[lava.mood].sub;
        lavaMoodBtns.forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
  }

  function updateAndDrawLava(t, dt) {
    const ctx = lavaCtx;
    const th = LAVA_THEMES[lava.mood];
    lava.heatPulse *= Math.pow(0.18, dt);
    lava.displayScore += (lava.score - lava.displayScore) * Math.min(1, dt * 6);

    const spd = th.speed * (1 + lava.heatPulse * 1.1);
    lava.blobs.forEach((b) => {
      // Convection buoyancy: warm near bottom rises, cool near top sinks
      const buoyancy = b.y > 0.68 ? -0.11 : (b.y < 0.38 ? 0.11 : -0.01);
      b.vy += (buoyancy + Math.sin(t * 0.9 + b.phase) * 0.04) * spd * dt;
      b.vx += Math.cos(t * 0.7 + b.phase * 1.3) * 0.04 * spd * dt;
      b.vx *= Math.pow(0.45, dt);
      b.vy *= Math.pow(0.45, dt);
      b.x += b.vx * dt * 1.8;
      b.y += b.vy * dt * 1.8;
      if (b.x < 0.15) { b.x = 0.15; b.vx = Math.abs(b.vx); }
      if (b.x > 0.85) { b.x = 0.85; b.vx = -Math.abs(b.vx); }
      if (b.y < 0.34) { b.y = 0.34; b.vy = Math.abs(b.vy) * 0.8; }
      if (b.y > 0.87) { b.y = 0.87; b.vy = -Math.abs(b.vy) * 0.9; }
    });

    // Deep glass chamber gradient
    const bg = ctx.createLinearGradient(0, 0, 0, S);
    bg.addColorStop(0, th.bg[0]);
    bg.addColorStop(0.56, th.bg[1]);
    bg.addColorStop(1, th.bg[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Pulsing heater glow at base
    const heat = ctx.createRadialGradient(360, 720, 30, 360, 690, 420 + lava.heatPulse * 80);
    heat.addColorStop(0, th.heat);
    heat.addColorStop(0.5, 'rgba(255, 108, 62, 0.28)');
    heat.addColorStop(1, 'rgba(255, 92, 62, 0)');
    ctx.fillStyle = heat;
    ctx.fillRect(0, 0, S, S);

    // Fluted glass ribs
    for (let x = 36; x < S; x += 48) {
      const rib = ctx.createLinearGradient(x, 0, x + 22, 0);
      rib.addColorStop(0, 'rgba(255, 255, 255, 0)');
      rib.addColorStop(0.5, 'rgba(255, 240, 224, 0.06)');
      rib.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = rib;
      ctx.fillRect(x, 0, 22, S);
    }

    // Compute smooth real-time metaball field into offscreen buffer
    const data = metaImg.data;
    const [cTop, cMid, cBot] = th.wax;
    const floorBase = 0.86;
    for (let py = 0; py < metaRes; py++) {
      const ny = py / metaRes;
      for (let px = 0; px < metaRes; px++) {
        const nx = px / metaRes;
        // Bottom warm wax pool contribution
        const waveFloor = floorBase + Math.sin(nx * 6.2 + t * 1.1) * 0.028;
        let field = ny > waveFloor - 0.10 ? Math.max(0, (ny - (waveFloor - 0.10)) * 12.5) : 0;
        for (let k = 0; k < lava.blobs.length; k++) {
          const b = lava.blobs[k];
          const dx = nx - b.x;
          const dy = ny - b.y;
          field += (b.r * b.r) / (dx * dx + dy * dy + 0.0014);
        }
        const idx = (py * metaRes + px) * 4;
        if (field > 1.18) {
          const alpha = Math.min(1, (field - 1.18) * 16.0);
          const g = Math.max(0, Math.min(1, (ny - 0.28) / 0.68));
          let rCol, gCol, bCol;
          if (g < 0.5) {
            const u = g * 2;
            rCol = cTop[0] + (cMid[0] - cTop[0]) * u;
            gCol = cTop[1] + (cMid[1] - cTop[1]) * u;
            bCol = cTop[2] + (cMid[2] - cTop[2]) * u;
          } else {
            const u = (g - 0.5) * 2;
            rCol = cMid[0] + (cBot[0] - cMid[0]) * u;
            gCol = cMid[1] + (cBot[1] - cMid[1]) * u;
            bCol = cMid[2] + (cBot[2] - cMid[2]) * u;
          }
          // Subtle warm internal highlight without blowing out to white
          const core = Math.max(0, Math.min(1, (field - 2.1) * 0.14));
          data[idx] = Math.min(255, rCol + core * 28);
          data[idx + 1] = Math.min(255, gCol + core * 34);
          data[idx + 2] = Math.min(255, bCol + core * 14);
          data[idx + 3] = Math.round(alpha * 255);
        } else {
          data[idx + 3] = 0;
        }
      }
    }
    metaCtx.putImageData(metaImg, 0, 0);

    ctx.save();
    ctx.shadowColor = 'rgba(255, 118, 56, 0.52)';
    ctx.shadowBlur = 32;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(metaCanvas, 0, 0, S, S);
    ctx.restore();

    // Crisp glossy specular highlights riding each elevated blob
    lava.blobs.forEach((b) => {
      if (b.y < 0.72) {
        ctx.fillStyle = 'rgba(255, 252, 230, 0.46)';
        ctx.beginPath();
        ctx.ellipse(b.x * S - b.r * S * 0.24, b.y * S - b.r * S * 0.30, b.r * S * 0.24, b.r * S * 0.11, -0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Golden heat embers dropping directly from the top Warm button
    for (let i = lava.sparks.length - 1; i >= 0; i--) {
      const sp = lava.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt * 1.3;
      if (sp.life <= 0) { lava.sparks.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = sp.life;
      const eg = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, sp.r * 2);
      eg.addColorStop(0, '#fff7b8');
      eg.addColorStop(0.5, '#ff9c3b');
      eg.addColorStop(1, 'rgba(255, 110, 48, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Energy score numeral cleanly layered over the chamber
    ctx.save();
    ctx.shadowColor = 'rgba(24, 6, 22, 0.35)';
    ctx.shadowBlur = 18;
    ctx.font = '900 136px "Trebuchet MS", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff5e0';
    const sText = String(Math.round(lava.displayScore));
    ctx.fillText(sText, 58, 514);
    const nw = ctx.measureText(sText).width;
    ctx.font = '800 44px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText('%', 58 + nw + 10, 538);
    ctx.restore();
  }

  // =========================================================================
  // 3. APOTHECARY SAVINGS JAR — Rigid-body Marble, Coin & Gold Brick Drops!
  // =========================================================================
  const jarCanvas = document.getElementById('c-jar');
  const jarCtx = getCtx('c-jar');
  const jarBtn = document.getElementById('btn-jar');
  const jarSub = document.getElementById('sub-jar');

  const MARBLE_PALETTES = [
    ['#8fd0aa', '#297654'],
    ['#f7cb88', '#c67525'],
    ['#9bd4ea', '#2b7ba2'],
    ['#eba398', '#a8453a'],
    ['#d7c4ee', '#6e52a4'],
    ['#a0d8d0', '#31847e'],
  ];

  const jar = {
    amount: 720,
    goal: 1000,
    labelBounce: 0,
    items: [],
    flying: [],
  };

  function seedJarItems() {
    const initial = [
      { t: 'marble', x: 188, y: 582, r: 33, pal: 0 },
      { t: 'coin',   x: 254, y: 584, r: 29, rot: -0.2 },
      { t: 'marble', x: 318, y: 580, r: 34, pal: 1 },
      { t: 'marble', x: 388, y: 582, r: 33, pal: 2 },
      { t: 'coin',   x: 454, y: 584, r: 29, rot: 0.25 },
      { t: 'marble', x: 520, y: 580, r: 34, pal: 3 },
      { t: 'coin',   x: 204, y: 518, r: 29, rot: 0.14 },
      { t: 'marble', x: 268, y: 520, r: 34, pal: 5 },
      { t: 'brick',  x: 344, y: 522, r: 29, rot: -0.14, col: '#f2ba2c' },
      { t: 'marble', x: 422, y: 520, r: 34, pal: 4 },
      { t: 'marble', x: 492, y: 522, r: 33, pal: 0 },
      { t: 'marble', x: 196, y: 456, r: 32, pal: 2 },
      { t: 'marble', x: 264, y: 458, r: 33, pal: 3 },
      { t: 'coin',   x: 334, y: 458, r: 29, rot: 0.3 },
      { t: 'marble', x: 404, y: 456, r: 34, pal: 0 },
      { t: 'coin',   x: 472, y: 458, r: 29, rot: -0.22 },
      { t: 'marble', x: 526, y: 460, r: 31, pal: 1 },
      { t: 'coin',   x: 236, y: 398, r: 28, rot: -0.15 },
      { t: 'marble', x: 304, y: 398, r: 32, pal: 2 },
      { t: 'brick',  x: 378, y: 402, r: 28, rot: 0.12, col: '#559e64' },
      { t: 'marble', x: 452, y: 398, r: 32, pal: 1 },
    ];
    jar.items = initial.map((it) => ({
      ...it,
      vx: 0,
      vy: 0,
      vr: 0,
      rot: it.rot || 0,
    }));
  }
  seedJarItems();

  function dropSavingsItem() {
    pulseButton(jarBtn);
    jar.amount += 25;
    jar.labelBounce = 1;
    const rem = Math.max(0, jar.goal - jar.amount);
    jarSub.textContent = rem === 0 ? 'Tokyo goal reached!' : `$${rem} to goal`;

    if (jar.items.length > 29) jar.items.shift();
    const roll = jar.items.length % 4;
    const bp = getBtnCanvasPos(jarCanvas, jarBtn);
    const targetX = 330 + (Math.random() - 0.5) * 110;
    const kind = roll === 0 ? 'coin' : (roll === 3 ? 'brick' : 'marble');
    jar.flying.push({
      t: kind,
      x0: bp.x,
      y0: bp.y + 4,
      x1: targetX,
      y1: 204,
      prog: 0,
      r: kind === 'coin' ? 28 : (kind === 'brick' ? 28 : 32),
      pal: jar.items.length % MARBLE_PALETTES.length,
      col: jar.items.length % 2 === 0 ? '#f2ba2c' : '#5aa469',
      rot: 0,
    });
  }

  if (jarBtn && jarCanvas) {
    jarBtn.addEventListener('click', dropSavingsItem);
    jarCanvas.addEventListener('pointerdown', () => {
      jar.items.forEach((it) => {
        it.vy -= 140 + Math.random() * 140;
        it.vx += (Math.random() - 0.5) * 180;
        it.vr += (Math.random() - 0.5) * 4;
      });
    });
  }

  function jarBodyPath(ctx) {
    ctx.beginPath();
    ctx.moveTo(222, 186);
    ctx.lineTo(498, 186);
    ctx.quadraticCurveTo(506, 224, 548, 256);
    ctx.quadraticCurveTo(576, 278, 576, 326);
    ctx.lineTo(576, 560);
    ctx.quadraticCurveTo(576, 616, 514, 616);
    ctx.lineTo(206, 616);
    ctx.quadraticCurveTo(144, 616, 144, 560);
    ctx.lineTo(144, 326);
    ctx.quadraticCurveTo(144, 278, 172, 256);
    ctx.quadraticCurveTo(214, 224, 222, 186);
    ctx.closePath();
  }

  function updateAndDrawJar(t, dt) {
    const ctx = jarCtx;
    jar.labelBounce *= Math.pow(0.06, dt);

    for (let i = jar.flying.length - 1; i >= 0; i--) {
      const fl = jar.flying[i];
      fl.prog += dt * 3.1;
      fl.rot += dt * 9;
      if (fl.prog >= 1) {
        jar.items.push({
          t: fl.t,
          x: fl.x1,
          y: fl.y1,
          r: fl.r,
          pal: fl.pal,
          col: fl.col,
          vx: (fl.x1 - fl.x0) * 0.25,
          vy: 260,
          rot: fl.rot,
          vr: (Math.random() - 0.5) * 6,
        });
        jar.flying.splice(i, 1);
      }
    }

    // Lightweight 2D rigid-body circle solver inside the jar walls
    const g = 1180;
    for (let i = 0; i < jar.items.length; i++) {
      const a = jar.items[i];
      a.vy += g * dt;
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.vr * dt;
      a.vx *= Math.pow(0.32, dt);
      a.vr *= Math.pow(0.22, dt);

      // Jar side bounds narrow near the neck
      const leftWall = a.y < 270 ? 226 : 150;
      const rightWall = a.y < 270 ? 494 : 570;
      if (a.x - a.r < leftWall) { a.x = leftWall + a.r; a.vx = Math.abs(a.vx) * 0.42; }
      if (a.x + a.r > rightWall) { a.x = rightWall - a.r; a.vx = -Math.abs(a.vx) * 0.42; }
      if (a.y + a.r > 612) { a.y = 612 - a.r; a.vy = -Math.abs(a.vy) * 0.34; }
    }

    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < jar.items.length; i++) {
        for (let j = i + 1; j < jar.items.length; j++) {
          const a = jar.items[i];
          const b = jar.items[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const minD = a.r + b.r - 1.5;
          if (dist < minD) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minD - dist) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;
            const relV = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (relV < 0) {
              const imp = -relV * 0.62;
              a.vx -= nx * imp;
              a.vy -= ny * imp;
              b.vx += nx * imp;
              b.vy += ny * imp;
            }
          }
        }
      }
    }

    // Sunlit linen wall & wainscoting
    const bg = ctx.createLinearGradient(0, 0, 0, S);
    bg.addColorStop(0, '#f6f1e4');
    bg.addColorStop(0.76, '#ebe2cf');
    bg.addColorStop(1, '#dfd1b6');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(130, 110, 78, 0.10)';
    ctx.lineWidth = 2;
    for (let x = 60; x < S; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 590); ctx.stroke();
    }

    // Warm sunlit oak shelf
    const shelf = ctx.createLinearGradient(0, 588, 0, S);
    shelf.addColorStop(0, '#ceb38a');
    shelf.addColorStop(1, '#b6986d');
    ctx.fillStyle = shelf;
    ctx.fillRect(0, 588, S, 132);
    ctx.fillStyle = 'rgba(255, 250, 236, 0.48)';
    ctx.fillRect(0, 588, S, 5);

    ctx.fillStyle = 'rgba(72, 52, 24, 0.20)';
    ctx.beginPath();
    ctx.ellipse(360, 622, 214, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Apothecary jar contents clipped cleanly
    ctx.save();
    jarBodyPath(ctx);
    ctx.fillStyle = 'rgba(255, 255, 252, 0.56)';
    ctx.fill();
    ctx.clip();

    jar.items.forEach((item) => {
      ctx.save();
      ctx.translate(item.x, item.y);
      if (item.t === 'marble') {
        const [c1, c2] = MARBLE_PALETTES[item.pal % MARBLE_PALETTES.length];
        const mg = ctx.createRadialGradient(-item.r * 0.3, -item.r * 0.35, 3, 0, 0, item.r);
        mg.addColorStop(0, '#ffffff');
        mg.addColorStop(0.28, c1);
        mg.addColorStop(1, c2);
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(0, 0, item.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.48)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (item.t === 'coin') {
        ctx.rotate(item.rot);
        const cg = ctx.createLinearGradient(-item.r, -item.r, item.r, item.r);
        cg.addColorStop(0, '#fff2ad');
        cg.addColorStop(0.5, '#eab338');
        cg.addColorStop(1, '#a66b12');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, item.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8b570c';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 245, 198, 0.78)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, item.r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#885106';
        ctx.font = '800 22px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', 0, 1);
      } else {
        ctx.rotate(item.rot);
        const w = 52;
        const h = 30;
        ctx.fillStyle = item.col;
        ctx.strokeStyle = 'rgba(40, 32, 12, 0.45)';
        ctx.lineWidth = 2.4;
        roundRect(ctx, -w / 2, -h / 2, w, h, 5);
        ctx.fill();
        ctx.stroke();
        [-13, 13].forEach((sx) => {
          roundRect(ctx, sx - 8, -h / 2 - 7, 16, 8, 3);
          ctx.fill();
          ctx.stroke();
        });
      }
      ctx.restore();
    });

    // Glass jar specular vertical sheen
    const glassRefl = ctx.createLinearGradient(144, 0, 576, 0);
    glassRefl.addColorStop(0, 'rgba(255,255,255,0.56)');
    glassRefl.addColorStop(0.11, 'rgba(255,255,255,0.12)');
    glassRefl.addColorStop(0.86, 'rgba(255,255,255,0.06)');
    glassRefl.addColorStop(0.95, 'rgba(255,255,255,0.44)');
    glassRefl.addColorStop(1, 'rgba(255,255,255,0.1)');
    ctx.fillStyle = glassRefl;
    ctx.fillRect(144, 186, 432, 430);
    ctx.restore();

    // Jar rim & crisp outline
    ctx.save();
    jarBodyPath(ctx);
    ctx.strokeStyle = 'rgba(84, 72, 54, 0.36)';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    roundRect(ctx, 206, 174, 308, 22, 11);
    ctx.fill();
    ctx.strokeStyle = 'rgba(84, 72, 54, 0.36)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Apothecary label with gentle tactile bounce when money drops in
    const sc = 1 + jar.labelBounce * 0.05;
    ctx.save();
    ctx.translate(360, 314);
    ctx.scale(sc, sc);
    ctx.shadowColor = 'rgba(48, 36, 18, 0.16)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#fcf8ee';
    roundRect(ctx, -154, -56, 308, 112, 16);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#d8ccb2';
    ctx.lineWidth = 2.5;
    roundRect(ctx, -146, -48, 292, 96, 11);
    ctx.stroke();
    ctx.fillStyle = '#1d2a20';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 70px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillText(`$${jar.amount}`, 0, 4);
    ctx.restore();
    ctx.textAlign = 'left';

    // Render coins/marbles arcing visibly from the top + $25 pill into the open jar neck
    jar.flying.forEach((fl) => {
      const u = Math.min(1, fl.prog);
      const fx = fl.x0 + (fl.x1 - fl.x0) * u;
      const fy = fl.y0 + (fl.y1 - fl.y0) * (u * u) - Math.sin(u * Math.PI) * 34;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(fl.rot);
      if (fl.t === 'coin') {
        const cg = ctx.createLinearGradient(-fl.r, -fl.r, fl.r, fl.r);
        cg.addColorStop(0, '#fff2ad'); cg.addColorStop(0.5, '#eab338'); cg.addColorStop(1, '#a66b12');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(0, 0, fl.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#8b570c'; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.fillStyle = '#885106'; ctx.font = '800 22px Georgia, serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 1);
      } else if (fl.t === 'marble') {
        const [c1, c2] = MARBLE_PALETTES[fl.pal % MARBLE_PALETTES.length];
        const mg = ctx.createRadialGradient(-fl.r * 0.3, -fl.r * 0.35, 3, 0, 0, fl.r);
        mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.28, c1); mg.addColorStop(1, c2);
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(0, 0, fl.r, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = fl.col; ctx.strokeStyle = 'rgba(40,32,12,0.45)'; ctx.lineWidth = 2.4;
        roundRect(ctx, -26, -15, 52, 30, 5); ctx.fill(); ctx.stroke();
        [-13, 13].forEach((sx) => { roundRect(ctx, sx - 8, -22, 16, 8, 3); ctx.fill(); ctx.stroke(); });
      }
      ctx.restore();
    });
  }

  // =========================================================================
  // 4. TWILIGHT SOAP BUBBLES — Reverse-Gravity Buoyancy + Pop Sparks
  // =========================================================================
  const bubCanvas = document.getElementById('c-bubbles');
  const bubCtx = getCtx('c-bubbles');
  const bubBtn = document.getElementById('btn-bubbles');
  const bubSub = document.getElementById('sub-bubbles');

  const BUB_TINTS = [
    ['#9be2ff', '#e8b3ff'],
    ['#b4f0e8', '#b9c6ff'],
    ['#ffc4e8', '#95d9ff'],
    ['#c4f5d9', '#c5b8ff'],
    ['#a6dcff', '#ffdaab'],
  ];

  const sleep = {
    hours: 7.5,
    bubbles: [
      { x: 112, y: 242, r: 70, vx: 0, vy: 0, tint: 0, phase: 0.2 },
      { x: 246, y: 222, r: 76, vx: 0, vy: 0, tint: 1, phase: 1.1 },
      { x: 392, y: 224, r: 76, vx: 0, vy: 0, tint: 2, phase: 2.0 },
      { x: 534, y: 234, r: 74, vx: 0, vy: 0, tint: 3, phase: 3.2 },
      { x: 642, y: 274, r: 58, vx: 0, vy: 0, tint: 0, phase: 4.1 },
      { x: 176, y: 356, r: 66, vx: 0, vy: 0, tint: 2, phase: 1.7 },
      { x: 320, y: 348, r: 72, vx: 0, vy: 0, tint: 1, phase: 2.8 },
      { x: 472, y: 354, r: 72, vx: 0, vy: 0, tint: 4, phase: 3.9, moon: true },
      { x: 602, y: 378, r: 56, vx: 0, vy: 0, tint: 3, phase: 5.0 },
      { x: 246, y: 446, r: 46, vx: 0, vy: 0, tint: 0, phase: 0.8 },
      { x: 536, y: 454, r: 46, vx: 0, vy: 0, tint: 2, phase: 2.4 },
    ],
    risers: [
      { x: 450, y: 540, r: 28, speed: 46, tint: 0, phase: 0.5 },
      { x: 526, y: 620, r: 20, speed: 58, tint: 1, phase: 1.8 },
      { x: 604, y: 575, r: 16, speed: 52, tint: 2, phase: 3.1 },
    ],
    pops: [],
  };

  function addSleepHour() {
    pulseButton(bubBtn);
    sleep.hours = Math.min(10, Number((sleep.hours + 0.5).toFixed(1)));
    const rem = Math.max(0, 8 - sleep.hours);
    bubSub.textContent = rem <= 0 ? 'Sleep target met!' : `${Math.round(rem * 60)} min to target`;
    const bp = getBtnCanvasPos(bubCanvas, bubBtn);
    sleep.bubbles.push({
      x: bp.x - 10,
      y: bp.y + 38,
      r: 48 + Math.random() * 16,
      vx: -135 - Math.random() * 70,
      vy: 150,
      tint: Math.floor(Math.random() * BUB_TINTS.length),
      phase: Math.random() * 6,
    });
    sleep.pops.push({ x: bp.x, y: bp.y + 18, r: 16, life: 0.9 });
    if (sleep.bubbles.length > 15) {
      const idx = sleep.bubbles.findIndex((b) => !b.moon);
      if (idx >= 0) sleep.bubbles.splice(idx, 1);
    }
  }

  if (bubBtn && bubCanvas) {
    bubBtn.addEventListener('click', addSleepHour);
    bubCanvas.addEventListener('pointerdown', (e) => {
      const pt = canvasCoords(bubCanvas, e);
      for (let i = sleep.bubbles.length - 1; i >= 0; i--) {
        const b = sleep.bubbles[i];
        if (Math.hypot(pt.x - b.x, pt.y - b.y) < b.r) {
          sleep.pops.push({ x: b.x, y: b.y, r: b.r * 0.7, life: 1 });
          if (b.moon) {
            b.vy += 120;
          } else {
            sleep.bubbles.splice(i, 1);
          }
          return;
        }
      }
      addSleepHour();
    });
  }

  function drawIridescentBubble(ctx, b, t) {
    const [tintA, tintB] = BUB_TINTS[b.tint % BUB_TINTS.length];
    const wobX = 1 + Math.sin(t * 2.4 + b.phase) * 0.032;
    const wobY = 1 / wobX;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(wobX, wobY);

    const rg = ctx.createRadialGradient(-b.r * 0.28, -b.r * 0.28, b.r * 0.1, 0, 0, b.r);
    rg.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    rg.addColorStop(0.60, 'rgba(180, 214, 255, 0.08)');
    rg.addColorStop(0.85, tintA + '66');
    rg.addColorStop(1, tintB + 'cc');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();

    const rot = t * 0.6 + b.phase;
    const sg = ctx.createLinearGradient(Math.cos(rot) * -b.r, Math.sin(rot) * -b.r, Math.cos(rot) * b.r, Math.sin(rot) * b.r);
    sg.addColorStop(0, 'rgba(255, 255, 255, 0.88)');
    sg.addColorStop(0.5, tintA);
    sg.addColorStop(1, tintB);
    ctx.strokeStyle = sg;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Curved skylight reflection
    ctx.fillStyle = 'rgba(255, 255, 255, 0.76)';
    ctx.beginPath();
    ctx.ellipse(-b.r * 0.35, -b.r * 0.35, b.r * 0.22, b.r * 0.095, -0.7, 0, Math.PI * 2);
    ctx.fill();

    if (b.moon) {
      ctx.shadowColor = 'rgba(255, 224, 118, 0.72)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffea96';
      ctx.rotate(Math.sin(t * 1.4) * 0.14);
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0.35, Math.PI * 1.65, false);
      ctx.arc(10, -4, 19, Math.PI * 1.52, 0.48, true);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function updateAndDrawBubbles(t, dt) {
    const ctx = bubCtx;
    // Reverse-gravity buoyancy toward ceiling y = 148
    for (let i = 0; i < sleep.bubbles.length; i++) {
      const b = sleep.bubbles[i];
      b.vy -= 175 * dt;
      b.vx += Math.sin(t * 1.2 + b.phase) * 28 * dt;
      b.vx *= Math.pow(0.28, dt);
      b.vy *= Math.pow(0.28, dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y - b.r < 146) { b.y = 146 + b.r; b.vy = Math.abs(b.vy) * 0.25; }
      if (b.x - b.r < 22) { b.x = 22 + b.r; b.vx = Math.abs(b.vx) * 0.4; }
      if (b.x + b.r > S - 22) { b.x = S - 22 - b.r; b.vx = -Math.abs(b.vx) * 0.4; }
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < sleep.bubbles.length; i++) {
        for (let j = i + 1; j < sleep.bubbles.length; j++) {
          const a = sleep.bubbles[i];
          const b = sleep.bubbles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.001;
          const minD = a.r + b.r - 6;
          if (d < minD) {
            const nx = dx / d;
            const ny = dy / d;
            const push = (minD - d) * 0.45;
            a.x -= nx * push; a.y -= ny * push;
            b.x += nx * push; b.y += ny * push;
          }
        }
      }
    }

    // Deep twilight skylight ceramic tile wall
    const bg = ctx.createLinearGradient(0, 0, 0, S);
    bg.addColorStop(0, '#0f1a3c');
    bg.addColorStop(0.56, '#18295c');
    bg.addColorStop(1, '#253978');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(176, 204, 255, 0.09)';
    ctx.lineWidth = 2;
    for (let x = 72; x < S; x += 72) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke(); }
    for (let y = 72; y < S; y += 72) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke(); }

    const moonGlow = ctx.createRadialGradient(180 + Math.sin(t * 0.4) * 20, 140, 20, 280, 220, 440);
    moonGlow.addColorStop(0, 'rgba(164, 212, 255, 0.30)');
    moonGlow.addColorStop(1, 'rgba(164, 212, 255, 0)');
    ctx.fillStyle = moonGlow;
    ctx.fillRect(0, 0, S, S);

    // Twinkling twilight stars
    [[118, 560], [216, 634], [588, 520], [492, 628], [634, 608], [326, 660]].forEach(([sx, sy], i) => {
      const tw = 0.4 + 0.6 * Math.sin(t * 2.8 + i * 1.4);
      ctx.fillStyle = `rgba(226, 240, 255, ${tw})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 2.4 + tw * 1.6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Rising ambient soap bubbles from the bottom
    sleep.risers.forEach((rb) => {
      rb.y -= rb.speed * dt;
      if (rb.y < 450) {
        rb.y = 700 + Math.random() * 40;
        rb.x = 420 + Math.random() * 230;
      }
      drawIridescentBubble(ctx, { x: rb.x + Math.sin(t * 2 + rb.phase) * 10, y: rb.y, r: rb.r, tint: rb.tint, phase: rb.phase }, t);
    });

    sleep.bubbles.forEach((b) => drawIridescentBubble(ctx, b, t));

    // Pop mist rings
    for (let i = sleep.pops.length - 1; i >= 0; i--) {
      const p = sleep.pops[i];
      p.r += dt * 150;
      p.life -= dt * 2.2;
      if (p.life <= 0) { sleep.pops.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(220, 242, 255, ${p.life * 0.85})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Calm sleep readout
    ctx.fillStyle = '#f2f6ff';
    ctx.font = '900 120px "Trebuchet MS", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const hStr = sleep.hours.toFixed(1);
    ctx.fillText(hStr, 64, 574);
    const hw = ctx.measureText(hStr).width;
    ctx.font = '800 44px "Trebuchet MS", system-ui, sans-serif';
    ctx.fillStyle = '#a8c6ff';
    ctx.fillText('hrs', 64 + hw + 14, 598);
  }

  // =========================================================================
  // 5. MATCHA SAND TERRARIUM — Real Heightfield Granular Avalanching!
  // =========================================================================
  const sandCanvas = document.getElementById('c-sand');
  const sandCtx = getCtx('c-sand');
  const sandBtn = document.getElementById('btn-sand');
  const sandSub = document.getElementById('sub-sand');

  const SAND_N = 90;
  const SAND_STEP = S / (SAND_N - 1);
  const sand = {
    heights: new Float32Array(SAND_N),
    pouring: false,
    pourTimer: 0,
    round: 3,
    secs: 15 * 60,
    grains: Array.from({ length: 240 }, (_, i) => ({
      x: (i * 97) % S,
      depth: 10 + ((i * 53) % 310),
      light: i % 3 === 0,
    })),
  };

  function initSandDune() {
    for (let i = 0; i < SAND_N; i++) {
      const u = i / (SAND_N - 1);
      const peak = Math.exp(-Math.pow((u - 0.81) / 0.22, 2)) * 124;
      const gentle = Math.sin(u * 4.4) * 18;
      sand.heights[i] = 516 - peak - gentle;
    }
  }
  initSandDune();

  function triggerSandPour() {
    pulseButton(sandBtn);
    sand.pourTimer = 2.6;
    sand.round = (sand.round % 4) + 1;
    sandSub.textContent = `Round ${sand.round} of 4`;
  }
  if (sandBtn && sandCanvas) {
    sandBtn.addEventListener('click', triggerSandPour);

    let sandDrag = false;
    sandCanvas.addEventListener('pointerdown', (e) => {
      sandDrag = true;
      sculptSand(canvasCoords(sandCanvas, e));
    });
    window.addEventListener('pointermove', (e) => {
      if (sandDrag) sculptSand(canvasCoords(sandCanvas, e));
    });
    window.addEventListener('pointerup', () => { sandDrag = false; });
  }

  function sculptSand(pt) {
    const idx = Math.round(pt.x / SAND_STEP);
    for (let i = Math.max(0, idx - 8); i <= Math.min(SAND_N - 1, idx + 8); i++) {
      const w = Math.cos(((i - idx) / 9) * Math.PI * 0.5);
      sand.heights[i] = Math.min(620, Math.max(330, sand.heights[i] + 12 * w));
    }
  }

  function traceSandDune(ctx) {
    ctx.beginPath();
    ctx.moveTo(0, S);
    for (let i = 0; i < SAND_N; i++) {
      ctx.lineTo(i * SAND_STEP, sand.heights[i]);
    }
    ctx.lineTo(S, S);
    ctx.closePath();
  }

  function updateAndDrawSand(t, dt) {
    const ctx = sandCtx;
    const activePour = sand.pourTimer > 0;
    if (sand.pourTimer > 0) sand.pourTimer = Math.max(0, sand.pourTimer - dt);
    sand.secs = Math.max(0, sand.secs - dt * 1.4);
    if (sand.secs < 10) sand.secs = 15 * 60;

    // Add fine matcha powder at streamX = 588 and relax slopes (real angle-of-repose avalanching!)
    const bp = getBtnCanvasPos(sandCanvas, sandBtn);
    const streamX = Math.round(bp.x);
    const streamIdx = Math.round(streamX / SAND_STEP);
    if (activePour) {
      sand.heights[streamIdx] = Math.max(336, sand.heights[streamIdx] - 58 * dt);
      if (sand.heights[streamIdx] <= 344) {
        // Slowly settle whole dune so it never overfills the card
        for (let i = 0; i < SAND_N; i++) sand.heights[i] += 10 * dt;
      }
    }
    const maxSlope = 7.2;
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < SAND_N - 1; i++) {
        const diff = sand.heights[i] - sand.heights[i + 1];
        if (Math.abs(diff) > maxSlope) {
          const transfer = (Math.abs(diff) - maxSlope) * 0.36 * Math.sign(diff);
          sand.heights[i] -= transfer;
          sand.heights[i + 1] += transfer;
        }
      }
    }

    // Warm washi paper & sunlit shoji wall
    const bg = ctx.createLinearGradient(0, 0, 0, S);
    bg.addColorStop(0, '#f7f3e7');
    bg.addColorStop(1, '#e7e1cd');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    ctx.strokeStyle = 'rgba(130, 122, 92, 0.14)';
    ctx.lineWidth = 3;
    [180, 360, 540].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, S); ctx.stroke(); });
    [160, 320, 480].forEach((y) => { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(S, y); ctx.stroke(); });

    // Back pale oat-sand dune
    ctx.beginPath();
    ctx.moveTo(0, S);
    ctx.lineTo(0, 456);
    ctx.quadraticCurveTo(185, 366 + Math.sin(t * 0.5) * 4, 365, 428);
    ctx.quadraticCurveTo(525, 474, S, 372);
    ctx.lineTo(S, S);
    ctx.closePath();
    const duneBack = ctx.createLinearGradient(0, 360, 0, S);
    duneBack.addColorStop(0, '#dcd3b8');
    duneBack.addColorStop(1, '#bfb18b');
    ctx.fillStyle = duneBack;
    ctx.fill();

    // Falling fine ceremonial matcha powder stream
    const peakY = sand.heights[streamIdx];
    if (activePour) {
      const startY = bp.y - 2;
      ctx.fillStyle = '#1c3219';
      roundRect(ctx, streamX - 16, startY - 2, 32, 10, 4);
      ctx.fill();
      const sg = ctx.createLinearGradient(streamX - 8, startY, streamX + 8, peakY);
      sg.addColorStop(0, '#5d8a3a');
      sg.addColorStop(0.5, '#99c668');
      sg.addColorStop(1, '#6d9b46');
      ctx.fillStyle = sg;
      const wobble = Math.sin(t * 16) * 1.4;
      ctx.beginPath();
      ctx.moveTo(streamX - 4.2, startY + 6);
      ctx.lineTo(streamX + 4.2, startY + 6);
      ctx.lineTo(streamX + 8.5 + wobble, peakY + 4);
      ctx.lineTo(streamX - 8.5 + wobble, peakY + 4);
      ctx.closePath();
      ctx.fill();

      // Shimmering powder puff at impact peak
      const puffR = 26 + Math.sin(t * 10) * 5;
      const puff = ctx.createRadialGradient(streamX, peakY, 4, streamX, peakY, puffR);
      puff.addColorStop(0, 'rgba(176, 218, 122, 0.72)');
      puff.addColorStop(1, 'rgba(176, 218, 122, 0)');
      ctx.fillStyle = puff;
      ctx.beginPath();
      ctx.arc(streamX, peakY, puffR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Front granular matcha sand dune
    traceSandDune(ctx);
    const duneMid = ctx.createLinearGradient(0, 355, 0, S);
    duneMid.addColorStop(0, '#92be60');
    duneMid.addColorStop(0.42, '#62903c');
    duneMid.addColorStop(1, '#345620');
    ctx.fillStyle = duneMid;
    ctx.fill();

    // Granular speckles + stratified terrarium layers
    ctx.save();
    traceSandDune(ctx);
    ctx.clip();
    sand.grains.forEach((gr) => {
      const gi = Math.min(SAND_N - 1, Math.floor(gr.x / SAND_STEP));
      const gy = sand.heights[gi] + gr.depth;
      if (gy < S) {
        ctx.fillStyle = gr.light ? 'rgba(222, 246, 174, 0.36)' : 'rgba(22, 46, 12, 0.24)';
        ctx.fillRect(gr.x, gy, 3, 3);
      }
    });
    ctx.strokeStyle = 'rgba(226, 240, 188, 0.24)';
    ctx.lineWidth = 6;
    [562, 630].forEach((sy) => {
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.bezierCurveTo(220, sy - 22, 480, sy + 22, S, sy - 10);
      ctx.stroke();
    });
    ctx.restore();

    // Tiny swaying bonsai sprout anchored to the live dune slope!
    const bonsaiIdx = Math.round(454 / SAND_STEP);
    const bonsaiY = sand.heights[bonsaiIdx];
    ctx.save();
    ctx.translate(454, bonsaiY + 6);
    ctx.rotate(Math.sin(t * 1.6) * 0.045);
    ctx.strokeStyle = '#6b4d32';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(-18, -28, 10, -64);
    ctx.stroke();
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.quadraticCurveTo(-36, -34, -42, -52);
    ctx.stroke();
    [[-44, -58, 30, 18, '#558534'], [18, -74, 38, 22, '#6ba043'], [4, -92, 28, 16, '#84ba56']].forEach(([lx, ly, rx, ry, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(lx, ly, rx, ry, -0.1, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Two-tone breathing timer splitting cleanly across the shifting sand crest
    const bm = Math.floor(sand.secs / 60);
    const bs = Math.floor(sand.secs % 60);
    const bStr = `${String(bm).padStart(2, '0')}:${String(bs).padStart(2, '0')}`;
    function drawSandNum(col) {
      ctx.save();
      ctx.font = '900 124px "Trebuchet MS", system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = col;
      ctx.fillText(bStr, 56, 474);
      ctx.restore();
    }
    drawSandNum('#23381c');
    ctx.save();
    traceSandDune(ctx);
    ctx.clip();
    drawSandNum('#f6f6d8');
    ctx.restore();
  }

  // =========================================================================
  // 6. COURTYARD KOI POND — Flocking Articulated Koi + Pebble Ripples!
  // =========================================================================
  const koiCanvas = document.getElementById('c-koi');
  const koiCtx = getCtx('c-koi');
  const koiBtn = document.getElementById('btn-koi');
  const koiSub = document.getElementById('sub-koi');

  const pond = {
    steps: 7420,
    displaySteps: 7420,
    target: { x: 508, y: 294 },
    ripples: [
      { x: 508, y: 294, r: 24, life: 0.9 },
      { x: 508, y: 294, r: 78, life: 0.55 },
    ],
    pebbles: [
      { x: 508, y: 294, r: 10 },
    ],
    flyingPebbles: [],
    fish: [
      { x: 300, y: 330, angle: -0.34, speed: 66, scale: 1.24, body: '#fff8f0', spot: '#f05a32', phase: 0.0 },
      { x: 434, y: 492, angle: -1.96, speed: 56, scale: 1.02, body: '#ff8636', spot: '#fff5e4', phase: 2.4 },
    ],
  };

  function dropPebbleAt(x, y, addSteps = true) {
    pond.target = { x, y };
    pond.ripples.push({ x, y, r: 8, life: 1.0 });
    setTimeout(() => pond.ripples.push({ x, y, r: 8, life: 0.85 }), 160);
    pond.pebbles.push({ x, y, r: 9 + Math.random() * 3 });
    if (pond.pebbles.length > 6) pond.pebbles.shift();
    if (addSteps) {
      pond.steps += 1000;
      const rem = Math.max(0, 10000 - pond.steps);
      koiSub.textContent = rem === 0 ? '10k goal bloomed!' : `${rem.toLocaleString()} to 10k`;
    }
  }

  if (koiBtn && koiCanvas) {
    koiBtn.addEventListener('click', () => {
      pulseButton(koiBtn);
      const bp = getBtnCanvasPos(koiCanvas, koiBtn);
      const tx = 260 + Math.random() * 260;
      const ty = 240 + Math.random() * 210;
      pond.flyingPebbles.push({ x0: bp.x, y0: bp.y + 4, x1: tx, y1: ty, prog: 0 });
    });
    koiCanvas.addEventListener('pointerdown', (e) => {
      const pt = canvasCoords(koiCanvas, e);
      dropPebbleAt(pt.x, pt.y, false);
    });
  }

  function drawArticulatedKoi(ctx, f, t) {
    const wag = Math.sin(t * 7.2 + f.phase) * 0.24;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle);
    ctx.scale(f.scale, f.scale);

    // Soft bottom shadow
    ctx.save();
    ctx.translate(10, 18);
    ctx.fillStyle = 'rgba(4, 32, 46, 0.26)';
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.bezierCurveTo(36, -24, -18, -20, -68, wag * 44);
    ctx.bezierCurveTo(-18, 22, 36, 24, 64, 0);
    ctx.fill();
    ctx.restore();

    // Pectoral fins fluttering gently
    const finSwing = Math.sin(t * 5.2 + f.phase) * 0.14;
    ctx.fillStyle = 'rgba(255, 248, 240, 0.68)';
    ctx.beginPath();
    ctx.ellipse(14, -22, 18, 8, -0.7 + finSwing, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(14, 22, 18, 8, 0.7 - finSwing, 0, Math.PI * 2);
    ctx.fill();

    // Articulated tail fin swishing with spine phase
    const tailY = wag * 42;
    ctx.beginPath();
    ctx.moveTo(-52, tailY * 0.35);
    ctx.quadraticCurveTo(-84, tailY - 22, -96, tailY - 10);
    ctx.quadraticCurveTo(-78, tailY + 2, -92, tailY + 18);
    ctx.quadraticCurveTo(-74, tailY + 22, -52, tailY * 0.35);
    ctx.fill();

    // Smooth curved koi body
    ctx.fillStyle = f.body;
    ctx.beginPath();
    ctx.moveTo(66, 0);
    ctx.bezierCurveTo(42, -25, -14, -20 + tailY * 0.25, -60, tailY * 0.42);
    ctx.bezierCurveTo(-14, 22 + tailY * 0.25, 42, 25, 66, 0);
    ctx.closePath();
    ctx.fill();

    // Calico spots
    ctx.fillStyle = f.spot;
    ctx.beginPath();
    ctx.ellipse(24, -3, 18, 12, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-16, 4 + tailY * 0.12, 15, 9, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#142028';
    ctx.beginPath(); ctx.arc(46, -10, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(46, 10, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function updateAndDrawKoi(t, dt) {
    const ctx = koiCtx;
    pond.displaySteps += (pond.steps - pond.displaySteps) * Math.min(1, dt * 6);

    for (let i = pond.flyingPebbles.length - 1; i >= 0; i--) {
      const fp = pond.flyingPebbles[i];
      fp.prog += dt * 3.0;
      if (fp.prog >= 1) {
        dropPebbleAt(fp.x1, fp.y1, true);
        pond.flyingPebbles.splice(i, 1);
      }
    }

    // Steer koi organically around the pond and toward fresh pebble targets
    pond.fish.forEach((f, idx) => {
      const orbitX = pond.target.x + Math.cos(t * 0.75 + idx * 3.1) * 118;
      const orbitY = pond.target.y + Math.sin(t * 0.65 + idx * 3.1) * 96;
      const tx = Math.max(150, Math.min(580, orbitX));
      const ty = Math.max(185, Math.min(510, orbitY));
      const desired = Math.atan2(ty - f.y, tx - f.x);
      let diff = desired - f.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      f.angle += diff * Math.min(1, dt * 2.2);
      f.x += Math.cos(f.angle) * f.speed * dt;
      f.y += Math.sin(f.angle) * f.speed * dt;
    });

    // Shallow jade-teal courtyard tiles
    const bg = ctx.createRadialGradient(360, 320, 40, 360, 360, 490);
    bg.addColorStop(0, '#2cadac');
    bg.addColorStop(0.62, '#187584');
    bg.addColorStop(1, '#0c4456');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Gently refracted underwater mosaic tile lines
    ctx.strokeStyle = 'rgba(186, 246, 242, 0.14)';
    ctx.lineWidth = 2;
    for (let x = 60; x < S; x += 60) {
      ctx.beginPath();
      for (let y = 0; y <= S; y += 36) {
        const wx = x + Math.sin(y * 0.02 + t * 1.4 + x * 0.02) * 3;
        if (y === 0) ctx.moveTo(wx, y); else ctx.lineTo(wx, y);
      }
      ctx.stroke();
    }
    for (let y = 60; y < S; y += 60) {
      ctx.beginPath();
      for (let x = 0; x <= S; x += 36) {
        const wy = y + Math.cos(x * 0.02 - t * 1.2 + y * 0.02) * 3;
        if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Ambient stones + dropped white step pebbles
    [[130, 595, 34, 24, '#366872'], [592, 578, 38, 26, '#2d5c68'], [534, 246, 26, 20, '#3e7780'], [182, 232, 22, 16, '#396f78']].forEach(([px, py, rx, ry, col]) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
    pond.pebbles.forEach((p) => {
      ctx.fillStyle = 'rgba(234, 246, 240, 0.85)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.r, p.r * 0.72, 0.3, 0, Math.PI * 2);
      ctx.fill();
    });

    // Koi gliding smoothly
    pond.fish.forEach((f) => drawArticulatedKoi(ctx, f, t));

    // Expanding concentric water ripples
    for (let i = pond.ripples.length - 1; i >= 0; i--) {
      const rp = pond.ripples[i];
      rp.r += dt * 92;
      rp.life -= dt * 0.55;
      if (rp.life <= 0) { pond.ripples.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(226, 253, 255, ${rp.life * 0.75})`;
      ctx.lineWidth = 1.4 + rp.life * 2.2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Gentle periodic ambient ripple so pond always feels alive
    if (pond.ripples.length === 0) {
      pond.ripples.push({ x: pond.target.x, y: pond.target.y, r: 10, life: 0.8 });
    }

    // Bobbing lotus pads & blooming blossom
    function drawPad(x, y, r, notchAngle) {
      ctx.save();
      ctx.translate(x + Math.sin(t * 1.1 + x) * 3, y + Math.cos(t * 0.9 + y) * 3);
      ctx.rotate(Math.sin(t * 0.7 + x) * 0.05);
      ctx.fillStyle = 'rgba(4, 34, 44, 0.24)';
      ctx.beginPath();
      ctx.arc(6, 10, r, notchAngle + 0.28, notchAngle + Math.PI * 2 - 0.28);
      ctx.lineTo(6, 10);
      ctx.closePath();
      ctx.fill();
      const pg = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 6, 0, 0, r);
      pg.addColorStop(0, '#72bf6e');
      pg.addColorStop(1, '#2d703e');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(0, 0, r, notchAngle + 0.28, notchAngle + Math.PI * 2 - 0.28);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawPad(130, 346, 62, 0.4);
    drawPad(586, 514, 72, 2.5);

    const bloom = 0.92 + Math.min(0.28, (pond.steps / 10000) * 0.24) + Math.sin(t * 2) * 0.03;
    ctx.save();
    ctx.translate(578 + Math.sin(t * 1.1 + 586) * 3, 506 + Math.cos(t * 0.9 + 514) * 3);
    ctx.scale(bloom, bloom);
    ctx.rotate(Math.sin(t * 0.6) * 0.08);
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 4);
      ctx.fillStyle = i % 2 === 0 ? '#ffc4d4' : '#ff94b2';
      ctx.beginPath();
      ctx.ellipse(20, 0, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw arcing ceramic pebbles tossed directly from the top + 1k button
    pond.flyingPebbles.forEach((fp) => {
      const u = Math.min(1, fp.prog);
      const fx = fp.x0 + (fp.x1 - fp.x0) * u;
      const fy = fp.y0 + (fp.y1 - fp.y0) * u - Math.sin(u * Math.PI) * 58;
      const sc = 1.55 - 0.55 * u;
      ctx.save();
      ctx.fillStyle = 'rgba(4, 32, 46, 0.25)';
      ctx.beginPath();
      ctx.ellipse(fx + 10, fy + 26 * (1 - u) + 8, 12 * sc, 8 * sc, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffaf0';
      ctx.strokeStyle = 'rgba(20, 62, 74, 0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 11 * sc, 8 * sc, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Crisp step count readout
    ctx.fillStyle = '#f5fcfc';
    ctx.font = '900 112px "Trebuchet MS", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(pond.displaySteps).toLocaleString(), 58, 594);
    ctx.font = '700 26px -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(220, 248, 248, 0.86)';
    ctx.fillText('STEPS TODAY', 64, 658);
  }

  // =========================================================================
  // Main 60 fps Animation Loop + Showcase Trigger Hooks
  // =========================================================================
  lucide.createIcons();

  let lastMs = performance.now();
  let simTime = 0;

  function frame(nowMs) {
    const dt = Math.min(0.033, Math.max(0.008, (nowMs - lastMs) / 1000));
    lastMs = nowMs;
    simTime += dt;

    if (iceCtx) updateAndDrawIce(simTime, dt);
    if (lavaCtx) updateAndDrawLava(simTime, dt);
    if (jarCtx) updateAndDrawJar(simTime, dt);
    if (bubCtx) updateAndDrawBubbles(simTime, dt);
    if (sandCtx) updateAndDrawSand(simTime, dt);
    if (koiCtx) updateAndDrawKoi(simTime, dt);

    requestAnimationFrame(frame);
  }

  window.__conceptsReady = true;
  window.__demoActions = {
    toggleIcePause,
    pulseLavaHeat,
    dropSavingsItem,
    addSleepHour,
    triggerSandPour,
    dropPebble: () => dropPebbleAt(490, 290, true),
  };

  requestAnimationFrame(frame);
})();
