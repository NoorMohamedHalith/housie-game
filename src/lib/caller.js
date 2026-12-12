import { getEnglishCall, getTamilCall } from './tamil.js';

let capTTS = null;
let capChecked = false;
let audioCtx = null;

export function unlockAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch {
    // ignore
  }
}

export function playFoldSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();

    // Short crisp paper-fold rustle using filtered noise
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * 0.09);
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.35));
    }

    const src = audioCtx.createBufferSource();
    src.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 1.2;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.45, audioCtx.currentTime);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    src.start();
  } catch {
    // ignore audio errors
  }
}

function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.22);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.22);
  } catch {
    // ignore audio errors
  }
}

export function playKeenSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    [587.33, 880].forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      const start = audioCtx.currentTime + idx * 0.1;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.25, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  } catch {
    // ignore
  }
}

export function playBogeySound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, audioCtx.currentTime);
    osc.frequency.linearRampToValueAtTime(110, audioCtx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.35);
  } catch {
    // ignore
  }
}

export function playWinAlert() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      const start = audioCtx.currentTime + idx * 0.1;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.3, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
  } catch {
    // ignore audio errors
  }
}

async function getCapTTS() {
  if (capChecked) return capTTS;
  capChecked = true;
  try {
    if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.()) {
      const mod = await import('@capacitor-community/text-to-speech');
      capTTS = mod.TextToSpeech;
    }
  } catch {
    capTTS = null;
  }
  return capTTS;
}

export async function speakNumber(n, { muted = false, onDuckStart, onDuckEnd } = {}) {
  if (muted) return;

  const tamilText = getTamilCall(n);
  const englishText = getEnglishCall(n);

  onDuckStart?.();
  playChime();

  try {
    // 1. Try bundled offline Tamil MP3 (public/audio/1.mp3 .. 90.mp3)
    if (typeof Audio !== 'undefined') {
      const playedFile = await new Promise((resolve) => {
        try {
          const audio = new Audio(`./audio/${n}.mp3`);
          audio.volume = 1.0;
          audio.onended = () => resolve(true);
          audio.onerror = () => resolve(false);
          audio.play().catch(() => resolve(false));
        } catch {
          resolve(false);
        }
      });
      if (playedFile) return;
    }

    const tts = await getCapTTS();
    if (tts) {
      try {
        await tts.speak({
          text: tamilText,
          lang: 'ta-IN',
          rate: 0.95,
          pitch: 1.0,
          volume: 1.0
        });
        return;
      } catch {
        try {
          await tts.speak({
            text: englishText,
            lang: 'en-IN',
            rate: 0.95,
            volume: 1.0
          });
          return;
        } catch {
          await tts.speak({
            text: String(n),
            lang: 'en-US',
            rate: 0.95,
            volume: 1.0
          });
          return;
        }
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices();
      const tamilVoice = voices.find((v) => v.lang?.toLowerCase().startsWith('ta'));

      await new Promise((resolve) => {
        const utter = new SpeechSynthesisUtterance(tamilVoice ? `${n}. ${tamilText}` : `Number ${n}`);
        if (tamilVoice) {
          utter.lang = 'ta-IN';
          utter.voice = tamilVoice;
        }
        utter.volume = 1.0;
        utter.rate = 1.0;
        utter.onend = resolve;
        utter.onerror = resolve;
        setTimeout(resolve, 4000);
        window.speechSynthesis.speak(utter);
      });
    }
  } finally {
    onDuckEnd?.();
  }
}
