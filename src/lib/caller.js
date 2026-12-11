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
    // 1. Try online Tamil TTS audio (works on ALL phones without needing offline Tamil voice pack)
    if (typeof Audio !== 'undefined') {
      const playedOnline = await new Promise((resolve) => {
        try {
          const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ta&client=tw-ob&q=${encodeURIComponent(tamilText)}`;
          const audio = new Audio(url);
          audio.volume = 1.0;
          const timer = setTimeout(() => {
            audio.pause();
            resolve(false);
          }, 6000);
          audio.onended = () => {
            clearTimeout(timer);
            resolve(true);
          };
          audio.onerror = () => {
            clearTimeout(timer);
            resolve(false);
          };
          audio.play().catch(() => {
            clearTimeout(timer);
            resolve(false);
          });
        } catch {
          resolve(false);
        }
      });
      if (playedOnline) return;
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
      const hasTamil = voices.some((v) => v.lang?.toLowerCase().startsWith('ta'));

      await new Promise((resolve) => {
        const utter = new SpeechSynthesisUtterance(hasTamil ? tamilText : englishText);
        utter.lang = hasTamil ? 'ta-IN' : 'en-IN';
        utter.volume = 1.0;
        utter.rate = 0.95;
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
