/**
 * Dharohar Nepal · Nepal Living Heritage Observatory
 * Hub 4: Living Festivals (Nepal Sambat + BS), 12 Living Crafts (Shilpa) & 10 Traditional Instruments (Baja) Sound Lab
 *
 * Sub-tabs:
 *   - festivals : 7-Province Festival Map, 12-Month Nepal Sambat Matrix, Live AD <-> BS <-> NS Converter
 *   - crafts    : 12 Living Crafts Guild Map, Botanical / Open Observatory Bridges, GitHub Record Submission
 *   - music     : 10-Instrument Web Audio API Synthetic Pedagogy Sound Lab, SVG Spectrum, Archival Partners
 */

import {
  loadJson,
  escapeHtml,
  t,
  state,
  PROVINCE_COLORS,
  ECOSYSTEM_LINKS,
  BS_MONTHS,
  NS_MONTHS,
  BS_MONTH_DAYS,
  adToBs,
  adToNs,
  bsToAd,
  formatDualEraDate,
  toDevanagariDigits,
  formatNumber,
  downloadCSV,
  downloadJSON,
  downloadText,
  formatDay,
  todayInNepal,
  generateGitHubIssueUrl,
  showToast,
} from '../core/heritageCore.js';
import { createNepalMap } from '../core/mapEngine.js';
import { renderCalendarMatrix } from '../core/charts.js';
import { nepalSambatNewYear } from '../core/lunarCalendar.js';
import { toIcs, upcomingFestivals } from '../core/festivalCalendar.js';

const PROVINCES = ['Koshi', 'Madhesh', 'Bagmati', 'Gandaki', 'Lumbini', 'Karnali', 'Sudurpashchim'];

const CALENDAR_COLORS = {
  'Lunisolar NS': '#9e3528',
  'Solar BS': '#a67212',
  'Tibetan Lunar': '#243c7a',
};

const CRAFT_DOMAIN_COLORS = {
  'Botanical Fiber': '#1e5f4b',
  'Botanical Fiber & Textile': '#1e5f4b',
  'Botanical Fiber & Folk Art': '#1e5f4b',
  'Metal & Alloy': '#a67212',
  'Clay & Ceramic': '#9e3528',
  'Clay & Paper': '#9e3528',
  'Timber & Wood': '#9e3528',
  'Mineral Pigment & Textile': '#243c7a',
  'Pigment & Folk Art': '#b8293d',
  'Pastoral Wool & Textile': '#243c7a',
};

function normProv(name) {
  if (!name) return '';
  return String(name).trim() === 'Sudurpaschim' ? 'Sudurpashchim' : String(name).trim();
}

function matchesProvince(item, selectedProv) {
  if (!selectedProv || selectedProv === 'all') return true;
  if (normProv(item.province) === selectedProv) return true;
  return (item.secondaryProvinces || []).some((p) => normProv(p) === selectedProv);
}

/**
 * Tiny visual-only de-collision for markers that share identical verified coordinates
 * (e.g., Bhaktapur Biska & Gai Jatra; Kathmandu Indra Jatra & Mha Puja; Khumbu Mani Rimdu & Gyalpo Lhosar).
 * Verified coordinates remain untouched in tooltips, detail panels, and exports.
 */
function spreadOverlappingPins(items) {
  const seen = new Map();
  const offsets = [
    [0, 0],
    [0.055, 0.032],
    [-0.055, 0.032],
    [0.055, -0.032],
    [-0.055, -0.032],
  ];
  return items.map((item) => {
    const key = `${Number(item.lat).toFixed(3)},${Number(item.lon).toFixed(3)}`;
    const idx = seen.get(key) || 0;
    seen.set(key, idx + 1);
    const [dLon, dLat] = offsets[idx % offsets.length];
    return {
      ...item,
      _plotLon: Number(item.lon) + dLon,
      _plotLat: Number(item.lat) + dLat,
    };
  });
}

/* ==========================================================================
   Web Audio API Synthetic Pedagogy Engine (10 Distinct Baja Profiles)
   ========================================================================== */

let audioSession = null;
let hashStopBound = false;

export function stopBajaAudio() {
  if (!audioSession) return;
  try {
    if (audioSession.timerId) clearInterval(audioSession.timerId);
    if (audioSession.rafId) cancelAnimationFrame(audioSession.rafId);
    if (audioSession.droneNodes) {
      audioSession.droneNodes.forEach((n) => {
        try {
          n.stop();
        } catch {
          /* ignore */
        }
      });
    }
    if (audioSession.masterGain && audioSession.ctx) {
      const now = audioSession.ctx.currentTime;
      audioSession.masterGain.gain.cancelScheduledValues(now);
      audioSession.masterGain.gain.setTargetAtTime(0.0001, now, 0.02);
    }
    const ctxToClose = audioSession.ctx;
    setTimeout(() => {
      try {
        if (ctxToClose && ctxToClose.state !== 'closed') ctxToClose.close();
      } catch {
        /* ignore */
      }
    }, 90);
    if (typeof audioSession.onStop === 'function') {
      audioSession.onStop();
    }
  } finally {
    audioSession = null;
  }
}

function ensureGlobalAudioCleanup() {
  if (hashStopBound) return;
  hashStopBound = true;
  window.addEventListener('hashchange', () => {
    if (!window.location.hash.startsWith('#living/music')) {
      stopBajaAudio();
    }
  });
}

function createNoiseBuffer(audioCtx) {
  const len = Math.floor(audioCtx.sampleRate * 1.0);
  const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function startBajaSynth(instrument, { volume = 0.7, onFrame = null, onStop = null } = {}) {
  stopBajaAudio();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) {
    showToast(t('Web Audio API is unavailable in this browser.', 'यस ब्राउजरमा Web Audio API उपलब्ध छैन।'));
    return false;
  }

  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(Math.max(0.05, Math.min(1, volume)), audioCtx.currentTime);

  const compressor = audioCtx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-16, audioCtx.currentTime);
  compressor.knee.setValueAtTime(18, audioCtx.currentTime);
  compressor.ratio.setValueAtTime(4, audioCtx.currentTime);

  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 64;
  analyser.smoothingTimeConstant = 0.72;

  masterGain.connect(compressor);
  compressor.connect(analyser);
  analyser.connect(audioCtx.destination);

  const noiseBuf = createNoiseBuffer(audioCtx);
  const droneNodes = [];

  function playDrum(time, { f0 = 120, f1 = 75, dur = 0.24, gain = 0.55, type = 'sine', harmonicRatio = 0, harmonicGain = 0, clickGain = 0 }) {
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f0, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, f1), time + dur * 0.65);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);

    if (harmonicRatio > 0 && harmonicGain > 0) {
      const hOsc = audioCtx.createOscillator();
      const hEnv = audioCtx.createGain();
      hOsc.type = 'triangle';
      hOsc.frequency.setValueAtTime(f0 * harmonicRatio, time);
      hOsc.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * harmonicRatio), time + dur * 0.55);
      hEnv.gain.setValueAtTime(0.0001, time);
      hEnv.gain.linearRampToValueAtTime(harmonicGain, time + 0.004);
      hEnv.gain.exponentialRampToValueAtTime(0.0008, time + dur * 0.75);
      hOsc.connect(hEnv);
      hEnv.connect(masterGain);
      hOsc.start(time);
      hOsc.stop(time + dur * 0.8 + 0.02);
    }

    if (clickGain > 0) {
      playNoiseHit(time, { freq: 1850, q: 1.6, dur: 0.032, gain: clickGain, filterType: 'bandpass' });
    }
  }

  function playNoiseHit(time, { freq = 3600, q = 2.0, dur = 0.14, gain = 0.22, filterType = 'bandpass' }) {
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuf;
    const flt = audioCtx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(freq, time);
    flt.Q.setValueAtTime(q, time);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    src.connect(flt);
    flt.connect(env);
    env.connect(masterGain);
    src.start(time);
    src.stop(time + dur + 0.02);
  }

  function playCymbal(time, { dur = 0.28, gain = 0.16, base = 3350 }) {
    playNoiseHit(time, { freq: base, q: 1.1, dur, gain: gain * 0.9, filterType: 'highpass' });
    [1, 1.37, 1.81].forEach((ratio) => {
      const osc = audioCtx.createOscillator();
      const env = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(base * 0.42 * ratio, time);
      env.gain.setValueAtTime(0.0001, time);
      env.gain.linearRampToValueAtTime(gain * 0.18, time + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0006, time + dur * 0.85);
      osc.connect(env);
      env.connect(masterGain);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    });
  }

  function playPluck(time, { freq = 261.6, dur = 0.34, gain = 0.28, bright = 1800 }) {
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const flt = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();

    osc.type = 'triangle';
    osc2.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.003, time);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(bright, time);
    flt.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.4), time + dur);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(flt);
    osc2.connect(flt);
    flt.connect(env);
    env.connect(masterGain);
    osc.start(time);
    osc2.start(time);
    osc.stop(time + dur + 0.03);
    osc2.stop(time + dur + 0.03);
  }

  function playReed(time, { freq = 523.25, dur = 0.26, gain = 0.2, formant = 1450 }) {
    const osc = audioCtx.createOscillator();
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    const bp = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 0.96, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.04);

    lfo.frequency.setValueAtTime(6.2, time);
    lfoGain.gain.setValueAtTime(freq * 0.014, time);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(formant, time);
    bp.Q.setValueAtTime(2.6, time);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.025);
    env.gain.setValueAtTime(gain * 0.85, time + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(bp);
    bp.connect(env);
    env.connect(masterGain);
    osc.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.03);
    lfo.stop(time + dur + 0.03);
  }

  function playBowed(time, { freq = 330, nextFreq = null, dur = 0.52, gain = 0.24 }) {
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    const bp1 = audioCtx.createBiquadFilter();
    const bp2 = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 2.002, time);
    if (nextFreq) {
      osc1.frequency.setValueAtTime(freq, time + dur * 0.65);
      osc1.frequency.exponentialRampToValueAtTime(nextFreq, time + dur * 0.95);
      osc2.frequency.setValueAtTime(freq * 2.002, time + dur * 0.65);
      osc2.frequency.exponentialRampToValueAtTime(nextFreq * 2.002, time + dur * 0.95);
    }

    lfo.frequency.setValueAtTime(5.4, time);
    lfoGain.gain.setValueAtTime(freq * 0.012, time);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(860, time);
    bp1.Q.setValueAtTime(1.8, time);
    bp2.type = 'peaking';
    bp2.frequency.setValueAtTime(2150, time);
    bp2.gain.setValueAtTime(5, time);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.08);
    env.gain.setValueAtTime(gain * 0.82, time + dur * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc1.connect(bp1);
    osc2.connect(bp1);
    bp1.connect(bp2);
    bp2.connect(env);
    env.connect(masterGain);

    osc1.start(time);
    osc2.start(time);
    lfo.start(time);
    osc1.stop(time + dur + 0.04);
    osc2.stop(time + dur + 0.04);
    lfo.stop(time + dur + 0.04);
  }

  function playFlute(time, { freq = 587.3, nextFreq = null, dur = 0.65, gain = 0.24 }) {
    const osc = audioCtx.createOscillator();
    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    const env = audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.07);
    if (nextFreq) {
      osc.frequency.setValueAtTime(freq, time + dur * 0.7);
      osc.frequency.exponentialRampToValueAtTime(nextFreq, time + dur * 0.96);
    }

    lfo.frequency.setValueAtTime(4.8, time);
    lfoGain.gain.setValueAtTime(freq * 0.009, time);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.09);
    env.gain.setValueAtTime(gain * 0.85, time + dur * 0.75);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.04);
    lfo.stop(time + dur + 0.04);

    playNoiseHit(time, { freq: freq * 2.2, q: 4.5, dur: dur * 0.85, gain: gain * 0.14, filterType: 'bandpass' });
  }

  function playTalkingDrum(time, { fStart = 155, fPeak = 275, fEnd = 170, dur = 0.26, gain = 0.48 }) {
    const osc = audioCtx.createOscillator();
    const env = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(fStart, time);
    osc.frequency.exponentialRampToValueAtTime(fPeak, time + dur * 0.42);
    osc.frequency.exponentialRampToValueAtTime(fEnd, time + dur * 0.92);

    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(gain, time + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.03);
    playNoiseHit(time, { freq: 1450, q: 1.8, dur: 0.03, gain: gain * 0.25, filterType: 'bandpass' });
  }

  // Sympathetic drone for Sarangi
  const profile = instrument.synthProfile || 'madal';
  if (profile === 'sarangi') {
    [146.83, 220.0].forEach((df, i) => {
      const dOsc = audioCtx.createOscillator();
      const dFlt = audioCtx.createBiquadFilter();
      const dGain = audioCtx.createGain();
      dOsc.type = 'sawtooth';
      dOsc.frequency.setValueAtTime(df, audioCtx.currentTime);
      dFlt.type = 'lowpass';
      dFlt.frequency.setValueAtTime(520, audioCtx.currentTime);
      dGain.gain.setValueAtTime(i === 0 ? 0.045 : 0.03, audioCtx.currentTime);
      dOsc.connect(dFlt);
      dFlt.connect(dGain);
      dGain.connect(masterGain);
      dOsc.start();
      droneNodes.push(dOsc);
    });
  }

  const profileStepMs = {
    dhime: 258,
    panchai: 240,
    sarangi: 560,
    madal: 145,
    damphu: 225,
    tungna: 268,
    dhol: 272,
    dhyangro: 182, // ~5.5 Hz steady shamanic pulse (within verified 4–7 Hz range)
    bansuri: 680,
    hudka: 238,
  };

  const stepMs = profileStepMs[profile] || 240;
  let step = 0;

  function triggerStep() {
    if (!audioSession || audioSession.ctx !== audioCtx) return;
    const now = audioCtx.currentTime + 0.03;

    if (profile === 'dhime') {
      // 8-step Newar Dhime Chok cadence: Haima palm bass, Pau cane snap, Bhusya cymbals
      const s = step % 8;
      if (s === 0 || s === 3 || s === 6) {
        playDrum(now, { f0: 112, f1: 72, dur: 0.32, gain: 0.62, type: 'sine', harmonicRatio: 1.5, harmonicGain: 0.14 });
      }
      if (s === 2 || s === 4 || s === 7) {
        playDrum(now, { f0: 290, f1: 185, dur: 0.14, gain: 0.34, type: 'triangle', clickGain: 0.32 });
      }
      if (s === 1 || s === 5) {
        playCymbal(now, { dur: 0.26, gain: 0.2, base: 3400 });
      }
    } else if (profile === 'panchai') {
      // Sahanai auspicious pentatonic melody + Damaha + Tyamko + Jhyali
      const s = step % 12;
      const melody = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 880.0, 783.99, 659.25];
      playReed(now, { freq: melody[s], dur: 0.22, gain: 0.17, formant: 1520 });
      if (s % 3 === 0) {
        playDrum(now, { f0: 118, f1: 82, dur: 0.26, gain: 0.5, type: 'sine', clickGain: 0.15 });
      }
      if (s % 3 === 1 || s === 11) {
        playDrum(now, { f0: 380, f1: 270, dur: 0.11, gain: 0.28, type: 'triangle', clickGain: 0.22 });
      }
      if (s % 6 === 3) {
        playCymbal(now, { dur: 0.22, gain: 0.15, base: 4100 });
      }
    } else if (profile === 'sarangi') {
      // Expressive Nepali Pahadi pentatonic bowed phrase (D major pentatonic)
      const notes = [293.66, 329.63, 369.99, 440.0, 493.88, 440.0, 369.99, 329.63];
      const s = step % notes.length;
      const next = notes[(s + 1) % notes.length];
      playBowed(now, { freq: notes[s], nextFreq: s % 2 === 1 ? next : null, dur: 0.54, gain: 0.23 });
    } else if (profile === 'madal') {
      // Signature 6/8 Jhyaure taal: Dhing - Tang - Tak - Khang - Dhing - Tang
      const s = step % 6;
      if (s === 0 || s === 3) {
        // Bhale bass with Khari harmonic ring
        playDrum(now, { f0: 162, f1: 118, dur: 0.2, gain: 0.58, type: 'sine', harmonicRatio: 2.38, harmonicGain: 0.22 });
      } else if (s === 1 || s === 4) {
        // Pothi crisp treble Khari ring
        playDrum(now, { f0: 310, f1: 255, dur: 0.13, gain: 0.38, type: 'triangle', harmonicRatio: 1.98, harmonicGain: 0.16, clickGain: 0.14 });
      } else if (s === 2) {
        // Damped Tak slap
        playNoiseHit(now, { freq: 1550, q: 2.2, dur: 0.055, gain: 0.34, filterType: 'bandpass' });
      } else {
        // Soft ghost bounce
        playDrum(now, { f0: 280, f1: 230, dur: 0.09, gain: 0.24, type: 'triangle' });
      }
    } else if (profile === 'damphu') {
      // Upbeat Tamang Selo syncopated 32-peg frame drum bounce
      const s = step % 8;
      if (s === 0 || s === 4) {
        playDrum(now, { f0: 245, f1: 185, dur: 0.16, gain: 0.46, type: 'triangle', clickGain: 0.3 });
      } else if (s === 2 || s === 3 || s === 6 || s === 7) {
        playDrum(now, { f0: 340, f1: 265, dur: 0.1, gain: 0.34, type: 'triangle', clickGain: 0.36 });
      } else {
        playNoiseHit(now, { freq: 2100, q: 2.0, dur: 0.045, gain: 0.24, filterType: 'bandpass' });
      }
    } else if (profile === 'tungna') {
      // 4-string Himalayan pentatonic Syabru plucked pattern
      const s = step % 8;
      const motif = [261.63, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 261.63];
      playPluck(now, { freq: motif[s], dur: 0.32, gain: 0.28, bright: 1950 });
      if (s % 2 === 0) {
        playPluck(now, { freq: 130.81, dur: 0.36, gain: 0.2, bright: 780 });
      }
    } else if (profile === 'dhol') {
      // Kirat Sakela Sili / Chyabrung circle cadence: deep slung boom + stick + Jhyamta
      const s = step % 8;
      if (s === 0 || s === 4 || s === 5) {
        playDrum(now, { f0: 94, f1: 60, dur: 0.34, gain: 0.65, type: 'sine', harmonicRatio: 1.6, harmonicGain: 0.12 });
      }
      if (s === 2 || s === 6) {
        playDrum(now, { f0: 315, f1: 210, dur: 0.12, gain: 0.32, type: 'triangle', clickGain: 0.3 });
      }
      if (s === 0 || s === 2 || s === 4 || s === 6) {
        playCymbal(now, { dur: 0.25, gain: 0.19, base: 3100 });
      }
    } else if (profile === 'dhyangro') {
      // Hypnotic 5.5 Hz steady dual-membrane shamanic pulse (within verified 4–7 Hz range)
      const accent = step % 4 === 0 ? 1.0 : 0.72;
      playDrum(now, {
        f0: 136,
        f1: 112,
        dur: 0.19,
        gain: 0.46 * accent,
        type: 'sine',
        harmonicRatio: 2.04,
        harmonicGain: 0.22 * accent,
        clickGain: 0.14 * accent,
      });
      if (step % 2 === 1) {
        playNoiseHit(now, { freq: 920, q: 3.2, dur: 0.06, gain: 0.1, filterType: 'bandpass' });
      }
    } else if (profile === 'bansuri') {
      // Serene Nigalo bamboo Pahadi pentatonic air with gentle meend glides
      const notes = [587.33, 659.25, 739.99, 880.0, 987.77, 880.0, 739.99, 659.25];
      const s = step % notes.length;
      const next = notes[(s + 1) % notes.length];
      playFlute(now, { freq: notes[s], nextFreq: s % 3 === 0 ? next : null, dur: 0.66, gain: 0.22 });
    } else if (profile === 'hudka') {
      // Far-West Hudkeli / Deuda variable-tension talking hourglass drum (7-step cycle)
      const s = step % 7;
      if (s === 0) {
        playTalkingDrum(now, { fStart: 145, fPeak: 275, fEnd: 175, dur: 0.26, gain: 0.5 });
      } else if (s === 2 || s === 5) {
        playTalkingDrum(now, { fStart: 225, fPeak: 160, fEnd: 250, dur: 0.22, gain: 0.42 });
      } else if (s === 3) {
        playTalkingDrum(now, { fStart: 170, fPeak: 295, fEnd: 210, dur: 0.24, gain: 0.46 });
      } else {
        playDrum(now, { f0: 215, f1: 165, dur: 0.11, gain: 0.26, type: 'triangle', clickGain: 0.2 });
      }
    }

    step++;
  }

  const freqData = new Uint8Array(analyser.frequencyBinCount);
  let rafId = null;

  function tickSpectrum() {
    if (!audioSession || audioSession.ctx !== audioCtx) return;
    analyser.getByteFrequencyData(freqData);
    if (typeof onFrame === 'function') {
      const keepAlive = onFrame(freqData);
      if (keepAlive === false) {
        stopBajaAudio();
        return;
      }
    }
    rafId = requestAnimationFrame(tickSpectrum);
    if (audioSession) audioSession.rafId = rafId;
  }

  audioSession = {
    instrumentId: instrument.id,
    ctx: audioCtx,
    masterGain,
    analyser,
    droneNodes,
    timerId: null,
    rafId: null,
    onStop,
  };

  triggerStep();
  audioSession.timerId = setInterval(triggerStep, stepMs);
  rafId = requestAnimationFrame(tickSpectrum);
  audioSession.rafId = rafId;

  return true;
}

/* ==========================================================================
   Audience Lens Contextual Guidance
   ========================================================================== */

function getLensNote(lens, subTab) {
  const map = {
    researcher: {
      festivals: t(
        'Researcher Lens: Inspect Nepal Sambat Amanta lunar intercalation (Anala / Nhala), verified 2018–2028 Kachhala Thwa 1 cutoffs, and multi-calendar synchronization across all 7 provinces.',
        'अनुसन्धानकर्ता दृष्टिकोण: नेपाल संवत् अमान्त चन्द्र गणना (अनाला / न्हाला), २०१८–२०२८ प्रमाणित कछला थ्व १ मिति र ७ वटै प्रदेशको बहु-पात्रो समन्वय अवलोकन गर्नुहोस्।'
      ),
      crafts: t(
        'Researcher Lens: Trace hereditary guild lineages (Shakya, Prajapati, Silpakar, Chitrakar, Bishwakarma, Kulung Rai, Maithil & Tharu artisans) alongside ethnobotanical species dependencies.',
        'अनुसन्धानकर्ता दृष्टिकोण: परम्परागत शिल्पी समुदाय र वनस्पति–पारिस्थितिकीय सम्बन्धको अध्ययन गर्नुहोस्।'
      ),
      music: t(
        'Researcher Lens: Cross-reference Hornbostel-Sachs organology codes and acoustic traits with archival recordings at Music Museum of Nepal, KU Dept. of Music, Digital Himalaya & EMKP.',
        'अनुसन्धानकर्ता दृष्टिकोण: वाद्ययन्त्र वर्गीकरण (Hornbostel-Sachs) र ध्वनिक विशेषतालाई नेपाली लोक बाजा सङ्ग्रहालय, के.यु. संगीत विभाग र डिजिटल हिमालयसँग तुलना गर्नुहोस्।'
      ),
    },
    architect: {
      festivals: t(
        'Architect / Conservator Lens: Festival routes (Rato Machhindranath, Indra Jatra, Biska) define the living urban geometry of courtyards, squares, and nail-free timber chariot engineering.',
        'वास्तुकार दृष्टिकोण: रातो मत्स्येन्द्रनाथ, इन्द्रजात्रा र बिस्काः रथयात्राले ऐतिहासिक चोक, बहाल र काष्ठ प्रविधिको जीवन्त प्रयोग देखाउँछ।'
      ),
      crafts: t(
        'Architect / Conservator Lens: Patan lost-wax casting, Bhaktapur pottery & Sal-wood Ankhi Jhyal joinery sustain in-situ monument restoration across Nepal.',
        'वास्तुकार दृष्टिकोण: पाटनको धातुकला, भक्तपुरको माटो र काष्ठकला स्मारक पुनर्निर्माणका आधारस्तम्भ हुन्।'
      ),
      music: t(
        'Architect / Conservator Lens: Dapha phalchas, temple courtyards, and monastic yards were acoustically shaped for Dhime, Sahanai, and Chham reverberation.',
        'वास्तुकार दृष्टिकोण: दाफा फल्चा, मन्दिर चोक र गुम्बा प्राङ्गण परम्परागत बाजाको ध्वनि अनुसार निर्मित छन्।'
      ),
    },
    community: {
      festivals: t(
        'Community / Guthi Lens: Highlights custodial stewardship—Panju, Boshi, Barahi, Manandhar, Nakin, Badghar, Nakchhong, Phedangma & Tamba lineages. Use the GitHub record button to contribute local festivals.',
        'समुदाय / गुठी दृष्टिकोण: पञ्जु, बोसी, बाराही, मानन्धर, नकिं, बडघर, नाक्छोङ र ताम्बा परम्पराको संरक्षण र स्थानीय जात्रा दर्ता गर्नुहोस्।'
      ),
      crafts: t(
        'Community / Guthi Lens: Celebrate living guild custodianship across all 7 provinces and submit community craft documentation openly via GitHub Issues.',
        'समुदाय / गुठी दृष्टिकोण: ७ वटै प्रदेशका जीवन्त शिल्पी परम्परा र समुदायमा आधारित अभिलेखनमा योगदान गर्नुहोस्।'
      ),
      music: t(
        'Community / Guthi Lens: Explore regional Baja strongholds and connect youth learners with custodial ensembles and open national music archives.',
        'समुदाय / गुठी दृष्टिकोण: स्थानीय बाजा खलः, गन्धर्व, दमाई, किराँत, तामाङ र सुदूरपश्चिमका मौखिक परम्परा अन्वेषण गर्नुहोस्।'
      ),
    },
    student: {
      festivals: t(
        'Student / Educator Lens: Try the interactive AD ↔ BS ↔ Nepal Sambat Date Converter below and explore how Lunisolar NS, Solar BS, and Tibetan Lunar calendars interweave across the 12-month matrix.',
        'विद्यार्थी दृष्टिकोण: तलको प्रत्यक्ष AD ↔ वि.सं. ↔ ने.सं. मिति रूपान्तरक र १२-महिने नेपाल संवत् जात्रा तालिका अभ्यास गर्नुहोस्।'
      ),
      crafts: t(
        'Student / Educator Lens: Discover how mountain plants like Lokta (Daphne bholua), Allo nettle, and Terai Munj grass become world-renowned handmade paper, textiles, and baskets.',
        'विद्यार्थी दृष्टिकोण: लोक्ता, अल्लो र मुञ्ज घाँसबाट कसरी परम्परागत कागज, कपडा र ढकिया बन्छन् भन्ने सिक्नुहोस्।'
      ),
      music: t(
        'Student / Educator Lens: Click any of the 10 Baja cards to hear a synthetic rhythm or melody demo (including 6/8 Madal Jhyaure and 5.5 Hz Dhyangro pulse) alongside real archive links.',
        'विद्यार्थी दृष्टिकोण: १० वटा बाजाका कृत्रिम ताल र धुन सुन्नुहोस् र वास्तविक अभिलेखीय लिंकहरूमा जानुहोस्।'
      ),
    },
    policymaker: {
      festivals: t(
        'Policymaker / Palika Lens: Aligns with the Nov 13, 2023 Federal Cabinet Nepal Sambat mandate—supporting municipal cultural calendars and equitable heritage grants across all 7 provinces.',
        'नीति निर्माता दृष्टिकोण: २०८० कार्तिक २७ (Nov 13, 2023) को मन्त्रिपरिषद् निर्णय अनुसार नेपाल संवत् र प्रादेशिक सांस्कृतिक पात्रो प्रवर्द्धनमा सहयोगी।'
      ),
      crafts: t(
        'Policymaker / Palika Lens: Links GI protection, craft-guild vocational training, and sustainable NTFP forest licensing (Lokta, Allo, Sal, Munj wetlands) with Nepal Open Observatory.',
        'नीति निर्माता दृष्टिकोण: शिल्प सीप संरक्षण, भौगोलिक सङ्केत (GI) र दिगो वन पैदावार नीतिलाई एकीकृत रूपमा हेर्नुहोस्।'
      ),
      music: t(
        'Policymaker / Palika Lens: Supports local Palika documentation of endangered oral traditions and partnerships with Music Museum of Nepal and university archives.',
        'नीति निर्माता दृष्टिकोण: लोपोन्मुख मौखिक परम्परा र लोक बाजा अभिलेखनका लागि पालिका र राष्ट्रिय सङ्ग्रहालयबीच सहकार्यलाई सघाउँछ।'
      ),
    },
  };
  return map[lens]?.[subTab] || null;
}

/* ==========================================================================
   Main Hub Renderer
   ========================================================================== */

export async function renderLivingHub(container, ctx) {
  ensureGlobalAudioCleanup();
  stopBajaAudio();

  const subTab = ['festivals', 'crafts', 'music'].includes(ctx?.subTab) ? ctx.subTab : 'festivals';

  const [festData, craftData, bajaData] = await Promise.all([
    loadJson('./data/living/festivals_ns.json'),
    loadJson('./data/living/crafts_shilpa.json'),
    loadJson('./data/living/instruments_baja.json'),
  ]);

  const festivals = festData.festivals || [];
  const crafts = craftData.crafts || [];
  const instruments = bajaData.instruments || [];
  const nsMeta = festData.nepalSambat || {};
  const lensNote = getLensNote(ctx?.state?.lens || state.lens, subTab);

  const subTabs = [
    { id: 'festivals', icon: '🗓', en: 'Living Festivals & Nepal Sambat', ne: 'जीवन्त जात्रा र नेपाल संवत्' },
    { id: 'crafts', icon: '🏺', en: '12 Living Crafts (Shilpa)', ne: '१२ जीवन्त शिल्प' },
    { id: 'music', icon: '🥁', en: 'Baja Sound Lab & Oral Traditions', ne: 'बाजा ध्वनि प्रयोगशाला' },
  ];

  container.innerHTML = `
    <section class="hero-banner">
      <div class="hero-eyebrow">${escapeHtml(t('Pillar IV · Living Cultural Systems Across All 7 Provinces', 'स्तम्भ ४ · ७ वटै प्रदेशका जीवन्त सांस्कृतिक प्रणाली'))}</div>
      <h1>${escapeHtml(t('Living Festivals, Crafts (Shilpa) & Baja Sound Lab', 'जीवन्त जात्रा, परम्परागत शिल्प र बाजा ध्वनि प्रयोगशाला'))}</h1>
      <p>${escapeHtml(
        t(
          'From the 879 CE Nepal Sambat lunisolar calendar and 18 major festivals spanning Koshi to Sudurpashchim, to 12 custodial craft lineages linked to Himalayan biodiversity and an interactive Web Audio pedagogy lab for 10 traditional Baja families.',
          'ई.सं. ८७९ को नेपाल संवत् र कोशीदेखि सुदूरपश्चिमसम्मका १८ प्रमुख जात्राहरू, हिमाली जैविक विविधतासँग जोडिएका १२ जीवन्त शिल्प र १० परम्परागत बाजाहरूको अन्तरक्रियात्मक ध्वनि प्रयोगशाला।'
        )
      )}</p>
      <div class="hero-actions">
        <a class="btn btn-gold" href="${escapeHtml(
          generateGitHubIssueUrl('festival-craft-record.yml', '[Living Heritage] ')
        )}" target="_blank" rel="noopener">
          + ${escapeHtml(t('Document a Local Craft or Festival', 'स्थानीय शिल्प वा जात्रा दर्ता गर्नुहोस्'))}
        </a>
        <a class="btn" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.3)" href="${escapeHtml(ECOSYSTEM_LINKS.openObservatory)}" target="_blank" rel="noopener">
          🌿 ${escapeHtml(t('Nepal Open Observatory (Eco-Materials)', 'नेपाल खुला वेधशाला (जैविक सामग्री)'))}
        </a>
      </div>
    </section>

    <div class="kpi-grid" aria-label="Living Heritage key metrics">
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t('Nepal Sambat Epoch', 'नेपाल संवत् प्रारम्भ'))}</div>
        <div class="kpi-value">${escapeHtml(t('879 CE', 'ई.सं. ८७९'))}</div>
        <div class="kpi-note">${escapeHtml(t('Oct 20 Julian · Cabinet Mandate Nov 13, 2023', 'अक्टोबर २० (जुलियन) · मन्त्रिपरिषद् निर्णय २०८०/०७/२७'))}</div>
      </div>
      <div class="kpi-card gold">
        <div class="kpi-label">${escapeHtml(t('Living Festivals', 'जीवन्त जात्रा / पर्व'))}</div>
        <div class="kpi-value">${escapeHtml(formatNumber(festivals.length))}</div>
        <div class="kpi-note">${escapeHtml(t('Lunisolar NS · Solar BS · Tibetan Lunar', 'नेपाल संवत् · वि.सं. · तिब्बती चन्द्र'))}</div>
      </div>
      <div class="kpi-card malachite">
        <div class="kpi-label">${escapeHtml(t('Geographic Reach', 'भौगोलिक विस्तार'))}</div>
        <div class="kpi-value">${escapeHtml(t('All 7 Provinces', 'सबै ७ प्रदेश'))}</div>
        <div class="kpi-note">${escapeHtml(t('Koshi to Sudurpashchim', 'कोशीदेखि सुदूरपश्चिमसम्म'))}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">${escapeHtml(t('Living Crafts (Shilpa)', 'जीवन्त शिल्प'))}</div>
        <div class="kpi-value">${escapeHtml(formatNumber(crafts.length))}</div>
        <div class="kpi-note">${escapeHtml(t('Custodial guilds & botanical links', 'संरक्षक शिल्पी र जैविक सम्बन्ध'))}</div>
      </div>
      <div class="kpi-card lapis">
        <div class="kpi-label">${escapeHtml(t('Baja Families', 'परम्परागत बाजा'))}</div>
        <div class="kpi-value">${escapeHtml(formatNumber(instruments.length))}</div>
        <div class="kpi-note">${escapeHtml(t('Interactive Web Audio Sound Lab', 'अन्तरक्रियात्मक ध्वनि प्रयोगशाला'))}</div>
      </div>
      <div class="kpi-card vermilion">
        <div class="kpi-label">${escapeHtml(t('Music Museum Archive', 'लोक बाजा सङ्ग्रहालय'))}</div>
        <div class="kpi-value">${escapeHtml(t('~1,350 Styles', '~१,३५० शैली'))}</div>
        <div class="kpi-note">${escapeHtml(t('Documented by Music Museum of Nepal', 'नेपाली लोक बाजा सङ्ग्रहालय'))}</div>
      </div>
    </div>

    ${lensNote ? `<div class="callout heritage">${escapeHtml(lensNote)}</div>` : ''}

    <div class="subnav" role="tablist" aria-label="Living Heritage sections">
      ${subTabs
        .map(
          (tab) => `
          <button type="button" role="tab" aria-selected="${subTab === tab.id}" class="subnav-btn${subTab === tab.id ? ' active' : ''}" data-subtab="${tab.id}">
            <span aria-hidden="true">${tab.icon}</span> ${escapeHtml(t(tab.en, tab.ne))}
          </button>
        `
        )
        .join('')}
    </div>

    <div id="living-subtab-root"></div>
  `;

  container.querySelectorAll('.subnav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopBajaAudio();
      ctx.navigate('living', btn.dataset.subtab);
    });
  });

  const rootEl = container.querySelector('#living-subtab-root');
  if (subTab === 'festivals') {
    await renderFestivalsTab(rootEl, { festData, festivals, nsMeta, ctx });
  } else if (subTab === 'crafts') {
    await renderCraftsTab(rootEl, { craftData, crafts });
  } else {
    await renderMusicTab(rootEl, { bajaData, instruments });
  }
}

/* ==========================================================================
   Sub-tab 1: Living Festivals, Nepal Sambat Matrix & Dual-Era Date Converter
   ========================================================================== */

async function renderFestivalsTab(root, { festData, festivals, nsMeta, ctx }) {
  const nsToday = ctx?.nsToday || adToNs(new Date());
  const bsToday = ctx?.bsToday || adToBs(new Date());
  const defaultAdIso = todayInNepal();
  const activeNsMonthIdx = nsToday.monthIdx - 1;
  const upcoming = upcomingFestivals(festivals, festData.officialHolidayNotices, todayInNepal());

  let selectedProv = 'all';
  let selectedCal = 'all';
  let searchQuery = '';
  let selectedFest = festivals[0] || null;
  let mapApi = null;

  root.innerHTML = `
    <!-- Nepal Sambat Heritage & Cabinet Mandate Banner -->
    <div class="card mb-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Nepal Sambat (नेपाल संवत्) — Indigenous Lunisolar Era of Nepal', 'नेपाल संवत् — नेपालको मौलिक चन्द्र–सौर्य संवत्'))}</h2>
          <p class="card-subtitle">${escapeHtml(
            t(
              'Epoch: October 20, 879 CE (Julian) · Attributed to National Hero Shankhadhar Sakhwa (Nov 18, 1999) · National Era (Oct 2008) · Federal Cabinet decision (Nov 13, 2023, the eve of NS 1144)',
              'प्रारम्भ: ई.सं. ८७९ अक्टोबर २० (जुलियन) · राष्ट्रिय विभूति शङ्खधर साख्वा (२०५६ मंसिर २) · राष्ट्रिय संवत् (२०६५) · मन्त्रिपरिषद् निर्णय (२०८० कार्तिक २७, ने.सं. ११४४ को पूर्वसन्ध्या)'
            )
          )}</p>
        </div>
        <span class="badge badge-terracotta">${escapeHtml(t(`Today: NS ${nsToday.year} ${nsToday.dayLabelEn}`, `आज: ने.सं. ${toDevanagariDigits(nsToday.year)} ${nsToday.dayLabelNe}`))}</span>
      </div>
      <div class="grid-3">
        <div style="background:var(--bg-subtle);padding:0.75rem 0.9rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
          <div class="text-xs text-muted" style="font-weight:700;text-transform:uppercase">${escapeHtml(t('Amanta Lunar Structure', 'अमान्त चन्द्र संरचना'))}</div>
          <p class="text-sm mt-1" style="margin-bottom:0">${escapeHtml(nsMeta.calendarStructure?.lunarMonthSystem || 'Amanta (month ends on new moon)')}. ${escapeHtml(
            t('Each month divides into waxing Thwa (थ्व / Shukla) and waning Ga (गा / Krishna) fortnights.', 'प्रत्येक महिना शुक्ल पक्ष (थ्व) र कृष्ण पक्ष (गा) मा विभाजित हुन्छ।')
          )}</p>
        </div>
        <div style="background:var(--bg-subtle);padding:0.75rem 0.9rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
          <div class="text-xs text-muted" style="font-weight:700;text-transform:uppercase">${escapeHtml(t('Intercalation (Anala & Nhala)', 'अधिकमास (अनाला) र क्षयमास (न्हाला)'))}</div>
          <p class="text-sm mt-1" style="margin-bottom:0">${escapeHtml(
            t(
              'An intercalary leap month Anala (अनाला) is inserted every ~32.5 months to align with the solar year; rare omitted months are termed Nhala (न्हाला).',
              'सौर्य वर्षसँग मिलाउन करिब ३२.५ महिनामा अधिकमास अनाला थपिन्छ; दुर्लभ क्षयमासलाई न्हाला भनिन्छ।'
            )
          )}</p>
        </div>
        <div style="background:var(--bg-subtle);padding:0.75rem 0.9rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
          <div class="text-xs text-muted" style="font-weight:700;text-transform:uppercase">${escapeHtml(t('Official Federal Inclusion', 'सरकारी कागजातमा आधिकारिक प्रयोग'))}</div>
          <p class="text-sm mt-1" style="margin-bottom:0">${escapeHtml(
            t(
              'On Nov 13, 2023, the eve of NS 1144, the Federal Cabinet decided that government documents should carry Nepal Sambat alongside Bikram Sambat.',
              '२०८० कार्तिक २७ मा, ने.सं. ११४४ सुरु हुनुको अघिल्लो दिन, मन्त्रिपरिषद्ले सरकारी कागजातमा वि.सं. सँगै नेपाल संवत् उल्लेख गर्ने निर्णय गर्‍यो।'
            )
          )}</p>
        </div>
      </div>
    </div>

    <!-- Coming festivals -->
    <div class="card mb-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Coming Festivals', 'आउँदा जात्रा तथा पर्व'))}</h2>
          <p class="card-subtitle">${escapeHtml(
            t(
              'Dates in green are from the Government of Nepal holiday notice. The others are calculated, and the printed panchang can differ by a day, so check locally before you travel.',
              'हरियो चिन्ह भएका मिति नेपाल सरकारको बिदा सूचनाबाट लिइएका हुन्। अरू मिति गणना गरिएका हुन्; पञ्चाङ्गसँग एक दिन फरक पर्न सक्छ, त्यसैले स्थानीय रूपमा पुष्टि गर्नुहोस्।'
            )
          )}</p>
        </div>
        <button type="button" class="btn btn-sm btn-malachite" id="liv-ics">📅 ${escapeHtml(t('Add the year to my calendar', 'वर्षभरिको पात्रो थप्नुहोस्'))}</button>
      </div>
      <ol class="fest-upcoming" id="liv-upcoming"></ol>
      <button type="button" class="btn btn-sm mt-1" id="liv-upcoming-more"></button>
    </div>

    <!-- Live AD <-> BS <-> Nepal Sambat Date Converter -->
    <div class="card mb-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Live AD ↔ Bikram Sambat ↔ Nepal Sambat Date Converter', 'प्रत्यक्ष ई.सं. (AD) ↔ विक्रम संवत् ↔ नेपाल संवत् मिति रूपान्तरक'))}</h2>
          <p class="card-subtitle">${escapeHtml(
            t(
              'Bikram Sambat uses published month lengths. The Nepal Sambat month and lunar day are calculated from the sun and moon at sunrise in Kathmandu, and can differ from the printed panchang by a day.',
              'विक्रम संवत् प्रकाशित महिना तालिकामा आधारित छ। नेपाल संवत्को महिना र तिथि काठमाडौंको सूर्योदयमा सूर्य–चन्द्रको स्थितिबाट गणना गरिएको हो; छापिएको पञ्चाङ्गसँग एक दिन फरक पर्न सक्छ।'
            )
          )}</p>
        </div>
        <div class="chip-row" id="liv-date-presets">
          <button type="button" class="chip" data-preset="${escapeHtml(defaultAdIso)}">${escapeHtml(t('Today (NPT)', 'आज (NPT)'))}</button>
          <button type="button" class="chip" data-preset="2023-11-13">${escapeHtml(t('Cabinet Mandate (2023-11-13)', 'मन्त्रिपरिषद् निर्णय'))}</button>
          <button type="button" class="chip" data-preset="2026-01-14">${escapeHtml(t('Maghi 2082', 'माघी २०८२'))}</button>
          <button type="button" class="chip" data-preset="2026-04-14">${escapeHtml(t('Biska / BS 2083', 'बिस्काः / २०८३'))}</button>
          <button type="button" class="chip" data-preset="2026-11-10">${escapeHtml(t('NS 1147 Nhu Dan', 'ने.सं. ११४७ न्हूदँ'))}</button>
        </div>
      </div>

      <div class="grid-2">
        <div style="background:var(--bg-subtle);padding:0.9rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
          <div class="field">
            <label for="liv-ad-input">${escapeHtml(t('Gregorian Date (AD) → BS + Nepal Sambat', 'ग्रेगोरियन मिति (AD) → वि.सं. + नेपाल संवत्'))}</label>
            <input type="date" id="liv-ad-input" value="${escapeHtml(defaultAdIso)}" min="2018-04-14" max="2029-04-13" />
          </div>
          <div id="liv-ad-result" class="mt-1"></div>
        </div>

        <div style="background:var(--bg-subtle);padding:0.9rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
          <div class="text-xs text-muted mb-1" style="font-weight:700;text-transform:uppercase">${escapeHtml(t('Bikram Sambat (2075–2085 BS) → AD + Nepal Sambat', 'विक्रम संवत् (२०७५–२०८५) → AD + नेपाल संवत्'))}</div>
          <div class="flex-row">
            <div class="field" style="min-width:85px">
              <label for="liv-bs-year">${escapeHtml(t('BS Year', 'वर्ष'))}</label>
              <select id="liv-bs-year">
                ${Object.keys(BS_MONTH_DAYS)
                  .map((y) => `<option value="${y}" ${Number(y) === bsToday.year ? 'selected' : ''}>${escapeHtml(state.lang === 'ne' ? toDevanagariDigits(y) : y)}</option>`)
                  .join('')}
              </select>
            </div>
            <div class="field" style="min-width:115px">
              <label for="liv-bs-month">${escapeHtml(t('BS Month', 'महिना'))}</label>
              <select id="liv-bs-month">
                ${BS_MONTHS.map(
                  (m) => `<option value="${m.idx}" ${m.idx === bsToday.month ? 'selected' : ''}>${escapeHtml(t(m.en, m.ne))}</option>`
                ).join('')}
              </select>
            </div>
            <div class="field" style="min-width:75px">
              <label for="liv-bs-day">${escapeHtml(t('Day', 'गते'))}</label>
              <select id="liv-bs-day"></select>
            </div>
          </div>
          <div id="liv-bs-result" class="mt-1"></div>
        </div>
      </div>

      <div class="text-xs text-muted mt-1" style="padding-top:0.55rem;border-top:1px solid var(--border)">
        <strong>${escapeHtml(t('Nepal Sambat New Year (Kachhala Thwa 1)', 'नेपाल संवत् नयाँ वर्ष (कछलाथ्व १)'))}:</strong>
        ${Array.from({ length: 6 }, (_, i) => bsToday.year - 57 - 2 + i)
          .map((yr) => `NS ${yr - 879}: ${nepalSambatNewYear(yr)}`)
          .join(' · ')}
      </div>
    </div>

    <!-- Filter & Export Bar -->
    <div class="filter-bar">
      <div class="field">
        <label for="liv-fest-prov">${escapeHtml(t('Province (All 7)', 'प्रदेश (सबै ७)'))}</label>
        <select id="liv-fest-prov">
          <option value="all">${escapeHtml(t('All 7 Provinces (18 Festivals)', 'सबै ७ प्रदेश (१८ जात्रा)'))}</option>
          ${PROVINCES.map((p) => `<option value="${p}">${escapeHtml(p)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="liv-fest-cal">${escapeHtml(t('Calendar System', 'पात्रो प्रणाली'))}</label>
        <select id="liv-fest-cal">
          <option value="all">${escapeHtml(t('All Calendars', 'सबै पात्रो'))}</option>
          <option value="Lunisolar NS">${escapeHtml(t('Lunisolar NS', 'चन्द्र–सौर्य नेपाल संवत्'))}</option>
          <option value="Solar BS">${escapeHtml(t('Solar BS', 'सौर्य विक्रम संवत्'))}</option>
          <option value="Tibetan Lunar">${escapeHtml(t('Tibetan Lunar', 'तिब्बती चन्द्र'))}</option>
        </select>
      </div>
      <div class="field">
        <label for="liv-fest-search">${escapeHtml(t('Search Festival / Community', 'जात्रा वा समुदाय खोज्नुहोस्'))}</label>
        <input type="text" id="liv-fest-search" placeholder="${escapeHtml(t('e.g. Kumari, Chhath, Deuda, Sakela…', 'जस्तै: कुमारी, छठ, देउडा, साकेला…'))}" />
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm" id="liv-fest-csv">⬇ CSV</button>
        <button type="button" class="btn btn-sm" id="liv-fest-json">⬇ JSON</button>
      </div>
    </div>

    <!-- Interactive 7-Province Festival Map + Spotlight -->
    <div class="split-60-40 mb-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('7-Province Living Festival Atlas', '७-प्रदेश जीवन्त जात्रा तथा पर्व मानचित्र'))}</h3>
            <p class="card-subtitle" id="liv-fest-count-label"></p>
          </div>
        </div>
        <div id="liv-fest-map"></div>
      </div>

      <div class="card" id="liv-fest-spotlight"></div>
    </div>

    <!-- 12-Month Nepal Sambat Festival Matrix -->
    <div class="card mb-2">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('12-Month Nepal Sambat (Kachhala–Kaula) Festival Matrix', '१२-महिने नेपाल संवत् (कछला–कौला) जात्रा पात्रो तालिका'))}</h2>
          <p class="card-subtitle">${escapeHtml(
            t(
              `The highlighted column is the current Nepal Sambat month (${nsToday.monthEn} / ${nsToday.monthNe}, NS ${nsToday.year}). Multi-month spans reflect seasonal processions or biannual cycles (e.g., Sakela Ubhauli & Udhauli).`,
              `रङ्गिएको स्तम्भले वर्तमान नेपाल संवत् महिना (${nsToday.monthNe}, ने.सं. ${toDevanagariDigits(nsToday.year)}) देखाउँछ।`
            )
          )}</p>
        </div>
        <div class="flex-row text-xs">
          <span class="legend-item"><span class="legend-swatch" style="background:${CALENDAR_COLORS['Lunisolar NS']}"></span>${escapeHtml(t('Lunisolar NS', 'नेपाल संवत्'))}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:${CALENDAR_COLORS['Solar BS']}"></span>${escapeHtml(t('Solar BS', 'सौर्य वि.सं.'))}</span>
          <span class="legend-item"><span class="legend-swatch" style="background:${CALENDAR_COLORS['Tibetan Lunar']}"></span>${escapeHtml(t('Tibetan Lunar', 'तिब्बती चन्द्र'))}</span>
        </div>
      </div>
      <div id="liv-ns-matrix"></div>
    </div>

    <!-- Festival Cards Directory -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('Verified Living Festival Records', 'प्रमाणित जीवन्त जात्रा तथा पर्व विवरण'))}</h2>
          <p class="card-subtitle">${escapeHtml(t('Click any festival card to focus it on the 7-province atlas above.', 'माथिको मानचित्रमा हेर्न कुनै पनि जात्रा कार्डमा क्लिक गर्नुहोस्।'))}</p>
        </div>
        <a class="btn btn-sm btn-primary" href="${escapeHtml(
          generateGitHubIssueUrl('festival-craft-record.yml', '[Living Heritage] ', {
            domain: 'Festival / Jatra / Seasonal Ritual',
          })
        )}" target="_blank" rel="noopener">+ ${escapeHtml(t('Submit Local Festival', 'स्थानीय जात्रा पठाउनुहोस्'))}</a>
      </div>
      <div class="grid-2" id="liv-fest-grid"></div>
    </div>
  `;

  // --- Coming festivals ---
  const upcomingEl = root.querySelector('#liv-upcoming');
  const moreBtn = root.querySelector('#liv-upcoming-more');
  let showAllUpcoming = false;

  function renderUpcoming() {
    const shown = showAllUpcoming ? upcoming : upcoming.slice(0, 6);
    upcomingEl.innerHTML = shown
      .map((e) => {
        const when =
          e.daysAway === 0
            ? t('Today', 'आज')
            : e.daysAway === 1
              ? t('Tomorrow', 'भोलि')
              : t(`In ${e.daysAway} days`, `${toDevanagariDigits(e.daysAway)} दिनपछि`);
        const bs = adToBs(e.iso);
        return `
          <li class="fest-item${e.daysAway === 0 ? ' is-today' : ''}">
            <div class="fest-date">
              <strong>${escapeHtml(formatDay(`${e.iso}T06:00:00Z`))}</strong>
              <span class="text-xs text-muted">${escapeHtml(t(`${bs.day} ${bs.monthNameEn} ${bs.year} BS`, `${toDevanagariDigits(bs.day)} ${bs.monthNameNe} ${toDevanagariDigits(bs.year)}`))}</span>
            </div>
            <div class="fest-what">
              <button type="button" class="link-btn" data-up-fest="${escapeHtml(e.festival.id)}">${escapeHtml(t(e.festival.name, e.festival.nepali))}</button>
              <span class="text-xs text-muted">${escapeHtml(t(e.labelEn, e.labelNe))} · ${escapeHtml(e.festival.district)}</span>
            </div>
            <div class="fest-when">
              <span class="text-sm">${escapeHtml(when)}</span>
              <span class="badge ${e.notice ? 'badge-malachite' : 'badge-muted'}">${escapeHtml(
                e.notice ? t('Official', 'आधिकारिक') : t('Calculated', 'गणना गरिएको')
              )}</span>
            </div>
          </li>`;
      })
      .join('');
    moreBtn.hidden = upcoming.length <= 6;
    moreBtn.textContent = showAllUpcoming
      ? t('Show fewer', 'कम देखाउनुहोस्')
      : t(`Show all ${upcoming.length} dates in the next year`, `आउँदो वर्षका सबै ${toDevanagariDigits(upcoming.length)} मिति देखाउनुहोस्`);
  }
  renderUpcoming();

  moreBtn.addEventListener('click', () => {
    showAllUpcoming = !showAllUpcoming;
    renderUpcoming();
  });
  root.querySelector('#liv-ics').addEventListener('click', () => {
    downloadText('nepal_living_festivals.ics', toIcs(upcoming), 'text/calendar;charset=utf-8');
  });
  upcomingEl.addEventListener('click', (ev) => {
    const btn = ev.target.closest('[data-up-fest]');
    if (!btn) return;
    selectedFest = festivals.find((f) => f.id === btn.dataset.upFest);
    selectedProv = 'all';
    selectedCal = 'all';
    searchQuery = '';
    root.querySelector('#liv-fest-prov').value = 'all';
    root.querySelector('#liv-fest-cal').value = 'all';
    root.querySelector('#liv-fest-search').value = '';
    refreshFestivals();
    root.querySelector('#liv-fest-spotlight').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  // --- Wire Dual-Era Date Converter ---
  const adInput = root.querySelector('#liv-ad-input');
  const adResultEl = root.querySelector('#liv-ad-result');
  const bsYearSel = root.querySelector('#liv-bs-year');
  const bsMonthSel = root.querySelector('#liv-bs-month');
  const bsDaySel = root.querySelector('#liv-bs-day');
  const bsResultEl = root.querySelector('#liv-bs-result');

  function renderAdConversion(isoStr) {
    if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) {
      adResultEl.innerHTML = `<div class="text-xs text-muted">${escapeHtml(t('Select a valid Gregorian date (2018–2029).', 'मान्य मिति छान्नुहोस्।'))}</div>`;
      return;
    }
    const bs = adToBs(isoStr);
    const ns = adToNs(isoStr);
    const dualStr = formatDualEraDate(bs, ns, state.lang);
    adResultEl.innerHTML = `
      <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.65rem 0.8rem">
        <div class="text-xs text-muted">${escapeHtml(t('Converted Dual Nepal Era', 'नेपाली दोहोरो संवत् रूपान्तरण'))}</div>
        <div style="font-family:var(--font-display);font-size:1.05rem;font-weight:700;color:var(--terracotta);margin:0.18rem 0">${escapeHtml(dualStr)}</div>
        <div class="text-xs">
          <strong>BS:</strong> ${bs.outOfRange ? '' : escapeHtml(`${bs.day} ${bs.monthNameEn} ${bs.year} (${toDevanagariDigits(bs.day)} ${bs.monthNameNe} ${toDevanagariDigits(bs.year)})`)}${bs.provisional ? ` <span class="badge badge-muted">${escapeHtml(t('Provisional from 2084', '२०८४ देखि प्रारम्भिक'))}</span>` : ''}${bs.outOfRange ? ` <span class="badge badge-vermilion">${escapeHtml(t('Out of 2075–2085 BS table', '२०७५–२०८५ तालिका बाहिर'))}</span>` : ''}
        </div>
        <div class="text-xs mt-1">
          <strong>NS:</strong> ${escapeHtml(`NS ${ns.year} (ने.सं. ${toDevanagariDigits(ns.year)}) · ${ns.dayLabelEn} (${ns.dayLabelNe})`)}
        </div>
      </div>
    `;
  }

  function populateBsDays(preferredDay = null) {
    const y = Number(bsYearSel.value);
    const m = Number(bsMonthSel.value);
    const maxDay = (BS_MONTH_DAYS[y] && BS_MONTH_DAYS[y][m - 1]) || 30;
    const targetDay = Math.min(maxDay, preferredDay || Number(bsDaySel.value) || 1);
    bsDaySel.innerHTML = Array.from({ length: maxDay }, (_, i) => {
      const d = i + 1;
      return `<option value="${d}" ${d === targetDay ? 'selected' : ''}>${escapeHtml(state.lang === 'ne' ? toDevanagariDigits(d) : String(d))}</option>`;
    }).join('');
  }

  function renderBsConversion() {
    const y = Number(bsYearSel.value);
    const m = Number(bsMonthSel.value);
    const d = Number(bsDaySel.value);
    const adIso = bsToAd(y, m, d);
    if (!adIso) {
      bsResultEl.innerHTML = `<div class="text-xs text-muted">${escapeHtml(t('Date outside supported 2075–2085 BS table.', '२०७५–२०८५ वि.सं. तालिका बाहिरको मिति।'))}</div>`;
      return;
    }
    const ns = adToNs(adIso);
    const monthMeta = BS_MONTHS[m - 1];
    bsResultEl.innerHTML = `
      <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.65rem 0.8rem">
        <div class="text-xs text-muted">${escapeHtml(t('Gregorian (AD) & Nepal Sambat Equivalent', 'ई.सं. (AD) र नेपाल संवत् समतुल्य'))}</div>
        <div style="font-family:var(--font-display);font-size:1.05rem;font-weight:700;color:var(--lapis);margin:0.18rem 0">${escapeHtml(adIso)} CE · NS ${escapeHtml(String(ns.year))}</div>
        <div class="text-xs">
          <strong>${escapeHtml(t('Input BS', 'इनपुट वि.सं.'))}:</strong> ${escapeHtml(`${d} ${monthMeta.en} ${y} BS (${toDevanagariDigits(d)} ${monthMeta.ne} ${toDevanagariDigits(y)})`)}
        </div>
        <div class="text-xs mt-1">
          <strong>${escapeHtml(t('Nepal Sambat', 'नेपाल संवत्'))}:</strong> ${escapeHtml(`${ns.dayLabelEn} (${ns.dayLabelNe})`)}
        </div>
      </div>
    `;
  }

  populateBsDays(bsToday.day);
  renderAdConversion(defaultAdIso);
  renderBsConversion();

  adInput.addEventListener('change', () => {
    renderAdConversion(adInput.value);
    const bs = adToBs(adInput.value);
    if (bs && !bs.outOfRange) {
      bsYearSel.value = String(bs.year);
      bsMonthSel.value = String(bs.month);
      populateBsDays(bs.day);
      renderBsConversion();
    }
  });

  bsYearSel.addEventListener('change', () => {
    populateBsDays();
    renderBsConversion();
  });
  bsMonthSel.addEventListener('change', () => {
    populateBsDays();
    renderBsConversion();
  });
  bsDaySel.addEventListener('change', renderBsConversion);

  root.querySelectorAll('#liv-date-presets [data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const iso = btn.dataset.preset;
      adInput.value = iso;
      renderAdConversion(iso);
      const bs = adToBs(iso);
      if (bs && !bs.outOfRange) {
        bsYearSel.value = String(bs.year);
        bsMonthSel.value = String(bs.month);
        populateBsDays(bs.day);
        renderBsConversion();
      }
      showToast(t(`Converted ${iso} to BS & Nepal Sambat`, `${iso} रूपान्तरण भयो`));
    });
  });

  // --- Filtering, Map, Matrix & Directory ---
  function getFilteredFestivals() {
    const q = searchQuery.trim().toLowerCase();
    return festivals.filter((f) => {
      if (!matchesProvince(f, selectedProv)) return false;
      if (selectedCal !== 'all' && f.calendarType !== selectedCal) return false;
      if (q) {
        const hay = `${f.name} ${f.nepali} ${f.province} ${f.location} ${f.community} ${f.highlights} ${f.stewardship} ${f.timingText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function nextDateText(fest) {
    const next = upcoming.find((e) => e.festival.id === fest.id);
    const note = t(fest.dateNote || '', fest.dateNoteNe || '');
    if (!next) return note || t('Not known', 'थाहा छैन');
    const basis = next.notice ? t('official', 'आधिकारिक') : t('calculated', 'गणना गरिएको');
    return `${formatDay(`${next.iso}T06:00:00Z`)} (${basis})${note ? `. ${note}` : ''}`;
  }

  function renderSpotlight(fest) {
    const el = root.querySelector('#liv-fest-spotlight');
    if (!fest) {
      el.innerHTML = `<div class="empty-state">${escapeHtml(t('No festival matches current filters.', 'छानिएको फिल्टरमा कुनै जात्रा भेटिएन।'))}</div>`;
      return;
    }
    const calCol = CALENDAR_COLORS[fest.calendarType] || 'var(--terracotta)';
    const nsMonth = NS_MONTHS[(fest.nsMonthIdx || 1) - 1];
    const bsMonth = BS_MONTHS[(fest.bsMonthIdx || 1) - 1];
    const provLabel =
      fest.secondaryProvinces && fest.secondaryProvinces.length
        ? `${fest.province} (+ ${fest.secondaryProvinces.join(', ')})`
        : fest.province;

    el.innerHTML = `
      <div class="flex-between mb-1">
        <span class="badge" style="background:${calCol};color:#fff">${escapeHtml(fest.calendarType)}</span>
        <span class="badge badge-muted">${escapeHtml(provLabel)}</span>
      </div>
      <h3 style="font-family:var(--font-display);font-size:1.18rem;margin-bottom:0.15rem">${escapeHtml(fest.name)}</h3>
      <div class="text-sm text-muted mb-1" style="font-weight:600">${escapeHtml(fest.nepali)}</div>

      <div style="background:var(--bg-subtle);padding:0.65rem 0.8rem;border-radius:var(--radius-sm);border:1px solid var(--border);margin-bottom:0.75rem" class="text-xs">
        <div><strong>${escapeHtml(t('Timing', 'समय'))}:</strong> ${escapeHtml(fest.timingText)}</div>
        <div class="mt-1"><strong>${escapeHtml(t('Next date', 'आउँदो मिति'))}:</strong> ${escapeHtml(nextDateText(fest))}</div>
        <div class="mt-1"><strong>${escapeHtml(t('Primary Alignment', 'प्रमुख महिना'))}:</strong> NS ${escapeHtml(nsMonth ? `${nsMonth.en} (${nsMonth.ne})` : '')} · BS ${escapeHtml(bsMonth ? `${bsMonth.en} (${bsMonth.ne})` : '')}</div>
        <div class="mt-1"><strong>${escapeHtml(t('Location', 'स्थान'))}:</strong> ${escapeHtml(fest.location)} <span class="font-mono text-muted">(${Number(fest.lat).toFixed(4)}°N, ${Number(fest.lon).toFixed(4)}°E)</span></div>
        <div class="mt-1"><strong>${escapeHtml(t('Community', 'समुदाय'))}:</strong> ${escapeHtml(fest.community)}</div>
      </div>

      <p class="text-sm">${escapeHtml(fest.highlights)}</p>

      <div class="callout heritage" style="margin:0.6rem 0;padding:0.65rem 0.8rem">
        <strong class="text-xs" style="text-transform:uppercase;letter-spacing:0.04em">${escapeHtml(t('Custodial Stewardship', 'गुठी तथा सामुदायिक संरक्षण'))}</strong><br />
        <span class="text-sm">${escapeHtml(fest.stewardship)}</span>
      </div>

      <div class="flex-row mt-1">
        <a class="btn btn-sm" href="${escapeHtml(
          generateGitHubIssueUrl('festival-craft-record.yml', `[Living Heritage] ${fest.name}`, {
            site_name: fest.name,
            domain: 'Festival / Jatra / Seasonal Ritual',
            province: fest.province,
            district: fest.district,
            palika: fest.location,
          })
        )}" target="_blank" rel="noopener">📝 ${escapeHtml(t('Contribute Field Note', 'थप विवरण पठाउनुहोस्'))}</a>
      </div>
    `;
  }

  function renderMatrix(list) {
    const cols = NS_MONTHS.map((m) => (state.lang === 'ne' ? m.ne : m.en));
    const rows = list.map((f) => {
      const span = f.nsMonthSpan && f.nsMonthSpan.length ? f.nsMonthSpan : [f.nsMonthIdx];
      const col = CALENDAR_COLORS[f.calendarType] || 'var(--terracotta)';
      const cells = NS_MONTHS.map((m) => {
        if (m.idx === f.nsMonthIdx) {
          return {
            color: col,
            text: '●',
            title: `${f.name} — ${f.timingText} (${f.province})`,
          };
        }
        if (span.includes(m.idx)) {
          return {
            color: `${col}99`,
            text: '◐',
            title: `${f.name} (seasonal span / biannual cycle) — ${f.timingText}`,
          };
        }
        return null;
      });
      return {
        label: state.lang === 'ne' ? f.nepali : f.name,
        sub: `${f.province} · ${f.calendarType}`,
        cells,
      };
    });

    root.querySelector('#liv-ns-matrix').innerHTML = renderCalendarMatrix({
      rows,
      cols,
      activeColIndex: activeNsMonthIdx,
    });
  }

  function renderFestivalGrid(list) {
    const grid = root.querySelector('#liv-fest-grid');
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${escapeHtml(t('No festivals match your filters.', 'कुनै जात्रा भेटिएन।'))}</div>`;
      return;
    }
    grid.innerHTML = list
      .map((f) => {
        const isSel = selectedFest && selectedFest.id === f.id;
        const calCol = CALENDAR_COLORS[f.calendarType] || 'var(--terracotta)';
        return `
          <article class="card" data-fest-id="${escapeHtml(f.id)}" style="margin-top:0;cursor:pointer;${isSel ? 'border-color:var(--terracotta);box-shadow:0 0 0 2px var(--terracotta-soft)' : ''}">
            <div class="flex-between mb-1">
              <span class="badge" style="background:${calCol};color:#fff">${escapeHtml(f.calendarType)}</span>
              <span class="badge badge-muted">${escapeHtml(f.province)}${f.secondaryProvinces?.length ? ` +${f.secondaryProvinces.length}` : ''}</span>
            </div>
            <h3 style="font-family:var(--font-display);font-size:1.03rem;margin-bottom:0.1rem">${escapeHtml(f.name)}</h3>
            <div class="text-xs text-muted mb-1">${escapeHtml(f.nepali)} · ${escapeHtml(f.location)}</div>
            <div class="text-xs mb-1"><strong>${escapeHtml(t('Timing', 'समय'))}:</strong> ${escapeHtml(f.timingText)}</div>
            <p class="text-sm" style="margin-bottom:0.45rem">${escapeHtml(f.highlights)}</p>
            <div class="text-xs text-muted"><strong>${escapeHtml(t('Stewardship', 'संरक्षण'))}:</strong> ${escapeHtml(f.stewardship)}</div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-fest-id]').forEach((card) => {
      card.addEventListener('click', () => {
        const found = list.find((x) => x.id === card.dataset.festId);
        if (found) {
          selectedFest = found;
          renderSpotlight(found);
          renderFestivalGrid(list);
          if (mapApi) mapApi.update({ points: buildMapPoints(list) });
          root.querySelector('#liv-fest-spotlight').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });
  }

  function buildMapPoints(list) {
    return spreadOverlappingPins(list).map((f) => {
      const col = CALENDAR_COLORS[f.calendarType] || '#9e3528';
      const isSel = selectedFest && selectedFest.id === f.id;
      return {
        lon: f._plotLon,
        lat: f._plotLat,
        color: col,
        radius: isSel ? 7.5 : 5.6,
        label: f.name.split('(')[0].trim(),
        showLabel: isSel || list.length <= 6,
        tooltipHtml: `
          <strong>${escapeHtml(f.name)}</strong><br/>
          <span style="color:var(--ink-muted)">${escapeHtml(f.nepali)}</span><br/>
          <span>${escapeHtml(f.province)} · ${escapeHtml(f.calendarType)}</span><br/>
          <span class="text-xs">${escapeHtml(f.timingText)}</span>
        `,
        onClick: () => {
          selectedFest = f;
          renderSpotlight(f);
          renderFestivalGrid(list);
          if (mapApi) mapApi.update({ points: buildMapPoints(list) });
        },
      };
    });
  }

  async function refreshFestivals() {
    const list = getFilteredFestivals();
    if (!selectedFest || !list.some((f) => f.id === selectedFest.id)) {
      selectedFest = list[0] || null;
    }
    root.querySelector('#liv-fest-count-label').textContent = t(
      `Showing ${list.length} of ${festivals.length} major living festivals · Click any pin to inspect`,
      `${formatNumber(festivals.length)} मध्ये ${formatNumber(list.length)} प्रमुख जात्रा देखाइएको छ · विवरण हेर्न पिनमा क्लिक गर्नुहोस्`
    );

    const mapConfig = {
      colorByDistrict: (p) => {
        const pNorm = normProv(p.province);
        if (selectedProv !== 'all' && pNorm !== selectedProv) return 'var(--bg-subtle)';
        return PROVINCE_COLORS[pNorm] || '#e7dfd3';
      },
      points: buildMapPoints(list),
      legend: [
        { color: CALENDAR_COLORS['Lunisolar NS'], label: t('Lunisolar Nepal Sambat', 'नेपाल संवत्') },
        { color: CALENDAR_COLORS['Solar BS'], label: t('Solar Bikram Sambat', 'सौर्य वि.सं.') },
        { color: CALENDAR_COLORS['Tibetan Lunar'], label: t('Tibetan Lunar', 'तिब्बती चन्द्र') },
      ],
    };

    if (!mapApi) {
      mapApi = await createNepalMap(root.querySelector('#liv-fest-map'), mapConfig);
    } else {
      mapApi.update(mapConfig);
    }

    renderSpotlight(selectedFest);
    renderMatrix(list);
    renderFestivalGrid(list);
  }

  root.querySelector('#liv-fest-prov').addEventListener('change', (e) => {
    selectedProv = e.target.value;
    refreshFestivals();
  });
  root.querySelector('#liv-fest-cal').addEventListener('change', (e) => {
    selectedCal = e.target.value;
    refreshFestivals();
  });
  root.querySelector('#liv-fest-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    refreshFestivals();
  });

  root.querySelector('#liv-fest-csv').addEventListener('click', () => {
    const rows = getFilteredFestivals();
    downloadCSV('dharohar_nepal_festivals_18.csv', rows, [
      'id',
      'name',
      'nepali',
      'province',
      'district',
      'location',
      'lat',
      'lon',
      'community',
      'timingText',
      'nsMonthIdx',
      'bsMonthIdx',
      'calendarType',
      'stewardship',
      'highlights',
    ]);
  });
  root.querySelector('#liv-fest-json').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_festivals_18.json', {
      nepalSambat: festData.nepalSambat,
      festivals: getFilteredFestivals(),
    });
  });

  await refreshFestivals();
}

/* ==========================================================================
   Sub-tab 2: 12 Living Crafts (Shilpa) & Ecological Material Heritage
   ========================================================================== */

async function renderCraftsTab(root, { craftData, crafts }) {
  let selectedProv = 'all';
  let selectedMat = 'all';
  let searchQuery = '';
  let selectedCraft = crafts[0] || null;
  let mapApi = null;

  const materialCategories = Array.from(new Set(crafts.map((c) => c.materialCategory))).sort();

  root.innerHTML = `
    <div class="callout ecology mb-2">
      <div class="flex-between">
        <div>
          <strong>🌿 ${escapeHtml(t('Biocultural Bridge · Crafts & Himalayan Ecology', 'जैव–सांस्कृतिक सेतु · परम्परागत शिल्प र हिमाली पारिस्थितिकी'))}</strong><br />
          <span>${escapeHtml(
            t(
              'Nepal\'s living crafts depend directly on regenerative biodiversity—Daphne bholua (Lokta paper), Girardinia diversifolia (Allo nettle cloth), Saccharum bengalense (Tharu Munj baskets), Shorea robusta (Sal woodcarving), and alpine Bhyanglung pastures.',
              'नेपालका जीवन्त शिल्पहरू लोक्ता (Daphne bholua), अल्लो (Girardinia diversifolia), मुञ्ज घाँस (Saccharum bengalense), साल काष्ठ र हिमाली भेडापालन पारिस्थितिकीसँग प्रत्यक्ष जोडिएका छन्।'
            )
          )}</span>
        </div>
        <a class="btn btn-sm btn-malachite" href="${escapeHtml(ECOSYSTEM_LINKS.openObservatory)}" target="_blank" rel="noopener">
          ${escapeHtml(t('Explore Nepal Open Observatory ↗', 'नेपाल खुला वेधशाला हेर्नुहोस् ↗'))}
        </a>
      </div>
    </div>

    <div class="filter-bar">
      <div class="field">
        <label for="liv-craft-prov">${escapeHtml(t('Province (All 7)', 'प्रदेश (सबै ७)'))}</label>
        <select id="liv-craft-prov">
          <option value="all">${escapeHtml(t('All 7 Provinces (12 Crafts)', 'सबै ७ प्रदेश (१२ शिल्प)'))}</option>
          ${PROVINCES.map((p) => `<option value="${p}">${escapeHtml(p)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="liv-craft-mat">${escapeHtml(t('Material Domain', 'सामग्री वर्ग'))}</label>
        <select id="liv-craft-mat">
          <option value="all">${escapeHtml(t('All Material Domains', 'सबै सामग्री वर्ग'))}</option>
          ${materialCategories.map((m) => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="liv-craft-search">${escapeHtml(t('Search Craft / Guild / Species', 'शिल्प, समुदाय वा वनस्पति खोज्नुहोस्'))}</label>
        <input type="text" id="liv-craft-search" placeholder="${escapeHtml(t('e.g. Daphne, Allo, Mithila, Prajapati, Dhaka…', 'जस्तै: लोक्ता, अल्लो, मिथिला, ढाका…'))}" />
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm" id="liv-craft-csv">⬇ CSV</button>
        <button type="button" class="btn btn-sm" id="liv-craft-json">⬇ JSON</button>
        <a class="btn btn-sm btn-primary" href="${escapeHtml(
          generateGitHubIssueUrl('festival-craft-record.yml', '[Living Heritage] ', {
            domain: 'Traditional Craft (Shilpa)',
          })
        )}" target="_blank" rel="noopener">+ ${escapeHtml(t('Document a Craft', 'शिल्प दर्ता'))}</a>
      </div>
    </div>

    <div class="split-60-40 mb-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('Nepal Craft Guild & Ecological Material Map', 'नेपाल शिल्पी गुठी र जैविक सामग्री मानचित्र'))}</h3>
            <p class="card-subtitle" id="liv-craft-count-label"></p>
          </div>
        </div>
        <div id="liv-craft-map"></div>
      </div>

      <div class="card" id="liv-craft-spotlight"></div>
    </div>

    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(t('12 Living Crafts (Shilpa) Directory', '१२ जीवन्त शिल्प (Shilpa) निर्देशिका'))}</h2>
          <p class="card-subtitle">${escapeHtml(
            t('Hereditary custodians, material ecology, and open-observatory botanical cross-links.', 'संरक्षक शिल्पी समुदाय, निर्माण प्रविधि र वनस्पति–पारिस्थितिकीय लिंकहरू।')
          )}</p>
        </div>
      </div>
      <div class="grid-2" id="liv-craft-grid"></div>
    </div>
  `;

  function getFilteredCrafts() {
    const q = searchQuery.trim().toLowerCase();
    return crafts.filter((c) => {
      if (!matchesProvince(c, selectedProv)) return false;
      if (selectedMat !== 'all' && c.materialCategory !== selectedMat) return false;
      if (q) {
        const hay = `${c.name} ${c.nepali} ${c.province} ${c.hub} ${c.custodians} ${c.techniques} ${(c.materials || []).join(' ')} ${c.ecologicalLink?.species || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderCraftSpotlight(craft) {
    const el = root.querySelector('#liv-craft-spotlight');
    if (!craft) {
      el.innerHTML = `<div class="empty-state">${escapeHtml(t('No craft matches current filters.', 'कुनै शिल्प भेटिएन।'))}</div>`;
      return;
    }
    const col = CRAFT_DOMAIN_COLORS[craft.materialCategory] || 'var(--terracotta)';
    el.innerHTML = `
      <div class="flex-between mb-1">
        <span class="badge" style="background:${col};color:#fff">${escapeHtml(craft.materialCategory)}</span>
        <span class="badge badge-muted">${escapeHtml(craft.province)}</span>
      </div>
      <h3 style="font-family:var(--font-display);font-size:1.15rem;margin-bottom:0.15rem">${escapeHtml(craft.name)}</h3>
      <div class="text-sm text-muted mb-1" style="font-weight:600">${escapeHtml(craft.nepali)}</div>

      <div style="background:var(--bg-subtle);padding:0.65rem 0.8rem;border-radius:var(--radius-sm);border:1px solid var(--border);margin-bottom:0.7rem" class="text-xs">
        <div><strong>${escapeHtml(t('Primary Hub', 'मुख्य केन्द्र'))}:</strong> ${escapeHtml(craft.hub)} <span class="font-mono text-muted">(${Number(craft.lat).toFixed(4)}°N, ${Number(craft.lon).toFixed(4)}°E)</span></div>
        <div class="mt-1"><strong>${escapeHtml(t('Custodial Guilds', 'संरक्षक शिल्पी'))}:</strong> ${escapeHtml(craft.custodians)}</div>
      </div>

      <p class="text-sm"><strong>${escapeHtml(t('Techniques', 'प्रविधि'))}:</strong> ${escapeHtml(craft.techniques)}</p>

      <div class="mb-1">
        <div class="text-xs text-muted mb-1" style="font-weight:700;text-transform:uppercase">${escapeHtml(t('Traditional Materials', 'परम्परागत सामग्री'))}</div>
        <div class="chip-row">
          ${(craft.materials || []).map((m) => `<span class="badge badge-muted">${escapeHtml(m)}</span>`).join('')}
        </div>
      </div>

      <div class="callout ecology" style="margin:0.65rem 0;padding:0.65rem 0.8rem">
        <div class="text-xs" style="font-weight:700;text-transform:uppercase">🌿 ${escapeHtml(t('Ecological / Botanical Link', 'जैविक तथा वनस्पति सम्बन्ध'))}</div>
        <div class="text-sm mt-1"><strong>${escapeHtml(craft.ecologicalLink?.species || '')}</strong> — ${escapeHtml(craft.ecologicalLink?.ecosystem || '')}</div>
        <div class="mt-1">
          <a class="btn btn-sm btn-malachite" href="${escapeHtml(ECOSYSTEM_LINKS.openObservatory)}" target="_blank" rel="noopener">
            ${escapeHtml(t('Open in Nepal Open Observatory ↗', 'नेपाल खुला वेधशालामा हेर्नुहोस् ↗'))}
          </a>
        </div>
      </div>
    `;
  }

  function renderCraftGrid(list) {
    const grid = root.querySelector('#liv-craft-grid');
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${escapeHtml(t('No living crafts match current filters.', 'कुनै शिल्प भेटिएन।'))}</div>`;
      return;
    }
    grid.innerHTML = list
      .map((c) => {
        const isSel = selectedCraft && selectedCraft.id === c.id;
        const col = CRAFT_DOMAIN_COLORS[c.materialCategory] || 'var(--terracotta)';
        return `
          <article class="card" data-craft-id="${escapeHtml(c.id)}" style="margin-top:0;cursor:pointer;${isSel ? 'border-color:var(--terracotta);box-shadow:0 0 0 2px var(--terracotta-soft)' : ''}">
            <div class="flex-between mb-1">
              <span class="badge" style="background:${col};color:#fff">${escapeHtml(c.materialCategory)}</span>
              <span class="badge badge-muted">${escapeHtml(c.province)}</span>
            </div>
            <h3 style="font-family:var(--font-display);font-size:1.04rem;margin-bottom:0.1rem">${escapeHtml(c.name)}</h3>
            <div class="text-xs text-muted mb-1">${escapeHtml(c.nepali)} · ${escapeHtml(c.hub)}</div>
            <div class="text-xs mb-1"><strong>${escapeHtml(t('Custodians', 'शिल्पी समुदाय'))}:</strong> ${escapeHtml(c.custodians)}</div>
            <p class="text-sm" style="margin-bottom:0.55rem">${escapeHtml(c.techniques)}</p>
            <div class="flex-between mt-1" style="border-top:1px solid var(--border);padding-top:0.55rem">
              <a class="badge badge-malachite" href="${escapeHtml(ECOSYSTEM_LINKS.openObservatory)}" target="_blank" rel="noopener">
                🌿 ${escapeHtml((c.ecologicalLink?.species || 'Botanical Link').split('(')[0].trim())} ↗
              </a>
              <a class="text-xs" href="${escapeHtml(
                generateGitHubIssueUrl('festival-craft-record.yml', `[Living Heritage] ${c.name}`, {
                  site_name: c.name,
                  domain: 'Traditional Craft (Shilpa)',
                  province: c.province,
                  palika: c.hub,
                })
              )}" target="_blank" rel="noopener">${escapeHtml(t('Document Guild ↗', 'अभिलेख थप्नुहोस् ↗'))}</a>
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-craft-id]').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('a')) return;
        const found = list.find((x) => x.id === card.dataset.craftId);
        if (found) {
          selectedCraft = found;
          renderCraftSpotlight(found);
          renderCraftGrid(list);
          if (mapApi) mapApi.update({ points: buildCraftPoints(list) });
          root.querySelector('#liv-craft-spotlight').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });
  }

  function buildCraftPoints(list) {
    return spreadOverlappingPins(list).map((c) => {
      const col = CRAFT_DOMAIN_COLORS[c.materialCategory] || '#9e3528';
      const isSel = selectedCraft && selectedCraft.id === c.id;
      return {
        lon: c._plotLon,
        lat: c._plotLat,
        color: col,
        radius: isSel ? 7.5 : 5.8,
        label: c.name.split('(')[0].trim(),
        showLabel: isSel || list.length <= 5,
        tooltipHtml: `
          <strong>${escapeHtml(c.name)}</strong><br/>
          <span style="color:var(--ink-muted)">${escapeHtml(c.nepali)}</span><br/>
          <span>${escapeHtml(c.hub)} (${escapeHtml(c.province)})</span><br/>
          <span class="text-xs">🌿 ${escapeHtml(c.ecologicalLink?.species || '')}</span>
        `,
        onClick: () => {
          selectedCraft = c;
          renderCraftSpotlight(c);
          renderCraftGrid(list);
          if (mapApi) mapApi.update({ points: buildCraftPoints(list) });
        },
      };
    });
  }

  async function refreshCrafts() {
    const list = getFilteredCrafts();
    if (!selectedCraft || !list.some((c) => c.id === selectedCraft.id)) {
      selectedCraft = list[0] || null;
    }
    root.querySelector('#liv-craft-count-label').textContent = t(
      `Showing ${list.length} of ${crafts.length} living craft hubs across Nepal`,
      `${formatNumber(crafts.length)} मध्ये ${formatNumber(list.length)} जीवन्त शिल्प केन्द्र देखाइएको छ`
    );

    const mapConfig = {
      colorByDistrict: (p) => {
        const pNorm = normProv(p.province);
        if (selectedProv !== 'all' && pNorm !== selectedProv) return 'var(--bg-subtle)';
        return PROVINCE_COLORS[pNorm] || '#e7dfd3';
      },
      points: buildCraftPoints(list),
      legend: [
        { color: '#1e5f4b', label: t('Botanical Fiber / Grass', 'वनस्पति रेशा / घाँस') },
        { color: '#a67212', label: t('Metal & Alloy', 'धातु तथा आरन') },
        { color: '#9e3528', label: t('Clay, Paper & Wood', 'माटो, कागज र काष्ठ') },
        { color: '#243c7a', label: t('Mineral Pigment & Wool', 'खनिज रङ्ग र ऊन') },
      ],
    };

    if (!mapApi) {
      mapApi = await createNepalMap(root.querySelector('#liv-craft-map'), mapConfig);
    } else {
      mapApi.update(mapConfig);
    }

    renderCraftSpotlight(selectedCraft);
    renderCraftGrid(list);
  }

  root.querySelector('#liv-craft-prov').addEventListener('change', (e) => {
    selectedProv = e.target.value;
    refreshCrafts();
  });
  root.querySelector('#liv-craft-mat').addEventListener('change', (e) => {
    selectedMat = e.target.value;
    refreshCrafts();
  });
  root.querySelector('#liv-craft-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    refreshCrafts();
  });

  root.querySelector('#liv-craft-csv').addEventListener('click', () => {
    const rows = getFilteredCrafts().map((c) => ({
      id: c.id,
      name: c.name,
      nepali: c.nepali,
      province: c.province,
      district: c.district,
      hub: c.hub,
      lat: c.lat,
      lon: c.lon,
      custodians: c.custodians,
      materialCategory: c.materialCategory,
      materials: (c.materials || []).join('; '),
      ecologicalSpecies: c.ecologicalLink?.species || '',
      techniques: c.techniques,
    }));
    downloadCSV('dharohar_nepal_crafts_12.csv', rows);
  });
  root.querySelector('#liv-craft-json').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_crafts_12.json', {
      openObservatoryBridge: craftData.openObservatoryBridge,
      crafts: getFilteredCrafts(),
    });
  });

  await refreshCrafts();
}

/* ==========================================================================
   Sub-tab 3: Baja Traditional Instrument & Oral Tradition Sound Lab
   ========================================================================== */

async function renderMusicTab(root, { bajaData, instruments }) {
  const partners = bajaData.archivalPartners || [];
  let selectedProv = 'all';
  let searchQuery = '';
  let activeInstId = null;
  let volume = 0.7;
  let mapApi = null;

  const BAR_COUNT = 20;
  const barSvgRects = Array.from({ length: BAR_COUNT }, (_, i) => {
    const x = 10 + i * 17;
    return `<rect data-sbar="${i}" x="${x}" y="58" width="12" height="6" rx="3" fill="url(#bajaSpecGrad)" opacity="0.88" />`;
  }).join('');

  root.innerHTML = `
    <div class="callout warn mb-2">
      <strong>🔊 ${escapeHtml(t('Scholarly Transparency · Synthetic Acoustic Pedagogy Demo', 'शैक्षिक पारदर्शिता · कृत्रिम ध्वनि अभ्यास प्रयोगशाला'))}:</strong>
      ${escapeHtml(
        t(
          'Each "Play Synthetic Cadence / Timbre" button generates a live browser Web Audio API synthesis illustrating rhythmic cycles (e.g., 6/8 Madal Jhyaure, Bhaktapur Dhime Chok, 5.5 Hz Dhyangro pulse) and modal timbres—NOT archival field recordings. Listen to authentic field recordings via Music Museum of Nepal, KU Dept. of Music, Digital Himalaya & British Museum EMKP below.',
          'प्रत्येक बाजाको प्ले बटनले ब्राउजरको Web Audio API मार्फत ताल र ध्वनिको शैक्षिक कृत्रिम नमुना बजाउँछ—यो वास्तविक फिल्ड रेकर्डिङ होइन। प्रामाणिक अभिलेखका लागि तलका नेपाली लोक बाजा सङ्ग्रहालय, के.यु. संगीत विभाग, डिजिटल हिमालय र EMKP लिंकहरूमा जानुहोस्।'
        )
      )}
    </div>

    <!-- Live Sound Lab Console & Animated SVG Spectrum -->
    <div class="card mb-2" style="border-top:3px solid var(--gold)">
      <div class="flex-between">
        <div>
          <div class="text-xs text-muted" style="font-weight:700;text-transform:uppercase;letter-spacing:0.05em">
            ${escapeHtml(t('Interactive Baja Web Audio Sound Lab Console', 'अन्तरक्रियात्मक बाजा ध्वनि प्रयोगशाला कन्सोल'))}
          </div>
          <h2 class="card-title mt-1" id="baja-now-playing">${escapeHtml(t('Select any of the 10 Baja below to audition its synthetic cadence', 'कृत्रिम ताल वा धुन सुन्न तलका १० मध्ये कुनै बाजा छान्नुहोस्'))}</h2>
          <p class="card-subtitle" id="baja-now-cadence">${escapeHtml(t('Audio stops automatically when switching tabs or leaving the Sound Lab.', 'ट्याब परिवर्तन गर्दा ध्वनि स्वतः बन्द हुन्छ।'))}</p>
        </div>

        <div class="flex-row" style="gap:0.75rem">
          <label class="text-xs text-muted" style="display:flex;align-items:center;gap:0.4rem;font-weight:700">
            ${escapeHtml(t('Vol', 'ध्वनि'))}
            <input type="range" id="baja-vol" min="0.15" max="1" step="0.05" value="${volume}" style="width:92px" />
          </label>
          <button type="button" class="btn btn-sm btn-primary" id="baja-stop-all" disabled>
            ■ ${escapeHtml(t('Stop Audio', 'ध्वनि रोक्नुहोस्'))}
          </button>
        </div>
      </div>

      <div class="mt-1" style="background:var(--bg-subtle);border:1px solid var(--border);border-radius:var(--radius-sm);padding:0.45rem 0.65rem">
        <svg id="baja-spectrum-svg" viewBox="0 0 360 72" style="width:100%;max-height:76px;display:block" role="img" aria-label="Live synthetic audio frequency spectrum bars">
          <defs>
            <linearGradient id="bajaSpecGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stop-color="#9e3528" />
              <stop offset="55%" stop-color="#a67212" />
              <stop offset="100%" stop-color="#243c7a" />
            </linearGradient>
          </defs>
          <line x1="8" y1="65" x2="352" y2="65" stroke="var(--border-strong)" stroke-width="1" />
          ${barSvgRects}
        </svg>
      </div>
    </div>

    <!-- Filter & Export Bar -->
    <div class="filter-bar">
      <div class="field">
        <label for="liv-baja-prov">${escapeHtml(t('Stronghold Province', 'प्रमुख प्रदेश'))}</label>
        <select id="liv-baja-prov">
          <option value="all">${escapeHtml(t('All 7 Provinces (10 Baja Families)', 'सबै ७ प्रदेश (१० बाजा परिवार)'))}</option>
          ${PROVINCES.map((p) => `<option value="${p}">${escapeHtml(p)}</option>`).join('')}
        </select>
      </div>
      <div class="field">
        <label for="liv-baja-search">${escapeHtml(t('Search Instrument / Custodian / Genre', 'बाजा, समुदाय वा विधा खोज्नुहोस्'))}</label>
        <input type="text" id="liv-baja-search" placeholder="${escapeHtml(t('e.g. Sarangi, Damphu, Deuda, Khari, 32 pegs…', 'जस्तै: सारङ्गी, डम्फु, देउडा, मादल…'))}" />
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-sm" id="liv-baja-csv">⬇ CSV</button>
        <button type="button" class="btn btn-sm" id="liv-baja-json">⬇ JSON</button>
      </div>
    </div>

    <!-- 10 Traditional Instruments Cards Grid -->
    <div class="grid-2 mb-2" id="liv-baja-grid"></div>

    <!-- 10-Instrument Geographic Stronghold Map + Archival Partners -->
    <div class="split-60-40">
      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('10 Traditional Baja Stronghold Map', '१० परम्परागत बाजाहरूको भौगोलिक केन्द्र मानचित्र'))}</h3>
            <p class="card-subtitle">${escapeHtml(t('Click any stronghold marker to play or inspect its synthetic cadence.', 'ध्वनि सुन्न वा विवरण हेर्न कुनै पनि पिनमा क्लिक गर्नुहोस्।'))}</p>
          </div>
        </div>
        <div id="liv-baja-map"></div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h3 class="card-title">${escapeHtml(t('Authentic Ethnomusicological Archival Partners', 'प्रामाणिक लोक संगीत अभिलेख साझेदार संस्थाहरू'))}</h3>
            <p class="card-subtitle">${escapeHtml(t('Direct links to verified open recordings, field films & museum collections.', 'वास्तविक फिल्ड रेकर्डिङ, सङ्ग्रहालय र अनुसन्धान अभिलेखहरू।'))}</p>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.65rem">
          ${partners
            .map(
              (p) => `
              <div style="background:var(--bg-subtle);padding:0.75rem 0.85rem;border-radius:var(--radius-sm);border:1px solid var(--border)">
                <div class="flex-between">
                  <strong class="text-sm">${escapeHtml(p.name)}</strong>
                  <a class="badge badge-lapis" href="${escapeHtml(p.url)}" target="_blank" rel="noopener">${escapeHtml(t('Open Archive ↗', 'अभिलेख खोल्नुहोस् ↗'))}</a>
                </div>
                <div class="text-xs text-muted mt-1">${escapeHtml(p.location)} · ${escapeHtml(p.lead)}</div>
                <p class="text-xs mt-1" style="margin-bottom:0">${escapeHtml(p.scope)}</p>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  const nowTitleEl = root.querySelector('#baja-now-playing');
  const nowCadenceEl = root.querySelector('#baja-now-cadence');
  const stopAllBtn = root.querySelector('#baja-stop-all');
  const volInput = root.querySelector('#baja-vol');
  const specSvg = root.querySelector('#baja-spectrum-svg');
  const specBars = Array.from(specSvg.querySelectorAll('[data-sbar]'));

  function resetSpectrumBars() {
    specBars.forEach((rect) => {
      rect.setAttribute('y', '58');
      rect.setAttribute('height', '6');
    });
  }

  function updateConsoleIdle() {
    activeInstId = null;
    nowTitleEl.textContent = t(
      'Select any of the 10 Baja below to audition its synthetic cadence',
      'कृत्रिम ताल वा धुन सुन्न तलका १० मध्ये कुनै बाजा छान्नुहोस्'
    );
    nowCadenceEl.textContent = t(
      'Audio stops automatically when switching tabs or leaving the Sound Lab.',
      'ट्याब परिवर्तन गर्दा ध्वनि स्वतः बन्द हुन्छ।'
    );
    stopAllBtn.disabled = true;
    resetSpectrumBars();
    updatePlayButtonStates();
    if (mapApi) mapApi.update({ points: buildBajaPoints(getFilteredInstruments()) });
  }

  function updatePlayButtonStates() {
    root.querySelectorAll('[data-play-baja]').forEach((btn) => {
      const id = btn.dataset.playBaja;
      const isPlaying = activeInstId === id;
      btn.className = isPlaying ? 'btn btn-sm btn-gold' : 'btn btn-sm btn-primary';
      btn.innerHTML = isPlaying
        ? `■ ${escapeHtml(t('Stop Synthetic Demo', 'ध्वनि रोक्नुहोस्'))}`
        : `▶ ${escapeHtml(t('Play Synthetic Cadence / Timbre', 'कृत्रिम ताल / धुन बजाउनुहोस्'))}`;
      const card = btn.closest('[data-baja-card]');
      if (card) {
        card.style.borderColor = isPlaying ? 'var(--gold)' : '';
        card.style.boxShadow = isPlaying ? '0 0 0 2px var(--gold-soft)' : '';
      }
    });
  }

  function toggleInstrumentPlay(inst) {
    if (activeInstId === inst.id) {
      stopBajaAudio();
      return;
    }
    const started = startBajaSynth(inst, {
      volume,
      onFrame: (freqData) => {
        if (!specSvg.isConnected) return false;
        const binStep = Math.max(1, Math.floor(freqData.length / BAR_COUNT));
        for (let i = 0; i < BAR_COUNT; i++) {
          const val = freqData[Math.min(freqData.length - 1, i * binStep)] || 0;
          const h = Math.max(6, Math.round((val / 255) * 56));
          specBars[i].setAttribute('height', String(h));
          specBars[i].setAttribute('y', String(64 - h));
        }
        return true;
      },
      onStop: () => {
        if (root.isConnected) updateConsoleIdle();
      },
    });

    if (started) {
      activeInstId = inst.id;
      nowTitleEl.textContent = `▶ ${inst.name} (${inst.nepali}) — ${t('Synthetic Pedagogy Demo', 'कृत्रिम ध्वनि अभ्यास')}`;
      nowCadenceEl.textContent = inst.cadenceSummary || inst.acoustics;
      stopAllBtn.disabled = false;
      updatePlayButtonStates();
      if (mapApi) mapApi.update({ points: buildBajaPoints(getFilteredInstruments()) });
    }
  }

  stopAllBtn.addEventListener('click', () => stopBajaAudio());
  volInput.addEventListener('input', () => {
    volume = Number(volInput.value);
    if (audioSession && audioSession.masterGain && audioSession.ctx) {
      audioSession.masterGain.gain.setTargetAtTime(volume, audioSession.ctx.currentTime, 0.03);
    }
  });

  function getFilteredInstruments() {
    const q = searchQuery.trim().toLowerCase();
    return instruments.filter((inst) => {
      if (!matchesProvince(inst, selectedProv)) return false;
      if (q) {
        const hay = `${inst.name} ${inst.nepali} ${inst.organology} ${inst.custodians} ${inst.stronghold} ${inst.construction} ${inst.acoustics} ${(inst.genres || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderBajaGrid(list) {
    const grid = root.querySelector('#liv-baja-grid');
    if (!list.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${escapeHtml(t('No instruments match current filters.', 'कुनै बाजा भेटिएन।'))}</div>`;
      return;
    }

    grid.innerHTML = list
      .map((inst) => {
        const isPlaying = activeInstId === inst.id;
        return `
          <article class="card" data-baja-card="${escapeHtml(inst.id)}" style="margin-top:0;${isPlaying ? 'border-color:var(--gold);box-shadow:0 0 0 2px var(--gold-soft)' : ''}">
            <div class="flex-between mb-1">
              <span class="badge badge-lapis">${escapeHtml(inst.hornbostelSachs || 'Traditional')}</span>
              <span class="badge badge-muted">${escapeHtml(inst.province)} · ${escapeHtml(inst.stronghold.split('&')[0].trim())}</span>
            </div>

            <div class="flex-between mb-1">
              <div>
                <h3 style="font-family:var(--font-display);font-size:1.06rem;margin-bottom:0.1rem">${escapeHtml(inst.name)}</h3>
                <div class="text-xs text-muted">${escapeHtml(inst.nepali)}</div>
              </div>
              <button type="button" class="btn btn-sm ${isPlaying ? 'btn-gold' : 'btn-primary'}" data-play-baja="${escapeHtml(inst.id)}">
                ${isPlaying ? `■ ${escapeHtml(t('Stop Synthetic Demo', 'ध्वनि रोक्नुहोस्'))}` : `▶ ${escapeHtml(t('Play Synthetic Cadence / Timbre', 'कृत्रिम ताल / धुन बजाउनुहोस्'))}`}
              </button>
            </div>

            <div class="text-xs mb-1"><strong>${escapeHtml(t('Organology', 'वाद्ययन्त्र वर्ग'))}:</strong> ${escapeHtml(inst.organology)}</div>
            <div class="text-xs mb-1"><strong>${escapeHtml(t('Custodians', 'संरक्षक समुदाय'))}:</strong> ${escapeHtml(inst.custodians)}</div>
            <p class="text-xs mt-1" style="margin-bottom:0.4rem"><strong>${escapeHtml(t('Construction', 'निर्माण'))}:</strong> ${escapeHtml(inst.construction)}</p>
            <p class="text-xs" style="margin-bottom:0.55rem"><strong>${escapeHtml(t('Acoustics', 'ध्वनि विशेषता'))}:</strong> ${escapeHtml(inst.acoustics)}</p>

            <div class="chip-row">
              ${(inst.genres || []).map((g) => `<span class="badge badge-terracotta">${escapeHtml(g)}</span>`).join('')}
            </div>
          </article>
        `;
      })
      .join('');

    grid.querySelectorAll('[data-play-baja]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const inst = instruments.find((x) => x.id === btn.dataset.playBaja);
        if (inst) toggleInstrumentPlay(inst);
      });
    });
  }

  function buildBajaPoints(list) {
    return spreadOverlappingPins(list).map((inst) => ({
      lon: inst._plotLon,
      lat: inst._plotLat,
      color: activeInstId === inst.id ? '#a67212' : '#243c7a',
      radius: activeInstId === inst.id ? 7.5 : 5.8,
      label: inst.name.split('(')[0].split('&')[0].trim(),
      showLabel: true,
      tooltipHtml: `
        <strong>${escapeHtml(inst.name)}</strong><br/>
        <span style="color:var(--ink-muted)">${escapeHtml(inst.nepali)}</span><br/>
        <span>${escapeHtml(inst.stronghold)}</span><br/>
        <span class="text-xs">${escapeHtml(t('Click pin to play synthetic demo', 'कृत्रिम धुन सुन्न पिनमा क्लिक गर्नुहोस्'))}</span>
      `,
      onClick: () => {
        toggleInstrumentPlay(inst);
      },
    }));
  }

  async function refreshBaja() {
    const list = getFilteredInstruments();
    renderBajaGrid(list);

    const mapConfig = {
      colorByDistrict: (p) => {
        const pNorm = normProv(p.province);
        if (selectedProv !== 'all' && pNorm !== selectedProv) return 'var(--bg-subtle)';
        return PROVINCE_COLORS[pNorm] || '#e7dfd3';
      },
      points: buildBajaPoints(list),
      legend: [
        { color: '#243c7a', label: t('Baja Stronghold Hub', 'बाजा प्रमुख केन्द्र') },
        { color: '#a67212', label: t('Currently Auditioning', 'अहिले बजिरहेको') },
      ],
    };

    if (!mapApi) {
      mapApi = await createNepalMap(root.querySelector('#liv-baja-map'), mapConfig);
    } else {
      mapApi.update(mapConfig);
    }
  }

  root.querySelector('#liv-baja-prov').addEventListener('change', (e) => {
    selectedProv = e.target.value;
    refreshBaja();
  });
  root.querySelector('#liv-baja-search').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    refreshBaja();
  });

  root.querySelector('#liv-baja-csv').addEventListener('click', () => {
    const rows = getFilteredInstruments().map((inst) => ({
      id: inst.id,
      name: inst.name,
      nepali: inst.nepali,
      organology: inst.organology,
      hornbostelSachs: inst.hornbostelSachs,
      custodians: inst.custodians,
      province: inst.province,
      stronghold: inst.stronghold,
      lat: inst.lat,
      lon: inst.lon,
      construction: inst.construction,
      acoustics: inst.acoustics,
      genres: (inst.genres || []).join('; '),
      synthProfile: inst.synthProfile,
    }));
    downloadCSV('dharohar_nepal_instruments_10.csv', rows);
  });
  root.querySelector('#liv-baja-json').addEventListener('click', () => {
    downloadJSON('dharohar_nepal_instruments_10.json', {
      pedagogyDisclaimer: bajaData.pedagogyDisclaimer,
      archivalPartners: bajaData.archivalPartners,
      instruments: getFilteredInstruments(),
    });
  });

  await refreshBaja();
}
