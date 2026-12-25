# Just Jay

A lightweight, file-driven personal notebook. The site loads page content from JSON in the content folder; layout and behavior live in index.html, styles.css and app.js.

## Pages

- [Home](pages/home.md)
- [Spaces and Places](pages/spaces.md)
- [Watches](pages/watches.md)
- [Philosophy](pages/philosophy.md)

The site reads JSON from `content/`. Update the corresponding Markdown copy in `pages/` when the published content changes. Keep local editorial notes in `context/`.

## Editing content

Use `spaces.json` for the gallery, `watches.json` for the collection and wishlist, and `philosophy.json` for the seven-item list. Each Philosophy item contains text, links, a quote or a book title. The gallery groups places by city and uses the image, alt text, credit and photo source for each entry.

## Preview

From this folder run `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. Stop the server with Ctrl-C. Opening index.html directly may not load JSON. The travel map needs an internet connection for Leaflet and OpenStreetMap tiles.

## Publishing

GitHub Pages can serve this static folder from a repository's main branch and root. After Pages is enabled, commits to that branch trigger deployment. A custom domain can be added later in repository Pages settings, with DNS configured at the registrar. Keep the Google Sites draft as a backup until this site is working.
