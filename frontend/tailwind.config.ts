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
        obsidian: {
          void: "#070709",
          DEFAULT: "#0B0B0F",
          card: "#121217",
          hover: "#1A1A22",
          border: "#23232C",
        },
        gold: {
          light: "#F3E7C4",
          DEFAULT: "#DFC07E",
          mid: "#C59E47",
          dark: "#9E7B2B",
        },
        violet: {
          accent: "#7C3AED",
          glow: "rgba(124, 58, 237, 0.15)",
        }
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        display: ["var(--font-cinzel)", "serif"],
      },
      backgroundImage: {
        "gold-gradient": "linear-gradient(135deg, #F3E7C4 0%, #DFC07E 35%, #C59E47 70%, #9E7B2B 100%)",
        "gold-subtle": "linear-gradient(135deg, rgba(223, 192, 126, 0.1) 0%, rgba(158, 123, 43, 0.05) 100%)",
      }
    },
  },
  plugins: [],
};

export default config;
