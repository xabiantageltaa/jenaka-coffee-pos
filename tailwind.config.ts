import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Poppins'", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "Roboto", "sans-serif"],
      },
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        jenaka: {
          bg: "#FEF9F2", // Krem utama
          navy: {
            DEFAULT: "#1B2A6B",
            hover: "#142054",
            light: "#EEF2FF",
            50: "#F0F3FD",
          },
          orange: {
            DEFAULT: "#F4821F",
            hover: "#DE7013",
            light: "#FEF3E9",
            50: "#FFF7EE",
          },
          logo: "#FA6803",
          red: "#E7372B",
          charcoal: "#2C2C2C",
          muted: "#6E625B",
          surface: "#FFFDF9",
          border: "#E7DDD2",
          borderLight: "#F0E8DF",
        },
      },
    },
  },
  plugins: [],
};
export default config;
