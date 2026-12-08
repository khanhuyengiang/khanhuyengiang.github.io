# khanhuyengiang.github.io

Personal website, served by GitHub Pages as plain static files (no build step).

```
index.html            academic homepage and CV          styles: assets/css/academic.css
play.html             playground: side projects, informal CV
                                                         styles: assets/css/play.css (pixel design system)
                                                         script: assets/play.js (sprites, theme toggle)
recipe/
  index.html          recipe table maker                recipe.js
  book.html           recipe book, one recipe at a time book.js
  recipes.jsonl       the book's recipes, one JSON object per line
  table.js            draws a recipe as an HTML table (used by both pages)
  compile.js          reorders ingredients so each step stays in one piece (loaded on first Compile)
  recipe.css          styles for both recipe pages, on top of assets/css/play.css
qsq-demo/
  index.html          interactive √X characterisation demo (RB, QSQ, QPT, GST)    demo.js, demo.css
  data-low.json       100 precomputed noise draws, hardware-realistic; regenerate with qsq's scripts/examples/web_demo_data.py --level low
  data-high.json      100 precomputed noise draws, infidelity 2-5e-3; regenerate with ... --level high
bloch/
  index.html          Bloch sphere playground (gates, rotations, custom gates, X/Y/Z measurement)    bloch.js, bloch.css
                      inspired by Blochy (github.com/kherb27/Blochy, MIT) but written from scratch; no dependencies
quantum-hardware/
  index.html          flowchart of the quantum computing stack; pick a hardware platform to fill in each box    hardware.js, hardware.css
                      platforms and their components live in the PLATFORMS array at the top of hardware.js; deep links like /quantum-hardware/#ions
quantum-hardware-slides/
  index.html          slides for the "Close to hardware" tutorial (16 slides)    slides.js, slides.css
                      wide screens: one 16:9 slide at a time (arrow keys, F full screen, M slide list); narrow screens: slides stack and scroll
                      slides are plain <article class="slide"> blocks in index.html; data-step="n" reveals parts one by one; deep links like /quantum-hardware-slides/#6
royal-deaths/
  index.html          compass of 100 rulers' deaths before 1800 on funny / dramatic axes, in the playground's pixel style (play.css, play.js); linked from play.html    deaths.js, deaths.css, data.js, img/ (+ img/px/ pixel versions)
                      rulers, blurbs and rough scores live in data.js; the page starts empty: drag faces from the tray onto the compass, or press Semi-rank (rough bands from the scores); Copy layout exports a ranking; credits are listed on the page
assets/
  katex/              KaTeX 0.16.11 (MIT, LICENSE inside), self-hosted: min js/css + woff2 fonts only; used by bloch/
  fonts/              self-hosted fonts (Inter, Newsreader, Jersey 15), declared at the top of each stylesheet
  img/                images (WebP; recipe-table*.webp are 2x captures of the book, a wide and a phone crop)
  Khanh_Giang_CV.pdf  the downloadable CV
```

Preview locally with `python3 -m http.server` and open http://localhost:8000.

## Notes

- **Adding a recipe to the book:** append it to `recipe/recipes.jsonl` as a single line. The maker's Download JSON has the right fields but is spread over several lines. The book opens on Lemon Bars; change `DEFAULT_RECIPE` in `recipe/book.js`.
- **Fonts** are served from `assets/fonts/` instead of Google Fonts, so pages make no third-party requests. Inter is cut down to weights 400–600 and Newsreader to 400–500, the only ones `academic.css` uses. Using a new weight means downloading the font again.
- **Images:** prefer lossless WebP for screenshots and pixel art, and give `<img>` its `width` and `height` so the page doesn't jump while it loads.
- **The CV** in `assets/` is the published copy. Replace it when the CV changes, since `.cv/` is gitignored.
- Placeholders to fill in are marked with `TODO` or `href="#"`.
