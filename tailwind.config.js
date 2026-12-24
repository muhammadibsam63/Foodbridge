/** @type {import('tailwindcss').Config} */
/*
 * FOODBRIDGE 2.0 — dark editorial design system.
 * Semantic tokens are the source of truth; legacy names (canvas/ink/muted/
 * line/mint/soft/forest/fresh) are remapped onto the same palette so every
 * existing page inherits the redesign without a class-by-class rewrite.
 *   obsidian #111210 · graphite #191A17 · charcoal #22231F
 *   ivory #F4F0E7 · cream #E9E3D7 · gold #C8A96B · goldmuted #9E8351
 *   emeralddeep #477A60 · softemerald #71947B · mutedred #C36F65 · amber #C69B55
 */
const config = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.{js,jsx}', './utils/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#111210',
        graphite: '#191A17',
        charcoal: '#22231F',
        ivory: '#F4F0E7',
        cream: '#E9E3D7',
        gold: { DEFAULT: '#C8A96B', soft: '#D9BE8C', muted: '#9E8351', deep: '#7E683F' },
        goldmuted: '#9E8351',
        emeralddeep: '#477A60',
        softemerald: '#71947B',
        mutedred: '#C36F65',
        amberbrand: '#C69B55',
        /* Legacy semantic names, remapped to the dark editorial palette. */
        canvas: '#111210',
        soft: '#191A17',
        ink: '#F4F0E7',
        muted: '#A79F8F',
        line: '#2C2D27',
        mint: '#24352A',
        fresh: '#71947B',
        warn: '#C69B55',
        danger: '#C36F65',
        forest: {
          DEFAULT: '#477A60',
          50: '#1E2A22',
          100: '#26362B',
          600: '#527F68',
          700: '#477A60',
          800: '#2E4A3C',
          900: '#171814',
        },
        emerald: {
          DEFAULT: '#71947B',
          50: '#1E2A22',
          100: '#26362B',
          200: '#33473A',
          500: '#7FA38A',
          600: '#71947B',
          700: '#8FB09A',
          800: '#477A60',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-manrope)', 'var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        lg: '10px',
        xl: '14px',
        '2xl': '18px',
        '3xl': '26px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(0,0,0,0.35), 0 12px 32px -16px rgba(0,0,0,0.55)',
        lift: '0 2px 6px rgba(0,0,0,0.4), 0 24px 48px -20px rgba(0,0,0,0.7)',
        pop: '0 16px 48px -12px rgba(0,0,0,0.75)',
        soft: '0 1px 2px rgba(0,0,0,0.35)',
        gold: '0 14px 34px -14px rgba(200,169,107,0.55)',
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
