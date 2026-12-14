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

## Ratings Journal

[The journal](https://adampollack.net/ratings/) is linked from Projects. To publish
a list or review, copy [the first post](ratings/how-i-rank.html) to a new HTML
file under `ratings/` using a lowercase, hyphenated filename. Update the title,
description, canonical and social URLs, and article text. Add the post to the
appropriate category in [the journal index](ratings/index.html). For a list,
use an ordered list and state the scope and what the order measures. For a
score, label the scale and what it applies to, such as a season or album edition.

GitHub Pages publishes the site from `main`. Drafts and source workbooks belong
in the private rankings archive. The journal only needs the titles, scores, and
notes selected for publication.
