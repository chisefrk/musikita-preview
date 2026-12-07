/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-low': 'var(--surface-low)',
        'surface-2': 'var(--surface-2)',
        'surface-3': 'var(--surface-3)',
        'sec-container': 'var(--secondary-container)',
        on: 'var(--on-surface)',
        'on-variant': 'var(--on-surface-variant)',
        primary: 'var(--primary)',
        'on-primary': 'var(--on-primary)',
        'primary-container': 'var(--primary-container)',
        'on-primary-container': 'var(--on-primary-container)',
        accent: 'var(--accent)',
        outline: 'var(--outline)',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
        'tab-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'eq-1': { '0%,100%': { height: '30%' }, '50%': { height: '90%' } },
        'eq-2': { '0%,100%': { height: '70%' }, '50%': { height: '25%' } },
        'eq-3': { '0%,100%': { height: '45%' }, '50%': { height: '100%' } },
      },
      animation: {
        'fade-in': 'fade-in .25s ease-out both',
        'slide-up': 'slide-up .35s cubic-bezier(.22,1,.36,1) both',
        'tab-in': 'tab-in .3s ease-out both',
        'eq-1': 'eq-1 1s ease-in-out infinite',
        'eq-2': 'eq-2 1.15s ease-in-out infinite',
        'eq-3': 'eq-3 .9s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
