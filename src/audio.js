// Crisp Web Audio SFX + Smooth Crossfading MP3 BGM (via GainNode so iOS & desktop both fade cleanly)
let sfxEnabled = true;
let audioCtx = null;
let masterBus = null;

// BGM Track Config (mood -> MP3 file & balanced target gain)
const BGM_TRACKS = {
  roadtrip: { src: "./audio/roadtrip.mp3", vol: 0.24 },
  game: { src: "./audio/game.mp3", vol: 0.24 },
  pmp: { src: "./audio/game.mp3", vol: 0.24 },
  jeju: { src: "./audio/game.mp3", vol: 0.24 },
  night: { src: "./audio/night.mp3", vol: 0.26 },
  sad: { src: "./audio/sad.mp3", vol: 0.28 },
  urgent: { src: "./audio/sad.mp3", vol: 0.28 },
  memory: { src: "./audio/memory.mp3", vol: 0.28 },
  finale: { src: "./audio/memory.mp3", vol: 0.28 },
};

const trackPlayers = new Map(); // src -> { audio, gainNode, pauseTimer }
let activeSrc = null;
let activeMood = "roadtrip";
let bgmStarted = false;
let pendingStartTimer = null;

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

function getOrCreatePlayer(src) {
  let player = trackPlayers.get(src);
  if (player) return player;

  const audio = new Audio(src);
  audio.loop = true;
  audio.preload = "none";
  audio.playsInline = true;

  let gainNode = null;
  const ctx = getAudioCtx();
  if (ctx) {
    try {
      const source = ctx.createMediaElementSource(audio);
      gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.0001, ctx.currentTime);
      source.connect(gainNode);
      gainNode.connect(ctx.destination);
    } catch {
      gainNode = null;
    }
  }

  player = { audio, gainNode, pauseTimer: null };
  trackPlayers.set(src, player);
  return player;
}

function fadePlayerTo(player, targetVol, fadeSec, pauseWhenSilent = false) {
  if (player.pauseTimer) {
    clearTimeout(player.pauseTimer);
    player.pauseTimer = null;
  }

  const ctx = getAudioCtx();
  if (player.gainNode && ctx) {
    const now = ctx.currentTime;
    const g = player.gainNode.gain;
    const startVal = Math.max(0.0001, g.value);
    const endVal = Math.max(0.0001, targetVol);
    g.cancelScheduledValues(now);
    g.setValueAtTime(startVal, now);
    // Exponential ramp matches human logarithmic hearing so fades sound smooth instead of abrupt
    g.exponentialRampToValueAtTime(endVal, now + Math.max(0.05, fadeSec));
  } else {
    player.audio.volume = Math.max(0, Math.min(1, targetVol));
  }

  if (pauseWhenSilent) {
    player.pauseTimer = setTimeout(() => {
      player.audio.pause();
      player.pauseTimer = null;
    }, Math.ceil(fadeSec * 1000) + 60);
  }
}

function switchBgmToMood(mood, forcePlay = false) {
  const cfg = BGM_TRACKS[mood] || BGM_TRACKS.roadtrip;
  activeMood = mood;

  if (!sfxEnabled || !bgmStarted) return;

  if (pendingStartTimer) {
    clearTimeout(pendingStartTimer);
    pendingStartTimer = null;
  }

  const ctx = getAudioCtx();
  if (ctx && ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }

  const nextPlayer = getOrCreatePlayer(cfg.src);

  // Already playing the same MP3 file: just ensure it's playing at target volume
  if (activeSrc === cfg.src) {
    if (forcePlay && nextPlayer.audio.paused) {
      nextPlayer.audio.play().catch(() => {});
    }
    fadePlayerTo(nextPlayer, cfg.vol, 0.5, false);
    return;
  }

  const isActionStart = mood === "game" || mood === "pmp" || mood === "jeju";
  const fadeOutSec = isActionStart ? 0.45 : 1.05;
  const breathGapMs = isActionStart ? 80 : 350;
  const fadeInSec = isActionStart ? 0.55 : 1.5;

  const hadPrevious = Boolean(activeSrc && trackPlayers.has(activeSrc));
  if (hadPrevious) {
    fadePlayerTo(trackPlayers.get(activeSrc), 0, fadeOutSec, true);
  }

  activeSrc = cfg.src;

  const startNextTrack = () => {
    pendingStartTimer = null;
    if (!sfxEnabled || !bgmStarted || activeSrc !== cfg.src) return;
    if (nextPlayer.pauseTimer) {
      clearTimeout(nextPlayer.pauseTimer);
      nextPlayer.pauseTimer = null;
    }
    if (nextPlayer.gainNode && ctx) {
      const now = ctx.currentTime;
      nextPlayer.gainNode.gain.cancelScheduledValues(now);
      nextPlayer.gainNode.gain.setValueAtTime(0.0001, now);
    } else {
      nextPlayer.audio.volume = 0;
    }
    nextPlayer.audio.play().catch(() => {});
    fadePlayerTo(nextPlayer, cfg.vol, fadeInSec, false);
  };

  if (hadPrevious) {
    // Wait for the previous track to fade out + a brief musical breath so contrasting moods never clash
    pendingStartTimer = setTimeout(startNextTrack, Math.round(fadeOutSec * 1000) + breathGapMs);
  } else {
    startNextTrack();
  }
}

export function startBgm(mood = "roadtrip") {
  bgmStarted = true;
  switchBgmToMood(mood, true);
}

export function setBgmMood(mood) {
  if (!bgmStarted) {
    activeMood = mood;
    return;
  }
  switchBgmToMood(mood, false);
}

export function stopBgm() {
  bgmStarted = false;
  if (pendingStartTimer) {
    clearTimeout(pendingStartTimer);
    pendingStartTimer = null;
  }
  if (activeSrc && trackPlayers.has(activeSrc)) {
    fadePlayerTo(trackPlayers.get(activeSrc), 0, 0.5, true);
  }
  activeSrc = null;
}

export function toggleSfx() {
  sfxEnabled = !sfxEnabled;
  if (sfxEnabled) {
    const ctx = getAudioCtx();
    if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
    if (bgmStarted) switchBgmToMood(activeMood, true);
    playSfx("click");
  } else {
    if (pendingStartTimer) {
      clearTimeout(pendingStartTimer);
      pendingStartTimer = null;
    }
    if (activeSrc && trackPlayers.has(activeSrc)) {
      fadePlayerTo(trackPlayers.get(activeSrc), 0, 0.25, true);
    }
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
