import React, { useEffect, useRef, useState, useCallback } from 'react';
import { BookOpen, Sparkles } from 'lucide-react';
import { EXAM_META_MAP, MarksExamKey } from '../utils/marksVoiceHelper';
import { formatClassStd } from '../types';

interface MarksEntryFloatingBubbleProps {
  classStandard: string;
  subjectNameKn: string;
  subjectNameEn: string;
  activeExam: MarksExamKey;
  /** Changing this key drops the bouncing bubble for `displayDurationMs` (6 seconds) */
  triggerKey: string;
  /** Active only when the Marks Entry tab (Page 1) is open */
  enabled: boolean;
  /** Duration in ms to show the bubble on open/change (default 6000ms = 6s) */
  displayDurationMs?: number;
  /** Inactivity timeout in ms before entering idle screensaver mode (default 25000ms) */
  idleTimeoutMs?: number;
}

type BubbleMode = 'hidden' | 'intro' | 'screensaver';

export const MarksEntryFloatingBubble: React.FC<MarksEntryFloatingBubbleProps> = ({
  classStandard,
  subjectNameKn,
  subjectNameEn,
  activeExam,
  triggerKey,
  enabled,
  displayDurationMs = 6000,
  idleTimeoutMs = 25000,
}) => {
  const [mode, setMode] = useState<BubbleMode>('hidden');
  const [isFadingOut, setIsFadingOut] = useState(false);

  const bubbleRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<BubbleMode>('hidden');
  const openedAtRef = useRef<number>(0);
  const introTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  // Sync ref with state for event listeners
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const clearTimers = useCallback(() => {
    if (introTimerRef.current !== null) {
      window.clearTimeout(introTimerRef.current);
      introTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  const scheduleIdleScreensaver = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
    if (!enabled) return;

    idleTimerRef.current = window.setTimeout(() => {
      if (modeRef.current === 'hidden') {
        openedAtRef.current = Date.now();
        setIsFadingOut(false);
        setMode('screensaver');
      }
    }, idleTimeoutMs);
  }, [enabled, idleTimeoutMs]);

  const dismissImmediately = useCallback(() => {
    clearTimers();
    setIsFadingOut(false);
    setMode('hidden');
    scheduleIdleScreensaver();
  }, [clearTimers, scheduleIdleScreensaver]);

  // Trigger 6-second drop-and-bounce bubble whenever Marks Entry opens or class/subject changes
  useEffect(() => {
    if (!enabled) {
      clearTimers();
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      setMode('hidden');
      setIsFadingOut(false);
      return;
    }

    clearTimers();
    openedAtRef.current = Date.now();
    setIsFadingOut(false);
    setMode('intro');

    // Fade out gently just before the 6-second mark, then hide
    const fadeStart = Math.max(400, displayDurationMs - 380);
    fadeTimerRef.current = window.setTimeout(() => {
      setIsFadingOut(true);
    }, fadeStart);

    introTimerRef.current = window.setTimeout(() => {
      setMode('hidden');
      setIsFadingOut(false);
      scheduleIdleScreensaver();
    }, displayDurationMs);

    return () => {
      clearTimers();
    };
  }, [enabled, triggerKey, displayDurationMs, clearTimers, scheduleIdleScreensaver]);

  // Global activity tracking: resets idle screensaver timer AND dismisses bubble on touch/click/key
  useEffect(() => {
    if (!enabled) return;

    const handleUserActivity = (e: Event) => {
      const currentMode = modeRef.current;

      if (currentMode === 'screensaver') {
        // Any touch, click, move, or keypress immediately wakes from screensaver
        dismissImmediately();
        return;
      }

      if (currentMode === 'intro') {
        // Ignore mousemove during the 6-second drop; dismiss immediately on touch/click/keypress
        // (with a tiny 280ms grace period so the button click that opened/switched subject doesn't immediately kill it)
        if (
          (e.type === 'pointerdown' || e.type === 'touchstart' || e.type === 'keydown') &&
          Date.now() - openedAtRef.current > 280
        ) {
          dismissImmediately();
        }
        return;
      }

      // Hidden state: keep resetting the idle screensaver countdown
      scheduleIdleScreensaver();
    };

    window.addEventListener('pointerdown', handleUserActivity, { passive: true });
    window.addEventListener('touchstart', handleUserActivity, { passive: true });
    window.addEventListener('keydown', handleUserActivity, { passive: true });
    window.addEventListener('mousemove', handleUserActivity, { passive: true });
    window.addEventListener('scroll', handleUserActivity, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleUserActivity);
      window.removeEventListener('touchstart', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
      window.removeEventListener('mousemove', handleUserActivity);
      window.removeEventListener('scroll', handleUserActivity);
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };
  }, [enabled, dismissImmediately, scheduleIdleScreensaver]);

  // Smooth 60fps bouncing physics loop (top-to-bottom gravity drop + elastic bounce)
  useEffect(() => {
    if (mode === 'hidden') {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    const isMobile = window.innerWidth < 640;
    const size = isMobile ? 236 : 284;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let x = Math.max(16, (vw - size) / 2);
    let y = -size * 0.9;
    let vx = mode === 'screensaver' ? (Math.random() > 0.5 ? 2.1 : -2.1) : (Math.random() > 0.5 ? 1.45 : -1.45);
    let vy = mode === 'screensaver' ? 3.2 : 2.6;
    let scaleX = 1;
    let scaleY = 1;
    let bounceCount = 0;

    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(2.2, (now - lastTime) / 16.6667);
      lastTime = now;

      const curVw = window.innerWidth;
      const curVh = window.innerHeight;
      const floorY = Math.max(24, curVh - size - 24);
      const ceilY = 16;
      const rightX = Math.max(16, curVw - size - 16);

      if (mode === 'intro') {
        // Gravity drop from top with lively elastic bounces off the floor
        const gravity = 0.58;
        vy += gravity * dt;
        x += vx * dt;
        y += vy * dt;

        // Horizontal wall bounce
        if (x <= 12) {
          x = 12;
          vx = Math.abs(vx) * 0.9;
          scaleX = 0.92;
          scaleY = 1.07;
        } else if (x >= rightX) {
          x = rightX;
          vx = -Math.abs(vx) * 0.9;
          scaleX = 0.92;
          scaleY = 1.07;
        }

        // Bottom bounce with squash-and-stretch + buoyant secondary bounce
        if (y >= floorY) {
          y = floorY;
          bounceCount += 1;
          const restitution = bounceCount <= 2 ? 0.74 : 0.62;
          vy = -Math.abs(vy) * restitution;
          if (Math.abs(vy) < 4.8) {
            // Keep gently bobbing until 6 seconds elapses
            vy = -6.2;
          }
          scaleX = 1.11;
          scaleY = 0.89;
        }
      } else {
        // Screensaver mode: initial drop from top, then buoyant floating/bouncing off all 4 walls
        if (bounceCount === 0) {
          vy += 0.42 * dt;
        } else {
          // Subtle buoyancy wave so it feels like a real floating soap bubble
          vy += Math.sin(now / 650) * 0.03 * dt;
        }
        x += vx * dt;
        y += vy * dt;

        if (x <= 12) {
          x = 12;
          vx = Math.abs(vx);
          scaleX = 0.93;
          scaleY = 1.06;
        } else if (x >= rightX) {
          x = rightX;
          vx = -Math.abs(vx);
          scaleX = 0.93;
          scaleY = 1.06;
        }

        if (y >= floorY) {
          y = floorY;
          bounceCount += 1;
          vy = -Math.max(2.3, Math.min(5.2, Math.abs(vy) * 0.78));
          scaleX = 1.09;
          scaleY = 0.91;
        } else if (bounceCount > 0 && y <= ceilY) {
          y = ceilY;
          vy = Math.max(2.2, Math.abs(vy));
          scaleX = 1.07;
          scaleY = 0.93;
        }
      }

      // Relax squash-and-stretch back to perfect circle
      scaleX += (1 - scaleX) * 0.14 * dt;
      scaleY += (1 - scaleY) * 0.14 * dt;

      if (bubbleRef.current) {
        bubbleRef.current.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
      }

      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [mode]);

  if (mode === 'hidden') return null;

  const examMeta = activeExam ? EXAM_META_MAP[activeExam] : null;

  return (
    <div
      onPointerDown={(e) => {
        e.stopPropagation();
        dismissImmediately();
      }}
      onTouchStart={(e) => {
        e.stopPropagation();
        dismissImmediately();
      }}
      className={`fixed inset-0 z-50 print:hidden select-none cursor-pointer transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0' : 'opacity-100'
      }`}
      aria-label="Class and Subject Floating Bubble - Touch to dismiss"
    >
      {/* Translucent Bouncing Bubble */}
      <div
        ref={bubbleRef}
        style={{
          willChange: 'transform',
          background:
            'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.68) 0%, rgba(186,230,253,0.42) 34%, rgba(129,140,248,0.34) 68%, rgba(56,189,248,0.42) 100%)',
          boxShadow:
            'inset 0 8px 24px rgba(255,255,255,0.75), inset 0 -14px 26px rgba(59,130,246,0.28), 0 22px 50px rgba(15,23,42,0.22)',
        }}
        className="w-[236px] h-[236px] sm:w-[284px] sm:h-[284px] rounded-full backdrop-blur-md border-2 border-white/75 flex flex-col items-center justify-center text-center p-5 relative overflow-hidden"
      >
        {/* Top-left glossy bubble specular highlight */}
        <div
          className="pointer-events-none absolute top-4 left-7 w-16 h-8 rounded-full bg-white/60 blur-[2px] -rotate-[24deg]"
        />
        <div
          className="pointer-events-none absolute bottom-5 right-8 w-8 h-4 rounded-full bg-cyan-200/50 blur-[2px] -rotate-[20deg]"
        />

        {/* Bubble Content */}
        <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 w-full">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-black tracking-wide text-indigo-950 bg-white/65 px-3 py-0.5 rounded-full border border-white/80 shadow-xs">
            <BookOpen className="w-3.5 h-3.5 text-blue-700 shrink-0" />
            <span>
              {classStandard}ನೇ ತರಗತಿ • {formatClassStd(classStandard)}
            </span>
          </div>

          <div className="mt-1 px-2">
            <div
              className="text-lg sm:text-2xl font-black text-slate-950 leading-tight drop-shadow-[0_1px_2px_rgba(255,255,255,0.9)]"
            >
              {subjectNameKn}
            </div>
            <div className="text-xs sm:text-sm font-extrabold text-indigo-950/90 mt-0.5 drop-shadow-[0_1px_1px_rgba(255,255,255,0.85)]">
              {subjectNameEn}
            </div>
          </div>

          <div className="mt-1 px-3 py-1 rounded-xl bg-slate-900/75 text-white text-[11px] sm:text-xs font-black tracking-wide shadow-sm border border-white/30">
            {examMeta ? `${examMeta.labelEn} • ${examMeta.labelKn}` : 'ಅಂಕ ನಮೂದು • Marks Entry'}
          </div>

          <div className="mt-1.5 flex items-center gap-1 text-[10px] font-bold text-slate-900/85 bg-white/55 px-2.5 py-0.5 rounded-full">
            {mode === 'screensaver' && <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />}
            <span>ಮುಟ್ಟಿದರೆ ಮರೆಯಾಗುತ್ತದೆ • Touch to hide</span>
          </div>
        </div>
      </div>
    </div>
  );
};
