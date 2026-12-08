/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--color-bg)",
        surface: "var(--color-surface)",
        ink: "var(--color-ink)",
        "ink-muted": "var(--color-ink-muted)",
        primary: "var(--color-primary)",
        "on-primary": "var(--color-on-primary)",
        line: "var(--color-border)",
        danger: "var(--color-danger)",
        "danger-bg": "var(--color-danger-bg)",
      },
    },
  },
  plugins: [],
};
