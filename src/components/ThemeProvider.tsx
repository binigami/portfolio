'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useSyncExternalStore,
} from 'react';
import { flushSync } from 'react-dom';
import { ensureGsapRegistered, gsap } from '@/lib/gsap';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'binigami-theme';
export const THEME_CHANGE_EVENT = 'binigami-theme-change';

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode, originEl?: HTMLElement | null) => void;
  toggleTheme: (originEl?: HTMLElement | null) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}

function getDomTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function getServerTheme(): ThemeMode {
  return 'light';
}

function applyThemeToDom(next: ThemeMode, persist = true) {
  const root = document.documentElement;
  root.dataset.theme = next;
  root.classList.toggle('dark', next === 'dark');

  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', next === 'dark' ? '#0A0B0E' : '#F4F2EC');
  }

  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore storage errors in private browsing
    }
  }

  // Synchronous event so canvas layers redraw BEFORE View Transition captures ::view-transition-new(root)
  window.dispatchEvent(
    new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: next })
  );
}

function subscribeTheme(onStoreChange: () => void) {
  if (typeof window === 'undefined') return () => {};

  const onThemeEvent = () => onStoreChange();
  const onStorage = (e: StorageEvent) => {
    if (e.key !== THEME_STORAGE_KEY) return;
    const next: ThemeMode = e.newValue === 'dark' ? 'dark' : 'light';
    if (next !== getDomTheme()) {
      applyThemeToDom(next, false);
    }
    onStoreChange();
  };

  window.addEventListener(THEME_CHANGE_EVENT, onThemeEvent);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onThemeEvent);
    window.removeEventListener('storage', onStorage);
  };
}

export default function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    getDomTheme,
    getServerTheme
  );
  const isTransitioningRef = useRef(false);

  const setTheme = useCallback(
    (next: ThemeMode, originEl?: HTMLElement | null) => {
      if (next === getDomTheme() || isTransitioningRef.current) return;

      const commit = () => {
        applyThemeToDom(next);
      };

      const prefersReduced = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      if (prefersReduced) {
        commit();
        return;
      }

      // Compute exact viewport center (x, y) of the toggle button & farthest viewport corner radius
      let x = window.innerWidth - 64;
      let y = 32;
      if (originEl) {
        const rect = originEl.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }
      const maxR = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      // Primary: Native View Transitions API expanding ::view-transition-new(root) from switch center
      if (typeof document.startViewTransition === 'function') {
        isTransitioningRef.current = true;
        try {
          const transition = document.startViewTransition(() => {
            flushSync(() => {
              commit();
            });
          });

          transition.ready
            .then(() => {
              document.documentElement.animate(
                {
                  clipPath: [
                    `circle(0px at ${x}px ${y}px)`,
                    `circle(${maxR}px at ${x}px ${y}px)`,
                  ],
                },
                {
                  duration: 650,
                  easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                  pseudoElement: '::view-transition-new(root)',
                }
              );
            })
            .catch(() => {
              // Ignore aborted transitions
            });

          transition.finished
            .catch(() => {})
            .finally(() => {
              isTransitioningRef.current = false;
            });
          return;
        } catch {
          isTransitioningRef.current = false;
          // Fall through to GSAP radial overlay fallback
        }
      }

      // Fallback for browsers without View Transitions API: GSAP circular reveal overlay
      ensureGsapRegistered();
      isTransitioningRef.current = true;

      const overlay = document.createElement('div');
      overlay.setAttribute('aria-hidden', 'true');
      Object.assign(overlay.style, {
        position: 'fixed',
        inset: '0',
        zIndex: '9998',
        pointerEvents: 'none',
        backgroundColor: next === 'dark' ? '#0A0B0E' : '#F4F2EC',
        clipPath: `circle(0px at ${x}px ${y}px)`,
        willChange: 'clip-path, opacity',
      });
      document.body.appendChild(overlay);

      const proxy = { r: 0 };
      const tl = gsap.timeline({
        onComplete: () => {
          overlay.remove();
          isTransitioningRef.current = false;
        },
      });

      tl.to(proxy, {
        r: maxR,
        duration: 0.56,
        ease: 'power3.out',
        onUpdate: () => {
          overlay.style.clipPath = `circle(${proxy.r.toFixed(1)}px at ${x}px ${y}px)`;
        },
        onComplete: () => {
          commit();
        },
      }).to(overlay, {
        opacity: 0,
        duration: 0.16,
        ease: 'power2.out',
      });
    },
    []
  );

  const toggleTheme = useCallback(
    (originEl?: HTMLElement | null) => {
      setTheme(getDomTheme() === 'dark' ? 'light' : 'dark', originEl);
    },
    [setTheme]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
