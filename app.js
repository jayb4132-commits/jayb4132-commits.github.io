const pages = ["home", "spaces", "watches", "travel", "ideas"];
const main = document.getElementById("content");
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
  function placeLink(item, title) {
    const link = safeLink(title, item.url);
    link.className = "place-name";
    link.title = "Official website";
    link.setAttribute("aria-label", title + " website");
    return link;
  }
  for (const [city, places] of groups) {
    const group = el("section", "", "place-city");
    group.append(el("h3", city));
    if (places.length > 1 || places[0].panorama) group.classList.add("wide");
    for (const item of places) {
      const figure = el("figure");
      if (item.image) {
        const button = el("button", "", "place-photo");
        if (item.fullFrame) button.classList.add("full-frame");
        button.setAttribute("aria-label", "Enlarge photo of " + item.name);
        const img = el("img");
        img.alt = item.alt;
        img.src = item.image;
        img.loading = "lazy";
        button.append(img);
        button.addEventListener("click", () => {
          full.src = img.src;
          full.alt = img.alt;
          caption.replaceChildren(placeLink(item, item.name + ", " + city));
          if (item.credit && item.photoSource) caption.append(safeLink("Photo by " + item.credit, item.photoSource));
          preview.showModal();
        });
        figure.append(button);
      }
      const label = el("figcaption", "", "photo-caption");
      label.append(placeLink(item, item.name));
      if (item.articleUrl) label.append(safeLink(item.publication, item.articleUrl));
      figure.append(label);
      group.append(figure);
    }
    gallery.append(group);
  }
  return gallery;
}
function renderSections(sections) { (sections || []).forEach(s => { const items = Array.isArray(s.entries) ? s.entries : []; if (!items.length) return; const section = el("section", "", "section"); if (s.title) section.append(el("h2", s.title)); if (s.layout === "ideas") { section.classList.add("ideas"); section.append(ideaEntries(items)); } else if (s.layout === "places") { section.append(placesGallery(items)); } else if (items.every(item => item.image)) { section.append(watchGrid(items)); } else if (s.groupBy === "city") { const groups = new Map(); items.forEach(item => { const city = item.city || "Other"; if (!groups.has(city)) groups.set(city, []); groups.get(city).push(item); }); groups.forEach((group, city) => { section.append(el("h3", city), entriesList(group, true)); }); } else { section.append(entriesList(items)); } main.append(section); }); }
function renderHome(data) { if (data.intro) main.append(el("p", data.intro, "intro")); (data.links || []).forEach(link => { const p = el("p"); p.append(safeLink(link.label, link.url)); main.append(p); }); const list = el("ul", "", "page-links"); pages.slice(1).forEach(page => { const li = el("li"); const label = page === "spaces" ? "Spaces and Places" : page[0].toUpperCase() + page.slice(1); const a = el("a", label); a.href = "#" + page; li.append(a); list.append(li); }); main.append(list); }
function countUnique(rows, key) { return new Set(rows.map(row => typeof row[key] === "string" ? row[key].trim().toLocaleLowerCase() : "").filter(Boolean)).size; }
function renderTravel(data) {
    const rows = data.destinations || [];
    if (!rows.length) return;
    const states = rows.filter(row => row.country === "United States");
    const section = el("section", "", "section");
    section.append(el("h2", "Places I've Been"));
    const stats = el("div", "", "stats");
    const continents = new Map();
    for (const row of rows) {
        if (!continents.has(row.continent)) continents.set(row.continent, new Set());
        continents.get(row.continent).add(row.country);
    }
    const counts = [[states.length, "US states"], [countUnique(rows, "country"), "Countries & territories"], [countUnique(rows, "continent"), "Continents"]];
    for (const [value, label] of counts) {
        const stat = el("div", "", "stat");
        stat.append(el("strong", String(value)), el("span", label));
        stats.append(stat);
    }
    const world = el("img", "", "travel-world");
    world.src = "images/world.svg?v=cambodia";
    world.alt = "Visited countries, territories and US states are shaded green. Lists by continent follow.";
    world.width = 1000;
    world.height = 455;
    section.append(stats, world);
    for (const continent of [...continents.keys()].sort()) {
        const group = el("section", "", "continent");
        const countries = [...continents.get(continent)].sort((a, b) => a.localeCompare(b, "en"));
        const content = el("div");
        content.append(el("p", countries.join(", ")));
        if (countries.includes("United States")) {
            const details = el("details");
            details.append(el("summary", "US states (" + states.length + ")"));
            const list = el("ul");
            for (const state of states) list.append(el("li", state.name));
            details.append(list);
            content.append(details);
        }
        group.append(el("h3", continent), content);
        section.append(group);
    }
    main.append(section);
}
function ideaEntries(items) {
  const list = el("div");
  for (const item of items) {
    const row = el("article");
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
async function route() { const key = location.hash.slice(1).toLowerCase(); if (key === "content") return; const page = key === "philosophy" ? "ideas" : pages.includes(key) ? key : "home"; const id = ++routeId; main.replaceChildren(el("p", "Loading…")); document.querySelectorAll('nav[aria-label="Main navigation"] a').forEach(a => { if (a.getAttribute("href") === "#" + page) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); try { const response = await fetch("content/" + page + ".json", { cache: "no-store" }); if (!response.ok) throw new Error("Content unavailable"); const data = await response.json(); if (id !== routeId) return; main.replaceChildren(); main.append(el("h1", data.title || page)); document.title = (data.title || page) + " | Just Jay"; if (page === "home") renderHome(data); if (page === "spaces" && data.intro) main.append(el("p", data.intro, "spaces-intro")); if (page === "travel") renderTravel(data); renderSections(data.sections); } catch (_) { if (id === routeId) main.replaceChildren(el("p", "Could not load this page. Please try again.")); } }
window.addEventListener("hashchange", route);
route();