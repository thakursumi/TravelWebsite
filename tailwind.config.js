/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ocean: '#10272B',
        forest: '#1A383D',
        ivory: '#F7F3EC',
        cream: '#EDE6DA',
        champagne: '#C8A477',
        bronze: '#6C5232',
        mist: '#D8E5E1',
        charcoal: '#171E20',
        slateMuted: '#505B59',
        divider: '#DDD5C8',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Manrope', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        sharp: '0px',
        editorial: '2px',
        control: '3px',
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 0.8, 0.24, 1)',
      },
      maxWidth: {
        wide: '1440px',
        editorial: '1280px',
        reading: '760px',
      },
    },
  },
  plugins: [],
};
