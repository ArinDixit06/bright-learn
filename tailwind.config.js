/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        base: "var(--bg-base)",
        surface: "var(--bg-surface)",
        muted: "var(--bg-muted)",
        primary: "var(--primary)",
        "primary-light": "var(--primary-light)",
        "primary-dark": "var(--primary-dark)",
        accent: "var(--accent)",
        "accent-light": "var(--accent-light)",
        success: "var(--success)",
        "success-light": "var(--success-light)",
        danger: "var(--danger)",
        "danger-light": "var(--danger-light)",
        border: "var(--border)",
        "border-strong": "var(--border-strong)",
        "text-primary": "var(--text-primary)",
        "text-secondary": "var(--text-secondary)",
        "text-muted": "var(--text-muted)"
      },
      fontFamily: {
        display: ['"Fraunces"', "serif"],
        body: ['"DM Sans"', "sans-serif"]
      },
      boxShadow: {
        soft: "var(--shadow-sm)",
        card: "var(--shadow-md)",
        lift: "var(--shadow-lg)"
      },
      backgroundImage: {
        "hero-wash":
          "radial-gradient(circle at top left, rgba(232,98,42,0.14), transparent 32%), radial-gradient(circle at 75% 25%, rgba(42,122,232,0.12), transparent 22%), linear-gradient(180deg, rgba(253,250,244,1), rgba(243,239,230,1))"
      }
    }
  },
  plugins: [],
};
