const pages = ["home", "ideas", "spaces", "music", "travel", "timepieces"];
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
    const frame = el("button", "", "watch-photo");
    const photo = new Image();
    photo.src = item.image;
    photo.alt = "";
    const note = el("span", "", "watch-glass");
    note.id = "note-" + headingKey(item.name);
    if (item.note) note.append(el("span", item.note));
    if (item.detail) note.append(el("span", item.detail, item.note ? "watch-spec" : ""));
    frame.setAttribute("aria-label", "Notes on " + item.name);
    frame.setAttribute("aria-controls", note.id);
    frame.append(photo, note);
    const reveal = open => {
      frame.setAttribute("aria-expanded", String(open));
      note.setAttribute("aria-hidden", String(!open));
    };
    reveal(false);
    frame.onpointerenter = e => { if (e.pointerType === "mouse" && matchMedia("(hover:hover)").matches) reveal(true); };
    frame.onpointerleave = e => { if (e.pointerType === "mouse" && matchMedia("(hover:hover)").matches) reveal(false); };
    frame.onfocus = () => { if (frame.matches(":focus-visible")) reveal(true); };
    frame.onblur = () => reveal(false);
    frame.onclick = () => reveal(frame.getAttribute("aria-expanded") !== "true");
    frame.onkeydown = e => { if (e.key === "Escape") reveal(false); };
    const link = safeLink(item.name, item.url);
    link.className = "watch-name";
    li.append(frame, link);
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

function renderTravel(data) {
    const rows = data.destinations || [];
    if (!rows.length) return;
    const states = rows.filter(row => row.country === "United States");
    const section = el("section", "", "section");
    const continents = new Map();
    for (const row of rows) {
        if (!continents.has(row.continent)) continents.set(row.continent, new Set());
        continents.get(row.continent).add(row.country);
    }
    const world = el("img", "", "travel-world");
    world.src = "images/world.svg?v=cambodia";
    world.alt = "Visited countries, territories and US states are shaded green. Lists by continent follow.";
    world.width = 1000;
    world.height = 455;
    section.append(travelGlobe(world));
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
function headingKey(title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const chapterHeadings = {
  ideas: d => d.sections.map(section => section.title),
  spaces: d => [...new Set(d.sections.flatMap(section => section.entries.map(entry => entry.city)))],
  music: d => d.playlists.map(playlist => playlist.name),
  travel: d => [...new Set(d.destinations.map(entry => entry.continent))].sort(),
  timepieces: d => d.sections.map(section => section.title)
};

function contentPath(page) {
  return "content/" + (page === "timepieces" ? "watches" : page) + ".json";
}

async function route() {
  const [path, section] = location.hash.slice(1).toLowerCase().split("/");
  const key = path === "watches" ? "timepieces" : path;
  const target = section === "watches-i-own" ? "on-my-wrist" :
    section === "watches-on-my-mind" ? "on-my-mind" : section;
  if (key === "content" && main.querySelector("h1")) return;
  const page = key === "philosophy" ? "ideas" : pages.includes(key) ? key : "home";
  const id = ++routeId;
  closeMenu();
  window.scrollTo({top: 0, behavior: "instant"});
  main.classList.toggle("home", page === "home");
  document.body.classList.toggle("listening", page === "music");
  main.replaceChildren(el("p", "Loading…"));
  for (const link of menu.querySelectorAll("a")) {
    if (link.hash === "#" + page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  try {
    const response = await fetch(contentPath(page), { cache: "no-store" });
    if (!response.ok) throw new Error("Content unavailable");
    const data = await response.json();
    if (id !== routeId) return;
    main.replaceChildren();
    document.title = page === "home" ? "Just Jay" : data.title + " | Just Jay";
    if (page === "home") return renderHome(data);
    main.append(el("h1", data.title || page));
    if (page === "spaces" && data.intro) main.append(el("p", data.intro, "spaces-intro"));
    if (page === "travel") renderTravel(data);
    if (page === "music") renderMusic(data);
    renderSections(data.sections);
    if (target) {
      const level = ["travel","spaces"].includes(page) ? "h3" : "h2";
      const heading = [...main.querySelectorAll(level)].find(h => headingKey(h.textContent) === target);
      if (heading) {
        await document.fonts.ready;
        if (id !== routeId) return;
        heading.tabIndex = -1;
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:"start", behavior:"instant"});
      }
    }
  } catch (_) {
    if (id === routeId) main.replaceChildren(el("p", "Could not load this page. Please try again."));
  }
}

function renderMusic(data) {
  for (const {name,id} of data.playlists) {
    if (!/^[A-Za-z0-9]{22}$/.test(id)) continue;
    const section = el("section", "", "section playlist");
    const player = document.createElement("iframe");
    player.title = name + " on Spotify";
    player.loading = main.querySelector("iframe") ? "lazy" : "eager";
    player.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    player.allowFullscreen = true;
    player.src = "https://open.spotify.com/embed/playlist/" + id + "?utm_source=generator";
    section.append(el("h2", name), player, safeLink("Open in Spotify ↗", "https://open.spotify.com/playlist/" + id));
    main.append(section);
  }
}

const scrollMenu = document.querySelector(".scroll-menu");
const toggleMenu = scrollMenu.querySelector("button");
const menu = scrollMenu.querySelector("nav");
function setMenu(open) {
  toggleMenu.setAttribute("aria-expanded", String(open));
  menu.inert = !open;
}
function closeMenu() { setMenu(false); }
toggleMenu.onclick = () => setMenu(menu.inert);
menu.addEventListener("click", e => {
  if (e.target.closest("a")) {
    closeMenu();
    main.focus({preventScroll: true});
  }
});
document.addEventListener("pointerdown", e => { if (!scrollMenu.contains(e.target)) closeMenu(); });
scrollMenu.addEventListener("focusout", e => { if (e.relatedTarget && !scrollMenu.contains(e.relatedTarget)) closeMenu(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !menu.inert) { closeMenu(); toggleMenu.focus(); }
});

let lastPage = -1;
function renderHome(data) {
  main.innerHTML = `
    <section class="notebook" aria-label="Notebook" tabindex="-1">
      <div class="volume">
        <div class="paper preview" inert></div>
        <div class="lid">
          <button class="cover" aria-label="Open notebook">
            <span class="foil"></span>
            <span class="strap"></span>
          </button>
          <div class="paper contents" inert><h2></h2></div>
        </div>
      </div>
      <div class="book-controls"></div>
    </section>`;
  main.prepend(el("h1", "Just Jay", "sr-only"));
  const book = main.querySelector(".notebook");
  const cover = book.querySelector(".cover");
  const contents = book.querySelector(".contents");
  const preview = book.querySelector(".preview");
  const controls = book.querySelector(".book-controls");
  const sections = pages.slice(1);
  const titles = sections.map(key => menu.querySelector('[href="#' + key + '"]').textContent);
  const mobile = matchMedia("(max-width: 760px)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let position = -1;
  let turn = null;
  const cache = new Map();
  function button(label, action, name) {
    const b = el("button", label);
    b.onclick = action;
    if (name) b.setAttribute("aria-label", name);
    return b;
  }
  cover.querySelector(".foil").textContent = data.title;
  contents.querySelector("h2").textContent = data.indexTitle;
  titles.forEach((title, i) => {
    const tab = button(title, () => show(i));
    tab.append(el("span", "0" + (i + 1)));
    contents.append(tab);
  });
  function renderPreview(i) {
    const key = sections[i];
    const sheet = el("div", "", "peek " + key + "-peek");
    const heading = el("h2");
    const link = el("a", titles[i], "chapter-link");
    link.href = "#" + key;
    heading.append(link);
    const index = el("div", "", "chapter-index");
    sheet.append(heading, index);
    preview.replaceChildren(sheet);
    function populate(d) {
      if (!sheet.isConnected) return;
      for (const title of chapterHeadings[key](d)) {
        const item = el("a", title);
        item.href = "#" + key + "/" + headingKey(title);
        index.append(item);
      }
    }
    if (cache.has(key)) populate(cache.get(key));
    else fetch(contentPath(key), {cache:"no-store"}).then(r => r.json()).then(d => {
      cache.set(key, d);
      populate(d);
    }).catch(() => { index.textContent = "Could not load sections."; });
  }
  function show(i, restore = false) {
    if (i === position && !restore) return;
    const wasOpen = position >= 0;
    const open = i >= 0;
    const forward = i > position || (i === 0 && position === sections.length - 1);
    turn?.onremove?.();
    turn?.remove();
    if (wasOpen && open && !reduced.matches) {
      const leaf = el("div", "", "leaf");
      const face = preview.cloneNode(true);
      face.className = "paper leaf-face";
      leaf.append(face);
      leaf.inert = true;
      if (!mobile.matches) leaf.append(el("div", "", "paper leaf-back"));
      preview.after(leaf);
      turn = leaf;
      const angle = mobile.matches ? -94 : -176;
      const animation = leaf.animate([
        { transform: "rotateY(0deg)", opacity:1 },
        { transform: "rotateY(-85deg)", opacity:1, offset:.52 },
        { transform: "rotateY(" + angle + "deg)", opacity:0 }
      ], {duration:520, easing:"ease-in-out", direction:forward ? "normal" : "reverse"});
      if (!forward) {
        const previous = preview.cloneNode(true);
        previous.className = "paper previous";
        previous.inert = true;
        preview.after(previous);
        leaf.firstChild.replaceChildren();
        leaf.onremove = () => previous.remove();
      }
      animation.onfinish = () => { leaf.onremove?.(); leaf.remove(); };
    }
    position = lastPage = i;
    book.classList.toggle("opened", open);
    cover.inert = open;
    contents.inert = !open || mobile.matches;
    preview.inert = !open;
    controls.replaceChildren();
    if (!open) {
      if (wasOpen) cover.focus({preventScroll:true});
      return;
    }
    renderPreview(i);
    if (!forward && wasOpen && turn && turn.isConnected) turn.firstChild.replaceChildren(preview.firstChild.cloneNode(true));
    contents.querySelectorAll("button").forEach((b,n) => b.setAttribute("aria-pressed", String(n === i)));
    controls.append(button("←", () => show(i-1), i ? "Previous page" : "Back to cover"),
      button("Close notebook", () => show(-1)),
      button("→", () => show((i+1)%sections.length), "Next page"));
    if (!restore) preview.querySelector(".chapter-link").focus({preventScroll:true});
  }
  const sync = () => { contents.inert = position < 0 || mobile.matches; };
  new ResizeObserver(sync).observe(book);
  book.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") show((position+1)%sections.length);
    else if (e.key === "ArrowLeft" && position >= 0) show(position-1);
    else if (e.key === "Escape") show(-1);
  });
  let start;
  book.ontouchstart = e => { start = e.touches[0]; };
  book.ontouchend = e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy)*1.5)) {
      if (e.cancelable) e.preventDefault();
      show(dx < 0 ? (position+1)%sections.length : Math.max(-1, position-1));
    }
  };
  cover.onclick = () => show(0);
  show(lastPage, true);
}
window.addEventListener("hashchange", route);
route();
