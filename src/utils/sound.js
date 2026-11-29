const SOUND_STORAGE_KEY = 'vsat_sound_enabled';

let audioCtx = null;
let soundEnabledCache = null;

function readSoundEnabledFromStorage() {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

export function isSoundEnabled() {
  if (soundEnabledCache === null) {
    soundEnabledCache = readSoundEnabledFromStorage();
  }
  return soundEnabledCache;
}

export function loadSoundEnabled() {
  const val = readSoundEnabledFromStorage();
  soundEnabledCache = val;
  return val;
}

export function saveSoundEnabled(enabled) {
  const val = Boolean(enabled);
  soundEnabledCache = val;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, val ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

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

function canPlay(enabledOverride, force = false) {
  if (force) return true;
  if (typeof enabledOverride === 'boolean') {
    return enabledOverride && isSoundEnabled();
  }
  return isSoundEnabled();
}

function playTone(ctx, { freq, startTime, duration, type = 'sine', peakGain = 0.08 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  const attack = Math.min(0.012, duration * 0.3);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(peakGain, startTime + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.015);
}

function playGlideTone(
  ctx,
  { freqStart, freqEnd, startTime, duration, type = 'sine', peakGain = 0.08 }
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);

  const attack = Math.min(0.01, duration * 0.25);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(peakGain, startTime + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.015);
}

/**
 * 1. Nút chuyển trang / Mở môn / Chọn chế độ luyện tập / Mở đề thi
 *    3D Button Pop: nảy sáng, vui tai, cảm giác lún phím vật lý.
 */
export function playNavPopSound({ enabled, force = false } = {}) {
  if (!canPlay(enabled, force)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playGlideTone(ctx, {
      freqStart: 390,
      freqEnd: 580,
      startTime: now,
      duration: 0.065,
      type: 'sine',
      peakGain: 0.075,
    });
    playGlideTone(ctx, {
      freqStart: 780,
      freqEnd: 960,
      startTime: now + 0.012,
      duration: 0.05,
      type: 'triangle',
      peakGain: 0.03,
    });
  } catch {
    // Ignore Web Audio errors
  }
}

/**
 * 2. Nút Quay lại (Back) / Thoát / Đóng Pop-up / Hủy bỏ
 *    Low Tap / Soft Slide: trầm ấm, hạ cao độ nhẹ.
 */
export function playBackSound({ enabled, force = false } = {}) {
  if (!canPlay(enabled, force)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playGlideTone(ctx, {
      freqStart: 330,
      freqEnd: 205,
      startTime: now,
      duration: 0.085,
      type: 'sine',
      peakGain: 0.075,
    });
  } catch {
    // Ignore Web Audio errors
  }
}

/**
 * 3. Nút Chọn đáp án (A-B-C-D, True/False, Ghép nối) & Chuyển câu hỏi
 *    Crisp Bubble Tick: ngắn gọn, nhẹ nhàng, bấm liên tục nhiều câu vẫn dễ chịu.
 */
export function playTickSound({ enabled, force = false } = {}) {
  if (!canPlay(enabled, force)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playGlideTone(ctx, {
      freqStart: 560,
      freqEnd: 740,
      startTime: now,
      duration: 0.042,
      type: 'sine',
      peakGain: 0.06,
    });
  } catch {
    // Ignore Web Audio errors
  }
}

/**
 * 4. Nút Lưu (Save) / Lưu và rời đi / Nộp bài / Đăng nhập / Tạo tài khoản
 *    Success Chime: 3 nốt arpeggio đi lên tươi sáng.
 */
export function playSuccessChimeSound({ enabled, force = false } = {}) {
  if (!canPlay(enabled, force)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      playTone(ctx, {
        freq,
        startTime: now + idx * 0.065,
        duration: idx === notes.length - 1 ? 0.14 : 0.085,
        type: idx === notes.length - 1 ? 'triangle' : 'sine',
        peakGain: 0.08,
      });
    });
  } catch {
    // Ignore Web Audio errors
  }
}

/**
 * 5. Nút Công tắc gạt (Toggle Switch) & Chọn Avatar
 *    Mechanical Switch Snap: Bật tông cao, Tắt tông trầm.
 */
export function playSwitchSnapSound(isOn = true, { enabled, force = false } = {}) {
  if (!canPlay(enabled, force)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    if (isOn) {
      playGlideTone(ctx, {
        freqStart: 520,
        freqEnd: 820,
        startTime: now,
        duration: 0.055,
        type: 'triangle',
        peakGain: 0.075,
      });
      playTone(ctx, {
        freq: 1046.5,
        startTime: now + 0.032,
        duration: 0.045,
        type: 'sine',
        peakGain: 0.04,
      });
    } else {
      playGlideTone(ctx, {
        freqStart: 420,
        freqEnd: 260,
        startTime: now,
        duration: 0.06,
        type: 'triangle',
        peakGain: 0.07,
      });
    }
  } catch {
    // Ignore Web Audio errors
  }
}

/**
 * 6. Nút Lưu câu hỏi (Bookmark) / Xem giải thích / Mở trợ lý Seonghyeon / Quy đổi thang 30
 *    Soft Magic Ping: thanh thoát, dịu tai.
 */
export function playMagicPingSound({ enabled, force = false } = {}) {
  if (!canPlay(enabled, force)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playTone(ctx, {
      freq: 880,
      startTime: now,
      duration: 0.095,
      type: 'sine',
      peakGain: 0.065,
    });
    playTone(ctx, {
      freq: 1318.5,
      startTime: now + 0.045,
      duration: 0.115,
      type: 'sine',
      peakGain: 0.05,
    });
  } catch {
    // Ignore Web Audio errors
  }
}

/**
 * 7. Nút Môn học bị khóa / Pop-up cảnh báo chưa lưu / Lỗi nhập liệu
 *    Muted Thud / Gentle Lock: trầm ngắn báo hiệu bị chặn hoặc cần chú ý.
 */
export function playLockThudSound({ enabled, force = false } = {}) {
  if (!canPlay(enabled, force)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playGlideTone(ctx, {
      freqStart: 175,
      freqEnd: 115,
      startTime: now,
      duration: 0.07,
      type: 'triangle',
      peakGain: 0.085,
    });
    playGlideTone(ctx, {
      freqStart: 135,
      freqEnd: 95,
      startTime: now + 0.05,
      duration: 0.065,
      type: 'sine',
      peakGain: 0.065,
    });
  } catch {
    // Ignore Web Audio errors
  }
}

/**
 * 8. Phản hồi Chấm điểm Đúng / Sai & Hoàn thành bài thi (đồng bộ âm lượng)
 */
export function playCorrectSound(enabled = isSoundEnabled()) {
  if (!canPlay(enabled)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playTone(ctx, { freq: 523.25, startTime: now, duration: 0.09, type: 'sine', peakGain: 0.09 });
    playTone(ctx, {
      freq: 659.25,
      startTime: now + 0.08,
      duration: 0.12,
      type: 'triangle',
      peakGain: 0.09,
    });
  } catch {
    // Ignore Web Audio errors
  }
}

export function playWrongSound(enabled = isSoundEnabled()) {
  if (!canPlay(enabled)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    playTone(ctx, { freq: 220, startTime: now, duration: 0.1, type: 'triangle', peakGain: 0.08 });
    playTone(ctx, {
      freq: 175,
      startTime: now + 0.09,
      duration: 0.13,
      type: 'triangle',
      peakGain: 0.08,
    });
  } catch {
    // Ignore Web Audio errors
  }
}

export function playDailyCompleteSound(enabled = isSoundEnabled()) {
  if (!canPlay(enabled)) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone(ctx, {
        freq,
        startTime: now + idx * 0.085,
        duration: idx === notes.length - 1 ? 0.18 : 0.1,
        type: idx === notes.length - 1 ? 'triangle' : 'sine',
        peakGain: 0.095,
      });
    });
  } catch {
    // Ignore Web Audio errors
  }
}

export function playUiSound(kind = 'nav', options = {}) {
  switch (kind) {
    case 'none':
      return;
    case 'back':
      playBackSound(options);
      return;
    case 'tick':
      playTickSound(options);
      return;
    case 'success':
      playSuccessChimeSound(options);
      return;
    case 'switch-on':
      playSwitchSnapSound(true, options);
      return;
    case 'switch-off':
      playSwitchSnapSound(false, options);
      return;
    case 'magic':
      playMagicPingSound(options);
      return;
    case 'lock':
      playLockThudSound(options);
      return;
    case 'nav':
    default:
      playNavPopSound(options);
  }
}

/**
 * Global delegated click listener so 100% of buttons/switches/tabs emit
 * appropriate Web Audio feedback unless opted out via data-sound="none".
 */
export function installGlobalButtonSoundListener() {
  if (typeof document === 'undefined') return () => {};

  const handleClick = (event) => {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;
    const el = target.closest('button, [role="button"], [role="switch"], [role="tab"]');
    if (!el) return;

    const kind = el.getAttribute('data-sound');
    if (kind === 'none') return;

    if (el.disabled || el.getAttribute('aria-disabled') === 'true') {
      if (kind === 'lock') {
        playLockThudSound();
      }
      return;
    }

    playUiSound(kind || 'nav');
  };

  document.addEventListener('click', handleClick);
  return () => document.removeEventListener('click', handleClick);
}
