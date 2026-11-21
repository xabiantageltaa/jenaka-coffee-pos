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
        background: "var(--background)",
        foreground: "var(--foreground)",
        jenaka: {
          50: "#faf6f0",
          100: "#f4ede0",
          200: "#e9dac2",
          300: "#dcbf9f",
          400: "#cca17b",
          500: "#bf855e",
          600: "#ab6d4e",
          700: "#8c533f",
          800: "#734337",
          900: "#5e382f",
          950: "#341d18",
        },
      },
    },
  },
  plugins: [],
};
export default config;
