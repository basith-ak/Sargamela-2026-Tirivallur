import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        crimson: {
          DEFAULT: "#C93044",
          light: "#E04060",
          dark: "#A02035",
        },
        maroon: {
          DEFAULT: "#7A1510",
          dark: "#3A0505",
          darker: "#1A0202",
        },
        gold: {
          DEFAULT: "#F9D84A",
          dark: "#F2C230",
          light: "#FDE87A",
        },
        bgpage: "#F5F6FA",
        // Extend existing colors too so we can use them directly
        red: {
          50: "#fef2f2",
          100: "#fee2e2",
          200: "#fecaca",
          300: "#fca5a5",
          400: "#f87171",
          500: "#ef4444",
          600: "#dc2626",
          700: "#b91c1c",
          800: "#991b1b",
          900: "#7f1d1d",
        },
      },
      fontFamily: {
        oswald: ["Oswald", "sans-serif"],
        inter: ["Inter", "sans-serif"],
        mono: ["Roboto Mono", "monospace"],
        malayalam: ["Noto Sans Malayalam", "Manjari", "sans-serif"],
      },
      keyframes: {
        ticker: {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(-100%)" },
        },
        blink: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0" },
        },
        fadeInDown: {
          "0%": { opacity: "0", transform: "translateY(-10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideDown: {
          "0%": { maxHeight: "0", opacity: "0" },
          "100%": { maxHeight: "1000px", opacity: "1" },
        },
      },
      animation: {
        ticker: "ticker 25s linear infinite",
        blink: "blink 1s step-end infinite",
        fadeInDown: "fadeInDown 0.3s ease-out",
        slideDown: "slideDown 0.3s ease-out",
      },
      backgroundImage: {
        "gradient-crimson": "linear-gradient(135deg, #C93044 0%, #A02035 100%)",
        "gradient-maroon": "linear-gradient(180deg, #7A1510 0%, #3A0505 100%)",
        "gradient-top": "linear-gradient(90deg, #C93044 0%, #F9D84A 50%, #F97316 100%)",
        "gradient-hero": "linear-gradient(135deg, #1A0202 0%, #3A0505 40%, #0A0A1A 100%)",
      },
    },
  },
  plugins: [],
};

export default config;

