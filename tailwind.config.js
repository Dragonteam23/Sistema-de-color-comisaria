/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace']
      },
      colors: {
        tactical: {
          950: '#06090f',
          900: '#0b111e',
          800: '#131c31',
          700: '#1e293b'
        }
      }
    }
  },
  plugins: []
};
