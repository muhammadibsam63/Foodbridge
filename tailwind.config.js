/** @type {import('tailwindcss').Config} */
const config = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.{js,jsx}', './utils/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#075B39',
          50: '#EAF5F0',
          100: '#CDE9DC',
          600: '#0A6E45',
          700: '#075B39',
          800: '#064A2F',
          900: '#043521',
        },
        emerald: {
          DEFAULT: '#138A52',
          50: '#EFF9F4',
          100: '#DDF5E8',
          200: '#BFE9D3',
          500: '#1B9A60',
          600: '#138A52',
          700: '#0C6E41',
          800: '#0A5734',
        },
        mint: '#DDF5E8',
        canvas: '#F7FAF8',
        ink: '#18251E',
        muted: '#718078',
        line: '#E5ECE7',
        warn: '#E5A000',
        danger: '#DC4242',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-jakarta)', 'var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '10px',
        xl: '14px',
        '2xl': '18px',
        '3xl': '26px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(24,37,30,0.04), 0 8px 24px -12px rgba(24,37,30,0.10)',
        lift: '0 2px 4px rgba(24,37,30,0.05), 0 20px 40px -18px rgba(7,91,57,0.28)',
        pop: '0 12px 40px -12px rgba(24,37,30,0.28)',
        soft: '0 1px 2px rgba(24,37,30,0.06)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        pulseSoft: { '0%,100%': { opacity: 1 }, '50%': { opacity: 0.55 } },
      },
      animation: {
        fadeUp: 'fadeUp .35s ease-out both',
        pulseSoft: 'pulseSoft 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
