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

  window.Draw = { block, piece, sparkleBurst, floatText, sky, starSVG, colorVars };
})();
