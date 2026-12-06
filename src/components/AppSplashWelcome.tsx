import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Volume2, ArrowRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  speakAppWelcomeGreeting,
  stopMarksSpeech,
} from '../utils/marksVoiceHelper';

interface AppSplashWelcomeProps {
  onFinish: () => void;
}

export const AppSplashWelcome: React.FC<AppSplashWelcomeProps> = ({ onFinish }) => {
  const { lang } = useLanguage();
  const [phase, setPhase] = useState<'initial' | 'zoomIn' | 'settled'>('initial');
  const [exiting, setExiting] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [needsTapForVoice, setNeedsTapForVoice] = useState(false);
  const [voiceProgress, setVoiceProgress] = useState(0);

  const finishedRef = useRef(false);
  const fallbackTimerRef = useRef<number | null>(null);
  const postSpeechTimerRef = useRef<number | null>(null);

  const clearPendingTimers = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (postSpeechTimerRef.current !== null) {
      window.clearTimeout(postSpeechTimerRef.current);
      postSpeechTimerRef.current = null;
    }
  }, []);

  const triggerExit = useCallback(
    (stopAudio = false) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      clearPendingTimers();
      if (stopAudio) {
        stopMarksSpeech();
      }
      setExiting(true);
      window.setTimeout(() => onFinish(), 380);
    },
    [clearPendingTimers, onFinish]
  );

  const startWelcomeVoice = useCallback(() => {
    clearPendingTimers();
    setNeedsTapForVoice(false);
    setVoiceProgress(4);

    // Generous safety fallback only if audio fails to start (cancelled immediately on onStart)
    fallbackTimerRef.current = window.setTimeout(() => {
      triggerExit(false);
    }, 11000);

    speakAppWelcomeGreeting({
      onStart: () => {
        setIsSpeaking(true);
        setNeedsTapForVoice(false);
        // Clear early fallback and wait cleanly for the COMPLETE English + Kannada welcome to finish
        clearPendingTimers();
        fallbackTimerRef.current = window.setTimeout(() => {
          triggerExit(false);
        }, 22000);
      },
      onProgress: (fraction) => {
        setVoiceProgress(Math.max(4, Math.min(100, Math.round(fraction * 100))));
      },
      onEnd: () => {
        setIsSpeaking(false);
        setVoiceProgress(100);
        clearPendingTimers();
        // Hold gracefully for 850ms after complete bilingual greeting finishes, then fade out
        postSpeechTimerRef.current = window.setTimeout(() => {
          triggerExit(false);
        }, 850);
      },
      onAutoplayBlocked: () => {
        setIsSpeaking(false);
        setNeedsTapForVoice(true);
        clearPendingTimers();
        // Give user plenty of time to see the zoomed icon & tap to hear full voice
        fallbackTimerRef.current = window.setTimeout(() => {
          triggerExit(false);
        }, 9500);
      },
    });
  }, [clearPendingTimers, triggerExit]);

  useEffect(() => {
    const enterTimer = window.setTimeout(() => setPhase('zoomIn'), 40);
    const settleTimer = window.setTimeout(() => setPhase('settled'), 950);

    startWelcomeVoice();

    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(settleTimer);
      clearPendingTimers();
    };
  }, [startWelcomeVoice, clearPendingTimers]);

  const isKn = lang === 'kn';

  const logoTransform =
    phase === 'initial'
      ? 'scale(0.28)'
      : phase === 'zoomIn'
      ? 'scale(1.12)'
      : 'scale(1.03)';

  return (
    <div
      onClick={() => {
        if (needsTapForVoice) {
          startWelcomeVoice();
        } else {
          triggerExit(true);
        }
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          triggerExit(true);
        } else if (e.key === 'Enter' || e.key === ' ') {
          if (needsTapForVoice) startWelcomeVoice();
          else triggerExit(true);
        }
      }}
      className={`fixed inset-0 z-[200] print:hidden flex flex-col items-center justify-center p-6 text-center cursor-pointer select-none overflow-hidden transition-opacity duration-400 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 36%, #1e3a8a 0%, #0f172a 60%, #020617 100%)',
      }}
      aria-label="Welcome to School Result Management System"
    >
      {/* Expanding luminous rings behind zoomed app icon */}
      <div
        className="pointer-events-none absolute w-[480px] h-[480px] sm:w-[640px] sm:h-[640px] rounded-full border border-amber-300/15"
        style={{
          transform: phase === 'initial' ? 'scale(0.4)' : 'scale(1.06)',
          opacity: phase === 'initial' ? 0 : 1,
          transition: 'all 1050ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
      <div
        className="pointer-events-none absolute w-[340px] h-[340px] sm:w-[460px] sm:h-[460px] rounded-full border border-sky-300/25"
        style={{
          transform: phase === 'initial' ? 'scale(0.35)' : 'scale(1.02)',
          opacity: phase === 'initial' ? 0 : 1,
          transition: 'all 880ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />

      {/* Centered Zooming App Icon & Welcome Note */}
      <div className="relative z-10 flex flex-col items-center max-w-xl">
        {/* Large Zoom-In Official App Icon */}
        <div
          className="relative mb-7"
          style={{
            opacity: phase === 'initial' ? 0 : 1,
            transform: logoTransform,
            transition: 'transform 850ms cubic-bezier(0.22, 1.28, 0.36, 1), opacity 500ms ease-out',
          }}
        >
          <div className="absolute -inset-6 rounded-full bg-amber-400/25 blur-2xl animate-pulse" />
          <div className="relative w-44 h-44 sm:w-64 sm:h-64 rounded-full p-2 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-700 shadow-[0_24px_70px_rgba(251,191,36,0.35)]">
            <img
              src="/srms_logo.png"
              alt="School Result Management System Logo"
              className="w-full h-full rounded-full object-cover bg-white"
            />
          </div>
        </div>

        {/* Welcome Note Text */}
        <div
          style={{
            opacity: phase === 'initial' ? 0 : 1,
            transform: phase === 'initial' ? 'translateY(18px)' : 'translateY(0)',
            transition: 'all 680ms cubic-bezier(0.16, 1, 0.3, 1) 180ms',
          }}
          className="flex flex-col items-center"
        >
          <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.26em] text-amber-300 mb-2">
            {isKn ? 'ಕರ್ನಾಟಕ ಶಾಲಾ ಶಿಕ್ಷಣ ಪೋರ್ಟಲ್' : 'Karnataka School Education Portal'}
          </p>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-snug drop-shadow-md">
            {isKn
              ? 'ಶಾಲಾ ಫಲಿತಾಂಶ ನಿರ್ವಹಣಾ ವ್ಯವಸ್ಥೆಗೆ ಸುಸ್ವಾಗತ'
              : 'Welcome to School Result Management System'}
          </h1>

          <p className="mt-2 text-sm sm:text-lg font-bold text-sky-200 tracking-wide">
            {isKn
              ? 'Welcome to School Result Management System'
              : 'ಶಾಲಾ ಫಲಿತಾಂಶ ನಿರ್ವಹಣಾ ವ್ಯವಸ್ಥೆಗೆ ಸುಸ್ವಾಗತ'}
          </p>

          {/* Voice Status & Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                startWelcomeVoice();
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-black transition cursor-pointer backdrop-blur-xs ${
                needsTapForVoice
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200 shadow-lg animate-pulse'
                  : 'bg-white/12 hover:bg-white/22 border-amber-300/50 text-amber-200'
              }`}
            >
              <Volume2 className={`w-4 h-4 ${isSpeaking ? 'animate-pulse text-emerald-300' : ''}`} />
              <span>
                {isSpeaking
                  ? isKn
                    ? 'ಧ್ವನಿ ಸ್ವಾಗತ ಕೇಳಿಸುತ್ತಿದೆ...'
                    : 'Playing Welcome Voice...'
                  : needsTapForVoice
                  ? isKn
                    ? 'ಧ್ವನಿ ಸ್ವಾಗತ ಕೇಳಲು ಇಲ್ಲಿ ಒತ್ತಿ'
                    : 'Tap to Hear Welcome Voice'
                  : isKn
                  ? 'ಧ್ವನಿ ಮತ್ತೆ ಕೇಳಿ'
                  : 'Replay Voice'}
              </span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                triggerExit(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs font-bold transition cursor-pointer"
            >
              <span>{isKn ? 'ಮುಂದುವರೆಯಿರಿ' : 'Continue'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Smooth progress indicator synced to real voice progress */}
          <div className="mt-6 w-52 sm:w-64 h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className={`h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-400 transition-all duration-200 ${
                isSpeaking ? 'animate-pulse' : ''
              }`}
              style={{
                width: `${phase === 'initial' ? 6 : Math.max(10, voiceProgress)}%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
