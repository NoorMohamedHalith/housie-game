import { getEnglishCall, getTamilCall } from './tamil.js';

let capTTS = null;
let capChecked = false;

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
  try {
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
        await tts.speak({
          text: englishText,
          lang: 'en-IN',
          rate: 0.95
        });
        return;
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const voices = window.speechSynthesis.getVoices();
      const hasTamil = voices.some((v) => v.lang?.toLowerCase().startsWith('ta'));

      await new Promise((resolve) => {
        const utter = new SpeechSynthesisUtterance(hasTamil ? tamilText : englishText);
        utter.lang = hasTamil ? 'ta-IN' : 'en-IN';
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
