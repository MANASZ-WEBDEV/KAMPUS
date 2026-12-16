import type { Config } from 'tailwindcss';

/**
 * Tailwind config — exactly matches the Engineering Incubator PWA design system.
 * Source: stitch_campus_innovation_platform_pwa/engineering_incubator_pwa/DESIGN.md
 */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      // ── Academic Crimson & Bronze Material You palette ───────────────────────
      colors: {
        primary: '#881337',
        'on-primary': '#ffffff',
        'primary-container': '#9f1239',
        'on-primary-container': '#fecdd3',
        'primary-fixed': '#ffe4e6',
        'primary-fixed-dim': '#fda4af',
        'on-primary-fixed': '#4c0519',
        'on-primary-fixed-variant': '#881337',
        'inverse-primary': '#fda4af',
        'surface-tint': '#9f1239',

        secondary: '#92400e',
        'on-secondary': '#ffffff',
        'secondary-container': '#d97706',
        'on-secondary-container': '#fffbeb',
        'secondary-fixed': '#fef3c7',
        'secondary-fixed-dim': '#fcd34d',
        'on-secondary-fixed': '#451a03',
        'on-secondary-fixed-variant': '#78350f',

        tertiary: '#312e81',
        'on-tertiary': '#ffffff',
        'tertiary-container': '#4338ca',
        'on-tertiary-container': '#e0e7ff',
        'tertiary-fixed': '#e0e7ff',
        'tertiary-fixed-dim': '#c7d2fe',
        'on-tertiary-fixed': '#1e1b4b',
        'on-tertiary-fixed-variant': '#3730a3',

        surface: '#fcfaf8',
        'surface-dim': '#ede7e1',
        'surface-bright': '#fcfaf8',
        'surface-container-lowest': '#ffffff',
        'surface-container-low': '#f7f3ef',
        'surface-container': '#f1ebe5',
        'surface-container-high': '#e9e1d9',
        'surface-container-highest': '#e1d7cd',
        'surface-variant': '#e1d7cd',
        'on-surface': '#1f171a',
        'on-surface-variant': '#524347',
        'inverse-surface': '#35272b',
        'inverse-on-surface': '#faf2f4',

        background: '#fcfaf8',
        'on-background': '#1f171a',

        outline: '#7d6b70',
        'outline-variant': '#d1c2c6',

        error: '#ba1a1a',
        'on-error': '#ffffff',
        'error-container': '#ffdad6',
        'on-error-container': '#93000a',
      },

      // ── Border radius ─────────────────────────────────────────────────────────
      borderRadius: {
        sm: '0.25rem',
        DEFAULT: '0.25rem',
        md: '0.5rem',
        lg: '0.75rem',
        xl: '1rem',
        '2xl': '1.5rem',
        full: '9999px',
      },

      // ── Spacing ───────────────────────────────────────────────────────────────
      spacing: {
        'space-2xs': '0.125rem',
        'space-xs': '0.25rem',
        'space-sm': '0.5rem',
        'space-md': '1rem',
        'space-lg': '1.5rem',
        'space-xl': '2rem',
        'space-2xl': '3rem',
        gutter: '1rem',
        'gutter-md': '1.5rem',
        'gutter-lg': '2rem',
        margin: '1rem',
        'margin-md': '1.5rem',
        'margin-lg': '3rem',
      },

      // ── Fonts ─────────────────────────────────────────────────────────────────
      fontFamily: {
        sans: ['Manrope', 'sans-serif'],
        headline: ['Outfit', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },

      // ── Font sizes with design-system line-height / letter-spacing ───────────
      fontSize: {
        'headline-xl': ['2.25rem', { lineHeight: '2.75rem', letterSpacing: '-0.025em', fontWeight: '700' }],
        'headline-xl-mobile': ['1.75rem', { lineHeight: '2.125rem', letterSpacing: '-0.02em', fontWeight: '700' }],
        'headline-lg': ['1.75rem', { lineHeight: '2.25rem', letterSpacing: '-0.02em', fontWeight: '600' }],
        'headline-lg-mobile': ['1.375rem', { lineHeight: '1.75rem', letterSpacing: '-0.015em', fontWeight: '600' }],
        'headline-md': ['1.25rem', { lineHeight: '1.625rem', letterSpacing: '-0.01em', fontWeight: '600' }],
        'headline-sm': ['1.125rem', { lineHeight: '1.5rem', letterSpacing: '0', fontWeight: '600' }],
        'body-lg': ['1.125rem', { lineHeight: '1.75rem', letterSpacing: '-0.01em', fontWeight: '400' }],
        'body-md': ['1rem', { lineHeight: '1.5rem', letterSpacing: '0', fontWeight: '400' }],
        'body-sm': ['0.875rem', { lineHeight: '1.375rem', letterSpacing: '0', fontWeight: '400' }],
        'label-lg': ['0.875rem', { lineHeight: '1.25rem', letterSpacing: '0.01em', fontWeight: '600' }],
        'label-md': ['0.75rem', { lineHeight: '1rem', letterSpacing: '0.02em', fontWeight: '600' }],
        'label-sm': ['0.6875rem', { lineHeight: '0.875rem', letterSpacing: '0.04em', fontWeight: '700' }],
        'code-sm': ['0.8125rem', { lineHeight: '1.125rem', letterSpacing: '-0.01em', fontWeight: '500' }],
      },

      // ── Elevation shadows ─────────────────────────────────────────────────────
      boxShadow: {
        'level-1': '0 4px 20px -2px rgba(15, 23, 42, 0.05)',
        'level-2': '0 8px 24px -4px rgba(15, 23, 42, 0.08)',
        'level-3': '0 -4px 16px -2px rgba(15, 23, 42, 0.04)',
        'level-4': '0 20px 32px -8px rgba(15, 23, 42, 0.16)',
      },
    },
  },
  plugins: [],
} satisfies Config;
