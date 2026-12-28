(function () {
  "use strict";

  const Core = window.ThemeCore;
  const $ = (id) => document.getElementById(id);

  const GRAMMAR_NAME = "cs2_syntax.tmLanguage";
  const STORE_SCHEME = "cs2-theme-editor.scheme";
  const STORE_LAST = "cs2-theme-editor.last";
  const STORE_SAVED = "cs2-theme-editor.saved";
  const PREVIEW_HINT = "Click a word to find its category. You can also type or paste here.";
  const PICKER_TIP = "Want a colour picker? Click the coloured square.";
  const THEME_FILE_HINT = "Already have one? Open it to see your colours. Without one, you start with your colour scheme's own.";

  const BIN_ICON =
    '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="1.4" ' +
    'stroke-linecap="round" stroke-linejoin="round" d="M2.5 4.3h11M6 4.3V2.5h4v1.8M3.9 4.3l.6 9.2h7l.6-9.2M6.6 7v3.9M9.4 7v3.9"/></svg>';

  const SAMPLE = [
    "// Load this from your autoexec: exec my_config",
    'echoln "== My config loaded =="',
    "",
    "// Crosshair and HUD",
    "cl_crosshair_gap -2",
    "cl_crosshair_thickness 1.5",
    "cl_radar_scale 0.4",
    "hud_scaling 0.95",
    "viewmodel_fov 68",
    "",
    "// Mouse, video and sound",
    "sensitivity 1.25; m_yaw 0.022",
    "fps_max 400",
    "r_drawtracers_firstperson 0",
    "snd_mvp_volume 0.2; volume 0.5",
    "",
    "// Binds",
    'bind W "+forward"',
    'bind SPACE "+jump"',
    'bind MOUSE4 "+voicerecord"',
    "bind F13 +jumpthrow",
    'bind KP_1 "buy ak47; buy vesthelm; buy defuser"',
    'bind KP_2 "buy rifle1; buy secondary4"',
    'bind KP_3 "buy smokegrenade; buy flashbang; buy molotov"',
    'bind N "say_team Need a drop please"',
    "bind K needbackup",
    "unbind L",
    "",
    "// Aliases",
    'alias +jumpthrow "+jump; -attack"',
    'alias -jumpthrow "-jump"',
    'alias join "connect 192.0.2.10:27015"',
    'alias xhair "toggle cl_crosshairdot 0 1"',
    "",
    "// Practice server",
    'alias practice "exec practice; sv_cheats 1"',
    "sv_infinite_ammo 1",
    "mp_freezetime 0; mp_roundtime 60",
    "bot_kick; noclip",
    "give weapon_knife_karambit",
    "ent_fire smokegrenade_projectile kill",
    "",
    "// Demos",
    "demo_timescale 0.5; spec_show_xray 1",
    "",
  ].join("\n");

  let grammar = null;
  let grammarText = "";
  let groups = [];
  let theme = { name: "", styles: {} };
  let builtIn = Core.BUILT_IN[0].name; // the built-in theme in use, until something is changed
  let themeFile = ""; // the theme file in use, if one was opened
  let waitingFile = null; // a theme file that was opened before the syntax file
  let lastTheme = null; // what was being changed on the last visit
  let schemeKey = "Mariana"; // or "other"
  let customName = "";
  let customDark = true;
  let savedThemes = [];
  let themeButtons = [];
  const rows = new Map(); // category or group id -> its row
  const expanded = new Set();
  const lineCache = new Map();

  const previewStyle = document.head.appendChild(document.createElement("style"));
  const hoverStyle = document.head.appendChild(document.createElement("style"));

  // -------------------------------------------------------------------------
  // Small helpers
  // -------------------------------------------------------------------------
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key === "class") node.className = value;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else if (key in node && !key.includes("-")) node[key] = value;
      else node.setAttribute(key, value);
    }
    node.append(...children);
    return node;
  }

  function setStatus(node, text, kind = "") {
    node.className = "hint" + (kind ? " status-" + kind : "");
    node.replaceChildren(text);
  }

  function readStore(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }

  function writeStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function download(name, text) {
    const url = URL.createObjectURL(new Blob([text], { type: "application/octet-stream" }));
    el("a", { href: url, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // Other colour schemes: the preview borrows a built-in one with a similar background.
  const scheme = () => Core.SCHEMES[schemeKey !== "other" ? schemeKey : customDark ? "Mariana" : "Breakers"];
  const isBuiltInScheme = (name) => typeof name === "string" && Object.hasOwn(Core.SCHEMES, name);
  const schemeName = () => (schemeKey === "other" ? customName : schemeKey);
  const tokenClass = (id) => "t-" + id.replace(/[^\w-]/g, "-");

  // -------------------------------------------------------------------------
  // Categories
  // -------------------------------------------------------------------------
  // The look of a group's own row: what it sets, on top of its first category's colour in the scheme.
  function groupLook(group) {
    const own = theme.styles[group.id] || {};
    const base = Core.schemeDefault(scheme(), group.items[0].id);
    return {
      color: own.color ?? base.color,
      colorFrom: own.color === undefined ? "scheme" : "own",
      style: own.style ?? base.style,
      styleFrom: own.style === undefined ? "scheme" : "own",
    };
  }

  const lookOf = (row) => (row.item ? Core.resolveStyle(theme, row.group, row.item, scheme()) : groupLook(row.group));

  function change(id, patch) {
    const next = { ...theme.styles[id], ...patch };
    for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
    theme = { ...theme, name: isBuiltInName(theme.name) ? "" : theme.name, styles: { ...theme.styles } };
    if (Object.keys(next).length) theme.styles[id] = next;
    else delete theme.styles[id];
    builtIn = null;
    writeStore(STORE_LAST, theme);
    clearUndo();
    refresh();
  }

  function buildRow(group, item) {
    const id = item ? item.id : group.id;
    const title = item ? item.title : "All " + group.title.toLowerCase();
    const row = { group, item };

    row.swatch = el("input", { type: "color", class: "swatch", "aria-label": `${title}: colour`, oninput: () => change(id, { color: row.swatch.value }) });
    row.hex = el("input", {
      type: "text",
      class: "hex",
      maxLength: 20,
      spellcheck: false,
      autocomplete: "off",
      "aria-label": `${title}: colour code`,
      oninput: () => {
        const text = row.hex.value.trim();
        const color = /^#?([\da-f]{6})$/i.test(text) ? Core.normalizeColor(text) : null;
        row.hex.classList.toggle("input-invalid", !Core.normalizeColor(text) && !/^#?[\da-f]{0,6}$/i.test(text));
        if (color) change(id, { color });
      },
      onchange: () => {
        const color = Core.normalizeColor(row.hex.value);
        if (color) change(id, { color });
      },
      onfocus: () => setTimeout(() => row.hex.select()), // once the click has placed its cursor
      onblur: () => refresh(),
      onkeydown: (event) => {
        if (event.key === "Enter") row.hex.blur();
      },
    });
    row.styleBtns = ["bold", "italic", "underline"].map((style) =>
      el("button", {
        type: "button",
        class: "style-btn",
        "data-style": style,
        title: style[0].toUpperCase() + style.slice(1),
        "aria-label": `${title}: ${style}`,
        onclick: () => {
          const words = new Set(lookOf(row).style.split(" ").filter(Boolean));
          if (!words.delete(style)) words.add(style);
          change(id, { style: Core.normalizeStyle([...words].join(" ")) });
        },
      }, style[0].toUpperCase())
    );
    row.reset = el("button", { type: "button", class: "reset-btn", onclick: () => change(id, { color: undefined, style: undefined }) }, "↺");
    row.example = item && item.example ? el("span", { class: "row-example" }, item.example) : el("span");
    row.node = el(
      "li",
      {
        class: "row" + (item ? "" : " is-master"),
        onmouseenter: () => markInPreview(item ? [item.id] : group.items.map((i) => i.id)),
        onmouseleave: () => markInPreview([]),
      },
      row.swatch,
      el("span", { class: "row-title" }, title),
      row.example,
      el("span", { class: "hex-field" }, row.hex, el("span", { class: "tip", "aria-hidden": "true" }, PICKER_TIP)),
      el("span", { class: "style-btns", role: "group", "aria-label": `${title}: style` }, ...row.styleBtns),
      row.reset
    );
    rows.set(id, row);
    return row.node;
  }

  function buildGroups() {
    rows.clear();
    $("groups").replaceChildren(
      ...groups.map((group) => {
        const head = el("div", { class: "group-head" }, el("h3", { class: "group-title" }, group.title));
        const list = el("ul", { class: "rows", "aria-label": group.title }, ...group.items.map((item) => buildRow(group, item)));
        if (!group.master) return el("section", { class: "group" }, head, list);

        list.classList.add("is-nested");
        list.id = "list-" + group.id.replace(":", "-");
        const toggle = el("button", {
          type: "button",
          class: "link-btn",
          "aria-controls": list.id,
          onclick: () => {
            if (!expanded.delete(group.id)) expanded.add(group.id);
            refresh();
          },
        });
        head.append(toggle);
        const master = el("ul", { class: "rows", "aria-label": `All ${group.title.toLowerCase()}` }, buildRow(group, null));
        Object.assign(rows.get(group.id), { list, toggle });
        return el("section", { class: "group" }, head, master, list);
      })
    );
  }

  function refreshRow(id, row) {
    const look = lookOf(row);
    const inherited = (from) => from !== "own";
    row.swatch.value = look.color;
    if (document.activeElement !== row.hex) {
      row.hex.value = look.color;
      row.hex.classList.remove("input-invalid");
    }
    row.node.classList.toggle("color-inherited", inherited(look.colorFrom));
    row.node.classList.toggle("style-inherited", inherited(look.styleFrom));
    for (const btn of row.styleBtns) btn.setAttribute("aria-pressed", String(look.style.split(" ").includes(btn.dataset.style)));
    applyLook(row.example.style, look);

    const parent = row.item && row.group.master && theme.styles[row.group.id] ? `“All ${row.group.title.toLowerCase()}”` : "your colour scheme";
    row.reset.title = `Back to ${parent}`;
    row.reset.setAttribute("aria-label", `${row.node.querySelector(".row-title").textContent}: back to ${parent}`);
    row.reset.classList.toggle("is-idle", !theme.styles[id]);

    if (row.list) {
      const separate = row.group.items.filter((item) => theme.styles[item.id]).length;
      const open = expanded.has(id);
      row.list.hidden = !open;
      row.toggle.setAttribute("aria-expanded", String(open));
      row.toggle.textContent = (open ? "Hide" : "Style separately") + (separate ? ` (${separate} of ${row.group.items.length} set)` : "") + (open ? " ▴" : " ▾");
    }
  }

  function applyLook(css, { color, style }) {
    css.color = color;
    css.fontWeight = style.includes("bold") ? "bold" : "normal";
    css.fontStyle = style.includes("italic") ? "italic" : "normal";
    css.textDecoration = style.includes("underline") ? "underline" : "none";
  }

  // -------------------------------------------------------------------------
  // Preview
  // -------------------------------------------------------------------------
  function tokensOf(line) {
    let tokens = lineCache.get(line);
    if (!tokens) {
      if (lineCache.size > 5000) lineCache.clear();
      tokens = Core.tokenizeLine(grammar, line);
      lineCache.set(line, tokens);
    }
    return tokens;
  }

  function renderPreview() {
    const parts = [];
    for (const line of $("code-input").value.split("\n")) {
      let pos = 0;
      for (const { start, end, scope } of tokensOf(line)) {
        if (start > pos) parts.push(line.slice(pos, start));
        parts.push(el("span", { class: tokenClass(scope) }, line.slice(start, end)));
        pos = end;
      }
      parts.push(line.slice(pos) + "\n");
    }
    const fragment = document.createDocumentFragment();
    for (const part of parts) fragment.append(part);
    $("code").replaceChildren(fragment);
    $("sample-btn").disabled = $("code-input").value === SAMPLE;
  }

  function refreshPreviewStyle() {
    const looks = groups.flatMap((group) => group.items.map((item) => [item.id, Core.resolveStyle(theme, group, item, scheme())]));
    looks.push([Core.QUOTE_SCOPE, Core.schemeDefault(scheme(), Core.QUOTE_SCOPE)]); // themes don't change this one
    previewStyle.textContent = looks
      .map(
        ([id, { color, style }]) =>
          `.${tokenClass(id)}{color:${color};font-weight:${style.includes("bold") ? "bold" : "normal"};` +
          `font-style:${style.includes("italic") ? "italic" : "normal"};text-decoration:${style.includes("underline") ? "underline" : "none"}}`
      )
      .join("\n");
    const root = document.documentElement.style;
    root.setProperty("--scheme-bg", scheme().background);
    root.setProperty("--scheme-fg", scheme().foreground);
    root.setProperty("--scheme-caret", scheme().caret);
  }

  function markInPreview(ids) {
    hoverStyle.textContent = ids.length
      ? `${ids.map((id) => "#code ." + tokenClass(id)).join(",")}{background:rgba(229,153,52,.28);border-radius:3px}`
      : "";
  }

  // Clicking a word in the preview shows its category on the left.
  function findCategory() {
    const input = $("code-input");
    if (input.selectionStart !== input.selectionEnd) return;
    const before = input.value.slice(0, input.selectionStart);
    const column = before.length - (before.lastIndexOf("\n") + 1);
    const line = input.value.split("\n")[before.split("\n").length - 1];
    const token = tokensOf(line).find((t) => column >= t.start && column <= t.end);
    const row = token && rows.get(token.scope);
    if (!row) {
      setStatus($("preview-status"), PREVIEW_HINT);
      return;
    }
    if (row.group.master && !expanded.has(row.group.id)) {
      expanded.add(row.group.id);
      refresh();
    }
    row.node.classList.remove("is-flash");
    void row.node.offsetWidth; // restarts the animation
    row.node.classList.add("is-flash");
    const box = row.node.getBoundingClientRect();
    const sideBySide = matchMedia("(min-width: 1080px)").matches;
    if (sideBySide && (box.top < 0 || box.bottom > innerHeight)) {
      row.node.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    setStatus($("preview-status"), `“${line.slice(token.start, token.end).slice(0, 40)}” is in ${row.group.title} › ${row.item.title}`, "warn");
  }

  // -------------------------------------------------------------------------
  // Themes
  // -------------------------------------------------------------------------
  const isBuiltInName = (name) => Core.BUILT_IN.some((b) => b.name.toLowerCase() === name.toLowerCase());
  const snapshot = () => ({ theme, builtIn, themeFile, schemeKey, customName, customDark });

  // Switches to another theme. The message and its Undo go into "status".
  function loadTheme(next, { name = null, file = "", before = snapshot(), status = $("theme-status"), message, kind = "ok" }) {
    theme = next;
    builtIn = name;
    themeFile = file;
    clearUndo();
    syncControls();
    refresh();
    setStatus(status, message, kind);
    const undo = () => {
      ({ theme, builtIn, themeFile, schemeKey, customName, customDark } = before);
      clearUndo();
      syncControls();
      refresh();
    };
    status.append(" ", el("button", { type: "button", class: "link-btn inline-link", onclick: undo }, "Undo"));
  }

  function clearUndo() {
    setStatus($("theme-status"), "");
    showThemeFile();
  }

  function showThemeFile() {
    if (waitingFile) setStatus($("theme-file-status"), `${waitingFile.name} is ready. Now open the syntax file.`, "ok");
    else if (themeFile) setStatus($("theme-file-status"), `${themeFile} is open.`, "ok");
    else setStatus($("theme-file-status"), THEME_FILE_HINT);
  }

  function syncControls() {
    $("scheme").value = schemeKey;
    $("scheme-name").value = customName;
    $("scheme-dark").checked = customDark;
    $("theme-name").value = isBuiltInName(theme.name) ? "" : theme.name;
    $("theme-description").value = theme.description || "";
  }

  function renderThemeList() {
    themeButtons = [];
    const item = (name, hint, getTheme, load) => {
      const button = el("button", { type: "button", class: "theme-load", onclick: load }, el("span", {}, name), el("span", { class: "hint" }, hint));
      themeButtons.push({ button, getTheme });
      return el("li", { class: "theme-item" }, button);
    };
    const savedItem = (saved) => {
      const card = item(saved.name, saved.description || "Saved", () => saved, () => loadTheme(saved, { message: `Loaded “${saved.name}”.` }));
      const label = `Delete “${saved.name}”`;
      card.append(el("button", { type: "button", class: "theme-delete", title: label, "aria-label": label, innerHTML: BIN_ICON, onclick: () => askToDelete(card, saved) }));
      return card;
    };
    $("theme-list").replaceChildren(
      ...Core.BUILT_IN.map(({ name, hint }) => {
        const getTheme = () => Core.builtInTheme(name, scheme());
        return item(name, hint, getTheme, () => loadTheme(getTheme(), { name, message: `Loaded “${name}”.` }));
      }),
      ...(lastTheme ? [item("Your last changes", "From your last visit", () => lastTheme, () => loadTheme(lastTheme, { message: "Loaded your last changes." }))] : []),
      ...savedThemes.map(savedItem)
    );
    markCurrentTheme();
  }

  // Turns a saved theme's card into a question. Cancel sits where the bin was, so a double click can't delete.
  function askToDelete(card, saved) {
    const [button, bin] = card.childNodes;
    const question = `Delete “${saved.name}”?`;
    const cancel = () => {
      card.replaceChildren(button, bin);
      bin.focus();
    };
    const remove = () => {
      savedThemes = savedThemes.filter((other) => other !== saved);
      writeStore(STORE_SAVED, savedThemes);
      renderThemeList();
      setStatus($("theme-status"), `Deleted “${saved.name}”.`);
    };
    const cancelBtn = el("button", { type: "button", class: "secondary-btn", onclick: cancel }, "Cancel");
    card.replaceChildren(
      el(
        "div",
        { class: "theme-confirm", role: "group", "aria-label": question, onkeydown: (event) => event.key === "Escape" && cancel() },
        el("span", {}, question),
        el("span", { class: "confirm-btns" }, el("button", { type: "button", class: "danger-btn", onclick: remove }, "Delete"), cancelBtn)
      )
    );
    cancelBtn.focus();
  }

  function markCurrentTheme() {
    for (const { button, getTheme } of themeButtons) button.setAttribute("aria-current", String(Core.sameLook(theme, getTheme())));
  }

  function saveTheme(event) {
    event.preventDefault();
    const name = $("theme-name").value.trim();
    if (!name) {
      setStatus($("theme-status"), "Give the theme a name first.", "error");
      $("theme-name").focus();
      return;
    }
    if (isBuiltInName(name)) {
      setStatus($("theme-status"), `“${name}” is a built-in theme. Pick another name.`, "error");
      return;
    }
    theme = Core.sanitizeTheme({ ...theme, name, description: $("theme-description").value });
    builtIn = null;
    savedThemes = [...savedThemes.filter((saved) => saved.name.toLowerCase() !== theme.name.toLowerCase()), theme];
    const stored = writeStore(STORE_SAVED, savedThemes);
    renderThemeList();
    refresh();
    setStatus($("theme-status"), stored ? `Saved “${theme.name}”.` : "This browser didn't allow saving. Download the theme file to keep it.", stored ? "ok" : "error");
  }

  // -------------------------------------------------------------------------
  // Page
  // -------------------------------------------------------------------------
  function fileProblem() {
    if (schemeKey === "other" && !customName) return "Enter the name of your colour scheme first.";
    if (/[<>:"/\\|?*]/.test(schemeName())) return "The colour scheme name has characters that can't be in a file name.";
    if (!Core.buildRules(theme, grammar).length) return "Nothing to download yet. Pick a theme or change a colour first.";
    return "";
  }

  function refresh() {
    for (const [id, row] of rows) refreshRow(id, row);
    refreshPreviewStyle();
    markCurrentTheme();
    const other = schemeKey === "other";
    $("custom-scheme").hidden = !other;
    $("custom-dark").hidden = !other;
    $("scheme-hint").textContent = other
      ? "In Sublime Text it's under Preferences > Select Color Scheme… Type it exactly. The preview only approximates the colours you don't change."
      : "Not sure? It's under Preferences > Select Color Scheme… If that says Auto, make one theme for each of your two schemes.";
    $("file-name").textContent = `${schemeName() || "<name>"}.sublime-color-scheme`;
    const hasTheme = Core.buildRules(theme, grammar).length > 0;
    for (const node of document.querySelectorAll(".with-theme")) node.hidden = !hasTheme;
    const problem = fileProblem();
    $("download-btn").disabled = Boolean(problem);
    setStatus($("save-status"), problem);
    writeStore(STORE_SCHEME, { schemeKey, customName, customDark });
  }

  function changeScheme() {
    // Built-in themes have light and dark versions, so follow the scheme until something is changed.
    if (builtIn) theme = Core.builtInTheme(builtIn, scheme());
    clearUndo();
    refresh();
  }

  function useGrammar(text, fileName) {
    const next = Core.loadGrammar(text); // throws if it can't be read
    grammar = next;
    grammarText = text;
    groups = Core.groupsFor(grammar);
    lineCache.clear();
    $("files").classList.remove("is-start");
    $("main").hidden = false;
    buildGroups();
    renderPreview();
    refresh();
    const status = $("grammar-status");
    if (next.skipped) setStatus(status, `${next.skipped} rule(s) in this file can't be shown here.`, "warn");
    else if (!next.scopes.has("keyword.operator.cfg.cl")) {
      setStatus(status, "This is an older version, without separate command categories.", "warn");
    } else setStatus(status, fileName ? `${fileName} is open.` : `The latest ${GRAMMAR_NAME} is already open.`, "ok");
    if (waitingFile) {
      const waiting = waitingFile;
      waitingFile = null;
      openThemeFile(waiting.name, waiting.text);
    }
  }

  function openThemeFile(name, text) {
    if (!grammar) {
      waitingFile = { name, text };
      showThemeFile();
      return;
    }
    const status = $("theme-file-status");
    let opened;
    try {
      opened = Core.parseThemeFile(text, grammar);
    } catch (error) {
      setStatus(status, `${name}: ${error.message}`, "error");
      return;
    }
    const before = snapshot();
    const base = name.replace(/( \(\d+\))?\.[^.]+$/, "");
    if (isBuiltInScheme(base)) schemeKey = base;
    else if (/\.sublime-color-scheme$/i.test(name)) {
      schemeKey = "other";
      customName = base;
    }
    const message = opened.ignored ? `${name} is open, but ${opened.ignored} of its rules couldn't be fully read.` : `${name} is open.`;
    loadTheme(opened.theme, { file: name, before, status, message, kind: opened.ignored ? "warn" : "ok" });
  }

  async function openFile(file) {
    const name = file.name.toLowerCase();
    const text = (await file.text()).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    if (name.endsWith(".tmlanguage") || name.endsWith(".xml")) {
      try {
        useGrammar(text, file.name);
      } catch (error) {
        setStatus($("grammar-status"), `${file.name}: ${error.message}`, "error");
      }
    } else if (name.endsWith(".sublime-color-scheme") || name.endsWith(".json")) {
      openThemeFile(file.name, text);
    } else if (!grammar) {
      setStatus($("grammar-status"), `Open ${GRAMMAR_NAME} first.`, "error");
    } else {
      $("code-input").value = text;
      renderPreview();
      $("editor").scrollTo(0, 0);
      setStatus($("preview-status"), `Showing ${file.name}. It stays in this browser.`);
    }
  }

  function connectFile(button, input) {
    $(button).addEventListener("click", () => $(input).click());
    $(input).addEventListener("change", async () => {
      const [file] = $(input).files;
      if (file) await openFile(file);
      $(input).value = "";
    });
  }

  function start() {
    $("scheme").append(...Object.keys(Core.SCHEMES).map((name) => new Option(name, name)), new Option("Another one…", "other"));

    savedThemes = (Array.isArray(readStore(STORE_SAVED)) ? readStore(STORE_SAVED) : []).map(Core.sanitizeTheme).filter((saved) => saved && saved.name);
    const stored = readStore(STORE_SCHEME) || {};
    if (isBuiltInScheme(stored.schemeKey) || stored.schemeKey === "other") schemeKey = stored.schemeKey;
    customName = typeof stored.customName === "string" ? stored.customName : "";
    customDark = stored.customDark !== false;
    theme = Core.builtInTheme(builtIn, scheme());

    // Earlier changes are only offered, so that nobody mistakes them for how the syntax file looks by itself.
    const last = Core.sanitizeTheme(readStore(STORE_LAST));
    const listed = [...Core.BUILT_IN.map(({ name }) => Core.builtInTheme(name, scheme())), ...savedThemes];
    if (last && !listed.some((other) => Core.sameLook(last, other))) lastTheme = last;

    $("code-input").value = SAMPLE;
    syncControls();
    showThemeFile();
    renderThemeList();

    $("scheme").addEventListener("change", () => {
      schemeKey = $("scheme").value;
      changeScheme();
    });
    $("scheme-name").addEventListener("input", () => {
      customName = $("scheme-name").value.trim().replace(/\.(sublime-color-scheme|tmTheme)$/i, "");
      refresh();
    });
    $("scheme-dark").addEventListener("change", () => {
      customDark = $("scheme-dark").checked;
      changeScheme();
    });
    $("themes-toggle").addEventListener("click", () => {
      const open = $("themes-panel").hidden;
      $("themes-panel").hidden = !open;
      $("themes-toggle").setAttribute("aria-expanded", String(open));
      $("themes-toggle").textContent = open ? "Hide ▴" : "Show ▾";
    });
    $("theme-save").addEventListener("submit", saveTheme);
    $("code-input").addEventListener("input", renderPreview);
    $("code-input").addEventListener("click", findCategory);
    $("sample-btn").addEventListener("click", () => {
      $("code-input").value = SAMPLE;
      renderPreview();
      setStatus($("preview-status"), PREVIEW_HINT);
    });
    $("download-btn").addEventListener("click", () => {
      const name = `${schemeName()}.sublime-color-scheme`;
      download(name, Core.buildThemeFile(theme, grammar, schemeName()));
      setStatus($("save-status"), `Downloaded ${name}. If your browser added a number to the name, remove it.`, "ok");
    });
    $("download-grammar-btn").addEventListener("click", () => {
      download(GRAMMAR_NAME, grammarText);
      setStatus($("save-status"), `Downloaded ${GRAMMAR_NAME}.`, "ok");
    });
    connectFile("grammar-btn", "grammar-file");
    connectFile("theme-open", "theme-file");
    connectFile("cfg-btn", "cfg-file");

    // Any of the three kinds of file can be dropped anywhere on the page.
    let depth = 0;
    const hasFiles = (event) => event.dataTransfer && [...event.dataTransfer.types].includes("Files");
    const setDrop = (on) => document.body.classList.toggle("is-drop", on);
    addEventListener("dragenter", (event) => hasFiles(event) && setDrop(++depth > 0));
    addEventListener("dragleave", (event) => hasFiles(event) && setDrop(--depth > 0));
    addEventListener("dragover", (event) => hasFiles(event) && event.preventDefault());
    addEventListener("drop", async (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDrop((depth = 0) > 0);
      const files = [...event.dataTransfer.files];
      files.sort((a, b) => Number(/\.tmlanguage$/i.test(b.name)) - Number(/\.tmlanguage$/i.test(a.name)));
      for (const file of files) await openFile(file);
    });

    loadFromSite();
  }

  // Online, the syntax file sits next to the app. A page opened straight from disk isn't allowed to read it.
  async function loadFromSite() {
    try {
      if (location.protocol === "file:") return;
      const response = await fetch("../" + GRAMMAR_NAME, { cache: "no-cache" });
      if (response.ok && !grammar) useGrammar(await response.text(), "");
    } finally {
      if (!grammar) {
        $("files").classList.add("is-start");
        if (!$("grammar-status").textContent) setStatus($("grammar-status"), `${GRAMMAR_NAME}, in the folder above this one.`);
      }
    }
  }

  start();
})();
