const SOUND_STORAGE_KEY = 'vsat_sound_enabled';

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtx();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function loadSoundEnabled() {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

function playTone(ctx, { freq, startTime, duration, type = 'sine', peakGain = 0.1 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.01);
}

export function playCorrectSound(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playTone(ctx, { freq: 523.25, startTime: now, duration: 0.09, type: 'sine', peakGain: 0.11 });
    playTone(ctx, { freq: 659.25, startTime: now + 0.08, duration: 0.12, type: 'triangle', peakGain: 0.11 });
  } catch {
    // Ignore Web Audio errors
  }
}

export function playWrongSound(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playTone(ctx, { freq: 220, startTime: now, duration: 0.1, type: 'triangle', peakGain: 0.09 });
    playTone(ctx, { freq: 175, startTime: now + 0.09, duration: 0.13, type: 'triangle', peakGain: 0.09 });
  } catch {
    // Ignore Web Audio errors
  }
}

export function playDailyCompleteSound(enabled = true) {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone(ctx, {
        freq,
        startTime: now + idx * 0.09,
        duration: idx === notes.length - 1 ? 0.18 : 0.1,
        type: idx === notes.length - 1 ? 'triangle' : 'sine',
        peakGain: 0.11,
      });
    });
  } catch {
    // Ignore Web Audio errors
  }
}
