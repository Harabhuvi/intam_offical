import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/features/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#0b1730',
        },
        navy: {
          DEFAULT: '#1a1a2e',
          ink:     '#0f1b33',
          deep:    '#0b1730',
          mid:     '#12284f',
          royal:   '#17386f',
          heading: '#101b30',
          card:    '#142039',
          dark:    '#17243b',
        },
        surface: {
          canvas: '#f5f7fb',
          hero:   '#f7f9fc',
          subtle: '#f7faff',
          card:   '#f8fafd',
          sky:    '#eaf2ff',
          line:   '#dde5f1',
          border: '#e2eaf5',
        },
        footer: {
          ink:   '#0b1118',
          panel: '#111a25',
          line:  '#223044',
          text:  '#c5cfdb',
          muted: '#8795a8',
        },
        whatsapp: {
          DEFAULT: '#25d366',
          hover:   '#1ebe5d',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '8px',
        pill:    '999px',
        shell:   '22px',
        card:    '18px',
        feature: '17px',
      },
      boxShadow: {
        'sm-soft': '0 2px 8px rgba(0, 0, 0, 0.08)',
        'md-soft': '0 4px 16px rgba(0, 0, 0, 0.12)',
        'lg-soft': '0 8px 32px rgba(0, 0, 0, 0.16)',
        'shell':   '0 16px 48px rgba(27, 54, 103, 0.09)',
        'card':    '0 4px 16px rgba(23, 43, 77, 0.035)',
        'card-hover': '0 16px 34px rgba(23, 43, 77, 0.11)',
        'feature': '0 6px 20px rgba(28, 57, 102, 0.045)',
        'feature-hover': '0 12px 26px rgba(28, 57, 102, 0.09)',
        'cta':     '0 10px 26px rgba(37, 99, 235, 0.4)',
        'panel':   '0 24px 60px rgba(0, 0, 0, 0.25)',
      },
      transitionDuration: {
        DEFAULT: '220ms',
      },
      screens: {
        xs:  '480px',
        nav: '1200px',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    require('@tailwindcss/forms'),
  ],
};

export default config;
