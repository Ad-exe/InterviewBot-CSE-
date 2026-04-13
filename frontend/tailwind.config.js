/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Warm ivory/cream backgrounds
        ivory: {
          50:  '#FDFCF9',
          100: '#FAF8F3',
          200: '#F5F0E8',
          300: '#EDE5D8',
          400: '#E2D9C8',
          500: '#D3C9B5',
        },
        // Warm sand tones
        sand: {
          100: '#F2EDE4',
          200: '#E8DFD0',
          300: '#D6CABC',
          400: '#C2B5A3',
          500: '#A89680',
          600: '#8B7A65',
        },
        // Rich ink / charcoal blacks
        ink: {
          50:  '#F6F5F3',
          100: '#EDEBE7',
          200: '#D5D1CA',
          300: '#B5AFA5',
          400: '#918A7E',
          500: '#706860',
          600: '#524D47',
          700: '#363330',
          800: '#201E1B',
          900: '#131210',
        },
        // Warm amber gold accent
        amber: {
          300: '#E8C97A',
          400: '#D4A853',
          500: '#C09238',
          600: '#A57A28',
          700: '#8A6220',
        },
        // Status colors — muted, warm-toned
        success: {
          50:  '#F0FAF4',
          500: '#3A8F5A',
          600: '#2E7249',
        },
        warning: {
          50:  '#FDF8EC',
          500: '#C49030',
          600: '#9E7325',
        },
        danger: {
          50:  '#FDF0F0',
          500: '#C0474A',
          600: '#982E31',
        },
      },
      fontFamily: {
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Georgia', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        'card':    '0 1px 3px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)',
        'card-md': '0 2px 8px rgba(0,0,0,0.08), 0 8px 32px rgba(0,0,0,0.06)',
        'card-lg': '0 4px 16px rgba(0,0,0,0.10), 0 16px 48px rgba(0,0,0,0.08)',
        'btn':     '0 1px 3px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)',
        'btn-hover': '0 4px 12px rgba(0,0,0,0.18)',
        'inner-sm': 'inset 0 1px 3px rgba(0,0,0,0.06)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      animation: {
        'fade-in':      'fadeIn 0.4s ease-out',
        'slide-up':     'slideUp 0.4s ease-out',
        'slide-in':     'slideIn 0.3s ease-out',
        'pulse-soft':   'pulseSoft 2.5s ease-in-out infinite',
        'float':        'float 4s ease-in-out infinite',
        'mouth-speak':  'mouthSpeak 0.25s ease-in-out infinite alternate',
        'wave':         'wave 1.2s ease-in-out infinite',
        'blink':        'blink 3s ease-in-out infinite',
        'nod':          'nod 2s ease-in-out infinite',
        'thinking-dot': 'thinkingDot 1.4s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%':   { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%':   { opacity: '0', transform: 'translateX(-12px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%':      { opacity: '0.6' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%':      { transform: 'translateY(-8px)' },
        },
        mouthSpeak: {
          '0%':   { transform: 'scaleY(0.2)' },
          '100%': { transform: 'scaleY(1)' },
        },
        wave: {
          '0%, 100%': { transform: 'scaleY(0.4)' },
          '50%':      { transform: 'scaleY(1)' },
        },
        blink: {
          '0%, 45%, 55%, 100%': { transform: 'scaleY(1)' },
          '50%':                 { transform: 'scaleY(0.05)' },
        },
        nod: {
          '0%, 100%': { transform: 'rotateX(0deg)' },
          '30%':      { transform: 'rotateX(8deg)' },
          '70%':      { transform: 'rotateX(-4deg)' },
        },
        thinkingDot: {
          '0%, 80%, 100%': { transform: 'scale(0.6)', opacity: '0.4' },
          '40%':           { transform: 'scale(1)',   opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
