/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#0B5D63', dark: '#084247', soft: '#E2EFEE', mid: '#2C7A7F' },
        sage: { DEFAULT: '#B8CDB6', soft: '#E6EEE4', dark: '#476150' },
        paper: '#FAF7F2',
        line: '#E7E1D6',
        ink: '#1E2B2C',
        muted: '#5E6B6B',
        slot: { avail: '#4F9D69', availSoft: '#E4F2E8', off: '#C8C5BE', offSoft: '#F0EEE9', sel: '#2F6DB5' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 1px 2px rgba(20,45,45,0.05)', pop: '0 8px 24px rgba(20,45,45,0.10)' },
      borderRadius: { xl: '0.875rem' },
    },
  },
  plugins: [],
}
