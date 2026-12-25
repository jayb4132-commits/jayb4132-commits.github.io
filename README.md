# Just Jay

A lightweight, file-driven personal notebook. The site loads page content from JSON in the content folder; layout and behavior live in index.html, styles.css and app.js.

## Editing content

Edit home.json for the introduction and links. Edit spaces.json, watches.json, travel.json and philosophy.json for their sections. Each section has a title and an entries array. Set groupBy to "city" to group entries by city.

A list entry can have name or title, city, cuisine, location, detail, note and url. All are optional. For a quote, use quote and attribution. Links must use http or https. Example shape (replace the placeholders, do not publish them):

{"name":"Place","city":"City","location":"Neighborhood","note":"Your note","url":"https://example.com"}

In travel.json, add destination objects to destinations. Use name, country, continent, lat and lng; latitude and longitude must be numbers. A placeholder shape:

{"name":"Place","country":"Country","continent":"Continent","lat":0,"lng":0}

The map plots destinations with valid coordinates. Counts are calculated from the destination array and unique nonempty country and continent values; use consistent names. Favorites and recommendations belong in sections, separately from travel history.

JSON requires double quotes and commas between entries, but no trailing comma after the last entry. Empty arrays keep sections empty. Coffee and restaurants files are retained as unused backups; Spaces I like is the active page.

## Preview

From this folder run `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/. Stop the server with Ctrl-C. Opening index.html directly may not load JSON. The travel map needs an internet connection for Leaflet and OpenStreetMap tiles.

## Publishing

GitHub Pages can serve this static folder from a repository's main branch and root. After Pages is enabled, commits to that branch trigger deployment. A custom domain can be added later in repository Pages settings, with DNS configured at the registrar. Keep the Google Sites draft as a backup until this site is working.
