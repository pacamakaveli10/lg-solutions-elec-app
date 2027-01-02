import type { Config } from "tailwindcss";

// Échelles validées dans Figma (fichier « LG Solutions Elec —
// Application de gestion », 2 janvier 2027). « marine » et « soleil »
// sont conservés comme alias pour compatibilité.
const navy = {
  50: "#EEF4FA",
  100: "#D9E6F2",
  200: "#B3CCE3",
  300: "#7EA6C9",
  400: "#3E6E9E",
  500: "#1B4E7E",
  600: "#123A61",
  700: "#0B2A4A",
  800: "#082138",
  900: "#06182B",
  950: "#04101E",
};

const sun = {
  50: "#FFF9E6",
  100: "#FEF3CF",
  200: "#FCE8A8",
  300: "#FAD97A",
  400: "#F8C945",
  500: "#F5B81E",
  600: "#C78F00",
  700: "#9A7000",
};

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy,
        marine: navy,
        sun,
        soleil: sun,
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        // Ombre douce par défaut pour les cartes.
        soft: "0 1px 2px rgb(6 24 43 / 0.06), 0 4px 12px rgb(6 24 43 / 0.05)",
      },
      borderRadius: {
        DEFAULT: "0.5rem",
      },
    },
  },
  plugins: [],
};

export default config;
