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
          500: '#2563eb',
          600: '#1d4ed8',
          700: '#1e40af',
          800: '#1e3a8a',
          900: '#172554',
          950: '#0f172a',
        },
        navy: {
          DEFAULT: '#0f172a',
          ink:     '#0f172a',
          deep:    '#0f172a',
          mid:     '#1e293b',
          royal:   '#1e3a8a',
          heading: '#0f172a',
          card:    '#0f172a',
          dark:    '#0f172a',
        },
        surface: {
          canvas: '#f8fafc',
          hero:   '#f8fafc',
          subtle: '#f8fafc',
          card:   '#ffffff',
          sky:    '#eff6ff',
          line:   '#e2e8f0',
          border: '#e2e8f0',
        },
        footer: {
          ink:   '#0f172a',
          panel: '#1e293b',
          line:  '#334155',
          text:  '#cbd5e1',
          muted: '#94a3b8',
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
        'sm-soft': '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
        'md-soft': '0 4px 12px -2px rgba(15, 23, 42, 0.08), 0 2px 6px -2px rgba(15, 23, 42, 0.04)',
        'lg-soft': '0 12px 28px -6px rgba(15, 23, 42, 0.12), 0 4px 10px -4px rgba(15, 23, 42, 0.06)',
        'shell':   '0 10px 30px -6px rgba(15, 23, 42, 0.08), 0 2px 8px -2px rgba(15, 23, 42, 0.04)',
        'card':    '0 1px 3px rgba(15, 23, 42, 0.04), 0 4px 12px rgba(15, 23, 42, 0.03)',
        'card-hover': '0 14px 30px -8px rgba(15, 23, 42, 0.10), 0 4px 12px -4px rgba(15, 23, 42, 0.05)',
        'feature': '0 1px 3px rgba(15, 23, 42, 0.05), 0 4px 12px rgba(15, 23, 42, 0.03)',
        'feature-hover': '0 10px 24px -6px rgba(15, 23, 42, 0.09)',
        'cta':     '0 8px 20px -4px rgba(29, 78, 216, 0.38)',
        'panel':   '0 20px 50px -12px rgba(15, 23, 42, 0.28)',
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
