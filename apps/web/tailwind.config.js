/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ── Zoe Brand Palette ──────────────────────────────
        gold: {
          50:  '#FFFBEB',
          100: '#FEF3C7',
          200: '#FDE68A',
          300: '#FCD34D',
          400: '#FBBF24',
          500: '#F4CB66',   // Primary: Warm Sunlight Gold
          600: '#D97706',
          700: '#B45309',
          800: '#92400E',
          900: '#78350F',
        },
        alabaster: '#FAF9F6',  // Light surface
        charcoal:  '#1E1E1E',  // Dark surface
        ember:     '#FF6B35',  // Accent: warm ember
        twilight:  '#2D1B69',  // Deep purple twilight
        candlelight: '#FFF8E7', // Warm candlelight
        mist:      '#E8E4DC',  // Soft mist
        slate:     '#4A4A5A',  // Muted text
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Playfair Display', 'Georgia', 'serif'],
      },
      animation: {
        'pulse-slow':   'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow':         'glow 2s ease-in-out infinite alternate',
        'float':        'float 6s ease-in-out infinite',
        'constellation':'constellation 8s ease-in-out infinite',
        'fade-in':      'fadeIn 0.3s ease-in-out',
        'slide-up':     'slideUp 0.3s ease-out',
      },
      keyframes: {
        glow: {
          '0%':   { boxShadow: '0 0 5px #F4CB66, 0 0 10px #F4CB66' },
          '100%': { boxShadow: '0 0 20px #F4CB66, 0 0 40px #F4CB66, 0 0 60px #F4CB66' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-10px)' },
        },
        constellation: {
          '0%, 100%': { opacity: '0.6', transform: 'scale(1)' },
          '50%':      { opacity: '1',   transform: 'scale(1.1)' },
        },
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { transform: 'translateY(10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
      },
      backgroundImage: {
        'twilight-gradient':    'linear-gradient(135deg, #1a0533 0%, #2D1B69 50%, #0f0f23 100%)',
        'candlelight-gradient': 'linear-gradient(135deg, #FFF8E7 0%, #FAF9F6 50%, #FEF3C7 100%)',
        'gold-shimmer':         'linear-gradient(90deg, #F4CB66 0%, #FBBF24 50%, #F4CB66 100%)',
      },
    },
  },
  plugins: [],
};
