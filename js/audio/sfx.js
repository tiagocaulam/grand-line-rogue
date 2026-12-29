/**
 * Sintetizador WebAudio organico para One Piece: Grand Line Rogue.
 * Inicializa o AudioContext sob demanda apenas no navegador, sem dependencias externas.
 */

const MUTE_KEY = 'glr_muted_v1';

let audioCtx = null;
let muted = false;
let muteInitialized = false;

function readInitialMute() {
  if (muteInitialized) return muted;
  muteInitialized = true;
  if (typeof localStorage !== 'undefined') {
    try {
      muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      muted = false;
    }
  }
  return muted;
}

function getContext() {
  if (readInitialMute()) return null;
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function createNoiseBuffer(ctx, durationSec) {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playFilteredNoise(ctx, startTime, durationSec, filterType, freqStart, freqEnd, q, peakGain) {
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, durationSec);

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freqStart, startTime);
  if (freqEnd && freqEnd !== freqStart) {
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + durationSec);
  }
  filter.Q.setValueAtTime(q, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.015, durationSec * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  src.start(startTime);
  src.stop(startTime + durationSec + 0.01);
}

function playTone(ctx, startTime, durationSec, type, freqStart, freqEnd, peakGain, lpFreq = 1800) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startTime);
  if (freqEnd && freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startTime + durationSec);
  }

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(lpFreq, startTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.02, durationSec * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.02);
}

export function isMuted() {
  return readInitialMute();
}

export function setMuted(value) {
  muted = Boolean(value);
  muteInitialized = true;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
    } catch {
      // Ignora erro de storage bloqueado
    }
  }
  return muted;
}

export function toggleMute() {
  return setMuted(!isMuted());
}

/**
 * Clique curto e seco lembrando madeira nautica do navio.
 */
export function playClick() {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, now, 0.055, 'triangle', 340, 145, 0.14, 950);
  playFilteredNoise(ctx, now, 0.035, 'bandpass', 620, 320, 2.2, 0.08);
}

/**
 * Som de impacto organico variando conforme o tipo de dano.
 * @param {'impact'|'slash'|'pierce'|'elemental'|string} dmgKind
 */
export function playHit(dmgKind = 'impact') {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (dmgKind === 'slash') {
    // Whoosh cortante com brilho suave metalico
    playFilteredNoise(ctx, now, 0.14, 'bandpass', 1700, 480, 1.8, 0.2);
    playTone(ctx, now + 0.015, 0.11, 'triangle', 680, 290, 0.1, 1600);
    return;
  }

  if (dmgKind === 'pierce') {
    // Disparo seco com deslocamento de ar
    playFilteredNoise(ctx, now, 0.1, 'bandpass', 1400, 320, 1.3, 0.18);
    playTone(ctx, now, 0.09, 'triangle', 420, 110, 0.16, 1200);
    return;
  }

  if (dmgKind === 'fire' || dmgKind === 'explosive') {
    // Explosao / labareda quente com subgrave encorpado
    playFilteredNoise(ctx, now, 0.24, 'lowpass', 1500, 190, 0.9, 0.24);
    playTone(ctx, now, 0.22, 'sawtooth', 180, 48, 0.16, 620);
    return;
  }

  if (dmgKind === 'electric') {
    // Estalo eletrico agudo com zumbido rapido
    playFilteredNoise(ctx, now, 0.14, 'highpass', 1800, 900, 2.2, 0.2);
    playTone(ctx, now, 0.12, 'sawtooth', 980, 220, 0.13, 2800);
    playTone(ctx, now + 0.03, 0.1, 'square', 1320, 340, 0.08, 3000);
    return;
  }

  if (dmgKind === 'ice') {
    // Cristalizacao de gelo aguda e quebradica
    playFilteredNoise(ctx, now, 0.12, 'bandpass', 3200, 1400, 3.0, 0.14);
    playTone(ctx, now, 0.14, 'triangle', 1560, 1180, 0.11, 3400);
    playTone(ctx, now + 0.03, 0.16, 'sine', 2093, 1760, 0.09, 3600);
    return;
  }

  if (dmgKind === 'dark') {
    // Pulso gravitacional grave e abafado
    playTone(ctx, now, 0.26, 'sawtooth', 110, 36, 0.22, 340);
    playFilteredNoise(ctx, now, 0.2, 'bandpass', 420, 120, 1.5, 0.18);
    return;
  }

  if (dmgKind === 'elemental') {
    // Sopro quente/elemental com subgrave suave
    playFilteredNoise(ctx, now, 0.22, 'lowpass', 1100, 260, 0.9, 0.19);
    playTone(ctx, now, 0.2, 'sine', 240, 95, 0.15, 900);
    return;
  }

  // impact (padrao): soco com peso grave e filtro low-pass
  playTone(ctx, now, 0.14, 'sine', 165, 52, 0.26, 480);
  playFilteredNoise(ctx, now, 0.11, 'lowpass', 650, 180, 0.8, 0.18);
}

/**
 * Tecnica especial: impulso crescente seguido de impacto encorpado.
 */
export function playSpecial() {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  playFilteredNoise(ctx, now, 0.2, 'bandpass', 360, 1450, 1.5, 0.14);
  playTone(ctx, now, 0.18, 'triangle', 220, 440, 0.12, 1300);

  const hitAt = now + 0.14;
  playTone(ctx, hitAt, 0.26, 'sine', 190, 56, 0.26, 620);
  playTone(ctx, hitAt, 0.22, 'triangle', 392, 196, 0.11, 1100);
  playFilteredNoise(ctx, hitAt, 0.2, 'lowpass', 980, 210, 0.9, 0.18);
}

/**
 * Som quente e calmante de recuperacao/cura.
 */
export function playHeal() {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [392.0, 493.88, 587.33]; // G4, B4, D5
  notes.forEach((freq, idx) => {
    playTone(ctx, now + idx * 0.065, 0.28, 'sine', freq, freq * 1.01, 0.1, 1400);
  });
}

/**
 * Som metalico suave de Berries / moeda.
 */
export function playCoin() {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(ctx, now, 0.09, 'triangle', 880, 910, 0.1, 2200);
  playTone(ctx, now + 0.055, 0.16, 'sine', 1318.5, 1340, 0.11, 2400);
}

/**
 * Acorde pirata curto e caloroso para vitorias e subida de nivel.
 */
export function playVictory() {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const chord = [
    { freq: 293.66, delay: 0, dur: 0.22 },    // D4
    { freq: 369.99, delay: 0.08, dur: 0.22 }, // F#4
    { freq: 440.0, delay: 0.16, dur: 0.26 },  // A4
    { freq: 587.33, delay: 0.24, dur: 0.48 }  // D5
  ];
  chord.forEach((n) => {
    playTone(ctx, now + n.delay, n.dur, 'triangle', n.freq, n.freq, 0.11, 1600);
    playTone(ctx, now + n.delay, n.dur * 0.9, 'sine', n.freq * 0.5, n.freq * 0.5, 0.08, 900);
  });
}

/**
 * Cadencia descendente grave para derrota.
 */
export function playDefeat() {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [
    { freq: 261.63, delay: 0, dur: 0.24 },    // C4
    { freq: 233.08, delay: 0.18, dur: 0.24 }, // Bb3
    { freq: 196.0, delay: 0.36, dur: 0.45 }   // G3
  ];
  notes.forEach((n) => {
    playTone(ctx, now + n.delay, n.dur, 'triangle', n.freq, n.freq * 0.96, 0.12, 850);
  });
}
