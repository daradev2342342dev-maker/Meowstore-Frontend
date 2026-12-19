/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        meow: {
          bg: '#08040D',
          card: '#170D20',
          primary: '#FF4FA3',
          secondary: '#FF80CE',
          light: '#FFD6EA',
          purple: '#A855F7',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Fredoka"', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        'neon-pink': '0 0 20px rgba(255, 79, 163, 0.45)',
        'neon-purple': '0 0 24px rgba(168, 85, 247, 0.35)',
      },
    },
  },
  plugins: [],
};
