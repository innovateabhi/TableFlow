/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#203829',
          dark: '#162B20',
          light: '#2D4E3A',
          hover: '#193022',
        },
        terracotta: {
          DEFAULT: '#B96339',
          hover: '#A4512D',
          light: '#F5ECE7',
          dark: '#8C3F1B',
        },
        canvas: {
          DEFAULT: '#F8F8F6',
          muted: '#F1F3F0',
        },
        card: '#FFFFFF',
        surface: '#FFFFFF',
        border: '#E5E7E4',
        heading: '#202520',
        subtext: '#68716B',
        status: {
          success: '#287A45',
          warning: '#B77918',
          error: '#B33C38',
          info: '#2B6CB0',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(0, 0, 0, 0.05), 0 1px 2px 0 rgba(0, 0, 0, 0.03)',
        card: '0 4px 6px -1px rgba(0, 0, 0, 0.04), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        elevated: '0 10px 15px -3px rgba(0, 0, 0, 0.06), 0 4px 6px -2px rgba(0, 0, 0, 0.03)',
      }
    },
  },
  plugins: [],
}
