# Contributor guidance

## Layout and checks

- Root HTML files contain the portfolio and case studies. Shared styles and scripts are in `styles.css` and `app.js`. The Artist and Set Explorer uses modules under `lib/` and synthetic samples.
- Use Node.js 20 or newer. From the root, run `npm start` for local preview, `npm test` for the tests, and `npm run build` to generate `dist/`.
- When adding a page or asset directory, include it in the inputs checked by `scripts/build.mjs`. Keep private ranking or attendance CSVs out of the repo.
