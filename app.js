const pages = ["home", "spaces", "watches", "travel", "ideas"];
const main = document.getElementById("content");
let map = null;
let routeId = 0;
function el(tag, text = "", className = "") { const node = document.createElement(tag); if (text) node.textContent = text; if (className) node.className = className; return node; }
function safeLink(label, url) { try { const parsed = new URL(url, location.href); if (!["http:", "https:"].includes(parsed.protocol)) throw new Error("Invalid URL"); const a = el("a", label); a.href = parsed.href; return a; } catch { return el("span", label); } }
function itemNode(item, omitCity = false) { const li = el("li", "", "entry"); const label = item.title || item.name || ""; if (label) { const strong = el("strong"); strong.append(item.url ? safeLink(label, item.url) : document.createTextNode(label)); li.append(strong); } if (item.quote) { const quote = el("blockquote", item.quote); if (item.attribution) quote.append(el("cite", " — " + item.attribution)); li.append(quote); } const meta = [omitCity ? "" : item.city, item.cuisine, item.location, item.detail].filter(Boolean).join(" · "); if (meta) li.append(el("p", meta, "meta")); if (item.note) li.append(el("p", item.note)); return li; }
function entriesList(items, omitCity = false) { const list = el("ul", "", "entries"); items.forEach(item => list.append(itemNode(item, omitCity))); return list; }
function watchGrid(items) {
  const list = el("ul", "", "watch-grid");
  for (const item of items) {
    const li = el("li");
    const link = safeLink("", item.url);
    const frame = el("span", "", "watch-photo");
    const photo = el("img");
    photo.src = item.image;
    photo.alt = "";
    frame.append(photo);
    link.append(frame, el("span", item.name));
    li.append(link);
    if (item.note) li.append(el("p", item.note, "watch-note"));
    if (item.detail) li.append(el("p", item.detail, item.note ? "watch-spec" : "meta"));
    if (item.otherUrl) li.append(safeLink(item.otherLabel, item.otherUrl));
    list.append(li);
  }
  return list;
}
function placesGallery(items) {
  const gallery = el("div", "", "places");
  const preview = el("dialog", "", "photo-preview");
  preview.setAttribute("aria-label", "Place photo");
  const close = el("button", "Close");
  close.addEventListener("click", () => preview.close());
  preview.addEventListener("click", e => { if (e.target === preview) preview.close(); });
  const full = el("img");
  const caption = el("div", "", "photo-caption");
  preview.append(close, full, caption);
  gallery.append(preview);

  const groups = new Map();
  for (const item of items) {
    if (!groups.has(item.city)) groups.set(item.city, []);
    groups.get(item.city).push(item);
  }
  for (const [city, places] of groups) {
    const group = el("section", "", "place-city");
    group.append(el("h3", city));
    if (places.length > 1 || places[0].panorama) group.classList.add("wide");
    for (const item of places) {
      const figure = el("figure");
      if (item.image) {
        const button = el("button", "", "place-photo");
        button.setAttribute("aria-label", "Enlarge photo of " + item.name);
        const img = el("img");
        img.alt = item.alt;
        img.src = item.image;
        img.loading = "lazy";
        button.append(img);
        button.addEventListener("click", () => {
          full.src = img.src;
          full.alt = img.alt;
          caption.replaceChildren(el("span", item.name + ", " + city), safeLink(item.credit, item.photoSource));
          preview.showModal();
        });
        figure.append(button);
      }
      const label = el("figcaption", "", "photo-caption");
      label.append(el("span", item.name));
      if (item.credit) label.append(safeLink(item.credit, item.photoSource));
      figure.append(label);
      group.append(figure);
    }
    gallery.append(group);
  }
  return gallery;
}
function renderSections(sections) { (sections || []).forEach(s => { const items = Array.isArray(s.entries) ? s.entries : []; if (!items.length) return; const section = el("section", "", "section"); if (s.title) section.append(el("h2", s.title)); if (s.layout === "ideas") { section.classList.add("ideas"); section.append(ideaList(items)); } else if (s.layout === "places") { section.append(placesGallery(items)); } else if (items.every(item => item.image)) { section.append(watchGrid(items)); } else if (s.groupBy === "city") { const groups = new Map(); items.forEach(item => { const city = item.city || "Other"; if (!groups.has(city)) groups.set(city, []); groups.get(city).push(item); }); groups.forEach((group, city) => { section.append(el("h3", city), entriesList(group, true)); }); } else { section.append(entriesList(items)); } main.append(section); }); }
function renderHome(data) { if (data.intro) main.append(el("p", data.intro, "intro")); (data.links || []).forEach(link => { const p = el("p"); p.append(safeLink(link.label, link.url)); main.append(p); }); const list = el("ul", "", "page-links"); pages.slice(1).forEach(page => { const li = el("li"); const label = page === "spaces" ? "Spaces and Places" : page[0].toUpperCase() + page.slice(1); const a = el("a", label); a.href = "#" + page; li.append(a); list.append(li); }); main.append(list); }
function countUnique(rows, key) { return new Set(rows.map(row => typeof row[key] === "string" ? row[key].trim().toLocaleLowerCase() : "").filter(Boolean)).size; }
function validPoint(row) { return typeof row.lat === "number" && typeof row.lng === "number" && Number.isFinite(row.lat) && Number.isFinite(row.lng) && Math.abs(row.lat) <= 90 && Math.abs(row.lng) <= 180; }
function focusPlace(row) {
    if (!map || !validPoint(row)) return;
    const point = [row.lat, row.lng];
    map.getContainer().scrollIntoView({ behavior: "smooth", block: "center" });
    map.setView(point, row.country === "United States" ? 6 : 5, { animate: false });
    L.popup().setLatLng(point).setContent(el("div", row.name)).openOn(map);
}

// Merge the closest overlapping markers first, including across grid boundaries.
function clusterPlaces(rows, zoom) {
    const groups = rows.map(row => ({ point: map.project([row.lat, row.lng], zoom), places: [row] }));
    while (groups.length > 1) {
        let distance = 37, pair = null;
        for (let i = 0; i < groups.length; i++) {
            for (let j = i + 1; j < groups.length; j++) {
                const gap = groups[i].point.distanceTo(groups[j].point);
                if (gap < distance) {
                    distance = gap;
                    pair = [i, j];
                }
            }
        }
        if (!pair) break;
        const [i, j] = pair;
        const a = groups[i], b = groups[j];
        const fraction = b.places.length / (a.places.length + b.places.length);
        a.point = a.point.add(b.point.subtract(a.point).multiplyBy(fraction));
        a.places.push(...b.places);
        groups.splice(j, 1);
    }
    return groups;
}

function initMap(rows, container) {
    const valid = rows.filter(validPoint);
    if (!window.L || !valid.length) {
        container.classList.add("map-error");
        container.textContent = "Map unavailable";
        return;
    }
    const bounds = places => places.map(row => [row.lat, row.lng]);
    map = L.map(container, { zoomSnap: 0.25, maxZoom: 19, minZoom: 0 });
    map.fitBounds(bounds(valid), { padding: [24, 24], maxZoom: 5 });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, noWrap: true,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    function draw() {
        layer.clearLayers();
        const zoom = map.getZoom();
        for (const { point, places } of clusterPlaces(valid, zoom)) {
            if (places.length === 1) {
                const row = places[0];
                L.circleMarker([row.lat, row.lng], {
                    radius: 6, color: "#743b36", fillOpacity: 0.85, weight: 1
                }).bindPopup(el("div", row.name)).addTo(layer);
            } else {
                const icon = L.divIcon({ className: "map-cluster", html: String(places.length), iconSize: [30, 30] });
                L.marker(map.unproject(point, zoom), { icon, title: places.length + " destinations" })
                    .on("click", () => map.fitBounds(bounds(places), { padding: [36, 36], maxZoom: 14 }))
                    .addTo(layer);
            }
        }
    }
    map.on("zoomend", draw);
    draw();
}
function renderTravel(data) {
    const rows = data.destinations || [];
    if (!rows.length) return;
    const states = rows.filter(row => row.country === "United States");
    const international = rows.filter(row => row.country !== "United States");
    const section = el("section", "", "section");
    section.append(el("h2", "Places I've Been"));
    const stats = el("div", "", "stats");
    const groups = [[states, "US states"], [international, "Other countries and territories"]];
    const counts = [[states.length, "US states"], [countUnique(rows, "country"), "Countries & territories"], [countUnique(rows, "continent"), "Continents"]];
    for (const [value, label] of counts) {
        const stat = el("div", "", "stat");
        stat.append(el("strong", String(value)), el("span", label));
        stats.append(stat);
    }
    const container = el("div", "", "map");
    container.setAttribute("aria-label", "Interactive travel map");
    section.append(stats, container);
    for (const [places, label] of groups) {
        const group = el("details");
        group.append(el("summary", label + " (" + places.length + ")"));
        const list = el("ul");
        for (const row of places) {
            const item = el("li");
            if (validPoint(row)) {
                const button = el("button", row.name, "place-link");
                button.type = "button";
                button.addEventListener("click", () => focusPlace(row));
                item.append(button);
            } else item.textContent = row.name;
            list.append(item);
        }
        group.append(list);
        section.append(group);
    }
    main.append(section);
    initMap(rows, container);
}
function ideaList(items) {
  const list = el("ul");
  for (const item of items) {
    const row = el("li");
    const heading = el("h3");
    heading.append(item.url ? safeLink(item.title, item.url) : item.title);
    if (item.work) heading.append(el("cite", item.work));
    row.append(heading);
    if (item.parts) {
      const paragraph = el("p");
      for (const part of item.parts) {
        if (typeof part === "string") paragraph.append(part);
        else if (part.book) paragraph.append(el("cite", part.book));
        else if (part.url) paragraph.append(safeLink(part.label, part.url));
      }
      row.append(paragraph);
    }
    if (item.note) row.append(el("p", item.note));
    if (item.quote) {
      const paragraphs = item.quote.split("\n\n");
      const quote = el("blockquote");
      if (paragraphs.length === 1) quote.textContent = "“" + item.quote + "”";
      else paragraphs.forEach(text => quote.append(el("p", text)));
      row.append(quote);
    }
    list.append(row);
  }
  return list;
}
async function route() { const key = location.hash.slice(1).toLowerCase(); if (key === "content") return; const page = key === "philosophy" ? "ideas" : pages.includes(key) ? key : "home"; const id = ++routeId; if (map) { map.remove(); map = null; } main.replaceChildren(el("p", "Loading…")); document.querySelectorAll('nav[aria-label="Main navigation"] a').forEach(a => { if (a.getAttribute("href") === "#" + page) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); try { const response = await fetch("content/" + page + ".json", { cache: "no-store" }); if (!response.ok) throw new Error("Content unavailable"); const data = await response.json(); if (id !== routeId) return; main.replaceChildren(); main.append(el("h1", data.title || page)); document.title = (data.title || page) + " | Just Jay"; if (page === "home") renderHome(data); if (page === "travel") renderTravel(data); renderSections(data.sections); } catch (_) { if (id === routeId) main.replaceChildren(el("p", "Could not load this page. Please try again.")); } }
window.addEventListener("hashchange", route);
route();