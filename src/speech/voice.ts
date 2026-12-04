/**
 * The spirit's voice (speechSynthesis) and the optional ear (SpeechRecognition).
 * Both are Web Speech API features; every function degrades to a no-op.
 */

export function isAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** Pick a local English voice, preferring a deeper-sounding one where we can guess. */
function pickVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith('en'));
  if (voices.length === 0) return null;
  const local = voices.filter((v) => v.localService);
  const pool = local.length > 0 ? local : voices;
  const deep = pool.find((v) => /daniel|fred|ralph|male|george|arthur|gordon/i.test(v.name));
  return deep ?? pool[0] ?? null;
}

/**
 * iOS only lets a page speak after speech has started inside a user gesture,
 * so call this from the tap that opens the circle.
 */
export function unlock(): void {
  if (!isAvailable()) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  window.speechSynthesis.speak(u);
}

/**
 * Speak a telegram slowly and low. Lowercase text so "HELP" is read as a word,
 * not spelled out letter by letter.
 */
export function speak(text: string): Promise<void> {
  if (!isAvailable() || text.trim() === '') return Promise.resolve();
  return new Promise((resolve) => {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.toLowerCase());
    const voice = pickVoice();
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? 'en-GB';
    u.rate = 0.8;
    u.pitch = 0.6;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function silence(): void {
  if (isAvailable()) window.speechSynthesis.cancel();
}

// --- Voice in ---------------------------------------------------------------

interface RecognitionResultEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canListen(): boolean {
  return recognitionCtor() !== null;
}

/** Listen for one phrase. Resolves with the transcript, or '' on error or silence. */
export function listenOnce(): Promise<string> {
  const Ctor = recognitionCtor();
  if (!Ctor) return Promise.resolve('');
  return new Promise((resolve) => {
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    let heard = '';
    rec.onresult = (e) => {
      heard = e.results[0]?.[0]?.transcript ?? '';
    };
    rec.onerror = () => resolve('');
    rec.onend = () => resolve(heard);
    rec.start();
  });
}
