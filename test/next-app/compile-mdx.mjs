import assert from "node:assert/strict";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { compile } from "@mdx-js/mdx";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import remarkGfm from "remark-gfm";

const output = new URL("./dist/mdx/", import.meta.url);
await mkdir(output, { recursive: true });

const compileFixture = async (name, format) => {
  const source = await readFile(new URL(`./mdx-fixtures/${name}.${format}`, import.meta.url), "utf8");
  const compiled = await compile(source, { format, remarkPlugins: [remarkGfm], outputFormat: "program" });
  const file = new URL(`${name}.js`, output);
  await writeFile(file, String(compiled));
  return file;
};

// Render the actual compiler output with a minimal code renderer. Its inline
// spans model syntax-highlighting markup while retaining every source character.
const Code = ({ className, children, ...props }) => {
  if (className === "language-ts" && typeof children === "string" && children.startsWith("const ")) {
    return createElement("code", { ...props, className },
      createElement("span", { className: "token keyword" }, "const"), children.slice(5));
  }
  return createElement("code", { ...props, className }, children);
};
const render = async (name, format) => {
  const file = await compileFixture(name, format);
  const { default: Content } = await import(file.href);
  return renderToStaticMarkup(createElement(Content, { components: { code: Code } }));
};
const markdown = await render("article", "md");
const mdx = await render("owned", "mdx");
await compileFixture("interactive", "mdx");
assert.match(markdown, /<table>/);
assert.match(markdown, /data-footnote-ref/);
assert.match(markdown, /code>const indented/);
assert.match(mdx, /actual compiled MDX expression is 5/);
await writeFile(new URL("owned.json", output), JSON.stringify({
  html: '<section data-source="markdown">' + markdown + '</section><section data-source="mdx">' + mdx + '</section>',
}));
