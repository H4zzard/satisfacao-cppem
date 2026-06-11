import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // CPPEM Concursos (verde/preto/dourado)
        cppem: {
          green: "#00E63C",
          "green-dark": "#00803D",
          "green-military": "#1A3D2B",
          black: "#0A0A0A",
          card: "#111111",
          border: "#1E1E1E",
          white: "#F5F5F5",
          gray: "#888888",
          gold: "#C9A84C",
        },
        // Colégio CPPEM (navy/dourado/creme)
        colegio: {
          navy: "#0D1B3E",
          "navy-mid": "#162247",
          "navy-light": "#1E2F5E",
          gold: "#C9A227",
          "gold-dark": "#A07B10",
          "gold-light": "#E8C350",
          "gold-pale": "#F5E4A8",
          cream: "#EDE8D8",
          "off-white": "#F8F5EE",
          muted: "#8A9BB8",
        },
      },
      fontFamily: {
        // Concursos
        bebas: ["'Bebas Neue'", "sans-serif"],
        montserrat: ["'Montserrat'", "sans-serif"],
        // Colégio
        cinzel: ["'Cinzel'", "serif"],
        baskerville: ["'Libre Baskerville'", "serif"],
        dmsans: ["'DM Sans'", "sans-serif"],
      },
      borderRadius: {
        xl2: "1rem",
      },
    },
  },
  plugins: [],
};

export default config;
