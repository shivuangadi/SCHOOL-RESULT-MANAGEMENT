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

export const stopMarksSpeech = (): void => {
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
  studentName?: string
): void => {
  if (!isSpeechSynthesisSupported()) return;

  const synth = window.speechSynthesis;
  const preferKannada = docLang === 'kn';

  const runSpeak = () => {
    try {
      const voices = synth.getVoices();
      const { voice, useKannadaScript } = pickBestVoice(voices, preferKannada);

      const cleanName = (studentName || '').trim();
      let text: string;
      let langCode: string;

      if (useKannadaScript) {
        langCode = 'kn-IN';
        text = cleanName
          ? `${cleanName} ವಿದ್ಯಾರ್ಥಿಯ ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ ತೆರೆಯಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಇದರಲ್ಲಿರುವ ಎಲ್ಲಾ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ, ಅಗತ್ಯವಿದ್ದರೆ ಎಡಿಟ್ ಮಾಡಿ ಮತ್ತು ಮುದ್ರಿಸುವ ಮುನ್ನ ದೃಢೀಕರಿಸಿ.`
          : 'ವರ್ಗಾವಣೆ ಪ್ರಮಾಣ ಪತ್ರ ತೆರೆಯಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಇದರಲ್ಲಿರುವ ಎಲ್ಲಾ ಮಾಹಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ, ಅಗತ್ಯವಿದ್ದರೆ ಎಡಿಟ್ ಮಾಡಿ ಮತ್ತು ಮುದ್ರಿಸುವ ಮುನ್ನ ದೃಢೀಕರಿಸಿ.';
      } else {
        langCode = voice?.lang || 'en-IN';
        text = cleanName
          ? `Transfer Certificate opened for ${cleanName}. Please review and edit all details carefully, then confirm before printing.`
          : 'Transfer Certificate opened. Please review and edit all details carefully, then confirm before printing.';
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

