/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0F0D1E',
        muted: '#4A4670',
        caption: '#6B6890',
        brand: {
          DEFAULT: '#6C63F5',
          light: '#8B85FC',
          dark: '#5149D6',
          wash: '#F1F0FE',
          border: '#E0DEFB',
        },
        accent: '#F28C28',
        surface: '#F8F8FC',
        border: '#E8E7F0',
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

