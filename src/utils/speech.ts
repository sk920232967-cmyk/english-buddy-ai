import { synthesizeSpeech } from '../api';

let currentAudio: HTMLAudioElement | null = null;

export function stopSpeaking() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function pickBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredPatterns = [
    /Aria.*Natural/i,
    /Jenny.*Natural/i,
    /Emma.*Natural/i,
    /Sonia.*Natural/i,
    /Google US English/i,
    /Google UK English Female/i,
    /Samantha/i,
    /Zira/i,
  ];

  for (const pattern of preferredPatterns) {
    const found = voices.find(
      (v) => v.lang.startsWith('en') && pattern.test(v.name)
    );
    if (found) return found;
  }

  return (
    voices.find((v) => v.lang === 'en-US') ||
    voices.find((v) => v.lang.startsWith('en')) ||
    null
  );
}

export async function speakEnglishText(
  text: string,
  options: {
    engine: 'browser' | 'gemini';
    rate?: number;
    apiKeyConfigured?: boolean;
    onStart?: () => void;
    onEnd?: () => void;
  }
) {
  stopSpeaking();
  const clean = text.trim();
  if (!clean) return;

  if (options.engine === 'gemini' && options.apiKeyConfigured) {
    try {
      options.onStart?.();
      const { audioBase64, mimeType } = await synthesizeSpeech(clean);
      const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
      audio.playbackRate = options.rate ?? 1.0;
      currentAudio = audio;
      audio.onended = () => {
        currentAudio = null;
        options.onEnd?.();
      };
      audio.onerror = () => {
        currentAudio = null;
        options.onEnd?.();
      };
      await audio.play();
      return;
    } catch (err) {
      console.warn('Gemini TTS unavailable, falling back to browser neural speech:', err);
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onEnd?.();
    return;
  }

  const utterance = new SpeechSynthesisUtterance(clean);
  const voice = pickBestEnglishVoice();
  if (voice) utterance.voice = voice;
  utterance.lang = 'en-US';
  utterance.rate = options.rate ?? 0.95;
  utterance.pitch = 1.02;

  utterance.onstart = () => options.onStart?.();
  utterance.onend = () => options.onEnd?.();
  utterance.onerror = () => options.onEnd?.();

  window.speechSynthesis.speak(utterance);
}

// Browser SpeechRecognition helper types
interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
}

export function isWebSpeechSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  );
}

export function startBrowserVoiceInput(callbacks: {
  onTranscript: (text: string, isFinal: boolean) => void;
  onError: (msg: string) => void;
  onEnd: () => void;
}): { stop: () => void } | null {
  if (!isWebSpeechSupported()) return null;

  const SpeechRecognitionCtor =
    (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

  const recognition: BrowserSpeechRecognition = new SpeechRecognitionCtor();
  recognition.lang = 'en-US';
  recognition.continuous = false;
  recognition.interimResults = true;

  recognition.onresult = (event: any) => {
    let finalTranscript = '';
    let interimTranscript = '';
    for (let i = 0; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        finalTranscript += res[0].transcript;
      } else {
        interimTranscript += res[0].transcript;
      }
    }
    const combined = `${finalTranscript} ${interimTranscript}`.trim();
    callbacks.onTranscript(combined, Boolean(finalTranscript) && !interimTranscript);
  };

  recognition.onerror = (event: any) => {
    if (event.error === 'not-allowed') {
      callbacks.onError('Microphone permission denied. Please allow microphone access in your browser.');
    } else if (event.error !== 'aborted' && event.error !== 'no-speech') {
      callbacks.onError(`Voice input error: ${event.error}`);
    }
  };

  recognition.onend = () => {
    callbacks.onEnd();
  };

  recognition.start();

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    },
  };
}
