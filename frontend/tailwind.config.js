/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: 'var(--color-primary)',
          dark: 'var(--color-primary-dark)',
          light: 'var(--color-primary-light)',
          hover: 'var(--color-primary-hover)',
        },
        terracotta: {
          DEFAULT: 'var(--color-accent)',
          hover: 'var(--color-accent-hover)',
          light: 'var(--color-accent-soft)',
          dark: 'var(--color-accent-dark)',
        },
        champagne: {
          DEFAULT: 'var(--color-champagne)',
        },
        sage: {
          DEFAULT: 'var(--color-accent)',
        },
        canvas: {
          DEFAULT: 'var(--color-canvas)',
          muted: 'var(--color-surface-muted)',
        },
        card: 'var(--color-surface)',
        surface: {
          DEFAULT: 'var(--color-surface)',
          secondary: 'var(--color-surface-muted)',
        },
        border: 'var(--color-border)',
        heading: 'var(--color-heading)',
        subtext: 'var(--color-subtext)',
        status: {
          success: '#1F7A4C',
          warning: '#B77918',
          error: '#B9382C',
          info: '#2B6CB0',
        }
      },
      fontFamily: {
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        heading: ['"Manrope"', '"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(56, 41, 31, 0.05)',
        card: '0 2px 8px -2px rgba(56, 41, 31, 0.06), 0 1px 3px -1px rgba(56, 41, 31, 0.04)',
        elevated: '0 12px 28px -6px rgba(30, 25, 21, 0.16), 0 4px 8px -2px rgba(30, 25, 21, 0.06)',
      }
    },
  },
  plugins: [],
};
