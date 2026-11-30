import type { Config } from 'tailwindcss'

// Semantic colour tokens shared with the Altus Vera design system.
// Values live as CSS custom properties in src/app/globals.css (light on :root, dark on .dark).
const token = (name: string) => `var(--color-${name})`

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: token('primary'),
          hover: token('primary-hover'),
          soft: token('primary-soft'),
          dark: token('primary-dark'),
        },
        accent: { DEFAULT: token('accent'), soft: token('accent-soft') },
        success: { DEFAULT: token('green'), soft: token('green-soft') },
        danger: { DEFAULT: token('red'), soft: token('red-soft') },
        warning: { DEFAULT: token('amber'), soft: token('amber-soft') },

        heading: token('heading'),
        body: token('text'),
        muted: token('text-muted'),
        link: token('link'),

        page: token('bg-page'),
        surface: { DEFAULT: token('bg-card'), hover: token('bg-card-hover') },
        subtle: token('bg-subtle'),
        input: token('bg-input'),
        sidebar: token('bg-sidebar'),
        header: token('bg-header'),
        dropdown: token('bg-dropdown'),

        line: { DEFAULT: token('border'), strong: token('border-strong') },
      },
      borderRadius: {
        btn: 'var(--radius-btn)',
        card: 'var(--radius-card)',
        input: 'var(--radius-input)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
}

export default config
