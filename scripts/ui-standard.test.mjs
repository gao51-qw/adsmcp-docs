import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Companion to the ADSMCP product repository's design-system/adsmcp/MASTER.md.
const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const config = JSON.parse(read("docs.json"));
const css = read("style.css");

test("documentation preserves the product identity in both themes", () => {
  assert.equal(config.appearance.default, "system");
  assert.equal(config.fonts.body.family, "Geist");
  assert.equal(config.fonts.heading.family, config.fonts.body.family);
  assert.equal(config.colors.primary, "#1659E9");
  assert.equal(config.colors.light, "#709DFF");
  for (const color of [config.colors.primary, config.colors.light]) {
    assert.ok(css.toLowerCase().includes("--adsmcp-action: " + color.toLowerCase()));
  }
  for (const path of [config.logo.light, config.logo.dark, config.favicon]) {
    const asset = read(path.slice(1));
    assert.match(asset, /<circle [^>]*fill="#F7B23B"/);
    assert.equal(asset.match(/<rect [^>]*width="5"/g)?.length, 2);
  }
});

test("the topic finder keeps its mobile size and keyboard focus treatment", () => {
  assert.match(css, /--adsmcp-panel-radius: 12px/);
  assert.match(css, /--adsmcp-control-radius: 8px/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /@media \(max-width: 767px\)[\s\S]*min-height: 44px/);
  for (const file of ["scripts/topic-finder.template", "snippets/topic-finder.jsx"]) {
    assert.match(read(file), /className="not-prose adsmcp-finder"/);
    assert.match(read(file), /type="search".*aria-label=/);
    assert.match(read(file), /role="status"/);
  }
});
