import React, { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

interface AppSplashWelcomeProps {
  onFinish: () => void;
  durationMs?: number;
}

export const AppSplashWelcome: React.FC<AppSplashWelcomeProps> = ({
  onFinish,
  durationMs = 2800,
}) => {
  const { lang } = useLanguage();
  const [entered, setEntered] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const enterTimer = window.setTimeout(() => setEntered(true), 30);
    const fadeTimer = window.setTimeout(() => setExiting(true), Math.max(800, durationMs - 420));
    const doneTimer = window.setTimeout(() => onFinish(), durationMs);

    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [durationMs, onFinish]);

  const handleDismiss = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => onFinish(), 260);
  };

  const isKn = lang === 'kn';

  return (
    <div
      onClick={handleDismiss}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          handleDismiss();
        }
      }}
      className={`fixed inset-0 z-[100] print:hidden flex flex-col items-center justify-center p-6 text-center cursor-pointer select-none overflow-hidden transition-opacity duration-400 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 38%, #1e3a8a 0%, #0f172a 62%, #020617 100%)',
      }}
      aria-label="Welcome to School Result Management System"
    >
      {/* Subtle luminous background rings */}
      <div
        className="pointer-events-none absolute w-[420px] h-[420px] sm:w-[540px] sm:h-[540px] rounded-full border border-amber-300/15"
        style={{
          transform: entered ? 'scale(1)' : 'scale(0.82)',
          transition: 'transform 900ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />
      <div
        className="pointer-events-none absolute w-[300px] h-[300px] sm:w-[380px] sm:h-[380px] rounded-full border border-sky-300/20"
        style={{
          transform: entered ? 'scale(1)' : 'scale(0.75)',
          transition: 'transform 750ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      />

      {/* Centered App Icon & Welcome Note */}
      <div
        className="relative z-10 flex flex-col items-center max-w-lg"
        style={{
          opacity: entered ? 1 : 0,
          transform: entered ? 'translateY(0) scale(1)' : 'translateY(14px) scale(0.94)',
          transition: 'all 620ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Official App Icon */}
        <div className="relative mb-6">
          <div className="absolute -inset-3 rounded-full bg-amber-400/20 blur-xl" />
          <div className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-full p-1.5 bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-700 shadow-2xl shadow-amber-900/40">
            <img
              src="/srms_logo.png"
              alt="School Result Management System Logo"
              className="w-full h-full rounded-full object-cover bg-white"
            />
          </div>
        </div>

        {/* Welcome Note (Bilingual Kannada & English) */}
        <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.26em] text-amber-300/90 mb-2">
          {isKn ? 'ಕರ್ನಾಟಕ ಶಾಲಾ ಶಿಕ್ಷಣ ಪೋರ್ಟಲ್' : 'Karnataka School Education Portal'}
        </p>

        <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight leading-snug drop-shadow-md">
          {isKn
            ? 'ಶಾಲಾ ಫಲಿತಾಂಶ ನಿರ್ವಹಣೆಗೆ ಸುಸ್ವಾಗತ'
            : 'Welcome to Result Management System'}
        </h1>

        <p className="mt-2.5 text-sm sm:text-lg font-bold text-sky-200 tracking-wide">
          {isKn
            ? 'Welcome to Result Management System'
            : 'ಶಾಲಾ ಫಲಿತಾಂಶ ನಿರ್ವಹಣೆಗೆ ಸುಸ್ವಾಗತ'}
        </p>

        {/* Smooth loading progress line */}
        <div className="mt-8 w-48 sm:w-60 h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-sky-400"
            style={{
              width: entered ? '100%' : '0%',
              transition: `width ${Math.max(1000, durationMs - 300)}ms linear`,
            }}
          />
        </div>

        <span className="mt-4 text-[11px] font-semibold text-slate-300/80">
          {isKn ? 'ಮುಂದುವರೆಯಲು ಎಲ್ಲಿಯಾದರೂ ಕ್ಲಿಕ್ ಮಾಡಿ • Tap to continue' : 'Tap anywhere to continue'}
        </span>
      </div>
    </div>
  );
};
