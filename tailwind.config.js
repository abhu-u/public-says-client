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
          DEFAULT: '#FF5A00',
          coral: '#FD4040',
          pink: '#FF2F75',
          light: '#FF8533',
          dark: '#D94400',
          wash: '#FFF2EB',
          border: '#FFD6BF',
        },
        navy: {
          DEFAULT: '#001A4D',
          light: '#0D2E6E',
          dark: '#001236',
          wash: '#EDF2FA',
          border: '#D3DDF0',
        },
        accent: '#FF2F75',
        surface: '#F7F8FC',
        border: '#E4E8F2',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(90deg, #FF5A00 0%, #FD4040 50%, #FF2F75 100%)',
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

