import { readFileSync, writeFileSync } from "node:fs";

// Run after editing docs.json or page metadata. Index only pages in the public navigation.
const root = new URL("../", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8").replaceAll("\r\n", "\n");
const config = JSON.parse(read("docs.json"));
const pages = new Map();
function collect(items) {
  for (const item of items) {
    if (typeof item !== "string") {
      collect(item.pages);
      continue;
    }
    const metadata = read(item + ".mdx").split(/^---\s*$/m)[1] || "";
    const field = name => metadata.match(new RegExp("^" + name + ": *(.*)$", "m"))?.[1].trim().replace(/^['"]|['"]$/g, "") ?? "";
    const title = field("title") || item.split("/").pop().replaceAll("-", " ");
    const href = item === "index" ? "/" : "/" + item;
    pages.set(href, [href, title, item.startsWith("api-reference/") ? "" : field("keywords") + " " + field("description")]);
  }
}
for (const tab of config.navigation.tabs) collect(tab.groups);
// Use the curated public links rather than maintaining a second blog catalog here.
const docCount = pages.size;
const practice = read("agent-skills.mdx").split("## Practice by task\n")[1]?.split("\n## ")[0];
if (!practice) throw Error("No practice section in agent-skills.mdx");
for (const section of practice.split(/^### /m).slice(1)) {
  const skill = section.split("\n")[0].trim();
  const entries = section.matchAll(/\[([^\]]+)\]\((https:\/\/adsmcp\.si\/(blog|guides)\/[a-z0-9-]+)\)/g);
  for (const [, label, url, kind] of entries) {
    const type = kind === "blog" ? "Blog" : "Guide";
    pages.set(url, [url, label[0].toUpperCase() + label.slice(1), skill + " " + type, type]);
  }
}
if (pages.size === docCount) throw Error("No public learning links found");
const template = read("scripts/topic-finder.template");
// A serialized payload keeps large indexes within Mintlify's JSX expression limits.
const output = template.replace("/* DIRECTORY */", () => JSON.stringify(JSON.stringify([...pages.values()])));
const target = new URL("snippets/topic-finder.jsx", root);
if (process.argv.includes("--check")) {
  if (read("snippets/topic-finder.jsx") !== output) throw Error("Refresh the topic finder with node scripts/generate-directory.mjs");
} else {
  writeFileSync(target, output);
}
console.log(docCount, "documentation pages and", pages.size - docCount, "learning links");
