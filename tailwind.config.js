/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#001A4D',
        navy: '#001A4D',
        muted: '#334870',
        caption: '#5C6F91',
        brand: {
          DEFAULT: '#FF5A00',
          light: '#FF8540',
          dark: '#D94C00',
          wash: '#FFF2EB',
          border: '#FFD5BF',
        },
        accent: '#FD4040',
        coral: '#FD4040',
        pink: '#FF2F75',
        surface: '#F8FAFC',
        border: '#E2E8F0',
      },
      fontFamily: {
        display: ['Outfit', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        sans: ['DM Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: '8px',
        md: '14px',
        lg: '20px',
      },
    },
  },
  plugins: [],
};
