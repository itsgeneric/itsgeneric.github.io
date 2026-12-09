# anirudhr.me

Source of [anirudhr.me](https://anirudhr.me), the personal academic website of Anirudh Raju (Anirudh R).

Plain HTML and CSS with a little JavaScript: no framework, no build step. GitHub Pages serves the `main` branch as-is (`.nojekyll` turns off Jekyll processing).

| Path | What it is |
|---|---|
| `index.html` | Home: about, research interests, news, research, publications, experience, teaching, skills, contact |
| `research/*.html` | One page per research project (KG-RAG, QRAG, BLRMap) |
| `assets/css/site.css` | All styles, including light/dark themes and print |
| `assets/js/site.js` | Theme toggle, abstract/BibTeX panels, news toggle, bar charts |
| `assets/cv/AnirudhRaju_CV.pdf` | Public CV (no phone number) |
| `CNAME` | Custom domain for GitHub Pages; keep this file |

Charts are written as data in a `data-chart` attribute on a `<figure class="chart">`, with a data table inside the figure as the fallback when JavaScript is off.

To preview locally: `python -m http.server 8000` in this folder, then open http://localhost:8000.
