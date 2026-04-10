import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: "#0c1017",
          elevated: "#121826",
          card: "#161d2c",
          border: "#2a3548",
          muted: "#64748b",
        },
        accent: {
          DEFAULT: "#818cf8",
          bright: "#a5b4fc",
          dim: "#4f46e5",
          glow: "rgba(129, 140, 248, 0.35)",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        panel: "0 0 0 1px rgba(129, 140, 248, 0.08), 0 24px 48px -12px rgba(0,0,0,0.55)",
        glow: "0 0 40px -10px rgba(129, 140, 248, 0.5)",
      },
      backgroundImage: {
        "grid-fade":
          "radial-gradient(ellipse 80% 60% at 50% -30%, rgba(79, 70, 229, 0.22), transparent), linear-gradient(180deg, #0c1017 0%, #0b0e14 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
