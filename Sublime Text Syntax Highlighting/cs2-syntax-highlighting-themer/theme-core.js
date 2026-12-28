// Everything that doesn't touch the page: reading the syntax file, highlighting, and theme files.
(function (root) {
  "use strict";

  // ---------------------------------------------------------------------------
  // Categories. Each id is the label (scope) that cs2_syntax.tmLanguage gives to that kind of text.
  // To add one: add a rule with a new label to the syntax file, then list it here.
  // Labels that aren't listed still show up in the app, under "Other labels in this file".
  // ---------------------------------------------------------------------------
  const GROUPS = [
    {
      id: "group:commands",
      title: "Commands",
      master: true,
      items: [
        { id: "keyword.operator.cfg.cl", title: "cl_ client settings", example: "cl_crosshair_gap" },
        { id: "keyword.operator.cfg.sv", title: "sv_ server settings", example: "sv_cheats" },
        { id: "keyword.operator.cfg.mp", title: "mp_ and match rules", example: "mp_freezetime" },
        { id: "keyword.operator.cfg.action", title: "Player actions", example: "+jump" },
        { id: "keyword.operator.cfg.input", title: "Mouse and controller", example: "sensitivity" },
        { id: "keyword.operator.cfg.hud", title: "HUD and interface", example: "hud_scaling" },
        { id: "keyword.operator.cfg.video", title: "Video", example: "fps_max" },
        { id: "keyword.operator.cfg.snd", title: "Sound and voice", example: "snd_mvp_volume" },
        { id: "keyword.operator.cfg.radio", title: "Radio messages", example: "needbackup" },
        { id: "keyword.operator.cfg.net", title: "Connection, maps and admin", example: "disconnect" },
        { id: "keyword.operator.cfg.bot", title: "Bots and navigation", example: "bot_kick" },
        { id: "keyword.operator.cfg.demo", title: "Demos, spectating and GOTV", example: "demo_timescale" },
        { id: "keyword.operator.cfg.dev", title: "Debug and developer", example: "ent_fire" },
        { id: "keyword.operator.cfg.other", title: "Everything else", example: "noclip" },
        { id: "entity.name.function.cfg.tool", title: "exec, toggle, incrementvar...", example: "exec" },
        { id: "entity.name.function.cfg.buy", title: "buy", example: "buy" },
      ],
    },
    {
      id: "group:alias",
      title: "Aliases",
      items: [
        { id: "markup.bold.cfg.alias", title: "The word alias", example: "alias", context: "alias my_alias" },
        { id: "variable.alias.cfg.name", title: "The alias name", example: "+my_alias", context: "alias +my_alias" },
      ],
    },
    {
      id: "group:binds",
      title: "Binds",
      items: [
        { id: "entity.name.function.bind.cfg", title: "bind and unbind", example: "bind" },
        { id: "storage.type.cfg.key", title: "The key", example: "MOUSE4", context: "bind MOUSE4" },
      ],
    },
    {
      id: "group:messages",
      title: "Messages",
      items: [
        { id: "entity.name.function.cfg.echo", title: "echo and echoln", example: "echoln" },
        { id: "keyword.operator.cfg.say", title: "say and say_team", example: "say_team" },
        { id: "string.unquoted.message.cfg", title: "The message", example: "hello there", context: "say hello there" },
      ],
    },
    {
      id: "group:weapons",
      title: "Weapons and items",
      master: true,
      items: [
        { id: "variable.parameter.cfg.gun", title: "Guns", example: "ak47" },
        { id: "variable.parameter.cfg.grenade", title: "Grenades", example: "smokegrenade" },
        { id: "variable.parameter.cfg.gear", title: "Gear", example: "vesthelm" },
        { id: "variable.parameter.cfg.knife", title: "Knives", example: "weapon_knife_karambit" },
        { id: "variable.parameter.cfg.slot", title: "Buy menu slots", example: "rifle1" },
      ],
    },
    {
      id: "group:rest",
      title: "Numbers and comments",
      items: [
        { id: "constant.language.cfg", title: "Numbers", example: "1.25" },
        { id: "comment.cfg", title: "Comments", example: "// comment" },
      ],
    },
  ];

  // Labels that aren't worth a category: the one around a whole alias, and the quote before an alias name.
  const WRAPPER_SCOPE = "variable.alias.cfg";
  const QUOTE_SCOPE = "support.type.property-name.cfg";
  const HIDDEN_SCOPES = new Set([WRAPPER_SCOPE, QUOTE_SCOPE]);

  // What Sublime Text's built-in colour schemes give each label, as reported by Sublime Text itself (build 4143).
  // Matched by the start of the label, like Sublime does. [colour, font style]
  const SCHEMES = {
    Mariana: {
      dark: true, background: "#303841", foreground: "#d8dee9", caret: "#f9ae58",
      defaults: {
        "keyword.operator": ["#f97b58", ""], "variable.parameter": ["#f9ae58", ""], "markup.bold": ["#d8dee9", "bold"],
        "variable.alias": ["#d8dee9", ""], "storage.type": ["#c695c6", "italic"], "constant.language": ["#ec5f66", "italic"],
        "entity.name.function": ["#5fb4b4", ""], string: ["#99c794", ""], comment: ["#a6acb9", ""], "support.type": ["#d8dee9", "italic"],
      },
    },
    Monokai: {
      dark: true, background: "#282923", foreground: "#f8f8f2", caret: "#f8f8f1",
      defaults: {
        "keyword.operator": ["#f92472", ""], "variable.parameter": ["#fd9621", "italic"], "markup.bold": ["#f8f8f2", "bold"],
        "variable.alias": ["#f8f8f2", ""], "storage.type": ["#67d8ef", "italic"], "constant.language": ["#ac80ff", ""],
        "entity.name.function": ["#a6e22c", ""], string: ["#e7db74", ""], comment: ["#74705d", ""], "support.type": ["#67d8ef", "italic"],
      },
    },
    Breakers: {
      dark: false, background: "#fcfdfd", foreground: "#333333", caret: "#5fb4b4",
      defaults: {
        "keyword.operator": ["#f97b58", ""], "variable.parameter": ["#f9ae58", ""], "markup.bold": ["#333333", "bold"],
        "variable.alias": ["#333333", ""], "storage.type": ["#c695c6", "italic"], "constant.language": ["#ec5f66", "italic"],
        "entity.name.function": ["#5fb4b4", ""], string: ["#80b979", ""], comment: ["#999999", ""], "support.type": ["#333333", "italic"],
      },
    },
    Celeste: {
      dark: false, background: "#ffffff", foreground: "#000000", caret: "#ff4c97",
      defaults: {
        "keyword.operator": ["#666666", "italic"], "variable.parameter": ["#000000", ""], "markup.bold": ["#000000", "bold"],
        "variable.alias": ["#000000", ""], "storage.type": ["#000000", "italic"], "constant.language": ["#000000", "italic"],
        "entity.name.function": ["#f58a3d", ""], string: ["#957350", ""], comment: ["#888888", "italic"], "support.type": ["#8866cc", ""],
      },
    },
    Sixteen: {
      dark: false, background: "#ffffff", foreground: "#545454", caret: "#383838",
      defaults: {
        "keyword.operator": ["#86c1b9", ""], "variable.parameter": ["#383838", ""], "markup.bold": ["#d2322d", "bold"],
        "variable.alias": ["#d2322d", ""], "storage.type": ["#ba8caf", "italic"], "constant.language": ["#f09642", ""],
        "entity.name.function": ["#3c97dd", ""], string: ["#9dbf40", ""], comment: ["#b8b8b8", ""], "support.type": ["#d2322d", ""],
      },
    },
  };

  // ---------------------------------------------------------------------------
  // Reading cs2_syntax.tmLanguage
  // ---------------------------------------------------------------------------
  const ENTITIES = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" };

  function decodeEntities(text) {
    return text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, name) => {
      if (name[0] === "#") {
        const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
        return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
      }
      return Object.hasOwn(ENTITIES, name) ? ENTITIES[name] : whole;
    });
  }

  function parsePlist(xml) {
    const tokens = xml
      .replace(/<!--[\s\S]*?-->/g, "")
      .matchAll(/<(\/?)(dict|array|key|string|integer|real|true|false)\s*(\/?)>([^<]*)/g);
    const top = [];
    const stack = [{ kind: "array", value: top, key: null }];
    const add = (value) => {
      const parent = stack[stack.length - 1];
      if (parent.kind === "array") parent.value.push(value);
      else if (parent.key !== null) {
        parent.value[parent.key] = value;
        parent.key = null;
      }
    };
    for (const [, closing, tag, selfClosing, text] of tokens) {
      if (closing) {
        if (tag === "dict" || tag === "array") {
          if (stack.length < 2 || stack[stack.length - 1].kind !== tag) throw new Error("The file's XML is damaged.");
          stack.pop();
        }
        continue;
      }
      if (tag === "dict" || tag === "array") {
        const value = tag === "dict" ? Object.create(null) : [];
        add(value);
        if (!selfClosing) stack.push({ kind: tag, value, key: null });
      } else if (tag === "key") {
        stack[stack.length - 1].key = decodeEntities(text);
      } else if (tag === "true" || tag === "false") add(tag === "true");
      else if (tag === "string") add(selfClosing ? "" : decodeEntities(text));
      else add(Number(text));
    }
    if (stack.length !== 1 || top.length !== 1) throw new Error("The file's XML is damaged.");
    return top[0];
  }

  // Sublime's regular expressions are close to JavaScript's. This covers the differences the syntax file uses:
  // inline flags such as (?i), and the (?x) layout with spaces and line breaks.
  function toJsRegex(source) {
    let ignoreCase = false;
    let extended = false;
    let inClass = false;
    let out = "";
    for (let i = 0; i < source.length; i++) {
      const ch = source[i];
      if (ch === "\\") {
        out += ch + (source[++i] ?? "");
        continue;
      }
      if (inClass) {
        if (ch === "[") out += "\\";
        else if (ch === "]") inClass = false;
        out += ch;
        continue;
      }
      if (ch === "[") inClass = true;
      const flags = ch === "(" && /^\(\?([ix]+)\)/.exec(source.slice(i, i + 6));
      if (flags) {
        ignoreCase = ignoreCase || flags[1].includes("i");
        extended = extended || flags[1].includes("x");
        i += flags[0].length - 1;
        continue;
      }
      if (extended && /\s/.test(ch)) continue;
      if (extended && ch === "#") {
        while (i + 1 < source.length && source[i + 1] !== "\n") i++;
        continue;
      }
      out += ch;
    }
    return new RegExp(out, ignoreCase ? "dgi" : "dg");
  }

  const splitScopes = (name) => (typeof name === "string" ? name.split(/\s+/).filter(Boolean) : []);

  function loadGrammar(xml) {
    if (!/<plist[\s>]/.test(xml)) throw new Error("This isn't a .tmLanguage file.");
    const plist = parsePlist(xml);
    if (!Array.isArray(plist.patterns)) throw new Error("This file has no highlighting rules.");
    const rules = [];
    const scopes = new Set();
    let skipped = 0;
    for (const pattern of plist.patterns) {
      if (typeof pattern.match !== "string") {
        skipped++;
        continue;
      }
      const names = splitScopes(pattern.name);
      const captures = Object.entries(pattern.captures || {}).map(([index, value]) => [Number(index), splitScopes(value.name)]);
      try {
        rules.push({ regex: toJsRegex(pattern.match), names, captures });
      } catch {
        skipped++;
        continue;
      }
      for (const name of names) scopes.add(name);
      for (const [, list] of captures) for (const name of list) scopes.add(name);
    }
    if (!scopes.size) throw new Error("This file has no highlighting rules this tool can read.");
    return { name: plist.name || "", scopeName: plist.scopeName || "", rules, scopes, skipped };
  }

  // Splits a line into labelled pieces: [{ start, end, scope }]. The innermost label wins.
  function tokenizeLine(grammar, line) {
    const next = grammar.rules.map(() => undefined);
    const pieces = [];
    let pos = 0;
    const find = (index, from) => {
      const { regex } = grammar.rules[index];
      regex.lastIndex = from;
      let match = regex.exec(line);
      while (match && match[0] === "") {
        if (match.index >= line.length) return null;
        regex.lastIndex = match.index + 1;
        match = regex.exec(line);
      }
      return match;
    };
    while (pos < line.length) {
      let best = null;
      let bestRule = null;
      for (let i = 0; i < next.length; i++) {
        if (next[i] === undefined || (next[i] && next[i].index < pos)) next[i] = find(i, pos);
        if (next[i] && (!best || next[i].index < best.index)) {
          best = next[i];
          bestRule = grammar.rules[i];
        }
      }
      if (!best) break;
      const start = best.index;
      const end = start + best[0].length;
      const labels = new Array(end - start).fill(innermost(bestRule.names));
      for (const [index, names] of bestRule.captures) {
        const range = best.indices[index];
        const label = innermost(names);
        if (range && label) labels.fill(label, range[0] - start, range[1] - start);
      }
      for (let i = 0; i < labels.length; i++) {
        const last = pieces[pieces.length - 1];
        if (!labels[i]) continue;
        if (last && last.scope === labels[i] && last.end === start + i) last.end++;
        else pieces.push({ start: start + i, end: start + i + 1, scope: labels[i] });
      }
      pos = end;
    }
    return pieces;
  }

  const innermost = (names) => names.filter((name) => name !== WRAPPER_SCOPE).pop() || null;

  // The groups to show for a syntax file: known categories it uses, then any labels this tool doesn't know.
  function groupsFor(grammar) {
    const known = new Set();
    const groups = [];
    for (const group of GROUPS) {
      const items = group.items.filter((item) => known.add(item.id) && grammar.scopes.has(item.id));
      if (items.length) groups.push({ ...group, master: Boolean(group.master && items.length > 1), items });
    }
    const unknown = [...grammar.scopes].filter((scope) => !known.has(scope) && !HIDDEN_SCOPES.has(scope));
    if (unknown.length) {
      groups.push({ id: "group:unknown", title: "Other labels in this file", items: unknown.map((id) => ({ id, title: id, example: "" })) });
    }
    return groups;
  }

  // ---------------------------------------------------------------------------
  // Themes: { name, description?, styles: { [category or group id]: { color?: "#rrggbb", style?: "bold italic underline" } } }
  // A missing color or style means "same as the group", and then "same as the colour scheme".
  // ---------------------------------------------------------------------------
  const FONT_STYLES = ["bold", "italic", "underline"];

  function normalizeColor(value) {
    const text = String(value ?? "").trim().toLowerCase().replace(/^#?/, "#");
    if (/^#[\da-f]{6}$/.test(text)) return text;
    if (/^#[\da-f]{3}$/.test(text)) return "#" + [...text.slice(1)].map((c) => c + c).join("");
    return null;
  }

  function normalizeStyle(value) {
    if (typeof value !== "string") return null;
    const words = value.split(/\s+/);
    return FONT_STYLES.filter((style) => words.includes(style)).join(" ");
  }

  function sanitizeTheme(value) {
    if (!value || typeof value !== "object" || !value.styles || typeof value.styles !== "object") return null;
    const styles = {};
    for (const [id, entry] of Object.entries(value.styles)) {
      if (!/^[\w.:-]{1,120}$/.test(id) || id === "__proto__" || !entry || typeof entry !== "object") continue;
      const color = normalizeColor(entry.color);
      const style = normalizeStyle(entry.style);
      const clean = {};
      if (color) clean.color = color;
      if (style !== null) clean.style = style;
      if (Object.keys(clean).length) styles[id] = clean;
    }
    const oneLine = (text, length) => String(text ?? "").replace(/[\x00-\x1f\x7f]/g, " ").trim().slice(0, length);
    const name = oneLine(value.name, 40);
    const description = oneLine(value.description, 60);
    return description ? { name, description, styles } : { name, styles };
  }

  // Whether two themes set exactly the same things, whatever they're called.
  function sameLook(a, b) {
    const key = (theme) => JSON.stringify(Object.entries(theme.styles).map(([id, { color, style }]) => [id, color, style]).sort());
    return key(a) === key(b);
  }

  function schemeDefault(scheme, scope) {
    let best = "";
    for (const prefix of Object.keys(scheme.defaults)) {
      if ((scope === prefix || scope.startsWith(prefix + ".")) && prefix.length > best.length) best = prefix;
    }
    const [color, style] = best ? scheme.defaults[best] : [scheme.foreground, ""];
    return { color, style };
  }

  // How a category ends up looking, and where each part comes from: "own", "group" or "scheme".
  function resolveStyle(theme, group, item, scheme) {
    const own = theme.styles[item.id] || {};
    const shared = (group.master && theme.styles[group.id]) || {};
    const base = schemeDefault(scheme, item.id);
    const pick = (key) =>
      own[key] !== undefined ? [own[key], "own"] : shared[key] !== undefined ? [shared[key], "group"] : [base[key], "scheme"];
    const [color, colorFrom] = pick("color");
    const [style, styleFrom] = pick("style");
    return { color, colorFrom, style, styleFrom };
  }

  function buildRules(theme, grammar) {
    const rules = [];
    const blank = { foreground: "", defaults: {} };
    for (const group of groupsFor(grammar)) {
      for (const item of group.items) {
        const look = resolveStyle(theme, group, item, blank);
        const rule = { name: "CS2: " + item.title, scope: (grammar.scopeName ? grammar.scopeName + " " : "") + item.id };
        if (look.colorFrom !== "scheme") rule.foreground = look.color;
        if (look.styleFrom !== "scheme") rule.font_style = look.style;
        if (rule.foreground !== undefined || rule.font_style !== undefined) rules.push(rule);
      }
    }
    return rules;
  }

  const THEME_MARK = "// cs2-theme: ";

  function buildThemeFile(theme, grammar, schemeName) {
    const clean = sanitizeTheme(theme);
    const rules = buildRules(clean, grammar);
    return [
      `// CS2 config colours${clean.name ? ` ("${clean.name}")` : ""} for Sublime Text's ${schemeName} colour scheme.`,
      `// Keep the name ${schemeName}.sublime-color-scheme and put it next to cs2_syntax.tmLanguage.`,
      "// The next line lets the CS2 Syntax Highlighting Themer open this file again.",
      THEME_MARK + JSON.stringify(clean),
      "{",
      '\t"rules": [',
      rules.map((rule) => "\t\t" + JSON.stringify(rule)).join(",\n"),
      "\t]",
      "}",
      "",
    ].join("\n");
  }

  // Sublime's JSON files can have comments and trailing commas.
  function parseLooseJson(text) {
    const noComments = text.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, string) => string || "");
    return JSON.parse(noComments.replace(/("(?:\\.|[^"\\])*")|,(?=\s*[}\]])/g, (_, string) => string || ""));
  }

  // Returns { theme, ignored }. "ignored" counts rules for CS2 config labels that couldn't be fully used, which happens
  // with files written by hand: colour names instead of codes, or labels this tool doesn't style.
  function parseThemeFile(text, grammar) {
    let data;
    try {
      data = parseLooseJson(text);
    } catch {
      throw new Error("This file couldn't be read as a theme.");
    }
    const fileRules = data && Array.isArray(data.rules) ? data.rules : [];
    const line = text.split(/\r?\n/).find((l) => l.startsWith(THEME_MARK));
    if (line) {
      let saved = null;
      try {
        saved = sanitizeTheme(JSON.parse(line.slice(THEME_MARK.length)));
      } catch {
        // Fall through to the rules.
      }
      // If the rules were edited by hand after saving, they win.
      if (saved && JSON.stringify(buildRules(saved, grammar)) === JSON.stringify(fileRules)) return { theme: saved, ignored: 0 };
    }
    const styles = {};
    const known = new Set(groupsFor(grammar).flatMap((group) => group.items.map((item) => item.id)));
    let ignored = 0;
    for (const rule of fileRules) {
      if (!rule || typeof rule.scope !== "string") continue;
      const color = normalizeColor(rule.foreground);
      let complete = rule.foreground === undefined || color !== null;
      let ours = false;
      for (const selector of rule.scope.split(",")) {
        const id = selector.trim().split(/\s+/).pop();
        if (known.has(id)) {
          ours = true;
          styles[id] = { color: color ?? styles[id]?.color, style: rule.font_style ?? styles[id]?.style };
        } else if (/\.cfg(\.|$)/.test(id)) {
          ours = true;
          complete = false;
        }
      }
      if (ours && !complete) ignored++;
    }
    const theme = sanitizeTheme({ name: "", styles });
    if (!Object.keys(theme.styles).length) throw new Error("No CS2 config colours found in this file.");
    return { theme, ignored };
  }

  // ---------------------------------------------------------------------------
  // Built-in themes. Colours adapt to dark and light schemes.
  // ---------------------------------------------------------------------------
  function hsl(h, s, l) {
    const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
    const channel = (n) => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0");
    };
    return "#" + channel(0) + channel(8) + channel(4);
  }

  // WCAG contrast between two colours: 1 (none) to 21. 4.5 is the usual minimum for text.
  function contrast(a, b) {
    const luminance = (hex) => {
      const [r, g, b2] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b2;
    };
    const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (light + 0.05) / (dark + 0.05);
  }

  // A colour of the given hue that stands out equally well on any background.
  function readableHue(hue, saturation, scheme) {
    const target = scheme.dark ? 6 : 5;
    let lightness = 50;
    let color = hsl(hue, saturation, lightness);
    while (contrast(color, scheme.background) < target && lightness > 5 && lightness < 95) {
      lightness += scheme.dark ? 1 : -1;
      color = hsl(hue, saturation, lightness);
    }
    return color;
  }

  const PREFIX_HUES = {
    cl: 200, sv: 285, mp: 32, action: 145, input: 172, hud: 52, video: 335, snd: 100,
    radio: 125, net: 222, bot: 15, demo: 258, dev: 0, other: 210,
  };

  // The look of Mariana.sublime-color-scheme, the theme file next to cs2_syntax.tmLanguage. Change them together.
  function videoStyles(scheme) {
    const orange = scheme.dark ? "#ee932b" : "#b85c00";
    return {
      "markup.bold.cfg.alias": { color: orange, style: "bold" },
      "variable.alias.cfg.name": { color: orange, style: "italic" },
      "entity.name.function.bind.cfg": { color: scheme.foreground, style: "bold" },
      "string.unquoted.message.cfg": { color: scheme.dark ? "#e8e8e8" : scheme.foreground },
    };
  }

  // The app starts with the first one: what people see with only the syntax file.
  const BUILT_IN = [
    { name: "Scheme colours", hint: "How it looks without a theme file", build: () => ({}) },
    { name: "From the video", hint: "Orange aliases, bold binds", build: videoStyles },
    {
      name: "Colour by prefix",
      hint: "A colour for each kind of command",
      build: (scheme) => {
        const styles = videoStyles(scheme);
        for (const [key, hue] of Object.entries(PREFIX_HUES)) {
          const grey = key === "other" || key === "dev";
          styles["keyword.operator.cfg." + key] = { color: readableHue(hue, grey ? 22 : 68, scheme) };
        }
        return styles;
      },
    },
    {
      name: "Quiet",
      hint: "Only keys, messages and comments in colour",
      build: (scheme) => ({
        "group:commands": { color: scheme.foreground, style: "" },
        "group:weapons": { color: scheme.foreground, style: "" },
        "markup.bold.cfg.alias": { color: scheme.foreground, style: "bold" },
        "variable.alias.cfg.name": { color: scheme.foreground, style: "italic" },
        "entity.name.function.bind.cfg": { color: scheme.foreground, style: "bold" },
        "entity.name.function.cfg.echo": { color: scheme.foreground, style: "" },
        "keyword.operator.cfg.say": { color: scheme.foreground, style: "" },
        "constant.language.cfg": { color: scheme.foreground, style: "" },
      }),
    },
  ];

  const builtInTheme = (name, scheme) => {
    const found = BUILT_IN.find((theme) => theme.name === name);
    return found ? { name: found.name, styles: found.build(scheme) } : null;
  };

  const api = {
    GROUPS,
    QUOTE_SCOPE,
    SCHEMES,
    BUILT_IN,
    loadGrammar,
    toJsRegex,
    tokenizeLine,
    groupsFor,
    normalizeColor,
    normalizeStyle,
    contrast,
    sanitizeTheme,
    sameLook,
    schemeDefault,
    resolveStyle,
    buildRules,
    buildThemeFile,
    parseThemeFile,
    builtInTheme,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ThemeCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
