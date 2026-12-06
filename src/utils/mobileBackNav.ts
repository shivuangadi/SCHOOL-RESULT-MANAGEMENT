import { useEffect, useRef } from 'react';

interface BackHandlerEntry {
  id: number;
  priority: number;
  onBack: () => boolean | void;
}

const GUARD_STATE_KEY = '__srmsBackGuard';
const ROOT_STATE_KEY = '__srmsBackRoot';

let nextHandlerId = 1;
const activeHandlers: BackHandlerEntry[] = [];
let guardArmed = false;
let rearmTimer: number | null = null;
let rootBackCallback: (() => void) | null = null;
let initialized = false;

const isGuardState = (state: unknown): boolean =>
  Boolean(state && typeof state === 'object' && (state as Record<string, unknown>)[GUARD_STATE_KEY] === true);

const armHistoryGuard = (): void => {
  if (typeof window === 'undefined' || !window.history) return;
  try {
    if (!isGuardState(window.history.state)) {
      window.history.pushState(
        { ...(window.history.state && typeof window.history.state === 'object' ? window.history.state : {}), [GUARD_STATE_KEY]: true },
        '',
        window.location.href
      );
    }
    guardArmed = true;
  } catch {
    // Ignore history API restrictions in sandboxed environments
  }
};

const clearRearmTimer = (): void => {
  if (rearmTimer !== null) {
    window.clearTimeout(rearmTimer);
    rearmTimer = null;
  }
};

/**
 * Ensures the browser history sentinel is armed (call inside user interactions / navigation changes).
 * Crucial for Android Chrome PWAs where History Manipulation Intervention requires user activation.
 */
export const ensureMobileBackGuard = (): void => {
  clearRearmTimer();
  armHistoryGuard();
};

/**
 * Registers a back-button handler into the global LIFO priority stack.
 * Higher priority closes first (e.g. 100 = sub-modals/drawers, 60 = main modals, 30 = sub-views, 10 = page tabs).
 */
export const registerBackHandler = (
  onBack: () => boolean | void,
  priority = 50
): (() => void) => {
  const id = nextHandlerId++;
  activeHandlers.push({ id, priority, onBack });
  // Arm guard immediately while still inside the user-interaction gesture that opened this view/modal
  ensureMobileBackGuard();

  return () => {
    const idx = activeHandlers.findIndex((h) => h.id === id);
    if (idx !== -1) {
      activeHandlers.splice(idx, 1);
    }
  };
};

/**
 * React hook that intercepts Android / mobile PWA hardware & gesture Back presses
 * while `enabled` is true and invokes `onBack` instead of closing the app.
 */
export const useBackButtonHandler = (
  enabled: boolean,
  onBack: () => boolean | void,
  priority = 50
): void => {
  const callbackRef = useRef(onBack);
  callbackRef.current = onBack;

  useEffect(() => {
    if (!enabled) return;
    return registerBackHandler(() => callbackRef.current(), priority);
  }, [enabled, priority]);
};

/**
 * Initializes global mobile PWA Back-button interception once at the root App component.
 * - If any modal, drawer, sub-view, or previous screen is registered, Back navigates backward cleanly.
 * - If already at the root Home/Login screen, the first Back shows a 2.5s "Press back again to exit" toast;
 *   a second Back within 2.5s exits the PWA naturally.
 */
export const initMobileBackNavigation = (
  onRootBackPrompt: () => void,
  onRootPromptExpired?: () => void
): (() => void) => {
  if (typeof window === 'undefined' || !window.history) {
    return () => {};
  }

  rootBackCallback = onRootBackPrompt;

  if (!initialized) {
    initialized = true;
    try {
      if (!isGuardState(window.history.state)) {
        window.history.replaceState(
          { ...(window.history.state && typeof window.history.state === 'object' ? window.history.state : {}), [ROOT_STATE_KEY]: true },
          '',
          window.location.href
        );
        armHistoryGuard();
      } else {
        guardArmed = true;
      }
    } catch {
      // Ignore restricted history API
    }
  }

  const handleUserActivation = () => {
    if (!guardArmed || !isGuardState(window.history.state)) {
      armHistoryGuard();
    }
  };

  const handlePopState = () => {
    guardArmed = isGuardState(window.history.state);

    // Find highest-priority, most-recently-registered handler
    if (activeHandlers.length > 0) {
      const sorted = [...activeHandlers].sort((a, b) =>
        b.priority !== a.priority ? b.priority - a.priority : b.id - a.id
      );

      for (const entry of sorted) {
        const result = entry.onBack();
        if (result !== false) {
          // Handled cleanly! Re-arm guard so the next Back press is also intercepted
          clearRearmTimer();
          onRootPromptExpired?.();
          armHistoryGuard();
          return;
        }
      }
    }

    // No open modals or previous screens: we are at the Root screen.
    // Leave history at root for 2.5 seconds so a 2nd Back press exits the PWA naturally;
    // otherwise re-arm the guard when the toast expires.
    clearRearmTimer();
    rootBackCallback?.();
    rearmTimer = window.setTimeout(() => {
      rearmTimer = null;
      onRootPromptExpired?.();
      armHistoryGuard();
    }, 2500);
  };

  window.addEventListener('popstate', handlePopState);
  window.addEventListener('pointerdown', handleUserActivation, { passive: true });
  window.addEventListener('keydown', handleUserActivation, { passive: true });

  return () => {
    clearRearmTimer();
    window.removeEventListener('popstate', handlePopState);
    window.removeEventListener('pointerdown', handleUserActivation);
    window.removeEventListener('keydown', handleUserActivation);
    rootBackCallback = null;
  };
};
