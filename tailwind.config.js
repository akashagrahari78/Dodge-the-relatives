/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F8F8F5',
        ink: '#000000',
        lime: '#D4FF00',
        crimson: '#FF3B30',
        pine: '#16A34A',
        sun: '#FFD23F',
        night: '#22314A',
        floor: '#ECEBE2',
      },
      fontFamily: {
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'monospace',
        ],
        sans: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      boxShadow: {
        brutal: '4px 4px 0px #000',
        'brutal-sm': '2px 2px 0px #000',
        'brutal-lg': '8px 8px 0px #000',
        'brutal-hover': '6px 6px 0px #000',
        'brutal-crimson': '4px 4px 0px #FF3B30',
        'brutal-lime': '4px 4px 0px #D4FF00',
      },
      borderRadius: {
        none: '0px',
      },
      keyframes: {
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-hard': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
      },
      animation: {
        'toast-in': 'toast-in 140ms ease-out',
        'pulse-hard': 'pulse-hard 1.2s steps(2, end) infinite',
      },
    },
  },
  plugins: [],
};
