// Run with: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Core = require("../theme-core.js");

const grammar = Core.loadGrammar(fs.readFileSync(path.join(__dirname, "../../cs2_syntax.tmLanguage"), "utf8"));
const labels = (line) => Core.tokenizeLine(grammar, line).map((t) => [line.slice(t.start, t.end), t.scope]);
const allItems = Core.GROUPS.flatMap((g) => g.items);
const rulesOf = (text) => JSON.parse(text.replace(/^\/\/.*$/gm, "")).rules;

test("reads every rule in the syntax file", () => {
  assert.equal(grammar.skipped, 0);
  assert.equal(grammar.scopeName, "source.cfg.cs2");
});

test("the app and the syntax file list the same categories", () => {
  const groups = Core.groupsFor(grammar);
  assert.ok(!groups.some((g) => g.id === "group:unknown"));
  assert.deepEqual(groups.flatMap((g) => g.items.map((i) => i.id)), allItems.map((i) => i.id));
});

for (const item of allItems) {
  test(`example for ${item.id} gets that label`, () => {
    const found = labels(item.context || item.example).find(([text]) => text === item.example || text === item.example.replace(/^\+/, ""));
    assert.equal(found?.[1], item.id);
  });
}

test("keys are only labelled after bind, and messages stay in one piece", () => {
  assert.deepEqual(labels('bind q "say hi a; +jump"'), [
    ["bind", "entity.name.function.bind.cfg"],
    ["q", "storage.type.cfg.key"],
    ["say", "keyword.operator.cfg.say"],
    ["hi a", "string.unquoted.message.cfg"],
    ["jump", "keyword.operator.cfg.action"],
  ]);
  assert.deepEqual(labels("q"), []);
});

test("the quote before an alias name has its own label, but no category", () => {
  assert.deepEqual(labels('alias "my_alias"').map(([text]) => text), ["alias", '"', "my_alias"]);
  assert.ok(!Core.groupsFor(grammar).some((g) => g.items.some((i) => i.id === Core.QUOTE_SCOPE)));
});

test("rejects files that aren't a syntax file", () => {
  assert.throws(() => Core.loadGrammar("hello"), /tmLanguage/);
  assert.throws(() => Core.loadGrammar("<plist><dict><key>a</key>"), /damaged/);
  assert.throws(() => Core.loadGrammar("<plist><dict><key>name</key><string>x</string></dict></plist>"), /no highlighting rules/);
});

test("labels the app doesn't know are still offered", () => {
  const other = Core.loadGrammar(
    "<plist><dict><key>patterns</key><array><dict><key>name</key><string>my.label</string><key>match</key><string>a&lt;b</string></dict></array></dict></plist>"
  );
  assert.deepEqual(Core.groupsFor(other).map((g) => [g.id, g.items[0].id]), [["group:unknown", "my.label"]]);
  assert.equal(Core.tokenizeLine(other, "xa<b").length, 1);
});

test("a category uses its own style, then the group's, then the colour scheme's", () => {
  const group = Core.GROUPS[0];
  const [cl, sv] = group.items;
  const theme = { name: "", styles: { [group.id]: { color: "#111111" }, [cl.id]: { color: "#222222", style: "bold" } } };
  const mariana = Core.SCHEMES.Mariana;
  assert.deepEqual(Core.resolveStyle(theme, group, cl, mariana), { color: "#222222", colorFrom: "own", style: "bold", styleFrom: "own" });
  assert.deepEqual(Core.resolveStyle(theme, group, sv, mariana), { color: "#111111", colorFrom: "group", style: "", styleFrom: "scheme" });
});

test("only changed categories are written, and the file opens again", () => {
  for (const { name } of Core.BUILT_IN) {
    const theme = Core.builtInTheme(name, Core.SCHEMES.Mariana);
    const text = Core.buildThemeFile(theme, grammar, "Mariana");
    if (name === "Scheme colours") assert.deepEqual(rulesOf(text), []);
    assert.deepEqual(Core.parseThemeFile(text, grammar), { theme, ignored: 0 });
  }
  const one = Core.buildThemeFile({ name: "", styles: { "keyword.operator.cfg.cl": { style: "" } } }, grammar, "Mariana");
  assert.deepEqual(rulesOf(one), [{ name: "CS2: cl_ client settings", scope: "source.cfg.cs2 keyword.operator.cfg.cl", font_style: "" }]);
});

test("the app starts with the colour scheme's own colours", () => {
  assert.deepEqual(Core.builtInTheme(Core.BUILT_IN[0].name, Core.SCHEMES.Mariana).styles, {});
});

test("the theme from the video is the one that comes with the syntax file", () => {
  const text = fs.readFileSync(path.join(__dirname, "../../Mariana.sublime-color-scheme"), "utf8");
  const { theme, ignored } = Core.parseThemeFile(text, grammar);
  assert.equal(ignored, 0);
  assert.deepEqual(theme.styles, Core.builtInTheme("From the video", Core.SCHEMES.Mariana).styles);
});

test("themes are compared by what they set, not by name or order", () => {
  const a = { name: "a", styles: { x: { color: "#111111", style: "bold" }, y: { style: "" } } };
  assert.ok(Core.sameLook(a, { name: "b", styles: { y: { style: "" }, x: { style: "bold", color: "#111111" } } }));
  assert.ok(!Core.sameLook(a, { name: "a", styles: { x: { color: "#111111", style: "bold" }, y: {} } }));
  assert.ok(!Core.sameLook(a, { name: "a", styles: { x: { color: "#111111", style: "bold" } } }));
});

test("a theme's description is optional and stays in its file", () => {
  const styles = { "comment.cfg": { color: "#112233" } };
  const theme = Core.sanitizeTheme({ name: "Mine", description: "  Calm\ngreys ", styles });
  assert.deepEqual(theme, { name: "Mine", description: "Calm greys", styles });
  assert.deepEqual(Core.parseThemeFile(Core.buildThemeFile(theme, grammar, "Mariana"), grammar).theme, theme);
  assert.deepEqual(Core.sanitizeTheme({ name: "Mine", description: " ", styles }), { name: "Mine", styles });
});

test("rules edited by hand win over the saved copy, comments and trailing commas are fine", () => {
  const text = Core.buildThemeFile(Core.builtInTheme("From the video", Core.SCHEMES.Mariana), grammar, "Mariana")
    .replace('"foreground":"#ee932b"', '"foreground":"#ABCDEF"')
    .replace("\n\t]", ", // note\n\t]");
  const { theme, ignored } = Core.parseThemeFile(text, grammar);
  assert.equal(theme.styles["markup.bold.cfg.alias"].color, "#abcdef");
  assert.equal(ignored, 0);
});

test("says how many rules of a hand-made file couldn't be used", () => {
  const text = `// Made by hand
  { "rules": [
    { "scope": "variable.alias.cfg", "foreground": "var(orange2)" },
    { "scope": "entity.name.function.bind.cfg", "foreground": "var(white3)", "font_style": "bold", },
    { "scope": "constant.language.cfg", "foreground": "#fff" },
    { "scope": "string", "foreground": "var(green)" },
  ] }`;
  assert.deepEqual(Core.parseThemeFile(text, grammar), {
    theme: { name: "", styles: { "entity.name.function.bind.cfg": { style: "bold" }, "constant.language.cfg": { color: "#ffffff" } } },
    ignored: 2,
  });
});

test("built-in themes are readable on every colour scheme", () => {
  assert.equal(Math.round(Core.contrast("#000000", "#ffffff")), 21);
  for (const [name, scheme] of Object.entries(Core.SCHEMES)) {
    for (const { name: themeName } of Core.BUILT_IN) {
      for (const [id, { color }] of Object.entries(Core.builtInTheme(themeName, scheme).styles)) {
        if (!color) continue;
        const contrast = Core.contrast(color, scheme.background);
        assert.ok(contrast >= 4.5, `${themeName} on ${name}: ${id} ${color} has a contrast of ${contrast.toFixed(2)}`);
      }
    }
  }
});

test("refuses files without CS2 colours, and cleans up what it reads", () => {
  assert.throws(() => Core.parseThemeFile("nope", grammar), /couldn't be read/);
  assert.throws(() => Core.parseThemeFile('{"rules":[{"scope":"string","foreground":"#fff"}]}', grammar), /No CS2 config colours/);
  assert.deepEqual(Core.sanitizeTheme({ name: "a\nb", styles: { "x.y": { color: "red;}", style: "bold blink" }, "a b": { color: "#fff" }, z: { color: "FFF" } } }), {
    name: "a b",
    styles: { "x.y": { style: "bold" }, z: { color: "#ffffff" } },
  });
});
