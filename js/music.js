// Sounds and music, all made by a tiny synthesizer (no recordings).
(function () {
  const D = window.GAME_DATA;
  let ctx = null, master = null, musicGain = null, fxGain = null;
  let soundOn = true, musicOn = true, songIndex = 0, mix = false;
  let timer = null, step = 0, nextTime = 0, barsPlayed = 0;

  function make() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master);
      fxGain = ctx.createGain(); fxGain.gain.value = 0.7; fxGain.connect(master);
    } catch (e) { ctx = null; }
  }

  // Call on every tap: creates or wakes the audio (iOS needs a tap first).
  function wake() {
    if (!ctx || ctx.state === 'closed') make();
    if (!ctx) return;
    if (ctx.state !== 'running') { ctx.resume().catch(() => {}); }
    if (musicOn && !timer) startMusic();
    loadClips();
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
  function say(parts, onDone) {
    if (!soundOn || !window.speechSynthesis || !window.SpeechSynthesisUtterance) { if (onDone) onDone(); return; }
    if (typeof parts === 'string') parts = [[parts, 1.5, 1.05]];
    const go = () => {
      try {
        parts.forEach(([text, pitch, rate], i) => {
          const u = new SpeechSynthesisUtterance(text);
          if (voice) u.voice = voice;
          u.lang = (voice && voice.lang) || 'en-US';
          u.pitch = Math.min(2, pitch || 1.5); u.rate = rate || 1.05; u.volume = 1;
          if (i === parts.length - 1 && onDone) { u.onend = onDone; u.onerror = onDone; }
          speechSynthesis.speak(u);
        });
        if (speechSynthesis.paused) speechSynthesis.resume();
      } catch (e) { if (onDone) onDone(); }
    };
    // Safari can drop words spoken right after cancel(), so only cancel when needed and wait a moment.
    // Speak straight away (iOS only allows it during the tap). If something is still talking,
    // stop it first.
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    go();
  }

  // Turn the fireworks and music down while the voice is talking, then back up.
  function duck(on) {
    if (!ctx || !fxGain) return;
    const t = ctx.currentTime;
    fxGain.gain.cancelScheduledValues(t); fxGain.gain.setTargetAtTime(on ? 0.18 : 0.6, t, 0.25);
    musicGain.gain.cancelScheduledValues(t); musicGain.gain.setTargetAtTime(on ? 0.05 : 0.22, t, 0.25);
  }

  // A synthesized happy crowd going "woooooo!" (no recordings): many voices sliding up
  // and down through an "oo" vowel shape, plus clapping.
  function woo(t0, dur) {
    if (!ok()) return;
    const t = t0 || ctx.currentTime;
    dur = dur || 2.2;
    const out = ctx.createGain(); out.gain.value = 1.4; out.connect(master);
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 340; f1.Q.value = 2;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 820; f2.Q.value = 3;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
    f1.connect(lp); f2.connect(lp); lp.connect(out);
    for (let i = 0; i < 14; i++) {
      const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
      o.type = i % 3 ? 'sawtooth' : 'triangle';
      const base = (i % 2 ? 230 : 340) * (0.9 + Math.random() * 0.25), d = Math.random() * 0.18;
      o.frequency.setValueAtTime(base, t + d);
      o.frequency.exponentialRampToValueAtTime(base * 2.0, t + d + 0.45);
      o.frequency.exponentialRampToValueAtTime(base * 1.8, t + d + dur * 0.55);
      o.frequency.exponentialRampToValueAtTime(base * 1.0, t + d + dur);
      lfo.frequency.value = 5 + Math.random() * 2.5; lg.gain.value = base * 0.035;
      lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.07, t + d + 0.15);
      g.gain.setValueAtTime(0.07, t + d + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + dur);
      o.connect(g); g.connect(i % 2 ? f1 : f2);
      o.start(t + d); lfo.start(t + d); o.stop(t + d + dur + 0.1); lfo.stop(t + d + dur + 0.1);
    }
    // soft clapping: little muffled pats
    for (let i = 0; i < 40; i++) noise(t + 0.2 + Math.random() * (dur + 0.6), 0.06, 0.05 + Math.random() * 0.04, 1200 + Math.random() * 600, 1.4, master);
  }
  let noiseBuf = null;
  function ensureNoise() {
    if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return;
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function noise(t, dur, vol, freqHz, q, dest) {
    if (!ctx) return;
    ensureNoise();
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freqHz; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || fxGain || master);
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
    src.connect(f); f.connect(g); g.connect(fxGain || master);
    src.start(t); src.stop(t + dur + 0.05);
  }
  function launch() {
    if (!ok()) return;
    const t = ctx.currentTime, dur = 0.7 + Math.random() * 0.4;
    // whistle: a gentle rising tone
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    const f0 = 700 + Math.random() * 400;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f0 * 2.2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.03, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(fxGain); o.start(t); o.stop(t + dur + 0.05);
    // a soft "whoosh" as it goes up
    noiseLP(t, dur, 0.06, 900, 400);
  }
  function boom(kind) {
    if (!ok()) return;
    const t = ctx.currentTime;
    // deep, round thump
    tone(85 + Math.random() * 25, t, 1.0, 'sine', 0.5, fxGain, 35);
    // the bang: warm, muffled noise that fades like an echo across the sky
    noiseLP(t, 1.5 + Math.random() * 0.5, 0.4, 1100, 90);
    noiseLP(t + 0.12, 1.1, 0.12, 500, 70);
    // sparkle: soft little chimes instead of harsh crackles
    const n = kind === 'glitter' ? 14 : kind === 'willow' ? 4 : 7;
    for (let i = 0; i < n; i++) {
      const d = 0.3 + Math.random() * (kind === 'glitter' ? 1.4 : 0.9);
      tone(1800 + Math.random() * 1800, t + d, 0.25 + Math.random() * 0.2, 'sine', 0.012 + Math.random() * 0.012, fxGain);
    }
  }

  // ---------- announcer clips (js/voice.js), played like any other game sound ----------
  // Unlike the iPhone's reading voice, these can play at any moment, e.g. on the winning drop.
  const clipBufs = {};
  let clipsLoading = false;
  function loadClips() {
    if (clipsLoading || !ctx || !window.VOICE_CLIPS) return;
    clipsLoading = true;
    Object.entries(window.VOICE_CLIPS).forEach(([key, b64]) => {
      try {
        const bin = atob(b64), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const done = buf => { clipBufs[key] = buf; };
        const p = ctx.decodeAudioData(bytes.buffer, done, () => {});
        if (p && p.catch) p.catch(() => {});
      } catch (e) { /* skip a broken clip */ }
    });
  }
  const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
    'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function numberWords(n) {
    n = Math.max(0, Math.floor(n));
    if (n >= 1000000) n = 999999;
    const w = [];
    const under1000 = x => {
      if (x >= 100) { w.push(ONES[Math.floor(x / 100)], 'hundred'); x %= 100; }
      if (x >= 20) { w.push(TENS[Math.floor(x / 10)]); x %= 10; if (x) w.push(ONES[x]); }
      else if (x > 0) w.push(ONES[x]);
    };
    if (n === 0) return ['zero'];
    if (n >= 1000) { under1000(Math.floor(n / 1000)); w.push('thousand'); n %= 1000; }
    under1000(n);
    return w;
  }
  const clipsReady = keys => keys.every(k => clipBufs[k]);
  // Plays clip keys one after another (numbers run together a little so they flow).
  function playClips(keys, startIn, onDone) {
    if (!ok() || !clipsReady(keys)) return false;
    let t = ctx.currentTime + (startIn || 0);
    keys.forEach((k, i) => {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = clipBufs[k]; g.gain.value = 1.0;
      src.connect(g); g.connect(master);
      src.start(t);
      const isNum = ONES.includes(k) || TENS.includes(k) || k === 'hundred' || k === 'thousand';
      const nextIsNum = keys[i + 1] && (ONES.includes(keys[i + 1]) || TENS.includes(keys[i + 1]) || keys[i + 1] === 'hundred' || keys[i + 1] === 'thousand');
      t += clipBufs[k].duration + (isNum && nextIsNum ? -0.03 : 0.12);
    });
    if (onDone) setTimeout(onDone, (t - ctx.currentTime) * 1000);
    return true;
  }
  // "Woo hoo! New high score! three hundred sixty one! You are amazing!"
  function announceHighScore(score, startIn, onDone) {
    return playClips(['woohoo', 'newhigh', ...numberWords(score), 'amazing'], startIn, onDone);
  }
  // Tapping a score. Falls back to the iPhone reading voice if the clips aren't ready.
  function readNumber(n, isBest) {
    const keys = (isBest ? ['highscore'] : []).concat(numberWords(n));
    if (!soundOn) return;
    if (playClips(keys)) return;
    say(isBest ? [['High score!', 1.8, 1.1], [String(n) + '!', 1.6, 1.0]] : [[String(n) + '!', 1.7, 1.05]]);
  }

  window.Music = {
    announceHighScore, readNumber, numberWords, clipsReady: () => !!window.VOICE_CLIPS && clipsReady(Object.keys(window.VOICE_CLIPS)),
    say, canSpeak: () => !!(window.speechSynthesis && window.SpeechSynthesisUtterance), woo: () => woo(), boom, launch, duck,
    wake, sfx,
    state() { return ctx ? ctx.state : 'none'; },
    setSound(on) { soundOn = !!on; },
    setMusic(on) { musicOn = !!on; if (on) { wake(); } else stopMusic(); },
    setSong(i, isMix) { mix = !!isMix; if (i >= 0 && i < D.songs.length) { songIndex = i; step = 0; } },
    onSongChange: null
  };
})();
