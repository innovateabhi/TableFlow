import { create } from 'zustand';

export type ThemePreference = 'light' | 'dark' | 'system';

interface ThemeState {
  preference: ThemePreference;
  resolved: 'light' | 'dark';
  setPreference: (pref: ThemePreference) => void;
  initTheme: () => void;
}

const STORAGE_KEY = 'tableflow_theme';

function resolveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return pref;
}

let themeTransitionTimer: number | undefined;

function applyThemeClass(resolved: 'light' | 'dark', animate = false) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add('theme-transition');
    if (themeTransitionTimer) window.clearTimeout(themeTransitionTimer);
    themeTransitionTimer = window.setTimeout(() => {
      root.classList.remove('theme-transition');
    }, 220);
  }
  if (resolved === 'dark') {
    root.classList.add('dark');
    root.style.colorScheme = 'dark';
  } else {
    root.classList.remove('dark');
    root.style.colorScheme = 'light';
  }
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  // Respect system preference for first-time visitors unless a preference is stored
  preference: (localStorage.getItem(STORAGE_KEY) as ThemePreference) || 'system',
  resolved: resolveTheme(((localStorage.getItem(STORAGE_KEY) as ThemePreference) || 'system')),

  setPreference: (pref) => {
    localStorage.setItem(STORAGE_KEY, pref);
    const resolved = resolveTheme(pref);
    applyThemeClass(resolved, true);
    set({ preference: pref, resolved });
  },

  initTheme: () => {
    const pref = get().preference;
    const resolved = resolveTheme(pref);
    applyThemeClass(resolved, false);
    set({ resolved });

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if (get().preference === 'system') {
        const next = resolveTheme('system');
        applyThemeClass(next, true);
        set({ resolved: next });
      }
    };
    mq.addEventListener('change', handler);
  },
}));
