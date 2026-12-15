/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#001A4D',
        muted: '#334770',
        caption: '#5C6D91',
        brand: {
          DEFAULT: '#FF2F75',
          coral: '#FD4040',
          pink: '#FF2F75',
          orange: '#FF5A00',
          light: '#FF6B9D',
          dark: '#D91B5C',
          wash: '#FFF0F5',
          border: '#FFC2D8',
        },
        navy: {
          DEFAULT: '#001A4D',
          light: '#0D2E6E',
          dark: '#001236',
          wash: '#EDF2FA',
          border: '#D3DDF0',
        },
        accent: '#FD4040',
        surface: '#F7F8FC',
        border: '#E4E8F2',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(90deg, #FF2F75 0%, #FD4040 100%)',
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

