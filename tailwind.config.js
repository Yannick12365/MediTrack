const { colors } = require("./src/theme/colors");

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: colors.background,
        surface: colors.surface,
        "surface-secondary": colors.surfaceSecondary,

        primary: colors.primary,
        "primary-light": colors.primaryLight,
        "primary-dark": colors.primaryDark,

        text: colors.text,
        "text-secondary": colors.textSecondary,
        "text-muted": colors.textMuted,

        border: colors.border,
      },
    },
  },
  plugins: [],
};
