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
    fanfare() {
      if (!ok()) return;
      const t = ctx.currentTime;
      [[72,0],[76,.12],[79,.24],[84,.36],[79,.6],[84,.72],[88,.84],[91,1.0]].forEach(([n, d], i) => {
        tone(freq(n), t + d, i === 7 ? 1.1 : 0.35, 'triangle', 0.16);
        tone(freq(n + 12), t + d, 0.25, 'sine', 0.05);
      });
      [[60,64,67],[65,69,72],[67,71,74],[72,76,79]].forEach((ch, i) => ch.forEach(n => tone(freq(n), t + i * 0.32, 0.6, 'sine', 0.07)));
      for (let i = 0; i < 24; i++) tone(freq(96 + (i * 7) % 12), t + 0.3 + i * 0.07, 0.15, 'sine', 0.03);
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

  // Spoken words use the iPad's own built-in voice (works offline).
  // Best voices first: downloaded "Premium"/"Enhanced" voices sound far more natural.
  let voice = null;
  const NICE = /ava|zoe|samantha|allison|susan|nicky|evan|joelle|serena|karen|tessa|moira|kate|female/i;
  function pickVoice() {
    try {
      const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
      const en = vs.filter(v => /^en/i.test(v.lang));
      const score = v => (/premium/i.test(v.name) ? 40 : 0) + (/enhanced/i.test(v.name) ? 30 : 0) +
        (NICE.test(v.name) ? 10 : 0) + (/en[-_]US/i.test(v.lang) ? 3 : 0) + (v.localService ? 2 : 0) -
        (/compact|eloquence|grandma|grandpa|rocko|shelley|flo|reed|sandy|bad news|bells|boing|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|albert|fred|junior|ralph|kathy/i.test(v.name) ? 50 : 0);
      voice = en.sort((a, b) => score(b) - score(a))[0] || null;
    } catch (e) { voice = null; }
  }
  if (window.speechSynthesis) { pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {} }

  // say() takes either text or a list of [text, pitch, rate] parts, spoken one after another.
  // Varying pitch and speed per phrase makes the voice sound lively instead of flat.
  function say(parts) {
    if (!soundOn || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    if (typeof parts === 'string') parts = [[parts, 1.5, 1.05]];
    try {
      speechSynthesis.cancel();
      parts.forEach(([text, pitch, rate]) => {
        const u = new SpeechSynthesisUtterance(text);
        if (voice) u.voice = voice;
        u.lang = (voice && voice.lang) || 'en-US';
        u.pitch = Math.min(2, pitch || 1.5); u.rate = rate || 1.05; u.volume = 1;
        speechSynthesis.speak(u);
      });
    } catch (e) { /* no voice available: stay quiet */ }
  }

  // A synthesized happy crowd going "wooooo!" (no recordings).
  function woo(t0, dur) {
    if (!ok()) return;
    const t = t0 || ctx.currentTime;
    dur = dur || 1.8;
    const out = ctx.createGain(); out.gain.value = 0.9; out.connect(master);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 420; f1.Q.value = 3;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 900; f2.Q.value = 4;
    f1.connect(out); f2.connect(out);
    for (let i = 0; i < 9; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'sawtooth';
      const base = 330 + Math.random() * 260, d = Math.random() * 0.12;
      o.frequency.setValueAtTime(base, t + d);
      o.frequency.exponentialRampToValueAtTime(base * 1.9, t + d + 0.35);
      o.frequency.exponentialRampToValueAtTime(base * 1.55, t + d + dur * 0.6);
      o.frequency.exponentialRampToValueAtTime(base * 0.9, t + d + dur);
      lfo.frequency.value = 5 + Math.random() * 2; lg.gain.value = base * 0.03;
      lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.05, t + d + 0.12);
      g.gain.setValueAtTime(0.05, t + d + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + dur);
      o.connect(g); g.connect(i % 2 ? f1 : f2);
      o.start(t + d); lfo.start(t + d); o.stop(t + d + dur + 0.1); lfo.stop(t + d + dur + 0.1);
    }
    noise(t, dur + 0.8, 0.12, 2500, 1.5); // cheering/clapping hiss
  }
  let noiseBuf = null;
  function ensureNoise() {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function noise(t, dur, vol, freqHz, q) {
    if (!ctx) return;
    ensureNoise();
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freqHz; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.05);
  }
  // Firework sounds, all synthesized: a whistling launch, a deep boom, then crackles.
  function noiseLP(t, dur, vol, from, to) {
    if (!ctx) return;
    ensureNoise();
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    src.playbackRate.value = 0.7 + Math.random() * 0.6;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + dur + 0.05);
  }
  function launch() {
    if (!ok()) return;
    const t = ctx.currentTime, dur = 0.7 + Math.random() * 0.4;
    // whistle: a rising, slightly wobbly tone
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    const f0 = 900 + Math.random() * 500;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 2.4, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.035, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    // the "fssss" of the rocket
    noise(t, dur, 0.05, 3000, 0.7);
  }
  function boom(kind) {
    if (!ok()) return;
    const t = ctx.currentTime;
    // deep thump you feel more than hear
    tone(90 + Math.random() * 30, t, 0.9, 'sine', 0.45, null, 32);
    // the bang itself: bright noise that darkens as it echoes away
    noiseLP(t, 1.6 + Math.random() * 0.6, 0.55, 2600, 120);
    noiseLP(t + 0.09, 1.2, 0.15, 900, 90); // echo
    // crackles: lots of tiny pops spread out after the bang
    const n = kind === 'glitter' ? 40 : kind === 'willow' ? 6 : 18;
    for (let i = 0; i < n; i++) {
      const d = 0.35 + Math.random() * (kind === 'glitter' ? 1.6 : 1.0);
      noise(t + d, 0.02 + Math.random() * 0.03, 0.12 + Math.random() * 0.12, 2500 + Math.random() * 5000, 1.2);
    }
    if (kind === 'willow') noise(t + 0.3, 2.2, 0.05, 5000, 0.5); // long sizzle
  }

  window.Music = {
    say, woo: () => woo(), boom, launch,
    wake, sfx,
    state() { return ctx ? ctx.state : 'none'; },
    setSound(on) { soundOn = !!on; },
    setMusic(on) { musicOn = !!on; if (on) { wake(); } else stopMusic(); },
    setSong(i, isMix) { mix = !!isMix; if (i >= 0 && i < D.songs.length) { songIndex = i; step = 0; } },
    onSongChange: null
  };
})();
