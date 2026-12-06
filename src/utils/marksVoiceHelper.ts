/**
 * Voice Announcement Helper for Marks Entry (Web Speech API)
 * Announces Class, Subject, and Active Exam (FA-1..SA-2, Part B, Attendance)
 * in Kannada (kn-IN) when available, with automatic Indian English (en-IN) fallback.
 */

export type MarksExamKey =
  | 'fa1'
  | 'fa2'
  | 'sa1'
  | 'fa3'
  | 'fa4'
  | 'sa2'
  | 'total100'
  | 'partB'
  | 'attendance'
  | null;

export interface ExamDisplayMeta {
  code: Exclude<MarksExamKey, null>;
  labelKn: string;
  labelEn: string;
  spokenKn: string;
  spokenEn: string;
}

export const EXAM_META_MAP: Record<Exclude<MarksExamKey, null>, ExamDisplayMeta> = {
  fa1: {
    code: 'fa1',
    labelKn: 'FA-1 (ರೂಪಣಾತ್ಮಕ 1)',
    labelEn: 'FA-1',
    spokenKn: 'ಎಫ್ ಎ ಒಂದು',
    spokenEn: 'F A 1',
  },
  fa2: {
    code: 'fa2',
    labelKn: 'FA-2 (ರೂಪಣಾತ್ಮಕ 2)',
    labelEn: 'FA-2',
    spokenKn: 'ಎಫ್ ಎ ಎರಡು',
    spokenEn: 'F A 2',
  },
  sa1: {
    code: 'sa1',
    labelKn: 'SA-1 (ಸಂಕಲನಾತ್ಮಕ 1)',
    labelEn: 'SA-1',
    spokenKn: 'ಎಸ್ ಎ ಒಂದು',
    spokenEn: 'S A 1',
  },
  fa3: {
    code: 'fa3',
    labelKn: 'FA-3 (ರೂಪಣಾತ್ಮಕ 3)',
    labelEn: 'FA-3',
    spokenKn: 'ಎಫ್ ಎ ಮೂರು',
    spokenEn: 'F A 3',
  },
  fa4: {
    code: 'fa4',
    labelKn: 'FA-4 (ರೂಪಣಾತ್ಮಕ 4)',
    labelEn: 'FA-4',
    spokenKn: 'ಎಫ್ ಎ ನಾಲ್ಕು',
    spokenEn: 'F A 4',
  },
  sa2: {
    code: 'sa2',
    labelKn: 'SA-2 (ಸಂಕಲನಾತ್ಮಕ 2)',
    labelEn: 'SA-2',
    spokenKn: 'ಎಸ್ ಎ ಎರಡು',
    spokenEn: 'S A 2',
  },
  total100: {
    code: 'total100',
    labelKn: 'ಒಟ್ಟು 100 ಅಂಕಗಳು',
    labelEn: 'Total 100 Marks',
    spokenKn: 'ಒಟ್ಟು ನೂರು ಅಂಕಗಳ',
    spokenEn: 'Total 100 Marks',
  },
  partB: {
    code: 'partB',
    labelKn: 'ಪಾರ್ಟ್-ಬಿ (ಸಹಪಠ್ಯ)',
    labelEn: 'Part-B (Co-Scholastic)',
    spokenKn: 'ಪಾರ್ಟ್ ಬಿ ಸಹಪಠ್ಯ',
    spokenEn: 'Part B Co-Scholastic',
  },
  attendance: {
    code: 'attendance',
    labelKn: 'ಹಾಜರಾತಿ',
    labelEn: 'Attendance',
    spokenKn: 'ಹಾಜರಾತಿ',
    spokenEn: 'Attendance',
  },
};

export const isSpeechSynthesisSupported = (): boolean => {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
};

let lastSpokenSignature = '';
let lastSpokenTime = 0;

/**
 * Inspects a focused input/select element inside the Page 1 marks entry tables
 * and identifies which exam column the teacher is entering.
 */
export const detectExamFromElement = (target: EventTarget | null): MarksExamKey => {
  if (!target || !(target instanceof HTMLElement)) return null;
  if (!['INPUT', 'SELECT'].includes(target.tagName)) return null;

  const title = (target.getAttribute('title') || '').toLowerCase();
  const aria = (target.getAttribute('aria-label') || '').toLowerCase();
  const name = (target.getAttribute('name') || '').toLowerCase();
  const dataExam = (target.getAttribute('data-exam') || '').toLowerCase();
  const combined = `${dataExam} ${title} ${aria} ${name}`;

  if (/\bfa\s*-?\s*1\b/.test(combined)) return 'fa1';
  if (/\bfa\s*-?\s*2\b/.test(combined)) return 'fa2';
  if (/\bsa\s*-?\s*1\b/.test(combined)) return 'sa1';
  if (/\bfa\s*-?\s*3\b/.test(combined)) return 'fa3';
  if (/\bfa\s*-?\s*4\b/.test(combined)) return 'fa4';
  if (/\bsa\s*-?\s*2\b/.test(combined)) return 'sa2';
  if (/100|total|grand/.test(combined)) return 'total100';
  if (/attendance|ಹಾಜರಾತಿ|working|present|sem\s*1\s*att|sem\s*2\s*att/.test(combined)) return 'attendance';
  if (/part\s*-?\s*b|co-?scholastic|grade|art|work|health|physical|ict|computer|ಸಹಪಠ್ಯ|ಶ್ರೇಣಿ/.test(combined)) {
    return 'partB';
  }

  // Fallback: inspect closest table banner / section heading
  const sectionCard = target.closest('.rounded-2xl');
  if (sectionCard) {
    const headerText = (sectionCard.firstElementChild?.textContent || '').toLowerCase();
    if (/attendance|ಹಾಜರಾತಿ/.test(headerText)) return 'attendance';
    if (/part[\s-]*b|co-?scholastic|ಸಹಪಠ್ಯ/.test(headerText)) return 'partB';
  }

  return null;
};

const pickBestVoice = (
  voices: SpeechSynthesisVoice[],
  preferKannada: boolean
): { voice: SpeechSynthesisVoice | null; useKannadaScript: boolean } => {
  if (preferKannada) {
    const knVoice =
      voices.find((v) => v.lang.toLowerCase() === 'kn-in') ||
      voices.find((v) => v.lang.toLowerCase().startsWith('kn')) ||
      voices.find((v) => v.name.toLowerCase().includes('kannada'));
    if (knVoice) {
      return { voice: knVoice, useKannadaScript: true };
    }
  }

  const enInVoice =
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en')) ||
    voices[0] ||
    null;

  return { voice: enInVoice, useKannadaScript: false };
};

export interface SpeakMarksParams {
  classStandard: string;
  subjectCode: string;
  subjectNameKn: string;
  subjectNameEn: string;
  exam: MarksExamKey;
  schoolMedium: string;
  enabled: boolean;
  force?: boolean;
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioToken = 0;
const clientTtsBlobCache = new Map<string, string>();
const inFlightClientTts = new Map<string, Promise<string | null>>();
const staticAudioBlobCache = new Map<string, string>();
const inFlightStaticAudio = new Map<string, Promise<string | null>>();
const TTS_COOLDOWN_STORAGE_KEY = 'srms_server_tts_cooldown_until';

const getServerTtsCooldownUntil = (): number => {
  try {
    const raw = window.sessionStorage.getItem(TTS_COOLDOWN_STORAGE_KEY);
    return raw ? Number(raw) || 0 : 0;
  } catch {
    return 0;
  }
};

const setServerTtsCooldownMs = (ms: number): void => {
  const clamped = Math.max(60_000, Math.min(ms, 3 * 60 * 60 * 1000));
  const until = Date.now() + clamped;
  try {
    window.sessionStorage.setItem(TTS_COOLDOWN_STORAGE_KEY, String(until));
  } catch {
    // ignore storage errors
  }
};

const isServerTtsInCooldown = (): boolean => Date.now() < getServerTtsCooldownUntil();

export const stopMarksSpeech = (): void => {
  activeAudioToken += 1;
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.onplay = null;
    } catch {
      // ignore audio stop errors
    }
    activeAudioEl = null;
  }
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore speech cancel errors
  }
};

export const speakMarksContext = ({
  classStandard,
  subjectCode,
  subjectNameKn,
  subjectNameEn,
  exam,
  schoolMedium,
  enabled,
  force = false,
}: SpeakMarksParams): void => {
  if (!enabled || !isSpeechSynthesisSupported()) return;

  const signature = `${classStandard}|${subjectCode}|${exam || 'open'}`;
  const now = Date.now();
  if (!force && signature === lastSpokenSignature && now - lastSpokenTime < 3500) {
    return;
  }
  lastSpokenSignature = signature;
  lastSpokenTime = now;

  const synth = window.speechSynthesis;
  const preferKannada = schoolMedium === 'Kannada' || !schoolMedium;

  const runSpeak = () => {
    try {
      const voices = synth.getVoices();
      const { voice, useKannadaScript } = pickBestVoice(voices, preferKannada);

      const examMeta = exam ? EXAM_META_MAP[exam] : null;

      let utteranceText: string;
      let langCode: string;

      if (useKannadaScript) {
        langCode = 'kn-IN';
        if (examMeta) {
          if (exam === 'attendance') {
            utteranceText = `${classStandard}ನೇ ತರಗತಿ, ವಿದ್ಯಾರ್ಥಿಗಳ ಹಾಜರಾತಿ ನಮೂದಿಸಲಾಗುತ್ತಿದೆ.`;
          } else if (exam === 'partB') {
            utteranceText = `${classStandard}ನೇ ತರಗತಿ, ಪಾರ್ಟ್ ಬಿ ಸಹಪಠ್ಯ ಶ್ರೇಣಿಗಳನ್ನು ನಮೂದಿಸಲಾಗುತ್ತಿದೆ.`;
          } else {
            utteranceText = `${classStandard}ನೇ ತರಗತಿ, ${subjectNameKn} ವಿಷಯದ, ${examMeta.spokenKn} ಪರೀಕ್ಷೆಯ ಅಂಕಗಳನ್ನು ನಮೂದಿಸಲಾಗುತ್ತಿದೆ.`;
          }
        } else {
          utteranceText = `${classStandard}ನೇ ತರಗತಿ, ${subjectNameKn} ವಿಷಯದ ಅಂಕ ನಮೂದು.`;
        }
      } else {
        langCode = voice?.lang || 'en-IN';
        if (examMeta) {
          if (exam === 'attendance') {
            utteranceText = `Class ${classStandard}, entering student attendance.`;
          } else if (exam === 'partB') {
            utteranceText = `Class ${classStandard}, entering Part B co-scholastic grades.`;
          } else {
            utteranceText = `Class ${classStandard}, ${subjectNameEn}, entering ${examMeta.spokenEn} marks.`;
          }
        } else {
          utteranceText = `Class ${classStandard}, ${subjectNameEn} marks entry.`;
        }
      }

      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(utteranceText);
      utterance.lang = langCode;
      if (voice) {
        utterance.voice = voice;
      }
      utterance.rate = 0.96;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      synth.speak(utterance);
    } catch {
      // Ignore browser autoplay or speech synthesis exceptions gracefully
    }
  };

  if (synth.getVoices().length === 0) {
    let spoken = false;
    const onVoicesChanged = () => {
      if (spoken) return;
      spoken = true;
      synth.removeEventListener?.('voiceschanged', onVoicesChanged);
      runSpeak();
    };
    synth.addEventListener?.('voiceschanged', onVoicesChanged);
    setTimeout(() => {
      if (!spoken) {
        spoken = true;
        synth.removeEventListener?.('voiceschanged', onVoicesChanged);
        runSpeak();
      }
    }, 350);
  } else {
    runSpeak();
  }
};

/**
 * Voice Assistant prompt spoken when Transfer Certificate (TC) opens:
 * Reminds the user to carefully review, edit, and confirm all TC details before printing.
 */
export const speakTcEditConfirmPrompt = (
  docLang: 'kn' | 'en',
  _studentName?: string
): void => {
  if (!isSpeechSynthesisSupported()) return;

  const synth = window.speechSynthesis;
  const preferKannada = docLang === 'kn';

  const runSpeak = () => {
    try {
      const voices = synth.getVoices();
      const { voice, useKannadaScript } = pickBestVoice(voices, preferKannada);

      let text: string;
      let langCode: string;

      if (useKannadaScript) {
        langCode = 'kn-IN';
        text =
          'ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ ತೆರೆಯಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಇದರಲ್ಲಿರುವ ಎಲ್ಲಾ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ, ಅಗತ್ಯವಿದ್ದರೆ ಎಡಿಟ್ ಮಾಡಿ ಮತ್ತು ಮುದ್ರಿಸುವ ಮುನ್ನ ದೃಢೀಕರಿಸಿ.';
      } else {
        langCode = voice?.lang || 'en-IN';
        text =
          'Transfer Certificate opened. Please review and edit all details carefully, then confirm before printing.';
      }

      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langCode;
      if (voice) utterance.voice = voice;
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;
      synth.speak(utterance);
    } catch {
      // Ignore speech synthesis autoplay or runtime errors
    }
  };

  if (synth.getVoices().length === 0) {
    let spoken = false;
    const onVoicesChanged = () => {
      if (spoken) return;
      spoken = true;
      synth.removeEventListener?.('voiceschanged', onVoicesChanged);
      runSpeak();
    };
    synth.addEventListener?.('voiceschanged', onVoicesChanged);
    setTimeout(() => {
      if (!spoken) {
        spoken = true;
        synth.removeEventListener?.('voiceschanged', onVoicesChanged);
        runSpeak();
      }
    }, 350);
  } else {
    runSpeak();
  }
};

/**
 * Speaks an AI assistant answer cleanly in Kannada (if text contains Kannada script)
 * or Indian English, stripping markdown symbols before reading aloud.
 */
export const speakAssistantText = (rawText: string, preferredLang: 'kn' | 'en' = 'kn'): void => {
  if (!isSpeechSynthesisSupported() || !rawText.trim()) return;

  const cleanText = rawText
    .replace(/\*\*/g, '')
    .replace(/[`#_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 700);

  if (!cleanText) return;

  const hasKannadaChars = /[\u0C80-\u0CFF]/.test(cleanText);
  const synth = window.speechSynthesis;

  const runSpeak = () => {
    try {
      const voices = synth.getVoices();
      const { voice } = pickBestVoice(voices, hasKannadaChars || preferredLang === 'kn');
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = hasKannadaChars ? 'kn-IN' : voice?.lang || 'en-IN';
      if (voice) utterance.voice = voice;
      utterance.rate = 0.97;
      utterance.volume = 1.0;
      synth.speak(utterance);
    } catch {
      // ignore
    }
  };

  if (synth.getVoices().length === 0) {
    setTimeout(runSpeak, 250);
  } else {
    runSpeak();
  }
};

export interface VoicePlaybackCallbacks {
  onStart?: () => void;
  onProgress?: (fraction: number) => void;
  onEnd?: () => void;
  onAutoplayBlocked?: () => void;
}

const GUIDE_STYLE_KN =
  'Natural, clear, steady, warm Kannada school teacher speaking in pure Kannada at a comfortable medium conversational pace without dragging words';
const GUIDE_STYLE_EN =
  'Natural, clear, steady, friendly Indian English school teacher explaining step by step at a comfortable medium pace';

const base64WavToObjectUrl = (base64: string, mimeType = 'audio/wav'): string => {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
};

const fetchAndCacheTtsUrl = async (text: string, style: string): Promise<string | null> => {
  const cacheKey = `${style}|${text}`;
  const cached = clientTtsBlobCache.get(cacheKey);
  if (cached) return cached;

  if (isServerTtsInCooldown()) {
    return null;
  }

  const existing = inFlightClientTts.get(cacheKey);
  if (existing) return existing;

  const requestPromise = (async (): Promise<string | null> => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 14000);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, style, voiceName: 'Kore' }),
        signal: controller.signal,
      });
      if (!res.ok) {
        if (res.status === 429 || res.status === 503) {
          setServerTtsCooldownMs(15 * 60 * 1000);
        }
        return null;
      }
      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        fallbackToBrowser?: boolean;
        retryAfterMs?: number;
      };
      if (data.fallbackToBrowser || !data.audioBase64) {
        if (data.fallbackToBrowser) {
          setServerTtsCooldownMs(data.retryAfterMs || 15 * 60 * 1000);
        }
        return null;
      }
      const objectUrl = base64WavToObjectUrl(data.audioBase64, data.mimeType || 'audio/wav');
      clientTtsBlobCache.set(cacheKey, objectUrl);
      return objectUrl;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timeoutId);
    }
  })();

  inFlightClientTts.set(cacheKey, requestPromise);
  requestPromise.finally(() => {
    if (inFlightClientTts.get(cacheKey) === requestPromise) {
      inFlightClientTts.delete(cacheKey);
    }
  });

  return requestPromise;
};

const fetchAndCacheStaticAudioUrl = async (staticUrl: string): Promise<string | null> => {
  const cached = staticAudioBlobCache.get(staticUrl);
  if (cached) return cached;

  const existing = inFlightStaticAudio.get(staticUrl);
  if (existing) return existing;

  const requestPromise = (async (): Promise<string | null> => {
    try {
      const res = await fetch(staticUrl, { cache: 'force-cache' });
      if (!res.ok) return null;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType && !contentType.startsWith('audio/') && !contentType.includes('octet-stream')) {
        return null;
      }
      const blob = await res.blob();
      if (!blob || blob.size < 1000) return null;
      const objectUrl = URL.createObjectURL(blob);
      staticAudioBlobCache.set(staticUrl, objectUrl);
      return objectUrl;
    } catch {
      return null;
    }
  })();

  inFlightStaticAudio.set(staticUrl, requestPromise);
  requestPromise.finally(() => {
    if (inFlightStaticAudio.get(staticUrl) === requestPromise) {
      inFlightStaticAudio.delete(staticUrl);
    }
  });

  return requestPromise;
};

/** Silently pre-fetches the next tutorial slide's audio into cache (static file first, or server TTS if quota available) */
export const prefetchGuideNarration = (
  text: string,
  lang: 'kn' | 'en' = 'kn',
  staticAudioUrl?: string
): void => {
  if (staticAudioUrl) {
    if (!staticAudioBlobCache.has(staticAudioUrl) && !inFlightStaticAudio.has(staticAudioUrl)) {
      void fetchAndCacheStaticAudioUrl(staticAudioUrl);
    }
    return;
  }
  if (isServerTtsInCooldown()) return;
  const cleanText = text.trim();
  if (!cleanText) return;
  const style = lang === 'kn' ? GUIDE_STYLE_KN : GUIDE_STYLE_EN;
  const cacheKey = `${style}|${cleanText}`;
  if (clientTtsBlobCache.has(cacheKey) || inFlightClientTts.has(cacheKey)) return;
  void fetchAndCacheTtsUrl(cleanText, style);
};

/**
 * Plays pre-mastered static guide audio (when provided) or natural Gemini TTS audio from /api/tts
 * via HTMLAudioElement with real-time progress reporting.
 * Falls back gracefully to Web Speech API if offline and no static clip is available.
 */
const playServerTtsWithFallback = async ({
  text,
  style,
  fallbackLang,
  fallbackRate = 0.94,
  audioPlaybackRate = 1.0,
  staticAudioUrl,
  callbacks,
}: {
  text: string;
  style: string;
  fallbackLang: 'kn-IN' | 'en-IN';
  fallbackRate?: number;
  audioPlaybackRate?: number;
  staticAudioUrl?: string;
  callbacks?: VoicePlaybackCallbacks;
}): Promise<void> => {
  stopMarksSpeech();
  const myToken = activeAudioToken;

  const playWebSpeechFallback = () => {
    if (myToken !== activeAudioToken) return;
    if (!isSpeechSynthesisSupported()) {
      callbacks?.onEnd?.();
      return;
    }

    const synth = window.speechSynthesis;
    const runFallback = () => {
      if (myToken !== activeAudioToken) return;
      try {
        const voices = synth.getVoices();
        const preferKn = fallbackLang === 'kn-IN';
        const { voice } = pickBestVoice(voices, preferKn);
        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = preferKn ? 'kn-IN' : voice?.lang || 'en-IN';
        if (voice) utterance.voice = voice;
        utterance.rate = fallbackRate;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;

        let started = false;
        let ended = false;
        let fallbackProgressInterval: number | null = null;
        let completionGuardTimer: number | null = null;
        const estimatedMs = Math.max(4200, Math.round((text.length * 72) / Math.max(0.75, fallbackRate)));

        const cleanupTimers = () => {
          if (fallbackProgressInterval !== null) {
            window.clearInterval(fallbackProgressInterval);
            fallbackProgressInterval = null;
          }
          if (completionGuardTimer !== null) {
            window.clearTimeout(completionGuardTimer);
            completionGuardTimer = null;
          }
        };

        const finishOnce = () => {
          if (ended) return;
          ended = true;
          cleanupTimers();
          if (myToken === activeAudioToken) {
            callbacks?.onProgress?.(1);
            callbacks?.onEnd?.();
          }
        };

        const beginProgressLoop = () => {
          if (started) return;
          started = true;
          const t0 = Date.now();
          if (myToken === activeAudioToken) {
            callbacks?.onStart?.();
            callbacks?.onProgress?.(0.05);
            fallbackProgressInterval = window.setInterval(() => {
              if (myToken !== activeAudioToken) {
                cleanupTimers();
                return;
              }
              const frac = Math.min(0.95, (Date.now() - t0) / estimatedMs);
              callbacks?.onProgress?.(frac);
            }, 120);
            completionGuardTimer = window.setTimeout(() => {
              if (!ended && myToken === activeAudioToken) {
                finishOnce();
              }
            }, estimatedMs + 6000);
          }
        };

        utterance.onstart = beginProgressLoop;
        utterance.onend = finishOnce;
        utterance.onerror = () => {
          if (!started && myToken === activeAudioToken) {
            callbacks?.onAutoplayBlocked?.();
          }
          finishOnce();
        };
        synth.speak(utterance);

        // Some mobile/desktop browsers speak without firing onstart promptly — start progress smoothly if needed
        window.setTimeout(() => {
          if (!started && !ended && myToken === activeAudioToken && synth.speaking) {
            beginProgressLoop();
          }
        }, 450);
      } catch {
        callbacks?.onAutoplayBlocked?.();
        callbacks?.onEnd?.();
      }
    };

    if (synth.getVoices().length === 0) {
      let called = false;
      const onVoices = () => {
        if (called) return;
        called = true;
        synth.removeEventListener?.('voiceschanged', onVoices);
        runFallback();
      };
      synth.addEventListener?.('voiceschanged', onVoices);
      setTimeout(() => {
        if (!called) {
          called = true;
          synth.removeEventListener?.('voiceschanged', onVoices);
          runFallback();
        }
      }, 300);
    } else {
      runFallback();
    }
  };

  try {
    let audioSrc: string | null = null;
    if (staticAudioUrl) {
      audioSrc = (await fetchAndCacheStaticAudioUrl(staticAudioUrl)) || staticAudioUrl;
    }
    if (!audioSrc) {
      audioSrc = await fetchAndCacheTtsUrl(text, style);
    }
    if (myToken !== activeAudioToken) return;
    if (!audioSrc) {
      playWebSpeechFallback();
      return;
    }

    const audio = new Audio(audioSrc);
    audio.playbackRate = audioPlaybackRate;
    activeAudioEl = audio;

    let ended = false;
    const finishOnce = () => {
      if (ended) return;
      ended = true;
      audio.ontimeupdate = null;
      if (activeAudioEl === audio) {
        activeAudioEl = null;
      }
      if (myToken === activeAudioToken) {
        callbacks?.onProgress?.(1);
        callbacks?.onEnd?.();
      }
    };

    audio.onplay = () => {
      if (myToken === activeAudioToken) {
        callbacks?.onStart?.();
        callbacks?.onProgress?.(0.02);
      }
    };
    audio.ontimeupdate = () => {
      if (myToken !== activeAudioToken) return;
      if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 0) {
        callbacks?.onProgress?.(Math.min(0.99, audio.currentTime / audio.duration));
      }
    };
    audio.onended = finishOnce;
    audio.onerror = () => {
      audio.ontimeupdate = null;
      if (activeAudioEl === audio) {
        activeAudioEl = null;
      }
      playWebSpeechFallback();
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      await playPromise.catch(() => {
        audio.ontimeupdate = null;
        if (activeAudioEl === audio) {
          activeAudioEl = null;
        }
        if (myToken === activeAudioToken) {
          callbacks?.onAutoplayBlocked?.();
        }
      });
    }
  } catch {
    playWebSpeechFallback();
  }
};

/**
 * Speaks the app launch welcome greeting ("Welcome to School Result Management System.
 * ಶಾಲಾ ಫಲಿತಾಂಶ ನಿರ್ವಹಣಾ ವ್ಯವಸ್ಥೆಗೆ ಸುಸ್ವಾಗತ.") completely and clearly,
 * notifying onStart, onProgress, and onEnd so the splash stays visible until finished.
 */
export const speakAppWelcomeGreeting = (callbacks?: VoicePlaybackCallbacks): void => {
  void playServerTtsWithFallback({
    text: 'Welcome to School Result Management System. ಶಾಲಾ ಫಲಿತಾಂಶ ನಿರ್ವಹಣಾ ವ್ಯವಸ್ಥೆಗೆ ಸುಸ್ವಾಗತ.',
    style:
      'Calm, warm, respectful, and crystal-clear welcoming Indian school teacher voice at a gentle relaxed pace',
    fallbackLang: 'kn-IN',
    fallbackRate: 0.85,
    audioPlaybackRate: 0.96,
    staticAudioUrl: '/audio/guides/welcome_bilingual.mp3',
    callbacks,
  });
};

/**
 * Speaks clear voice advice after a student's TC is issued, reminding the teacher
 * to delete that student from Student Database (safely preserved in Dropbox).
 */
export const speakTcIssuedDeleteStudentAdvice = (
  docLang: 'kn' | 'en' = 'kn',
  callbacks?: VoicePlaybackCallbacks
): void => {
  const isKn = docLang === 'kn';
  void playServerTtsWithFallback({
    text: isKn
      ? 'ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ ನೀಡಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಈ ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರನ್ನು ವಿದ್ಯಾರ್ಥಿ ಡಾಟಾಬೇಸ್‌ನಿಂದ ಡಿಲೀಟ್ ಮಾಡಿ. ಇದರಿಂದ ಶಾಲೆಯ ದಾಖಲಾತಿ ಮತ್ತು ಸಿ ಸಿ ಇ ಪಟ್ಟಿ ಸರಿಯಾಗಿರುತ್ತದೆ, ಹಾಗೂ ವಿದ್ಯಾರ್ಥಿಯ ದಾಖಲೆ ಡ್ರಾಪ್‌ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಸುರಕ್ಷಿತವಾಗಿರುತ್ತದೆ.'
      : 'Transfer Certificate has been issued. Please delete this student from the Student Database so your active class register stays accurate. The student record will remain safely saved in the Student Dropbox.',
    style: isKn ? GUIDE_STYLE_KN : GUIDE_STYLE_EN,
    fallbackLang: isKn ? 'kn-IN' : 'en-IN',
    fallbackRate: 0.94,
    audioPlaybackRate: 1.0,
    staticAudioUrl: isKn
      ? '/audio/guides/tc_delete_advice_kn.mp3'
      : '/audio/guides/tc_delete_advice_en.mp3',
    callbacks,
  });
};

/**
 * Speaks step-by-step tutorial narration clearly in Kannada (or English if selected)
 * at a consistent voice and medium pace synchronized directly to slide animations.
 */
export const speakSlowGuideNarration = (
  text: string,
  lang: 'kn' | 'en' = 'kn',
  callbacks?: VoicePlaybackCallbacks,
  staticAudioUrl?: string
): void => {
  const cleanText = text.trim();
  if (!cleanText) {
    callbacks?.onEnd?.();
    return;
  }

  void playServerTtsWithFallback({
    text: cleanText,
    style: lang === 'kn' ? GUIDE_STYLE_KN : GUIDE_STYLE_EN,
    fallbackLang: lang === 'kn' ? 'kn-IN' : 'en-IN',
    fallbackRate: 0.95,
    audioPlaybackRate: 1.02,
    staticAudioUrl,
    callbacks,
  });
};


