import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useThemeStore, ThemePreference } from '../../stores/themeStore';

interface ThemeSelectorProps {
  compact?: boolean;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ compact = false }) => {
  const { preference, resolved, setPreference } = useThemeStore();

  // Compact header toggle: direct single-click Light <-> Dark with Moon (light) / Sun (dark)
  if (compact) {
    const isDark = resolved === 'dark';
    const nextTheme: ThemePreference = isDark ? 'light' : 'dark';
    const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

    return (
      <button
        type="button"
        onClick={() => setPreference(nextTheme)}
        aria-label={label}
        title={label}
        className="w-9 h-9 rounded-full flex items-center justify-center text-heading hover:bg-surface-secondary transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-forest focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
      >
        <AnimatePresence mode="wait" initial={false}>
          {isDark ? (
            <motion.span
              key="sun"
              initial={{ opacity: 0, rotate: -45, scale: 0.85 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 45, scale: 0.85 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="inline-flex"
            >
              <Sun size={18} strokeWidth={1.9} />
            </motion.span>
          ) : (
            <motion.span
              key="moon"
              initial={{ opacity: 0, rotate: 45, scale: 0.85 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: -45, scale: 0.85 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="inline-flex"
            >
              <Moon size={18} strokeWidth={1.9} />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    );
  }

  // Full 3-option selector preserved for account settings / profile menu
  const options: { value: ThemePreference; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Light', icon: <Sun size={14} /> },
    { value: 'dark', label: 'Dark', icon: <Moon size={14} /> },
    { value: 'system', label: 'System', icon: <Monitor size={14} /> },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      className="inline-flex items-center p-0.5 rounded-lg bg-surface-secondary border border-border"
    >
      {options.map((opt) => {
        const active = preference === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setPreference(opt.value)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
              active
                ? 'bg-surface text-heading shadow-subtle'
                : 'text-subtext hover:text-heading'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
