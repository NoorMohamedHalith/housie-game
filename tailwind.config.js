/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ekta: {
          navy: '#0b2559',
          blue: '#163d82',
          sky: '#e6effc',
          gold: '#eab308',
          goldLight: '#fef08a',
          bogey: '#dc2626'
        }
      }
    }
  },
  plugins: []
};
