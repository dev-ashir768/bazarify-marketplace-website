/** Tailwind v4 via PostCSS — required for `next build --webpack` (turbopack rules don't apply). */
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
