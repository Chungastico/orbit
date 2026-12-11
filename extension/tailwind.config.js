/** @type {import('tailwindcss').Config} */
export default {
  content: ["./popup.html", "./options.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      colors: {
        bg: "#0A0A0B", surface: "#111113", surface2: "#18181B", border: "#1F1F23",
        text: "#EDEDEF", muted: "#8A8F98", accent: "#5E6AD2", "accent-hover": "#828FFF",
        success: "#4CC38A", warning: "#E5B044", danger: "#F06A6A",
      },
      borderRadius: { md: "6px", lg: "8px", xl: "12px" },
    },
  },
  plugins: [],
};
