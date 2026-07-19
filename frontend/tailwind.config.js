/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: "#15121b",
        primary: {
          DEFAULT: "#7c3aed",
          light: "#d2bbff",
          container: "#7c3aed",
          on: "#3f008e",
        },
        secondary: {
          DEFAULT: "#c3c0ff",
          container: "#3626ce",
          on: "#1d00a5",
        },
        tertiary: {
          DEFAULT: "#4cd7f6",
          container: "#007184",
          on: "#003640",
        },
        surface: {
          DEFAULT: "#15121b",
          dim: "#15121b",
          bright: "#3c3742",
          container: "#221e28",
          'container-low': "#1d1a24",
          'container-high': "#2c2833",
          'container-highest': "#37333e",
          'container-lowest': "#100d16",
        },
        on: {
          background: "#e8dfee",
          surface: "#e8dfee",
          'surface-variant': "#ccc3d8",
          error: "#ffdad6",
        },
        outline: {
          DEFAULT: "#958da1",
          variant: "#4a4455",
        },
        accent: {
          pink: "#EC4899",
          orange: "#F97316",
        },
        error: {
          DEFAULT: "#ffb4ab",
          container: "#93000a",
        }
      },
      borderRadius: {
        'lg': '0.5rem',
        'xl': '0.75rem',
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
