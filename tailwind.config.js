/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#0F172A',
          'navy-light': '#1E293B',
          'navy-dark': '#020617',
          orange: '#F97316',
          'orange-light': '#FB923C',
          'orange-dark': '#C2410C',
        },
        orange: { 50: '#FEF3EA', 100: '#FDEBDD', 200: '#FBD5B5' },
        slate: { 50: '#FAF8F5', 100: '#F3F0EC', 200: '#ECE8E3', 300: '#DDD8D1' },
        pastel: {
          blue: '#E6EEFB',
          peach: '#FDEBDD',
          rose: '#FDE8E6',
          mint: '#E2F5EA',
          lavender: '#EEE9FB',
          butter: '#FFF3D6',
        },
        ink: {
          blue: '#2F5FBF',
          peach: '#C2410C',
          rose: '#BE3A34',
          mint: '#15803D',
          lavender: '#6D4FC2',
          butter: '#A16207',
        },
      },
      fontFamily: {
        sans: ['Roboto', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontWeight: { extrabold: '700' },
      boxShadow: {
        soft: '0 1px 2px 0 rgb(15 23 42 / 0.03), 0 2px 8px 0 rgb(15 23 42 / 0.04)',
        card: '0 4px 16px -4px rgb(15 23 42 / 0.07)',
      },
    },
  },
  plugins: [],
}
