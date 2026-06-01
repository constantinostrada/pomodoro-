import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/interfaces/**/*.{ts,tsx}',
    './src/app/**/*.{ts,tsx}',       // Next.js App Router pages
  ],
  theme: {
    extend: {
      colors: {
        /** Pomodoro brand palette */
        tomato: {
          50:  '#fff1f0',
          100: '#ffe1de',
          200: '#ffc8c2',
          300: '#ffa09a',
          400: '#ff6b61',
          500: '#f83b2e',  // primary action
          600: '#e5261a',
          700: '#c11b10',
          800: '#a01a11',
          900: '#841d14',
          950: '#480a05',
        },
        /** Timer phase accent colours */
        phase: {
          work:       '#f83b2e',  // tomato red   – focus
          shortBreak: '#2ecc71',  // emerald green – short break
          longBreak:  '#3498db',  // sky blue      – long break
        },
      },
      fontFamily: {
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
    },
  },
  plugins: [],
};

export default config;
