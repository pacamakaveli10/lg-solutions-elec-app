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
        marine: {
          50: "#eef4fa",
          100: "#d9e6f2",
          200: "#b3cce3",
          300: "#7ea6c9",
          400: "#4a7cae",
          500: "#1f4e79",
          600: "#16395c",
          700: "#0b2545",
          800: "#081a33",
          900: "#05101f",
        },
        soleil: {
          DEFAULT: "#f5b800",
          50: "#fff8e1",
          100: "#ffefb0",
          200: "#ffe580",
          300: "#ffd94d",
          400: "#f5b800",
          500: "#e0a800",
          600: "#b98a00",
        },
      },
    },
  },
  plugins: [],
};

export default config;
