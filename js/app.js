// Game logic: board, dragging pieces, clearing lines, scoring, saving.
(function () {
  const D = window.GAME_DATA, N = D.size, KEY = 'sparkleBlocks.v1', NAME_MAX = 14;
  const $ = id => document.getElementById(id);
  const boardEl = $('board'), fxEl = $('fx'), popEl = $('popLayer'), dragEl = $('drag');
  const slots = [...document.querySelectorAll('.slot')];

  // ---------- state & saving ----------
  const defaults = () => ({ sound: true, music: true, song: 0, mix: false, theme: 'pink', name: '' });
  const emptyBoard = () => Array.from({ length: N }, () => Array(N).fill(-1));
  let S = { board: emptyBoard(), tray: [null, null, null], score: 0, best: 0, combo: 0, since: 9, bestBeaten: false, settings: defaults() };

  function validPiece(p) {
    return p && Number.isInteger(p.s) && p.s >= 0 && p.s < D.shapes.length && Number.isInteger(p.k) && p.k >= 0 && p.k < D.colors.length;
  }
  function load() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    if (!raw || typeof raw !== 'object') return;
    const num = v => (typeof v === 'number' && isFinite(v) && v >= 0) ? Math.floor(v) : 0;
    S.best = num(raw.best);
    const st = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    const d = defaults();
    S.settings = {
      sound: typeof st.sound === 'boolean' ? st.sound : d.sound,
      music: typeof st.music === 'boolean' ? st.music : d.music,
      song: Number.isInteger(st.song) && st.song >= 0 && st.song < D.songs.length ? st.song : d.song,
      mix: typeof st.mix === 'boolean' ? st.mix : d.mix,
      theme: D.themes.some(t => t.id === st.theme) ? st.theme : d.theme,
      name: typeof st.name === 'string' ? st.name.slice(0, NAME_MAX) : ''
    };
    const b = raw.board;
    const boardOk = Array.isArray(b) && b.length === N && b.every(row => Array.isArray(row) && row.length === N &&
      row.every(v => Number.isInteger(v) && v >= -1 && v < D.colors.length));
    const trayOk = Array.isArray(raw.tray) && raw.tray.length === 3 && raw.tray.every(p => p === null || validPiece(p));
    if (boardOk && trayOk) {
      S.board = b; S.tray = raw.tray; S.score = num(raw.score);
      S.combo = num(raw.combo); S.since = num(raw.since); S.bestBeaten = !!raw.bestBeaten;
      if (S.score > S.best) S.best = S.score;
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: keep playing */ }
  }

  // ---------- rules ----------
  const shapeOf = p => D.shapes[p.s].c;
  function canPlace(board, shape, r, c) {
    for (const [dr, dc] of shape) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= N || cc >= N || board[rr][cc] !== -1) return false;
    }
    return true;
  }
  function fitsAnywhere(board, shape) {
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (canPlace(board, shape, r, c)) return true;
    return false;
  }
  function fullLines(board) {
    const rows = [], cols = [];
    for (let i = 0; i < N; i++) {
      if (board[i].every(v => v !== -1)) rows.push(i);
      let full = true;
      for (let r = 0; r < N; r++) if (board[r][i] === -1) { full = false; break; }
      if (full) cols.push(i);
    }
    return { rows, cols };
  }
  const filledCount = board => board.reduce((a, row) => a + row.filter(v => v !== -1).length, 0);

  function randomShape(fill) {
    const smallBoost = fill > 0.45;
    const list = D.shapes.map((s, i) => ({ i, w: s.w * (smallBoost && s.c.length <= 3 ? 2.5 : 1) }));
    let t = Math.random() * list.reduce((a, x) => a + x.w, 0);
    for (const x of list) { t -= x.w; if (t <= 0) return x.i; }
    return 0;
  }
  function newTray() {
    const fill = filledCount(S.board) / (N * N);
    let best = null, bestFit = -1;
    for (let tries = 0; tries < 30; tries++) {
      const ks = [...D.colors.keys()].sort(() => Math.random() - 0.5);
      const set = [0, 1, 2].map(j => ({ s: randomShape(fill), k: ks[j] }));
      const fit = set.filter(p => fitsAnywhere(S.board, shapeOf(p))).length;
      if (fit > bestFit) { best = set; bestFit = fit; }
      if (fit === 3) break;
    }
    if (bestFit === 0) best[0] = { s: 0, k: best[0].k }; // a single block always fits somewhere
    S.tray = best;
    trayIsNew = true;
  }

  // ---------- layout ----------
  let cell = 40, mini = 20, boardSize = 320, landscape = false;
  function layout() {
    const W = window.innerWidth, H = window.innerHeight;
    landscape = W > H * 1.15;
    document.body.classList.toggle('landscape', landscape);
    const play = $('play').getBoundingClientRect();
    if (landscape) boardSize = Math.min(play.height * 0.94, play.width * 0.92 / 1.42, 760);
    else boardSize = Math.min(play.width * 0.96, play.height * 0.94 / 1.4, 760);
    boardSize = Math.max(160, Math.floor(boardSize));
    cell = boardSize / 8.2; mini = Math.max(10, Math.round(cell * 0.5));
    const root = document.documentElement.style;
    root.setProperty('--boardSize', boardSize + 'px');
    root.setProperty('--cell', cell + 'px');
    root.setProperty('--mini', mini + 'px');
    buildLights();
    trayIsNew = false;
    renderTray();
  }
  function buildLights() {
    const l = $('lights'); l.innerHTML = '';
    const per = 11;
    for (let side = 0; side < 4; side++) for (let i = 0; i < per; i++) {
      const d = document.createElement('i'), p = (i / per) * 100;
      const pos = [[p, 0], [100, p], [100 - p, 100], [0, 100 - p]][side];
      d.style.left = pos[0] + '%'; d.style.top = pos[1] + '%';
      d.style.animationDelay = (-(side * per + i) * 0.08) + 's';
      l.appendChild(d);
    }
  }

  // ---------- rendering ----------
  const cells = [];
  for (let i = 0; i < N * N; i++) {
    const c = document.createElement('div'); c.className = 'cell'; c._k = '';
    boardEl.appendChild(c); cells.push(c);
  }
  let ghost = null; // { r, c, shape, k, rows, cols }
  function renderBoard(justPlaced) {
    const gset = new Set(), clearSet = new Set();
    if (ghost) {
      ghost.shape.forEach(([dr, dc]) => gset.add((ghost.r + dr) * N + ghost.c + dc));
      ghost.rows.forEach(r => { for (let c = 0; c < N; c++) clearSet.add(r * N + c); });
      ghost.cols.forEach(c => { for (let r = 0; r < N; r++) clearSet.add(r * N + c); });
    }
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const i = r * N + c, el = cells[i];
      let k = S.board[r][c], state = '';
      if (gset.has(i)) { k = ghost.k; state = clearSet.has(i) ? 'w' : 'g'; }
      else if (clearSet.has(i) && k !== -1) { k = ghost.k; state = 'w'; }
      const key = k + state;
      el.classList.toggle('ghost', state === 'g');
      el.classList.toggle('willClear', state === 'w');
      if (el._k !== key) {
        el._k = key;
        el.innerHTML = '';
        if (k !== -1) el.appendChild(Draw.block(k));
      }
    }
    if (justPlaced) justPlaced.forEach(i => { const b = cells[i].firstChild; if (b) b.classList.add('placed'); });
  }
  let trayIsNew = false;
  function renderTray() {
    slots.forEach((slot, i) => {
      slot.innerHTML = '';
      slot.classList.remove('lifted', 'cantFit');
      const p = S.tray[i];
      if (!p) return;
      const el = Draw.piece(shapeOf(p), p.k, mini);
      if (trayIsNew) el.classList.add('arrive');
      slot.appendChild(el);
      if (!fitsAnywhere(S.board, shapeOf(p))) slot.classList.add('cantFit');
    });
    trayIsNew = false;
  }
  let shownScore = 0, scoreAnim = null;
  function renderScore(instant) {
    const scoreEl = $('score');
    $('best').textContent = S.best;
    const streak = S.combo > 0 && S.since < 3;
    scoreEl.classList.toggle('rainbow', streak);
    $('lights').classList.toggle('on', streak);
    cancelAnimationFrame(scoreAnim);
    if (instant) { shownScore = S.score; scoreEl.textContent = S.score; return; }
    const from = shownScore, to = S.score, t0 = performance.now();
    if (to > from) { scoreEl.classList.remove('bump'); void scoreEl.offsetWidth; scoreEl.classList.add('bump'); }
    const tick = now => {
      const f = Math.min(1, (now - t0) / 450);
      shownScore = Math.round(from + (to - from) * f);
      scoreEl.textContent = shownScore;
      if (f < 1) scoreAnim = requestAnimationFrame(tick);
    };
    scoreAnim = requestAnimationFrame(tick);
  }

  // ---------- placing a piece ----------
  const LINE_POINTS = [0, 20, 50, 90, 140, 200, 270, 350, 440];
  function cellCenter(r, c) {
    const b = boardEl.getBoundingClientRect(), pad = cell * 0.1;
    return { x: b.left + pad + (c + 0.5) * cell, y: b.top + pad + (r + 0.5) * cell };
  }
  function place(i, r, c) {
    const p = S.tray[i], shape = shapeOf(p);
    const placed = [];
    shape.forEach(([dr, dc]) => { S.board[r + dr][c + dc] = p.k; placed.push((r + dr) * N + c + dc); });
    let gained = shape.length;
    const { rows, cols } = fullLines(S.board);
    const lines = rows.length + cols.length;
    const cleared = new Map();
    rows.forEach(rr => { for (let cc = 0; cc < N; cc++) cleared.set(rr * N + cc, S.board[rr][cc]); });
    cols.forEach(cc => { for (let rr = 0; rr < N; rr++) cleared.set(rr * N + cc, S.board[rr][cc]); });
    let lineGain = 0, allClear = false;
    if (lines > 0) {
      S.combo = (S.combo > 0 && S.since < 3) ? S.combo + 1 : 1;
      S.since = 0;
      cleared.forEach((_, idx) => { S.board[Math.floor(idx / N)][idx % N] = -1; });
      lineGain = LINE_POINTS[Math.min(lines, LINE_POINTS.length - 1)] * S.combo;
      if (filledCount(S.board) === 0) { allClear = true; lineGain += 300; }
    } else {
      S.since++;
      if (S.since >= 3) S.combo = 0;
    }
    gained += lineGain;
    S.score += gained;
    if (S.score > S.best) {
      const prevBest = S.best;
      S.best = S.score;
      if (!S.bestBeaten && S.score > 0) {
        S.bestBeaten = true;
        celebrateBest();
        // The big show only when there was a real high score to beat.
        if (prevBest > 0) bigCelebration(S.score);
      }
    }
    S.tray[i] = null;
    if (S.tray.every(x => !x)) newTray();
    ghost = null;
    save();
    renderBoard(placed.filter(idx => !cleared.has(idx)));
    renderTray();
    renderScore();

    // feedback
    const mid = cellCenter(r + 0.5 * (Math.max(...shape.map(s => s[0]))), c + 0.5 * (Math.max(...shape.map(s => s[1]))));
    Draw.sparkleBurst(popEl, mid.x, mid.y, 6);
    if (lines > 0) {
      clearFx(cleared, rows, cols, r, c);
      Music.sfx.clear(lines, S.combo);
      const bc = cellCenter(3.5, 3.5);
      Draw.floatText(popEl, mid.x, mid.y - cell, '+' + gained, 'points');
      setTimeout(() => Draw.floatText(popEl, bc.x, bc.y - cell * 0.6,
        allClear ? 'Sparkle clear! ✨' : (D.praise[Math.min(lines, D.praise.length - 1)])), 120);
      if (S.combo >= 2) setTimeout(() => Draw.floatText(popEl, bc.x, bc.y + cell * 0.9, 'Combo ' + S.combo, 'combo'), 320);
    } else {
      Music.sfx.place();
    }
    checkStuck();
  }
  function clearFx(cleared, rows, cols, r0, c0) {
    const pad = cell * 0.1;
    cleared.forEach((k, idx) => {
      const r = Math.floor(idx / N), c = idx % N;
      const b = Draw.block(k);
      b.classList.add('vanish');
      b.style.left = pad + c * cell + 'px'; b.style.top = pad + r * cell + 'px';
      b.style.animationDelay = (Math.abs(r - r0) + Math.abs(c - c0)) * 25 + 'ms';
      fxEl.appendChild(b);
      setTimeout(() => b.remove(), 900);
      if ((r + c) % 2 === 0) {
        const p = cellCenter(r, c);
        setTimeout(() => Draw.sparkleBurst(popEl, p.x, p.y, 2), (Math.abs(r - r0) + Math.abs(c - c0)) * 25);
      }
    });
    const add = (x, y, w, h) => {
      const f = document.createElement('div'); f.className = 'lineFlash';
      Object.assign(f.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
      fxEl.appendChild(f); setTimeout(() => f.remove(), 600);
    };
    rows.forEach(r => add(pad, pad + r * cell, cell * N, cell));
    cols.forEach(c => { const f = add(pad + c * cell, pad, cell, cell * N); });
  }
  function celebrateBest() {
    const bb = $('bestBox');
    bb.classList.remove('newBest'); void bb.offsetWidth; bb.classList.add('newBest');
    const rc = bb.getBoundingClientRect();
    Draw.sparkleBurst(popEl, rc.left + 20, rc.top + rc.height / 2, 12, ['#fff3b8', '#ffd86b', '#fff']);
  }

  // ---------- NEW HIGH SCORE: a big show that stays until she taps ----------
  let show = null, showOpenedAt = 0, sparkleTimer = null, boomTimer = 0, launchTimer = 0;
  let celeWords = null, celeSpoken = false, unduck = () => {};
  // iPhones and iPads only speak when the words start on a simple tap (not at the end of a drag),
  // so there the voice plays on her first tap of the celebration screen, the same way
  // tapping a score does. Other devices speak right away.
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function setHint(text) { $('tapHint').textContent = text; }
  function bigCelebration(score) {
    if (show) return;
    const box = $('celebrate');
    $('celebrateNum').textContent = score;
    box.classList.remove('hidden', 'out', 'canClose');
    void box.offsetWidth;
    box.classList.add('show');
    showOpenedAt = performance.now();
    // fanfare, then the crowd "woooo!", then the voice, with the fireworks turned down while she talks
    Music.duck(true);
    Music.sfx.fanfare();
    setTimeout(() => Music.woo(), 300);
    let undone = false;
    unduck = () => { if (!undone) { undone = true; Music.duck(false); } };
    celeWords = [['Woo hoo!', 2, 1.15], ['New high score!', 1.8, 1.1], [String(score) + '!', 1.6, 1.0], ['You are amazing!', 1.9, 1.1]];
    celeSpoken = false;
    setHint('✨ Tap to keep playing ✨');
    // The announcer voice plays right with the "woooo", on the winning drop.
    if (Music.announceHighScore(score, 0.9, unduck)) {
      celeSpoken = true;
    } else if (isIOS || !Music.canSpeak()) {
      // clips not loaded (very rare): fall back to the reading voice on her first tap
      setHint('👆 Tap to hear your score! 👆');
      box.classList.add('canClose');
    } else {
      setTimeout(() => { if (show && !celeSpoken) { celeSpoken = true; Music.say(celeWords, unduck); } }, 1100);
    }
    setTimeout(unduck, 9000);
    // Sounds are spaced out a little so many fireworks at once don't get too loud.
    show = Draw.fireworksShow($('fireworks'), kind => {
      const now = performance.now();
      if (now - boomTimer > 180) { boomTimer = now; Music.boom(kind); }
    }, () => {
      const now = performance.now();
      if (now - launchTimer > 200) { launchTimer = now; Music.launch(); }
    });
    const W = () => window.innerWidth, H = () => window.innerHeight;
    sparkleTimer = setInterval(() => {
      for (let k = 0; k < 2; k++) Draw.sparkleBurst(popEl, W() * (0.05 + Math.random() * 0.9), H() * (0.05 + Math.random() * 0.9), 12,
        ['#fff', '#ffe08a', '#ffb3e0', '#e6d4ff', '#ffd86b']);
    }, 260);
    // ignore taps for a moment so the tap that won doesn't close it straight away
    setTimeout(() => { if (show) box.classList.add('canClose'); }, 1500);
  }
  function celebrationTap() {
    if (!show) return;
    if (!celeSpoken && celeWords) {
      // first tap: say it (this runs inside the tap, so iOS allows it)
      celeSpoken = true;
      Music.duck(true);
      Music.say(celeWords, unduck);
      const n = $('celebrateNum'); n.classList.remove('saying'); void n.offsetWidth; n.classList.add('saying');
      setHint('✨ Tap to keep playing ✨');
      showOpenedAt = Math.min(showOpenedAt, performance.now() - 300); // next tap after a moment closes it
      return;
    }
    closeCelebration();
  }
  function closeCelebration() {
    if (!show || performance.now() - showOpenedAt < 1500) return;
    celeWords = null;
    const box = $('celebrate');
    box.classList.add('out');
    clearInterval(sparkleTimer);
    Music.sfx.tap();
    Music.duck(false);
    const s = show; show = null;
    setTimeout(() => { s.stop(); box.classList.add('hidden'); box.classList.remove('show', 'out', 'canClose'); }, 600);
  }
  // 'click' is a real tap on iOS (needed for the voice), same as tapping a score.
  $('celebrate').addEventListener('click', e => { e.stopPropagation(); celebrationTap(); });

  // ---------- tap a score to hear it ----------
  function readScore(el, n, isBest) {
    el.classList.remove('saying'); void el.offsetWidth; el.classList.add('saying');
    Music.readNumber(n, isBest);
  }

  // ---------- no room left: game over ----------
  // GAME_DATA.magicSweep turns the "Magic sweep & keep going" button back on.
  let stuckTimer = null;
  function checkStuck() {
    clearTimeout(stuckTimer);
    const left = S.tray.filter(Boolean);
    if (!left.length || left.some(p => fitsAnywhere(S.board, shapeOf(p)))) return;
    stuckTimer = setTimeout(showStuck, 900);
  }
  function showStuck() {
    const nm = S.settings.name.trim();
    $('stuckTitle').textContent = 'Game over';
    $('stuckName').textContent = nm ? 'Great game, ' + nm + '!' : 'Great game!';
    $('stuckScore').textContent = S.score;
    $('stuckBest').textContent = (S.bestBeaten && S.score === S.best) ? '👑 New best score! 👑' : '👑 Best: ' + S.best;
    $('sweepBtn').hidden = !D.magicSweep;
    $('stuck').classList.remove('hidden');
    Music.sfx.cheer();
  }
  function magicSweep() {
    $('stuck').classList.add('hidden');
    // Clear the fullest rows/columns until every waiting piece fits.
    const cleared = new Map(), rows = [], cols = [];
    let guard = 0;
    const needs = () => S.tray.filter(Boolean).some(p => !fitsAnywhere(S.board, shapeOf(p)));
    while ((needs() || guard < 2) && guard < 8) {
      guard++;
      let bestLine = null, bestCount = -1;
      for (let i = 0; i < N; i++) {
        const rc = S.board[i].filter(v => v !== -1).length;
        if (!rows.includes(i) && rc > bestCount) { bestCount = rc; bestLine = ['r', i]; }
        let cc = 0; for (let r = 0; r < N; r++) if (S.board[r][i] !== -1) cc++;
        if (!cols.includes(i) && cc > bestCount) { bestCount = cc; bestLine = ['c', i]; }
      }
      if (!bestLine || bestCount <= 0) break;
      if (bestLine[0] === 'r') { rows.push(bestLine[1]); for (let c = 0; c < N; c++) { if (S.board[bestLine[1]][c] !== -1) cleared.set(bestLine[1] * N + c, S.board[bestLine[1]][c]); S.board[bestLine[1]][c] = -1; } }
      else { cols.push(bestLine[1]); for (let r = 0; r < N; r++) { if (S.board[r][bestLine[1]] !== -1) cleared.set(r * N + bestLine[1], S.board[r][bestLine[1]]); S.board[r][bestLine[1]] = -1; } }
    }
    S.combo = 0; S.since = 9;
    save();
    clearFx(cleared, rows, cols, 3, 3);
    Music.sfx.magic();
    renderBoard(); renderTray(); renderScore();
    checkStuck();
  }
  function newGame() {
    S.board = emptyBoard(); S.score = 0; S.combo = 0; S.since = 9; S.bestBeaten = false;
    newTray(); save();
    $('stuck').classList.add('hidden');
    renderBoard(); renderTray(); renderScore(true);
    const bc = cellCenter(3.5, 3.5);
    Draw.sparkleBurst(popEl, bc.x, bc.y, 16);
    Music.sfx.magic();
  }

  // ---------- dragging ----------
  let drag = null; // { i, id, w, h, x, y }
  function dragPos(x, y) {
    // The piece floats above the finger so she can see where it goes.
    return { left: x - drag.w / 2, top: y - drag.h - cell * 1.1 };
  }
  function startDrag(i, e) {
    const p = S.tray[i];
    if (!p || drag) return;
    dragEl.innerHTML = '';
    const el = Draw.piece(shapeOf(p), p.k, cell);
    dragEl.appendChild(el);
    drag = { i, id: e.pointerId, w: parseFloat(el.style.width), h: parseFloat(el.style.height) };
    slots[i].classList.add('lifted');
    dragEl.classList.remove('back');
    dragEl.classList.add('on');
    moveDrag(e.clientX, e.clientY);
    Music.sfx.pick();
  }
  function moveDrag(x, y) {
    if (!drag) return;
    const pos = dragPos(x, y);
    drag.x = x; drag.y = y;
    dragEl.style.transform = `translate(${pos.left}px, ${pos.top}px)`;
    const b = boardEl.getBoundingClientRect(), pad = cell * 0.1;
    const c = Math.round((pos.left - b.left - pad) / cell), r = Math.round((pos.top - b.top - pad) / cell);
    const p = S.tray[drag.i], shape = shapeOf(p);
    let g = null;
    if (canPlace(S.board, shape, r, c)) {
      const test = S.board.map(row => row.slice());
      shape.forEach(([dr, dc]) => { test[r + dr][c + dc] = p.k; });
      const { rows, cols } = fullLines(test);
      g = { r, c, shape, k: p.k, rows, cols };
    }
    const same = (g && ghost && g.r === ghost.r && g.c === ghost.c) || (!g && !ghost);
    if (!same) { ghost = g; renderBoard(); }
  }
  function endDrag(cancel) {
    if (!drag) return;
    const d = drag; drag = null;
    if (!cancel && ghost) {
      const g = ghost;
      dragEl.classList.remove('on');
      place(d.i, g.r, g.c);
      return;
    }
    ghost = null; renderBoard();
    if (!cancel) Music.sfx.nope();
    // fly back to the tray
    const sr = slots[d.i].getBoundingClientRect();
    dragEl.classList.add('back');
    dragEl.style.transform = `translate(${sr.left + sr.width / 2 - d.w / 2}px, ${sr.top + sr.height / 2 - d.h / 2}px) scale(0.5)`;
    setTimeout(() => {
      if (drag) return;
      dragEl.classList.remove('on', 'back');
      slots[d.i].classList.remove('lifted');
    }, 230);
  }
  slots.forEach((slot, i) => {
    slot.addEventListener('pointerdown', e => {
      e.preventDefault();
      Music.wake();
      if (!$('stuck').classList.contains('hidden') || !$('settings').classList.contains('hidden')) return;
      startDrag(i, e);
    });
  });
  window.addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id) { e.preventDefault(); moveDrag(e.clientX, e.clientY); } }, { passive: false });
  window.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) { moveDrag(e.clientX, e.clientY); endDrag(false); } });
  window.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) endDrag(true); });

  // ---------- taps, sparkles, iOS guards ----------
  document.addEventListener('pointerdown', e => {
    Music.wake();
    if (e.target.closest('.slot')) return;
    Draw.sparkleBurst(popEl, e.clientX, e.clientY, 5);
    if (e.target.closest('button')) Music.sfx.tap();
  });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (!e.target.closest('.card')) e.preventDefault(); }, { passive: false });

  // ---------- settings ----------
  function applyTheme() {
    const t = D.themes.find(x => x.id === S.settings.theme) || D.themes[0];
    const root = document.documentElement.style;
    root.setProperty('--bg1', t.bg1); root.setProperty('--bg2', t.bg2);
    root.setProperty('--board', t.board); root.setProperty('--cellEmpty', t.cell); root.setProperty('--glow', t.glow);
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.setAttribute('content', t.bg2);
    document.querySelectorAll('.swatch').forEach(s => s.classList.toggle('on', s.dataset.id === t.id));
  }
  function applySound() {
    Music.setSound(S.settings.sound);
    Music.setSong(S.settings.song, S.settings.mix);
    Music.setMusic(S.settings.music);
    const sb = $('soundBtn'), mb = $('musicBtn');
    sb.textContent = S.settings.sound ? 'On' : 'Off'; sb.classList.toggle('on', S.settings.sound);
    mb.textContent = S.settings.music ? 'On' : 'Off'; mb.classList.toggle('on', S.settings.music);
    document.querySelectorAll('#songs .chip').forEach(ch => {
      const i = +ch.dataset.i;
      ch.classList.toggle('on', i === -1 ? S.settings.mix : (!S.settings.mix && i === S.settings.song));
    });
  }
  function buildSettings() {
    const songs = $('songs');
    D.songs.forEach((s, i) => {
      const b = document.createElement('button'); b.className = 'chip'; b.dataset.i = i;
      b.textContent = s.emoji + ' ' + s.name;
      b.onclick = () => { S.settings.song = i; S.settings.mix = false; S.settings.music = true; save(); applySound(); };
      songs.appendChild(b);
    });
    const mixB = document.createElement('button'); mixB.className = 'chip'; mixB.dataset.i = -1;
    mixB.textContent = '🔀 Mix it up';
    mixB.onclick = () => { S.settings.mix = true; S.settings.music = true; save(); applySound(); };
    songs.appendChild(mixB);
    Music.onSongChange = i => { S.settings.song = i; save(); };

    const themes = $('themes');
    D.themes.forEach(t => {
      const b = document.createElement('button'); b.className = 'swatch'; b.dataset.id = t.id;
      b.style.background = `linear-gradient(135deg, ${t.bg1}, ${t.bg2})`;
      b.textContent = t.emoji; b.setAttribute('aria-label', t.name);
      b.onclick = () => { S.settings.theme = t.id; save(); applyTheme(); };
      themes.appendChild(b);
    });
    $('soundBtn').onclick = () => { S.settings.sound = !S.settings.sound; save(); applySound(); };
    $('musicBtn').onclick = () => { S.settings.music = !S.settings.music; save(); applySound(); };
    const inp = $('nameInput');
    inp.addEventListener('input', () => { S.settings.name = inp.value.slice(0, NAME_MAX); save(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
    $('nameReset').onclick = () => { S.settings.name = ''; inp.value = ''; save(); };

    let armed = null;
    const ng = $('newGameBtn');
    ng.onclick = () => {
      if (armed) { clearTimeout(armed); armed = null; ng.classList.remove('armed'); ng.textContent = '🌸 New game'; closeSettings(); newGame(); return; }
      ng.classList.add('armed'); ng.textContent = 'Tap again to start over';
      armed = setTimeout(() => { armed = null; ng.classList.remove('armed'); ng.textContent = '🌸 New game'; }, 3000);
    };
    $('gearBtn').onclick = () => { endDrag(true); inp.value = S.settings.name; $('settings').classList.remove('hidden'); };
    $('closeSettings').onclick = closeSettings;
    $('settings').addEventListener('pointerdown', e => { if (e.target.id === 'settings') closeSettings(); });
    $('surpriseBtn').onclick = surprise;
    $('scoreBox').addEventListener('click', () => readScore($('score'), S.score, false));
    $('bestBox').addEventListener('click', () => readScore($('bestBox'), S.best, true));
    $('sweepBtn').onclick = magicSweep;
    $('againBtn').onclick = newGame;
  }
  function closeSettings() { $('nameInput').blur(); $('settings').classList.add('hidden'); }
  function surprise() {
    const others = D.themes.filter(t => t.id !== S.settings.theme);
    S.settings.theme = others[Math.floor(Math.random() * others.length)].id;
    save(); applyTheme();
    const bc = cellCenter(3.5, 3.5);
    Draw.sparkleBurst(popEl, bc.x, bc.y, 18);
    Music.sfx.magic();
  }

  // ---------- start ----------
  load();
  if (S.tray.every(p => !p)) newTray();
  buildSettings();
  applyTheme();
  applySound();
  Draw.sky($('sky'));
  layout();
  renderBoard();
  renderScore(true);
  checkStuck();
  let rt = null;
  window.addEventListener('resize', () => { if (show) show.resize(); endDrag(true); clearTimeout(rt); rt = setTimeout(layout, 60); });
  window.addEventListener('orientationchange', () => { endDrag(true); setTimeout(layout, 200); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { endDrag(true); save(); } });

  // For automated tests only.
  window.__game = { S, place, newGame, canPlace, fitsAnywhere, layout, save, showStuck, magicSweep, bigCelebration, closeCelebration, celebrationTap, isShowing: () => !!show };
})();
