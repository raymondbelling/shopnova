import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#E94560', dark: '#c73450' },
        navy: { DEFAULT: '#1A1A2E', light: '#16213E' },
      },
    },
  },
  plugins: [],
};

export default config;
