// Sounds and music, all made by a tiny synthesizer (no recordings).
(function () {
  const D = window.GAME_DATA;
  let ctx = null, master = null, musicGain = null;
  let soundOn = true, musicOn = true, songIndex = 0, mix = false;
  let timer = null, step = 0, nextTime = 0, barsPlayed = 0;

  function make() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master);
    } catch (e) { ctx = null; }
  }

  // Call on every tap: creates or wakes the audio (iOS needs a tap first).
  function wake() {
    if (!ctx || ctx.state === 'closed') make();
    if (!ctx) return;
    if (ctx.state !== 'running') { ctx.resume().catch(() => {}); }
    if (musicOn && !timer) startMusic();
  }

  const freq = n => 440 * Math.pow(2, (n - 69) / 12);

  function tone(f, t, dur, type, vol, dest, glideTo) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function ok() { return soundOn && ctx && ctx.state === 'running'; }

  const sfx = {
    tap() { if (!ok()) return; const t = ctx.currentTime; tone(1568, t, 0.12, 'sine', 0.06); tone(2093, t + 0.04, 0.12, 'sine', 0.04); },
    pick() { if (!ok()) return; const t = ctx.currentTime; tone(660, t, 0.09, 'triangle', 0.12, null, 880); },
    place() { if (!ok()) return; const t = ctx.currentTime; tone(330, t, 0.14, 'triangle', 0.22, null, 220); tone(1320, t, 0.06, 'sine', 0.05); },
    nope() { if (!ok()) return; const t = ctx.currentTime; tone(392, t, 0.12, 'sine', 0.08, null, 330); },
    clear(lines, combo) {
      if (!ok()) return;
      const t = ctx.currentTime, base = 72 + Math.min(combo, 8) * 2;
      const steps = [0, 4, 7, 12, 16, 19, 24];
      const n = Math.min(3 + lines, steps.length);
      for (let i = 0; i < n; i++) {
        tone(freq(base + steps[i]), t + i * 0.06, 0.35, 'sine', 0.13);
        tone(freq(base + steps[i] + 12), t + i * 0.06, 0.2, 'triangle', 0.03);
      }
    },
    cheer() {
      if (!ok()) return;
      const t = ctx.currentTime, notes = [72, 76, 79, 84, 79, 84, 88];
      notes.forEach((n, i) => tone(freq(n), t + i * 0.11, 0.4, 'triangle', 0.12));
    },
    magic() {
      if (!ok()) return;
      const t = ctx.currentTime;
      for (let i = 0; i < 14; i++) tone(freq(84 + (i * 5) % 24), t + i * 0.04, 0.25, 'sine', 0.06);
    }
  };

  // Music: a gentle scheduler that plays the current song in a loop.
  function scheduleStep(song, s, t) {
    const len = song.melody.length;
    const spb = 60 / song.tempo / 2; // 8th notes
    const n = song.melody[s % len];
    if (n !== null && n !== undefined) {
      tone(freq(song.key + n), t, spb * 1.8, 'triangle', 0.35, musicGain);
      tone(freq(song.key + n + 12), t, spb * 0.9, 'sine', 0.06, musicGain);
    }
    if (s % 8 === 0) {
      const ch = song.chords[Math.floor((s % len) / 8) % song.chords.length];
      ch.forEach(c => tone(freq(song.key - 12 + c), t, spb * 7, 'sine', 0.12, musicGain));
      tone(freq(song.key - 24 + ch[0]), t, spb * 3, 'sine', 0.2, musicGain);
    }
    return spb;
  }

  function startMusic() {
    if (!ctx || timer) return;
    step = 0; barsPlayed = 0; nextTime = ctx.currentTime + 0.1;
    timer = setInterval(() => {
      if (!ctx || ctx.state !== 'running' || !musicOn) return;
      if (nextTime < ctx.currentTime - 0.5) nextTime = ctx.currentTime + 0.05; // after sleep: don't burst
      while (nextTime < ctx.currentTime + 0.25) {
        const song = D.songs[songIndex] || D.songs[0];
        nextTime += scheduleStep(song, step, nextTime);
        step++;
        if (step % song.melody.length === 0) {
          barsPlayed++;
          if (mix && barsPlayed % 2 === 0) { songIndex = (songIndex + 1) % D.songs.length; step = 0; if (Music.onSongChange) Music.onSongChange(songIndex); }
        }
      }
    }, 60);
  }
  function stopMusic() { if (timer) { clearInterval(timer); timer = null; } }

  // Recover cleanly after the iPad sleeps or she switches apps.
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) { stopMusic(); ctx.suspend && ctx.suspend().catch(() => {}); }
    else wake();
  });
  window.addEventListener('pageshow', () => { if (ctx) wake(); });

  window.Music = {
    wake, sfx,
    state() { return ctx ? ctx.state : 'none'; },
    setSound(on) { soundOn = !!on; },
    setMusic(on) { musicOn = !!on; if (on) { wake(); } else stopMusic(); },
    setSong(i, isMix) { mix = !!isMix; if (i >= 0 && i < D.songs.length) { songIndex = i; step = 0; } },
    onSongChange: null
  };
})();
