/** @type {import('tailwindcss').Config} */
export default {
  content: ["./popup.html", "./options.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"], display: ["Poppins", "Inter", "system-ui", "sans-serif"] },
      colors: {
        bg: "#07122A", surface: "#0E2147", surface2: "#13295A", border: "rgba(238,241,246,0.10)",
        text: "#EEF1F6", muted: "#8E9AB3", accent: "#FF5A36", "accent-hover": "#FF7552",
        success: "#4CC38A", warning: "#E5B044", danger: "#F06A6A",
      },
      borderRadius: { md: "6px", lg: "8px", xl: "12px" },
    },
  },
  plugins: [],
};
