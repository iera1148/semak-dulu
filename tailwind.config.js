/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F2',
        forest: {
          DEFAULT: '#183D35',
          light: '#235248',
          dark: '#112D27',
        },
        sage: {
          DEFAULT: '#DDE9DF',
          light: '#EBF2EC',
          dark: '#CADDCF',
        },
        coral: {
          DEFAULT: '#F28C79',
          light: '#F8A899',
          dark: '#E26D57',
        },
        amber: {
          DEFAULT: '#F4D779',
          light: '#FAE6A4',
          dark: '#E5C45A',
        },
        dark: '#222B28',
      },
    },
  },
  plugins: [],
}
