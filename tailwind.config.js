/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'Noto Sans Devanagari',
          'Noto Sans Bengali',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
      colors: {
        void: '#070b14',
        glass: 'rgba(10, 16, 30, 0.72)',
      },
    },
  },
  plugins: [],
};
