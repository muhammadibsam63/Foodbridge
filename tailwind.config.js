/** @type {import('tailwindcss').Config} */
const config = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.{js,jsx}', './utils/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#075C42',
          50: '#EDF7F1',
          100: '#CFEBDB',
          600: '#0B6B4C',
          700: '#075C42',
          800: '#064C36',
          900: '#04382A',
        },
        emerald: {
          DEFAULT: '#12865A',
          50: '#EFF9F3',
          100: '#D9F1E3',
          200: '#B7E4CB',
          500: '#20A66A',
          600: '#12865A',
          700: '#0E6E4A',
          800: '#0A573B',
        },
        mint: '#E8F7EF',
        fresh: '#20A66A',
        soft: '#F2F7F3',
        canvas: '#FAFCF9',
        ink: '#14251D',
        muted: '#66746C',
        line: '#E4EBE6',
        warn: '#E5A000',
        danger: '#DC4242',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-sora)', 'var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '10px',
        xl: '14px',
        '2xl': '18px',
        '3xl': '26px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(20,37,29,0.04), 0 8px 24px -12px rgba(20,37,29,0.10)',
        lift: '0 2px 4px rgba(20,37,29,0.05), 0 20px 40px -18px rgba(7,92,66,0.28)',
        pop: '0 12px 40px -12px rgba(20,37,29,0.28)',
        soft: '0 1px 2px rgba(20,37,29,0.06)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        /* Final keyframe must be transform:none — a retained transform (fill both)
           would make the wrapper a containing block and trap fixed modals inside it. */
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'none' } },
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
