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
          DEFAULT: 'var(--color-copper)',
          hover: 'var(--color-copper-hover)',
          light: 'var(--color-copper-soft)',
          dark: 'var(--color-copper-dark)',
        },
        sage: {
          DEFAULT: 'var(--color-sage)',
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
          success: '#287A45',
          warning: '#B77918',
          error: '#B33C38',
          info: '#2B6CB0',
        }
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        heading: ['"DM Sans"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        card: '0 2px 8px -2px rgba(23, 28, 25, 0.06), 0 1px 3px -1px rgba(23, 28, 25, 0.04)',
        elevated: '0 10px 24px -6px rgba(23, 28, 25, 0.14), 0 4px 8px -2px rgba(23, 28, 25, 0.06)',
      }
    },
  },
  plugins: [],
};
