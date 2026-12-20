/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        medical: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#2563eb',
          600: '#0b63ce',
          700: '#0a4fa3',
          800: '#0d3e7d',
          900: '#0f2d59',
          950: '#091b36',
        },
        clinical: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          500: '#0ea5a4',
          600: '#0d8a89',
        },
        canvas: {
          light: '#f5f9ff',
          dark: '#09111f',
        },
        surface: {
          light: '#ffffff',
          dark: '#101a2e',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', '"Noto Sans Kannada"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 45, 89, 0.05), 0 8px 24px -12px rgba(11, 99, 206, 0.12)',
        'card-hover': '0 4px 10px rgba(15, 45, 89, 0.08), 0 18px 34px -16px rgba(11, 99, 206, 0.22)',
        soft: '0 2px 12px rgba(11, 99, 206, 0.08)',
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
      animation: {
        'fade-up': 'fadeUp 0.35s ease-out both',
        'pulse-soft': 'pulseSoft 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
