# Just Jay

A lightweight, file-driven personal notebook. The site loads page content from JSON in the content folder; layout and behavior live in index.html, styles.css and app.js.

## Pages

- [Home](pages/home.md)
- [Ideas](pages/ideas.md)
- [Spaces and Places](pages/spaces.md)
- [Music](pages/music.md)
- [Travel](pages/travel.md)
- [Timepieces](pages/watches.md)

The site reads JSON from `content/`. Update the corresponding Markdown copy in `pages/` when the published content changes. Keep local editorial notes in `context/`.

## Editing content

Use `spaces.json` for the gallery, `watches.json` for the collection and On my mind, and `ideas.json` for the Quotes and Concepts sections. Use `music.json` for Spotify playlist names and IDs. The gallery groups places by city and uses the image, alt text, credit and photo source for each entry.

## Preview

From this folder run `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. Stop the server with Ctrl-C. Opening index.html directly may not load JSON. The interactive Travel globe in `globe.js` uses an equirectangular texture from `images/atlas.png`. Zooming loads the visible parts of a 14,400 × 7,200 world map from `images/atlas/`. The fallback uses a local SVG map projected with D3 Equal Earth from [Natural Earth boundaries](https://github.com/topojson/world-atlas). US state outlines come from [US Atlas](https://github.com/topojson/us-atlas). Hover names come from images/regions.json and images/regions-detail.json. Each row stores green spans as start column, exclusive end column and name index. Regenerate these alongside the corresponding globe textures when changing destinations. Keep both maps’ shading in sync with the visited states and countries in `content/travel.json`.

## Publishing

GitHub Pages can serve this static folder from a repository's main branch and root. After Pages is enabled, commits to that branch trigger deployment. A custom domain can be added later in repository Pages settings, with DNS configured at the registrar. Keep the Google Sites draft as a backup until this site is working.
