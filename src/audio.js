// Audible, crisp retro-modern handheld SFX + Cozy Nintendo-style Procedural BGM via Web Audio API
let sfxEnabled = true;
let audioCtx = null;
let masterBus = null;

// BGM Scheduler State
let bgmTimer = null;
let bgmMood = "roadtrip"; // 'roadtrip' | 'pmp' | 'urgent' | 'night' | 'jeju' | 'finale'
let bgmStep = 0;
let bgmStarted = false;

function getAudioCtx() {
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      // Warm master boost + soft limiter so phone speakers sound loud, full, and never clip!
      const boost = audioCtx.createGain();
      boost.gain.value = 1.75;
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 16;
      comp.ratio.value = 6;
      boost.connect(comp);
      comp.connect(audioCtx.destination);
      masterBus = boost;
    }
  }
  return audioCtx;
}

function getAudioOut(ctx) {
  return masterBus || ctx.destination;
}

// Cozy musical patterns (frequencies in Hz, 0 = rest)
const BGM_TRACKS = {
  // Breezy, cute coastal road-trip marimba + warm bass (C major / G / Am / F)
  roadtrip: {
    stepMs: 265,
    melody: [
      523.25, 0, 659.25, 783.99, 659.25, 0, 587.33, 523.25,
      440.0, 0, 523.25, 659.25, 587.33, 0, 523.25, 0,
      349.23, 0, 440.0, 523.25, 659.25, 0, 587.33, 523.25,
      587.33, 659.25, 783.99, 0, 659.25, 0, 523.25, 0,
    ],
    bass: [
      130.81, 0, 0, 0, 196.0, 0, 0, 0,
      220.0, 0, 0, 0, 164.81, 0, 0, 0,
      174.61, 0, 0, 0, 130.81, 0, 0, 0,
      196.0, 0, 0, 0, 196.0, 0, 130.81, 0,
    ],
    wave: "triangle",
    vol: 0.125,
  },
  // Upbeat energetic 15s PMP focus arcade beat
  pmp: {
    stepMs: 195,
    melody: [
      523.25, 659.25, 783.99, 659.25, 880.0, 0, 783.99, 659.25,
      587.33, 698.46, 880.0, 698.46, 783.99, 0, 659.25, 0,
    ],
    bass: [
      130.81, 0, 130.81, 0, 174.61, 0, 196.0, 0,
      146.83, 0, 146.83, 0, 196.0, 0, 196.0, 0,
    ],
    wave: "square",
    vol: 0.082,
  },
  // Tense ER heartbeat & minor pulse for sudden midnight emergency
  urgent: {
    stepMs: 240,
    melody: [
      329.63, 0, 392.0, 0, 440.0, 0, 392.0, 329.63,
      293.66, 0, 349.23, 0, 392.0, 0, 329.63, 0,
    ],
    bass: [
      110.0, 110.0, 0, 0, 110.0, 110.0, 0, 0,
      98.0, 98.0, 0, 0, 110.0, 0, 130.81, 0,
    ],
    wave: "triangle",
    vol: 0.105,
    warmPad: false,
  },
  // Warm, tender Rhodes-style lullaby for quiet overnight companionship
  night: {
    stepMs: 360,
    melody: [
      523.25, 0, 659.25, 587.33, 523.25, 0, 440.0, 0,
      392.0, 0, 493.88, 523.25, 587.33, 0, 493.88, 0,
      440.0, 0, 523.25, 659.25, 587.33, 0, 523.25, 440.0,
      392.0, 0, 440.0, 0, 523.25, 0, 0, 0,
    ],
    bass: [
      174.61, 0, 0, 0, 261.63, 0, 0, 0,
      196.0, 0, 0, 0, 246.94, 0, 0, 0,
      220.0, 0, 0, 0, 261.63, 0, 0, 0,
      196.0, 0, 0, 0, 130.81, 0, 0, 0,
    ],
    wave: "sine",
    vol: 0.115,
    warmPad: true,
  },
  // Breezy, exhilarating Mario-Kart-style sunny coastal racing beat for 2026.09 Jeju 9.81 Park!
  jeju: {
    stepMs: 175,
    melody: [
      659.25, 0, 783.99, 880.0, 1046.5, 0, 880.0, 783.99,
      698.46, 0, 880.0, 783.99, 659.25, 0, 587.33, 0,
      523.25, 659.25, 783.99, 0, 880.0, 987.77, 1046.5, 0,
      987.77, 880.0, 783.99, 659.25, 783.99, 0, 0, 0,
    ],
    bass: [
      130.81, 0, 196.0, 0, 130.81, 0, 196.0, 0,
      174.61, 0, 130.81, 0, 196.0, 0, 196.0, 0,
      130.81, 0, 196.0, 0, 174.61, 0, 220.0, 0,
      196.0, 0, 196.0, 0, 130.81, 0, 0, 0,
    ],
    wave: "triangle",
    vol: 0.125,
    warmPad: false,
  },
  // Dreamy warm music-box chime for 2027 starry finale
  finale: {
    stepMs: 360,
    melody: [
      523.25, 659.25, 783.99, 1046.5, 987.77, 0, 783.99, 0,
      440.0, 523.25, 659.25, 880.0, 783.99, 0, 659.25, 0,
      349.23, 440.0, 523.25, 659.25, 587.33, 0, 523.25, 0,
      392.0, 493.88, 587.33, 783.99, 1046.5, 0, 0, 0,
    ],
    bass: [
      130.81, 0, 0, 0, 0, 0, 0, 0,
      220.0, 0, 0, 0, 0, 0, 0, 0,
      174.61, 0, 0, 0, 0, 0, 0, 0,
      196.0, 0, 0, 0, 130.81, 0, 0, 0,
    ],
    wave: "sine",
    vol: 0.135,
    warmPad: true,
  },
};

function playBgmNote(ctx, freq, wave, vol, dur, warmPad = false) {
  if (!freq) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, now);
  osc.connect(gain);
  gain.connect(getAudioOut(ctx));
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + (warmPad ? 0.04 : 0.018));
  gain.gain.exponentialRampToValueAtTime(0.0008, now + dur * (warmPad ? 1.85 : 1.0));
  osc.start(now);
  osc.stop(now + dur * (warmPad ? 1.9 : 1.05));

  if (warmPad) {
    // Soft octave/fifth shimmer harmonic so night & finale sound like a warm music box / electric piano
    const overtone = ctx.createOscillator();
    const oGain = ctx.createGain();
    overtone.type = "triangle";
    overtone.frequency.setValueAtTime(freq * 2, now);
    overtone.connect(oGain);
    oGain.connect(getAudioOut(ctx));
    oGain.gain.setValueAtTime(0.0005, now);
    oGain.gain.linearRampToValueAtTime(vol * 0.28, now + 0.05);
    oGain.gain.exponentialRampToValueAtTime(0.0005, now + dur * 1.4);
    overtone.start(now);
    overtone.stop(now + dur * 1.45);
  }
}

function scheduleBgmLoop() {
  if (bgmTimer) clearInterval(bgmTimer);
  const track = BGM_TRACKS[bgmMood] || BGM_TRACKS.roadtrip;

  bgmTimer = setInterval(() => {
    if (!sfxEnabled || !bgmStarted) return;
    const ctx = getAudioCtx();
    if (!ctx || ctx.state !== "running") return;

    const mNote = track.melody[bgmStep % track.melody.length];
    const bNote = track.bass[bgmStep % track.bass.length];
    playBgmNote(ctx, mNote, track.wave, track.vol, track.stepMs / 1000 * 0.92, !!track.warmPad);
    playBgmNote(ctx, bNote, "sine", track.vol * 0.85, track.stepMs / 1000 * 1.45, !!track.warmPad);
    bgmStep += 1;
  }, track.stepMs);
}

export function startBgm(mood = "roadtrip") {
  bgmMood = mood;
  bgmStarted = true;
  const ctx = getAudioCtx();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
  scheduleBgmLoop();
}

export function setBgmMood(mood) {
  if (bgmMood === mood && bgmTimer) return;
  bgmMood = mood;
  bgmStep = 0;
  if (bgmStarted) scheduleBgmLoop();
}

export function toggleSfx() {
  sfxEnabled = !sfxEnabled;
  if (sfxEnabled) {
    const ctx = getAudioCtx();
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    playSfx("click");
  }
  return sfxEnabled;
}

export function playSfx(type) {
  if (!sfxEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const trigger = () => {
    const now = ctx.currentTime;

    if (type === "start") {
      [440, 587.33].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.connect(g);
        g.connect(getAudioOut(ctx));
        o.frequency.setValueAtTime(freq, now + i * 0.16);
        g.gain.setValueAtTime(0.24, now + i * 0.16);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.14);
        o.start(now + i * 0.16);
        o.stop(now + i * 0.16 + 0.15);
      });
    } else if (type === "pop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.connect(gain);
      gain.connect(getAudioOut(ctx));
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(720, now + 0.06);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "click") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.connect(gain);
      gain.connect(getAudioOut(ctx));
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(820, now + 0.06);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "drop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.connect(gain);
      gain.connect(getAudioOut(ctx));
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.16);
      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);

      const chime = ctx.createOscillator();
      const cGain = ctx.createGain();
      chime.type = "triangle";
      chime.connect(cGain);
      cGain.connect(getAudioOut(ctx));
      chime.frequency.setValueAtTime(660, now + 0.08);
      chime.frequency.setValueAtTime(990, now + 0.15);
      cGain.gain.setValueAtTime(0.2, now + 0.08);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      chime.start(now + 0.08);
      chime.stop(now + 0.32);
    } else if (type === "good") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.connect(gain);
      gain.connect(getAudioOut(ctx));
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(920, now + 0.06);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === "bad") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.connect(gain);
      gain.connect(getAudioOut(ctx));
      osc.frequency.setValueAtTime(200, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.2);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    } else if (type === "breathe") {
      // Warm soothing harmonic chime on successful breath sync
      [440, 554.37, 659.25].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.connect(g);
        g.connect(getAudioOut(ctx));
        o.frequency.setValueAtTime(freq, now + i * 0.04);
        g.gain.setValueAtTime(0.16, now + i * 0.04);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.45);
        o.start(now + i * 0.04);
        o.stop(now + i * 0.04 + 0.48);
      });
    } else if (type === "clear") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.connect(g);
        g.connect(getAudioOut(ctx));
        o.frequency.setValueAtTime(freq, now + i * 0.09);
        g.gain.setValueAtTime(0.24, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.28);
        o.start(now + i * 0.09);
        o.stop(now + i * 0.09 + 0.28);
      });
    }
  };

  if (ctx.state === "suspended") {
    ctx.resume().then(trigger).catch(() => {});
  } else {
    trigger();
  }
}
