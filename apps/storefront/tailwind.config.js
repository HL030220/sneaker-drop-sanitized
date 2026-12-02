import forms from "@tailwindcss/forms"

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#0E0E10",
        surface: "#16161A",
        "surface-elevated": "#1E1E24",
        bone: "#F4F3EF",
        ash: "#8E8E93",
        hairline: "rgba(244, 243, 239, 0.12)",
        vermilion: "#C84B31",
        "electric-blue": "#2563EB",
        "prisma-purple": "#A855F7",
        "solar-coral": "#FF4D2D",
        "aurora-cyan": "#06B6D4",
      },
      fontFamily: {
        display: ['"Space Grotesk"', "sans-serif"],
        mono: ['"Space Mono"', "monospace"],
        body: ["Geist", '"Space Grotesk"', "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "4px",
        sm: "2px",
        md: "4px",
        lg: "4px",
      },
    },
  },
  plugins: [forms],
}
