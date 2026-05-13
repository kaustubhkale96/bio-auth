import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        surface: 'oklch(12% 0 0)',
        'surface-2': 'oklch(16% 0 0)',
        'surface-3': 'oklch(20% 0 0)',
        border: 'oklch(25% 0 0)',
        text: 'oklch(92% 0 0)',
        'text-muted': 'oklch(60% 0 0)',
        accent: 'oklch(68% 0.21 250)',
        'accent-dim': 'oklch(45% 0.18 250)',
        danger: 'oklch(60% 0.22 25)',
        warning: 'oklch(72% 0.19 85)',
        success: 'oklch(65% 0.18 145)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.4)',
        'card-hover': '0 4px 16px 0 rgb(0 0 0 / 0.5)',
      },
    },
  },
  plugins: [],
};

export default config;
