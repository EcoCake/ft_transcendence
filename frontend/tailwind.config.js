/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: '#D8E2DC',        //main background
          surface: '#FFE5D9',   //cards, modal and sidebars
          highlight: '#FFCAD4', //secondary accents and hover states
          accent: '#F4ACB7',    //primary buttons and key highlights
          muted: '#9D8189',     //borders, secondary text, placeholders
          text: '#2D2327',      //darker pick for readable text
          blush: '#E88C9A',     //deeper tint of accent, for buttons needing contrast
          rose: '#D96C85',      //deepest tint of accent, for buttons needing contrast (had to add it for the FAB subject to change)
        },
        danger: '#EF4444',     //std red for errors/deletes
        success: '#10B981',    //std green for success states
      },
      borderRadius: {
        'brand': '16px',
      }
    },
  },
  plugins: [],
}