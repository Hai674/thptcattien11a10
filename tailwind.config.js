/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    screens: {
      xs: '420px',
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
      '2xl': '1536px',
    },
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Be Vietnam Pro"', 'sans-serif'],
        serif: ['"Fraunces"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        varsity: {
          crimson: "#B91C1C",
          coral: "#EA580C",
          gold: "#D97706",
          ivory: "#FBF8F3",
          obsidian: "#09090D",
        },
        cyber: {
          blue: "#ea580c",
          cyan: "#f59e0b",
          violet: "#e11d48",
          pink: "#fb7185",
          emerald: "#10b981",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      boxShadow: {
        'glow-cyan': '0 0 24px -5px rgba(245, 158, 11, 0.42), 0 0 10px -2px rgba(234, 88, 12, 0.28)',
        'glow-violet': '0 0 24px -5px rgba(225, 29, 72, 0.4), 0 0 10px -2px rgba(225, 29, 72, 0.25)',
        'glow-blue': '0 0 24px -5px rgba(185, 28, 28, 0.42), 0 0 10px -2px rgba(245, 158, 11, 0.25)',
        'glow-amber': '0 0 25px -5px rgba(245, 158, 11, 0.45), 0 0 10px -2px rgba(245, 158, 11, 0.28)',
        'varsity': '0 1px 2px rgba(28, 25, 23, 0.04), 0 14px 34px -16px rgba(120, 53, 15, 0.14)',
        'varsity-dark': '0 22px 50px -18px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.07)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'float-subtle': 'floatSubtle 7s ease-in-out infinite',
        'shimmer': 'shimmer 2.8s infinite linear',
        'gradient-x': 'gradientX 8s ease infinite',
        'glow-pulse': 'glowPulse 3.5s ease-in-out infinite',
        'marquee-slow': 'marqueeSlow 28s linear infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        floatSubtle: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        gradientX: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        glowPulse: {
          '0%, 100%': { opacity: '0.65' },
          '50%': { opacity: '1' },
        },
        marqueeSlow: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
}
