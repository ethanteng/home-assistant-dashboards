/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      screens: {
        'md': '900px', // Custom breakpoint for tablet/desktop switch
      },
    },
  },
  plugins: [],
  darkMode: 'class', // Enable dark mode by default
}

