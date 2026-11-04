import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060E1B',
          900: '#0D1B2E',
          800: '#152339',
          700: '#1A2B4A',
          600: '#233660',
        },
        brand: {
          500: '#5BA4D8',
          600: '#2970B8',
          700: '#1E5A9C',
          800: '#174D88',
          blue: '#2970B8',
          'blue-mid': '#3D87CC',
          'blue-light': '#5BA4D8',
        },
        border: 'hsl(var(--border))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Sora', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
}

export default config
