/** @type {import('tailwindcss').Config} */
/*
 * FOODBRIDGE 2.0 — white + green design system (owner direction 2026-12-25).
 * Semantic token names are kept from the layout redesign; values are the
 * classic FoodBridge palette so every page inherits white/emerald:
 *   deep forest #075C42 · emerald #12865A · fresh #20A66A · mint #E8F7EF
 *   warm white #FAFCF9 · heading #14251D · body #66746C · border #E4EBE6
 * Token mapping: obsidian=warm-white canvas, graphite=white surface,
 * charcoal=mint-tinted surface, ivory=heading ink, cream=body-dark,
 * gold=emerald accent (name retained for class compatibility).
 */
const config = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.{js,jsx}', './utils/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#FAFCF9',
        graphite: '#FFFFFF',
        charcoal: '#EFF6F1',
        ivory: '#14251D',
        cream: '#2E4238',
        gold: { DEFAULT: '#12865A', soft: '#20A66A', muted: '#0B6B47', deep: '#075C42' },
        goldmuted: '#0B6B47',
        emeralddeep: '#075C42',
        softemerald: '#12865A',
        mutedred: '#C0453A',
        amberbrand: '#B7791F',
        canvas: '#FAFCF9',
        soft: '#EFF6F1',
        ink: '#14251D',
        muted: '#66746C',
        line: '#E4EBE6',
        mint: '#E8F7EF',
        fresh: '#20A66A',
        warn: '#B7791F',
        danger: '#C0453A',
        forest: {
          DEFAULT: '#075C42',
          50: '#E8F7EF',
          100: '#D3EDDE',
          600: '#0B6B47',
          700: '#075C42',
          800: '#064A35',
          900: '#04382A',
        },
        emerald: {
          DEFAULT: '#12865A',
          50: '#E8F7EF',
          100: '#D3EDDE',
          200: '#A9DCC2',
          500: '#20A66A',
          600: '#12865A',
          700: '#0B6B47',
          800: '#075C42',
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
        card: '0 1px 2px rgba(7,92,66,0.06), 0 12px 32px -16px rgba(7,92,66,0.18)',
        lift: '0 2px 6px rgba(7,92,66,0.08), 0 24px 48px -20px rgba(7,92,66,0.28)',
        pop: '0 16px 48px -12px rgba(7,92,66,0.30)',
        soft: '0 1px 2px rgba(7,92,66,0.08)',
        gold: '0 14px 34px -14px rgba(18,134,90,0.45)',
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
