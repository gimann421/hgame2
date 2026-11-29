// Drawing helpers: blocks, pieces, sparkles and the twinkly sky.
(function () {
  const D = window.GAME_DATA;
  const SVGNS = 'http://www.w3.org/2000/svg';

  // A 4-point twinkle star as an inline SVG.
  function starSVG(color) {
    const s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '-10 -10 20 20');
    const p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', 'M0,-10 C1.2,-2 2,-1.2 10,0 C2,1.2 1.2,2 0,10 C-1.2,2 -2,1.2 -10,0 C-2,-1.2 -1.2,-2 0,-10Z');
    p.setAttribute('fill', color || '#fff');
    s.appendChild(p);
    return s;
  }

  function colorVars(el, k) {
    const c = D.colors[k] || D.colors[0];
    el.style.setProperty('--b', c.b);
    el.style.setProperty('--l', c.l);
    el.style.setProperty('--d', c.d);
  }

  // One glossy block. k = color index.
  function block(k) {
    const el = document.createElement('div');
    el.className = 'blk k' + k;
    colorVars(el, k);
    const glint = document.createElement('i');
    glint.className = 'glint';
    el.appendChild(glint);
    return el;
  }

  // A piece laid out at a given cell size (in px).
  function piece(shape, k, cell) {
    const el = document.createElement('div');
    el.className = 'piece';
    let rows = 0, cols = 0;
    shape.forEach(([r, c]) => { rows = Math.max(rows, r + 1); cols = Math.max(cols, c + 1); });
    el.style.width = cols * cell + 'px';
    el.style.height = rows * cell + 'px';
    el.style.setProperty('--cell', cell + 'px');
    shape.forEach(([r, c]) => {
      const b = block(k);
      b.style.left = c * cell + 'px';
      b.style.top = r * cell + 'px';
      el.appendChild(b);
    });
    el.dataset.rows = rows; el.dataset.cols = cols;
    return el;
  }

  // A little burst of sparkles at page position x, y.
  function sparkleBurst(layer, x, y, n, colors) {
    colors = colors || ['#fff', '#ffd6f0', '#ffe78a', '#e6d4ff'];
    for (let i = 0; i < n; i++) {
      const s = starSVG(colors[i % colors.length]);
      s.classList.add('spark');
      const a = Math.random() * Math.PI * 2, dist = 20 + Math.random() * 50;
      const size = 8 + Math.random() * 14;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.width = size + 'px'; s.style.height = size + 'px';
      s.style.setProperty('--dx', Math.cos(a) * dist + 'px');
      s.style.setProperty('--dy', Math.sin(a) * dist + 'px');
      s.style.animationDuration = (450 + Math.random() * 350) + 'ms';
      layer.appendChild(s);
      setTimeout(() => s.remove(), 900);
    }
  }

  // Floating text like "+52" or "Combo 2".
  function floatText(layer, x, y, text, cls) {
    const t = document.createElement('div');
    t.className = 'floatText ' + (cls || '');
    t.textContent = text;
    t.style.left = x + 'px'; t.style.top = y + 'px';
    layer.appendChild(t);
    setTimeout(() => t.remove(), 1400);
  }

  // Background twinkles, kept away from the screen edges.
  function sky(el) {
    el.innerHTML = '';
    for (let i = 0; i < 28; i++) {
      const s = starSVG(i % 3 ? '#ffffff' : '#ffe8a3');
      s.classList.add('twinkle');
      const size = 6 + Math.random() * 14;
      s.style.width = size + 'px'; s.style.height = size + 'px';
      s.style.left = (6 + Math.random() * 88) + '%';
      s.style.top = (6 + Math.random() * 88) + '%';
      s.style.animationDelay = (-Math.random() * 4) + 's';
      s.style.animationDuration = (2.5 + Math.random() * 3) + 's';
      el.appendChild(s);
    }
    for (let i = 0; i < 6; i++) {
      const b = document.createElement('div');
      b.className = 'bubble';
      const size = 60 + Math.random() * 120;
      b.style.width = b.style.height = size + 'px';
      b.style.left = (10 + Math.random() * 70) + '%';
      b.style.top = (10 + Math.random() * 70) + '%';
      b.style.animationDelay = (-Math.random() * 10) + 's';
      el.appendChild(b);
    }
  }

  // A fireworks show on a full-screen canvas. Runs until the returned stop() is called.
  // Kinds of bursts: peony (round), ring, heart, willow (long golden trails), glitter (crackling),
  // star; plus a gentle rain of glitter and confetti across the whole screen.
  function fireworksShow(canvas, onBoom, onLaunch) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = window.innerWidth, H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const g = canvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = ['#ff6fb5', '#ff3d9e', '#c7a2ff', '#9a52f0', '#ffcb47', '#ffffff', '#f5a0a6', '#e04ee0', '#fff3b8', '#ffd1f0'];
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const parts = [], rockets = [], rain = [];
    const MAX = 2600;
    const S = Math.min(W, H);
    let running = true, last = performance.now(), nextLaunch = 0, flash = 0, t0 = last;

    function launch(x) {
      if (onLaunch) onLaunch();
      rockets.push({ x: x != null ? x : W * (0.1 + Math.random() * 0.8), y: H + 10,
        vx: (Math.random() - 0.5) * S * 0.002, vy: -(H * 0.016 + Math.random() * H * 0.006),
        top: H * (0.1 + Math.random() * 0.4), c: pick(cols), kind: pick(['peony', 'peony', 'ring', 'heart', 'willow', 'glitter', 'star', 'double']) });
    }
    function add(p) { if (parts.length < MAX) parts.push(p); }
    function burst(x, y, c, kind) {
      const c2 = pick(cols), sp = S * 0.0095;
      flash = Math.min(1, flash + 0.35);
      if (onBoom) onBoom(kind);
      const n = kind === 'glitter' ? 90 : kind === 'willow' ? 110 : 120;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        let vx, vy, v = sp * (0.55 + Math.random() * 0.55);
        if (kind === 'ring') { v = sp * 1.0; vx = Math.cos(a) * v; vy = Math.sin(a) * v; }
        else if (kind === 'heart') {
          const hx = 16 * Math.pow(Math.sin(a), 3), hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
          vx = hx * sp * 0.07; vy = hy * sp * 0.07;
        } else if (kind === 'star') {
          const r = (i % 2 ? 0.45 : 1) * sp * 1.05, aa = (Math.floor(i / (n / 10)) / 10) * Math.PI * 2 - Math.PI / 2;
          const k = (i % (n / 10)) / (n / 10);
          const a2 = aa + k * (Math.PI * 2 / 10);
          const rr = sp * (Math.floor(i / (n / 10)) % 2 ? 0.45 : 1.05);
          vx = Math.cos(a2) * rr; vy = Math.sin(a2) * rr;
        } else { vx = Math.cos(a) * v; vy = Math.sin(a) * v; }
        add({ x, y, vx, vy, life: 1,
          fade: kind === 'willow' ? 0.006 : 0.011 + Math.random() * 0.006,
          drag: kind === 'willow' ? 0.985 : 0.965, grav: kind === 'willow' ? 0.035 : 0.05,
          c: kind === 'willow' ? (i % 2 ? '#ffcb47' : '#fff3b8') : (i % 3 ? c : c2),
          s: (kind === 'glitter' ? 1.6 : 2.4) + Math.random() * 2, twinkle: kind === 'glitter' || Math.random() < 0.2 });
      }
      if (kind === 'double') for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2, v = sp * 0.45;
        add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: 0.014, drag: 0.96, grav: 0.04, c: '#ffffff', s: 2.2, twinkle: true });
      }
    }
    // gentle glitter / confetti rain
    for (let i = 0; i < 90; i++) rain.push(newRain(true));
    function newRain(anywhere) {
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : -20, vy: 0.6 + Math.random() * 1.6, sway: Math.random() * 6,
        ph: Math.random() * 6, c: pick(cols), s: 3 + Math.random() * 5, rot: Math.random() * 6, conf: Math.random() < 0.55 };
    }
    // big opening volley
    for (let i = 0; i < 6; i++) launch(W * (0.1 + i * 0.16));

    function frame(now) {
      if (!running) { g.clearRect(0, 0, W, H); return; }
      const dt = Math.min(3, (now - last) / 16.7); last = now;
      // fade the previous frame so sparks leave glowing trails
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = 'rgba(0,0,0,0.22)';
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      if (flash > 0.01) { g.fillStyle = `rgba(255,235,250,${flash * 0.18})`; g.fillRect(0, 0, W, H); flash *= 0.9; }
      if (now > nextLaunch) {
        const volley = (now - t0) % 6000 < 1200 ? 3 : 1 + (Math.random() < 0.6 ? 1 : 0);
        for (let i = 0; i < volley; i++) launch();
        nextLaunch = now + 350 + Math.random() * 350;
      }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx * dt; r.y += r.vy * dt; r.vy *= 0.995;
        g.fillStyle = '#fff'; g.beginPath(); g.arc(r.x, r.y, 2.6, 0, 7); g.fill();
        if (Math.random() < 0.8) add({ x: r.x, y: r.y + 4, vx: (Math.random() - 0.5) * 0.6, vy: 1, life: 0.6, fade: 0.03, drag: 0.9, grav: 0.02, c: '#ffe08a', s: 1.6 });
        if (r.y <= r.top) { burst(r.x, r.y, r.c, r.kind); rockets.splice(i, 1); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.vx *= p.drag; p.vy = p.vy * p.drag + p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.fade * dt;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        let a = Math.max(0, p.life);
        if (p.twinkle && Math.random() < 0.35) a *= 0.2;
        g.globalAlpha = a;
        g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, p.s * (0.5 + p.life * 0.6), 0, 7); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
      for (const d of rain) {
        d.y += d.vy * dt; d.ph += 0.04 * dt; d.rot += 0.05 * dt;
        const x = d.x + Math.sin(d.ph) * d.sway;
        if (d.y > H + 20) Object.assign(d, newRain(false));
        g.globalAlpha = 0.9;
        g.fillStyle = d.c;
        if (d.conf) {
          g.save(); g.translate(x, d.y); g.rotate(d.rot); g.scale(1, Math.abs(Math.cos(d.rot * 1.3)) + 0.15);
          g.fillRect(-d.s / 2, -d.s / 4, d.s, d.s / 2); g.restore();
        } else {
          g.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(d.ph * 3));
          g.beginPath(); g.arc(x, d.y, d.s * 0.35, 0, 7); g.fill();
        }
      }
      g.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return {
      stop() { running = false; },
      resize() { W = window.innerWidth; H = window.innerHeight; canvas.width = W * dpr; canvas.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); },
      count: () => parts.length
    };
  }

  window.Draw = { fireworksShow, block, piece, sparkleBurst, floatText, sky, starSVG, colorVars };
})();
