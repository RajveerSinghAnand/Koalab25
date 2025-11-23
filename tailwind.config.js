export default {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class", // Enables manual dark mode switching
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: "#736EAE",
        secondary: "#D0ADC4",
        accent: "#3B1B5C",
        lightBackground: "#EBEEF5",
        darkBackground: "#183B4E",
      },
    },
  },
  plugins: [],
};
