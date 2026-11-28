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

  // Fireworks on a full-screen canvas for `ms` milliseconds.
  function fireworks(canvas, ms) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const g = canvas.getContext('2d');
    g.scale(dpr, dpr);
    const cols = ['#ff6fb5', '#ff3d9e', '#c7a2ff', '#9a52f0', '#ffcb47', '#ffffff', '#f5a0a6', '#e04ee0', '#fff3b8'];
    const parts = [], rockets = [];
    const start = performance.now();
    let lastLaunch = 0;
    for (let i = 0; i < 4; i++) launch();
    function launch() {
      rockets.push({ x: W * (0.15 + Math.random() * 0.7), y: H + 10, vy: -(H * 0.012 + Math.random() * H * 0.006),
        top: H * (0.12 + Math.random() * 0.35), c: cols[Math.floor(Math.random() * cols.length)] });
    }
    function burst(x, y, c) {
      const n = 60 + Math.floor(Math.random() * 30), c2 = cols[Math.floor(Math.random() * cols.length)];
      const sp = Math.min(W, H) * 0.0105;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2, v = sp * (0.5 + Math.random() * 0.6);
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: i % 3 ? c : c2, s: 2 + Math.random() * 2.5 });
      }
    }
    function frame(now) {
      const t = now - start;
      g.clearRect(0, 0, W, H);
      if (t < ms - 1200 && now - lastLaunch > 260) { launch(); if (Math.random() < 0.5) launch(); lastLaunch = now; }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy;
        g.fillStyle = '#fff'; g.beginPath(); g.arc(r.x, r.y, 3, 0, 7); g.fill();
        g.fillStyle = r.c; g.globalAlpha = 0.5; g.fillRect(r.x - 1, r.y, 2, 14); g.globalAlpha = 1;
        if (r.y <= r.top) { burst(r.x, r.y, r.c); rockets.splice(i, 1); }
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.06; p.life -= 0.014;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        g.globalAlpha = Math.max(0, p.life);
        g.fillStyle = p.c;
        g.beginPath(); g.arc(p.x, p.y, p.s * (0.6 + p.life * 0.6), 0, 7); g.fill();
        if (Math.random() < 0.15) { g.fillStyle = '#fff'; g.fillRect(p.x - 1, p.y - 1, 2, 2); }
      }
      g.globalAlpha = 1;
      if (t < ms) requestAnimationFrame(frame); else g.clearRect(0, 0, W, H);
    }
    requestAnimationFrame(frame);
  }

  window.Draw = { fireworks, block, piece, sparkleBurst, floatText, sky, starSVG, colorVars };
})();
