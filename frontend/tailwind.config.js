/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#09090B',
        charcoal: '#121217',
        slatecard: '#1A1A22',
        gold: {
          300: '#F8D775',
          400: '#F5C451',
          500: '#D4AF37',
          600: '#B58E22',
        },
      },
      fontFamily: {
        display: ['"Cinzel"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 30px -8px rgba(212, 175, 55, 0.28)',
      },
    },
  },
  plugins: [],
};
