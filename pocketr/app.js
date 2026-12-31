import { ApiError, all, get, isSignedIn, lastProject, signIn, signOut, upsert } from "./api.js";
import { PROJECT_URL, PUBLISHABLE_KEY } from "./config.js";
import { canonical, fold, fromInput, site } from "./urls.js";

const $ = (id) => document.getElementById(id);
const state = {
  items: null, lists: [], query: "",
  /** What's on screen: "home", "lists" or "list" (then listId says which), and the article open over it. */
  view: "home", listId: null, open: null,
  /** Links whose article text matches the search, or null when not searching. */
  matches: null,
};

/** Builds an element. Text is always set as text, so nothing saved can turn into markup. */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (name.startsWith("on")) el.addEventListener(name.slice(2), value);
    else if (name in el) el[name] = value;
    else if (value != null) el.setAttribute(name, value);
  }
  el.append(...children.filter((child) => child != null));
  return el;
}

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#i-${name}`);
  svg.append(use);
  return svg;
}

const iconButton = (name, label, onclick) => h("button", { className: "icon", title: label, "aria-label": label, onclick }, icon(name));

// ---- Data

async function load() {
  $("refresh").disabled = true;
  if (!state.items) $("items").replaceChildren(note("Loading…"));
  try {
    const [items, lists, articles] = await Promise.all([
      all("items", { select: "url,title,excerpt,image_url,lists,saved_at", deleted: "eq.false" }, "saved_at.desc,url.asc"),
      all("lists", { select: "id,name", deleted: "eq.false" }, "id.asc"),
      all("articles", { select: "url,title,excerpt,image_url,minutes" }, "url.asc"),
    ]);
    const details = new Map(articles.map((article) => [article.url, article]));
    state.items = items.map((item) => describe(item, details.get(item.url)));
    state.lists = sortLists(lists);
    render();
  } catch (e) {
    if (!state.items) $("items").replaceChildren(note("Couldn't load your list", h("button", { className: "text", onclick: () => attempt(load) }, "Try again")));
    throw e;
  } finally {
    $("refresh").disabled = false;
  }
}

const note = (text, ...more) => h("div", { className: "empty" }, h("p", { className: "muted" }, text), ...more);

/** The phone reads each page properly, so its title and picture win over what the browser saved. */
function describe(item, article) {
  const title = article?.title || item.title || item.url.replace(/^https?:\/\//, "");
  const excerpt = article?.excerpt || item.excerpt || "";
  return {
    ...item, title, excerpt, image: [article?.image_url, item.image_url].find(isPicture) || article?.image_url || item.image_url, minutes: article?.minutes ?? 0, processed: Boolean(article),
    words: fold(`${title} ${excerpt} ${item.url}`),
  };
}

const sortLists = (lists) => lists.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
const find = (url) => state.items?.find((item) => item.url === url);
const listsOf = (item) => item.lists.filter((id) => state.lists.some((list) => list.id === id));

/** Runs something that may fail, and says so if it does. Returns whether it worked. */
async function attempt(action) {
  try {
    await action();
    return true;
  } catch (e) {
    if (e.signedOut) showSignIn(e.message);
    else if (e instanceof ApiError) toast(e.message);
    else { console.error(e); toast("Something went wrong. Try refreshing."); }
    return false;
  }
}

async function addLink(url) {
  const lists = [...new Set([...(find(url)?.lists ?? []), ...(state.view === "list" ? [state.listId] : [])])];
  await upsert("items", "url", { url, deleted: false, lists, saved_at: new Date().toISOString() });
  await load();
  toast("Saved. The reading view appears after your phone syncs.");
}

async function deleteItem(item) {
  // Deleting the link also deletes its article in Supabase, so keep a copy for Undo.
  const [article] = await get("articles", { select: "url,title,excerpt,image_url,minutes,html,text", url: `eq.${item.url}` });
  await upsert("items", "url", { url: item.url, deleted: true, lists: [] });
  state.items = state.items.filter((other) => other.url !== item.url);
  if (state.open === item.url) closeReader();
  render();
  toast("Deleted", "Undo", () => attempt(async () => {
    await upsert("items", "url", { url: item.url, deleted: false, lists: item.lists, saved_at: item.saved_at });
    if (article) await upsert("articles", "url", article);
    await load();
  }));
}

async function setLists(item, lists) {
  const before = item.lists;
  item.lists = lists;
  render();
  try {
    await upsert("items", "url", { url: item.url, lists });
  } catch (e) {
    item.lists = before;
    render();
    throw e;
  }
}

async function createList(name) {
  const list = { id: crypto.randomUUID(), name };
  await upsert("lists", "id", { ...list, deleted: false });
  state.lists.push(list);
  sortLists(state.lists);
  return list;
}

// ---- Search

let searchTimer;
let searchRun = 0;
function search(text) {
  state.query = text;
  $("search-clear").hidden = !text;
  clearTimeout(searchTimer);
  const run = ++searchRun;
  const words = searchWords();
  state.matches = null;
  render();
  if (!words.length) return;
  searchTimer = setTimeout(() => attempt(async () => {
    // One request per word: each may be found in the details or in the text.
    const found = await Promise.all(words.map((word) => all("articles", { select: "url", text: `like.*${word.replace(/[\\%_]/g, "\\$&").replaceAll("*", "")}*` }, "url.asc")));
    if (run !== searchRun) return;
    state.matches = found.map((rows) => new Set(rows.map((row) => row.url)));
    render();
  }), 250);
}

const searchWords = () => fold(state.query).split(/\s+/).filter(Boolean).slice(0, 6);

const SORTS = {
  newest: ["Newest first", (a, b) => b.saved_at.localeCompare(a.saved_at)],
  oldest: ["Oldest first", (a, b) => a.saved_at.localeCompare(b.saved_at)],
  shortest: ["Shortest first", (a, b) => (a.minutes || Infinity) - (b.minutes || Infinity) || b.saved_at.localeCompare(a.saved_at)],
  title: ["By title", (a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" })],
};
const sortOrder = () => { const saved = localStorage.getItem("pocketr.sort"); return saved in SORTS ? saved : "newest"; };

function shownItems() {
  const words = searchWords();
  const items = words.length ? state.items.filter((item) => words.every((word, i) => item.words.includes(word) || state.matches?.[i].has(item.url)))
    : state.view === "list" ? state.items.filter((item) => item.lists.includes(state.listId)) : state.items;
  return items.toSorted(SORTS[sortOrder()][1]);
}

function clearSearch() {
  if (!$("search").value) return;
  $("search").value = "";
  search("");
}

// ---- Pages

const listLink = (id) => `#list=${id}`;
const goTo = (hash) => { if (hash) location.hash = hash; else { history.pushState(null, "", location.pathname + location.search); route(); } };

function render() {
  if (!state.items) return;
  const searching = searchWords().length > 0;
  const current = state.view === "list" ? state.lists.find((list) => list.id === state.listId) : null;
  // A list can disappear while it's open, for example when the phone deletes it.
  if (state.view === "list" && !current) Object.assign(state, { view: "home", listId: null });
  const view = searching ? null : state.view;

  const navItem = (href, image, name, on) => h("a", { className: "nav-item", href, "aria-current": on ? "page" : null, title: name }, icon(image), h("span", {}, name));
  $("sidebar").replaceChildren(
    navItem("#", "home", "Home", view === "home"),
    h("h2", {}, "Lists", iconButton("add", "New list", newList)),
    navItem("#lists", "lists", "All lists", view === "lists"),
    ...state.lists.map((list) => navItem(listLink(list.id), "folder", list.name, view === "list" && list === current)),
  );

  const showLists = view === "lists";
  $("heading").replaceChildren(
    h("h1", {}, searching ? "Search results" : showLists ? "Lists" : current?.name ?? "Home"),
    ...(current && !searching ? [listOptions(current)] : []),
    ...(searching ? [] : [h("button", { className: "button", onclick: newList }, icon("list_add"), "Create list")]),
    ...(showLists ? [] : [iconButton("sort", "Sort", (e) => openMenu(e.currentTarget, Object.entries(SORTS).map(([key, [label]]) => [null, label, () => {
      localStorage.setItem("pocketr.sort", key);
      render();
    }, key === sortOrder()])))]),
  );

  $("items").classList.toggle("lists", showLists);
  if (showLists) return $("items").replaceChildren(...(state.lists.length ? state.lists.map(listCard) : [empty(false, null)]));
  const shown = shownItems();
  $("items").replaceChildren(...(shown.length ? shown.map(card) : [empty(searching, current)]));
}

const listOptions = (list) => iconButton("more_wide", "List options", (e) => openMenu(e.currentTarget, [
  ["edit", "Rename list", () => renameList(list)],
  ["delete", "Delete list", () => confirmDeleteList(list)],
]));

/** A list, with a look at the last few articles saved in it. */
function listCard(list) {
  const items = state.items.filter((item) => item.lists.includes(list.id));
  const last = items.toSorted((a, b) => b.saved_at.localeCompare(a.saved_at)).slice(0, 3);
  const count = items.length === 0 ? "No articles yet" : items.length === 1 ? "1 article" : `${items.length} articles`;
  return h("article", { className: "item card list" },
    h("div", { className: "row" },
      h("div", {}, h("a", { className: "title", href: listLink(list.id) }, list.name), h("p", { className: "muted" }, count)),
      listOptions(list)),
    ...last.map((item) => h("div", { className: "line" },
      picture(item),
      h("div", {}, h("p", { className: "line-title" }, item.title), h("p", { className: "muted" }, `${site(item.url)}  ·  ${statusOf(item)}`)))));
}

const newList = () => askText("New list", "Name", "Create", "", async (name) => {
  const list = await createList(name);
  clearSearch();
  goTo(listLink(list.id));
});

const renameList = (list) => askText("Rename list", "Name", "Rename", list.name, async (name) => {
  await upsert("lists", "id", { id: list.id, name, deleted: false });
  list.name = name;
  sortLists(state.lists);
  render();
});

/** Opens a small menu under a button. Each entry is [icon, label, action, ticked]. */
function openMenu(button, entries, heading) {
  const menu = $("menu");
  menu.replaceChildren(...(heading ? [h("p", { className: "muted" }, heading)] : []), ...entries.map(([image, label, action, ticked]) => h("button", {
    role: ticked === undefined ? "menuitem" : "menuitemradio", "aria-checked": ticked === undefined ? null : String(ticked),
    onclick: () => { menu.hidePopover(); action(); },
  }, image ? icon(image) : null, label)));
  menu.showPopover();
  const at = button.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = menu;
  menu.style.left = `${Math.max(8, Math.min(at.right - width, innerWidth - width - 8))}px`;
  menu.style.top = `${at.bottom + height + 8 > innerHeight ? Math.max(8, at.top - height - 4) : at.bottom + 4}px`;
  menu.querySelector("button").focus({ preventScroll: true });
}

function empty(searching, list) {
  const [title, message] = searching ? (state.matches ? ["No matches", `Nothing you've saved mentions “${state.query.trim()}”.`] : ["Searching…", ""])
    : list ? ["This list is empty", "Open the ⋯ menu on an article and choose Add to list."]
    : state.view === "lists" ? ["No lists yet", "Make a list to group articles by topic, project or mood."]
    : ["Nothing to read yet", "Save a page with the browser button, or click + to paste a link."];
  return h("div", { className: "empty" }, h("h2", {}, title), h("p", { className: "muted" }, message));
}

/** The phone adds this to a picture's address when it's the site's icon, not a picture from the page. */
const ICON_MARK = "#icon";
/** Pictures whose address would expire arrive as a small copy instead of an address. */
const canShow = (src) => /^(https:\/\/|data:image\/jpeg;base64,)/.test(src ?? "");
const isPicture = (src) => canShow(src) && !src.endsWith(ICON_MARK);

/** The page's picture. Without one, the site's icon, and its first letter if that's missing too. */
function picture(item) {
  const name = site(item.url);
  const letter = h("span", {}, name[0]?.toUpperCase() ?? "");
  const box = h("div", { className: "thumb" }, letter);
  const origin = URL.canParse(item.url) ? `https://${new URL(item.url).host}` : null;
  const sources = [item.image, ...(origin ? [`${origin}/apple-touch-icon.png#icon`, `${origin}/favicon.ico#icon`] : [])].filter(canShow);
  const tryNext = () => {
    const src = sources.shift();
    if (!src) return;
    const image = h("img", { alt: "", loading: "lazy", referrerPolicy: "no-referrer", className: src.endsWith(ICON_MARK) ? "site-icon" : "",
      onload: () => letter.remove(), onerror: () => { image.remove(); tryNext(); } });
    image.src = src;
    box.append(image);
  };
  tryNext();
  return box;
}

const statusOf = (item) => item.minutes ? `${item.minutes} min` : item.processed ? "web only" : "waiting for phone";

function card(item) {
  return h("article", { className: "item card" },
    h("div", { className: "cover", "aria-hidden": "true" }, picture(item)),
    h("div", { className: "info" },
      h("a", { className: "title", href: `#read=${encodeURIComponent(item.url)}` }, item.title),
      h("div", { className: "row" },
        h("p", { className: "muted" }, site(item.url), h("br"), statusOf(item)),
        iconButton("more_wide", "More actions", (e) => openMenu(e.currentTarget, [
          ["list_add", "Add to list", () => pickLists(item)],
          ["open", "Open original", () => openOriginal(item.url)],
          ["delete", "Delete", () => attempt(() => deleteItem(item))],
        ])))));
}

// ---- Reader

const THEMES = { auto: "Same as computer", light: "Light", dark: "Dark" };
const SIZES = [85, 100, 115, 130, 150];
const prefersDark = matchMedia("(prefers-color-scheme: dark)");
const reading = {
  get theme() { const t = localStorage.getItem("pocketr.theme"); return t in THEMES ? t : "auto"; },
  get size() { const s = Number(localStorage.getItem("pocketr.size")); return SIZES.includes(s) ? s : 100; },
};
/** The article on screen, kept so theme and size changes don't download it again. */
let article = null;

/** Whether the page under the article is one step back in this tab's history. */
let cameFromPage = false;

function closeReader() {
  if (cameFromPage) return history.back();
  history.replaceState(null, "", location.pathname + location.search + (state.view === "list" ? listLink(state.listId) : state.view === "lists" ? "#lists" : ""));
  route();
}

function route() {
  const [, name, value = ""] = location.hash.match(/^#(\w+)=?(.*)$/) ?? [];
  const wasReading = Boolean(state.open);
  if (name === "read") {
    if (!wasReading) cameFromPage = Boolean(state.items);
    state.open = decodeURIComponent(value);
  } else {
    const view = name === "lists" || name === "list" ? name : "home";
    if (view !== state.view || (view === "list" && value !== state.listId)) scrollTo(0, 0);
    Object.assign(state, { open: null, view, listId: view === "list" ? value : null });
    if (!wasReading) clearSearch();
    render();
  }
  showArticle();
}

async function showArticle() {
  const url = state.open;
  if (!url) { article = null; return renderReader(null); }
  if (article?.url !== url) {
    article = null;
    renderReader("loading");
    const worked = await attempt(async () => {
      const [row] = await get("articles", { select: "url,title,html,minutes", url: `eq.${url}` });
      if (state.open === url) article = row ?? { url, missing: true };
    });
    if (state.open !== url) return;
    if (!worked) return renderReader("failed");
  }
  renderReader("ready");
}

function renderReader(stage) {
  const reader = $("reader");
  const url = state.open;
  const item = find(url);
  const dark = reading.theme === "auto" ? prefersDark.matches : reading.theme === "dark";
  reader.className = `reader ${dark ? "dark" : "light"}`;
  reader.hidden = !url;
  // The page underneath keeps its place, but can't be scrolled or reached with the keyboard.
  document.body.style.overflow = url ? "hidden" : "";
  document.querySelector(".topbar").inert = document.querySelector(".body").inert = Boolean(url);
  document.title = item ? `${item.title} – Pocketr` : "Pocketr";
  if (!url) return reader.replaceChildren();

  const back = iconButton("back", "Back", closeReader);
  back.classList.add("back");
  const bar = h("div", { className: "bar" }, back,
    iconButton("text", "Theme and text size", chooseDisplay),
    iconButton("open", "Open original", () => openOriginal(url)),
    ...(item ? [iconButton("list_add", "Add to list", () => pickLists(item)), iconButton("delete", "Delete", () => attempt(() => deleteItem(item)))] : []));

  const message = (title, text, retry) => h("div", { className: "empty" },
    item ? h("div", { className: "cover", "aria-hidden": "true" }, picture(item)) : null, h("h2", {}, title), h("p", { className: "muted" }, text),
    retry ? h("button", { className: "text", onclick: () => showArticle() }, "Try again") : null,
    h("button", { className: "primary", onclick: () => openOriginal(url) }, "Open original"));
  const content = stage === "loading" ? h("div", { className: "empty" }, h("p", { className: "muted" }, "Loading…"))
    : stage === "failed" ? message("Couldn't load this article", "Check your connection and try again.", true)
    : article.missing ? message("Not ready to read here yet", "Your phone prepares articles for reading. Open Pocketr there, then refresh.")
    : !article.html ? message("No reader view for this page", "There's no article text to show.")
    : articleFrame(item, dark);
  reader.replaceChildren(bar, content);
}

function openOriginal(url) {
  if (canonical(url)) window.open(url, "_blank", "noopener,noreferrer");
}

/** Shows an article in a sandbox: no scripts, no access to this app, links open in a new tab. */
function articleFrame(item, dark) {
  const c = dark ? { bg: "#121212", ink: "#eaeaea", muted: "#ababab", accent: "#7fd8b8", soft: "#2b2b2b" }
    : { bg: "#ffffff", ink: "#1b1b1b", muted: "#5c5c5c", accent: "#0f7a5a", soft: "#f0f0f0" };
  const escape = (text) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
  const title = item?.title ?? article.title ?? article.url;
  const frame = h("iframe", { title, referrerPolicy: "no-referrer" });
  frame.setAttribute("sandbox", "allow-popups allow-popups-to-escape-sandbox");
  frame.srcdoc = `<!doctype html><html style="color-scheme:${dark ? "dark" : "light"}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https:; style-src 'unsafe-inline'">
<meta name="referrer" content="no-referrer"><base target="_blank"><style>
body{margin:0 auto;max-width:680px;padding:20px 28px 96px;background:${c.bg};color:${c.ink};font:${(19 * reading.size) / 100}px/1.65 Georgia,serif;overflow-wrap:break-word}
header{font-family:system-ui,sans-serif;margin-bottom:1.6em} header h1{font-size:1.65em;line-height:1.22;letter-spacing:-.02em;margin:0 0 .35em} header p{font-size:.75em;color:${c.muted};margin:0}
h1,h2,h3,h4{font-family:system-ui,sans-serif;line-height:1.3;margin:1.6em 0 .5em} main h1,h2{font-size:1.25em} h3,h4{font-size:1em}
a{color:${c.accent}} img{max-width:100%;height:auto;border-radius:8px} figure{margin:1.5em 0} figcaption{font:.75em/1.45 system-ui,sans-serif;color:${c.muted}}
blockquote{margin:1.4em 0;padding-left:18px;border-left:3px solid ${c.accent}}
pre,code{font-size:.82em;background:${c.soft};border-radius:5px} code{padding:2px 4px} pre{padding:14px;overflow-x:auto} pre code{padding:0;font-size:1em}
table{display:block;overflow-x:auto;border-collapse:collapse;font:.78em/1.45 system-ui,sans-serif} td,th{border:1px solid ${c.soft};padding:6px 9px;text-align:start}
</style></head><body><header><h1 dir="auto">${escape(title)}</h1><p>${escape(site(article.url))} · ${Math.max(1, article.minutes)} min read</p></header><main dir="auto">${article.html}</main></body></html>`;
  return frame;
}

// ---- Dialogs

const dialog = $("dialog");
function showDialog(...content) {
  dialog.replaceChildren(...content);
  if (!dialog.open) dialog.showModal();
}
dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });

const cancelButton = (label = "Cancel") => h("button", { type: "button", className: "outlined", onclick: () => dialog.close() }, label);

/** Asks for one line of text. The dialog stays open if saving it fails. */
function askText(title, label, action, initial, onDone, parse = (text) => text.trim().slice(0, 100) || null) {
  const input = h("input", { value: initial, "aria-label": label, placeholder: label, autocomplete: "off" });
  const submit = h("button", { className: "primary" }, action);
  const update = () => { submit.disabled = !parse(input.value); };
  input.addEventListener("input", update);
  update();
  showDialog(h("form", {
    onsubmit: async (e) => {
      e.preventDefault();
      const value = parse(input.value);
      if (!value || submit.disabled) return;
      submit.disabled = true;
      const worked = await attempt(() => onDone(value));
      submit.disabled = false;
      if (worked && dialog.contains(input)) dialog.close();
    },
  }, h("h2", {}, title), input, h("div", { className: "actions" }, cancelButton(), submit)));
  input.select();
}

function pickLists(item) {
  const option = (list) => h("label", {}, h("input", {
    type: "checkbox", checked: item.lists.includes(list.id),
    onchange: async (e) => {
      const lists = e.target.checked ? [...listsOf(item), list.id] : listsOf(item).filter((id) => id !== list.id);
      if (!await attempt(() => setLists(item, lists))) e.target.checked = !e.target.checked;
    },
  }), list.name);
  showDialog(h("form", { method: "dialog" },
    h("h2", {}, "Add to list"),
    state.lists.length ? h("div", { className: "options" }, ...state.lists.map(option)) : h("p", { className: "muted" }, "You don't have any lists yet."),
    h("div", { className: "actions" },
      h("button", { type: "button", className: "outlined", onclick: () => askText("New list", "Name", "Create", "", async (name) => {
        const list = await createList(name);
        await setLists(item, [...listsOf(item), list.id]);
      }) }, "New list"),
      h("button", { className: "primary" }, "Done"))));
}

function confirmDeleteList(list) {
  showDialog(h("form", {
    onsubmit: async (e) => {
      e.preventDefault();
      if (!await attempt(() => upsert("lists", "id", { id: list.id, name: list.name, deleted: true }))) return;
      state.lists = state.lists.filter((other) => other.id !== list.id);
      dialog.close();
      goTo("#lists");
    },
  }, h("h2", {}, `Delete “${list.name}”?`), h("p", { className: "muted" }, "Its articles stay in Pocketr, under Home."),
  h("div", { className: "actions" }, cancelButton(), h("button", { className: "primary" }, "Delete list"))));
}

function chooseDisplay() {
  const group = (name, options, current) => h("div", { className: "options" }, ...options.map(([value, label]) => h("label", {}, h("input", {
    type: "radio", name, checked: value === current, onchange: () => { localStorage.setItem(`pocketr.${name}`, value); showArticle(); },
  }), label)));
  showDialog(h("form", { method: "dialog" },
    h("h2", {}, "Theme"), group("theme", Object.entries(THEMES), reading.theme),
    h("h2", {}, "Text size"), group("size", SIZES.map((size) => [size, `${size}%`]), reading.size),
    h("div", { className: "actions" }, h("button", { className: "primary" }, "Done"))));
}

let toastTimer;
function toast(text, action, onAction) {
  clearTimeout(toastTimer);
  const el = $("toast");
  el.replaceChildren(text, ...(action ? [h("button", { onclick: () => { el.hidden = true; onAction(); } }, action)] : []));
  el.hidden = false;
  toastTimer = setTimeout(() => { el.hidden = true; }, action ? 10_000 : 6_000);
}

// ---- Sign-in and start

const form = $("signin-form");

function showSignIn(message = "") {
  if (dialog.open) dialog.close();
  $("menu").hidePopover();
  clearSearch();
  Object.assign(state, { items: null, lists: [], matches: null });
  article = null;
  $("app").hidden = true;
  $("signin").hidden = false;
  const last = lastProject();
  form.elements.url.value = last.url ?? PROJECT_URL;
  form.elements.key.value = last.key ?? PUBLISHABLE_KEY;
  form.elements.email.value = last.email ?? "";
  $("signin-error").textContent = message;
}

async function start() {
  if (!isSignedIn()) return showSignIn();
  $("signin").hidden = true;
  $("app").hidden = false;
  route();
  await attempt(load);
  // Now that titles are known, show the open article's.
  if (state.open && article) renderReader("ready");
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = form.querySelector("button");
  button.disabled = true;
  $("signin-error").textContent = "";
  try {
    await signIn(Object.fromEntries(new FormData(form)));
    form.elements.password.value = "";
    await start();
  } catch (error) {
    $("signin-error").textContent = error.message;
  }
  button.disabled = false;
});

$("account").addEventListener("click", (e) => openMenu(e.currentTarget, [
  // Narrow windows have no room for the refresh button.
  ...($("refresh").offsetParent ? [] : [["sync", "Refresh", () => $("refresh").click()]]),
  ["out", "Sign out", () => { signOut(); showSignIn(); }],
], lastProject().email));
$("refresh").addEventListener("click", async () => {
  if (await attempt(load) && article?.missing) { article = null; showArticle(); }
});
$("add").addEventListener("click", () => askText("Add a link", "Link", "Save", "", addLink, fromInput));
$("search").addEventListener("input", (e) => search(e.target.value));
$("search").addEventListener("keydown", (e) => { if (e.key === "Escape") clearSearch(); });
$("search-clear").addEventListener("click", () => { clearSearch(); $("search").focus(); });
// Plain "#" links go Home, even when the address doesn't change.
document.addEventListener("click", (e) => {
  if (e.target.closest('a[href="#"]') && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); clearSearch(); goTo(""); }
  else if (e.target.closest('.nav-item, a[href="#lists"]')) clearSearch();
});
// "/" jumps to search, as in many reading apps.
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && state.open && !dialog.open && !$("menu").matches(":popover-open")) closeReader();
  if (e.key === "/" && !state.open && !dialog.open && !$("app").hidden && !e.target.closest("input")) { e.preventDefault(); $("search").focus(); }
});
window.addEventListener("hashchange", route);
prefersDark.addEventListener("change", () => { if (state.open && article) renderReader("ready"); });
// Signing in or out in another tab applies here too.
window.addEventListener("storage", (e) => { if (e.key === "pocketr.session" && Boolean(e.newValue) !== !$("app").hidden) start(); });
// Pick up what was saved elsewhere when coming back to this window.
let lastLoad = Date.now();
document.addEventListener("visibilitychange", () => {
  if (document.hidden || !isSignedIn() || dialog.open || Date.now() - lastLoad < 30_000) return;
  lastLoad = Date.now();
  attempt(load);
});

start();
