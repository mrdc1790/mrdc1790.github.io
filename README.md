# Adam Pollack | Portfolio

A static portfolio for my professional background and personal software projects. The site is hosted on [GitHub Pages](https://adampollack.net/).

The home page links to the projects index, individual case studies, experience and education, and contact details. The project screenshots show the actual applications using synthetic data.

Run `npm start` to preview it locally with Node.js 20 or newer. Run `npm test` to check the demos and `npm run build` to create a portable static bundle.
GitHub Actions runs the demo tests and checks that the built bundle preserves the custom-domain file.

[Artist and Set Explorer](https://adampollack.net/artist-set-explorer.html)
combines ranking and live-set CSVs in the browser. The synthetic example shows
repeated dates, B2Bs, and a credited alias. The import accepts ranking exports with
Artist Name and TOTAL, plus set logs with Date and Artist. It uses dated rows
for attendance and reports skipped rows and missing scores. The repo contains
only the synthetic example. CSV data stays in memory in the browser.
