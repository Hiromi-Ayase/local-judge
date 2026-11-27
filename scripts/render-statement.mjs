import { readFileSync } from "node:fs";
import MarkdownIt from "markdown-it";
import katex from "katex";

const { source, params, outputNotes } = JSON.parse(readFileSync(0, "utf8"));
const md = new MarkdownIt({ html: false });
const math = (tex, displayMode = false) =>
  // Upstream Markdown sometimes escapes the underscore before a braced subscript.
  katex.renderToString(tex.replace(/\\_(?=\{)/g, "_"), {
    output: "mathml",
    trust: false,
    displayMode,
  });
md.block.ruler.before(
  "paragraph",
  "display_formula",
  (state, start, end, silent) => {
    const line = (n) =>
      state.src
        .slice(state.bMarks[n] + state.tShift[n], state.eMarks[n])
        .trimEnd();
    if (!line(start).startsWith("$$")) return false;
    let last = start;
    let formula = line(start).slice(2);
    while (!formula.endsWith("$$") && last + 1 < end)
      formula += "\n" + line(++last);
    if (!formula.endsWith("$$")) throw Error("Unclosed display formula");
    if (!silent) {
      state.push("display_formula", "", 0).content = formula.slice(0, -2);
      state.line = last + 1;
    }
    return true;
  },
  { alt: ["paragraph"] },
);
md.renderer.rules.display_formula = (tokens, i) =>
  math(tokens[i].content, true) + "\n";
md.inline.ruler.before("escape", "formula", (state, silent) => {
  if (state.src[state.pos] !== "$") return false;
  const end = state.src.indexOf("$", state.pos + 1);
  if (end < 0) throw Error("Unclosed formula in problem statement");
  if (!silent)
    state.push("formula", "", 0).content = state.src.slice(state.pos + 1, end);
  state.pos = end + 1;
  return true;
});
md.renderer.rules.formula = (tokens, i) => math(tokens[i].content);
// Library Checker also uses math inside backticks and input format blocks.
function code(text) {
  return text
    .split(/(\$[^$\n]+\$)/g)
    .map((part) =>
      part.startsWith("$") && part.endsWith("$")
        ? math(part.slice(1, -1))
        : md.utils.escapeHtml(part),
    )
    .join("");
}
md.renderer.rules.code_inline = (tokens, i) =>
  "<code>" + code(tokens[i].content) + "</code>";
md.renderer.rules.fence = (tokens, i) =>
  "<pre>" + code(tokens[i].content.trimEnd()) + "</pre>";

const sections = { ja: {}, en: {} };
let section, language;
for (let line of source.split(/\r?\n/)) {
  const heading = /^## @\{keyword\.(\w+)\}$/.exec(line.trim());
  if (heading) {
    section = heading[1];
    continue;
  }
  const lang = /^@\{lang\.(en|ja|end)\}$/.exec(line.trim());
  if (lang) {
    language = lang[1] === "end" ? undefined : lang[1];
    continue;
  }
  if (!section || /^@\{example\.\w+\}$/.test(line.trim())) continue;
  line = line.replace(/@\{param\.(\w+)\}/g, (_, key) => {
    if (!Object.hasOwn(params, key))
      throw Error("Missing statement parameter " + key);
    return String(params[key]).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
  });
  for (const locale of language ? [language] : ["ja", "en"]) {
    (sections[locale][section] ??= []).push(line);
  }
}
const statement = {};
for (const [locale, content] of Object.entries(sections)) {
  statement[locale] = {};
  for (const name of ["statement", "constraints", "input", "output"]) {
    const markdown =
      content[name]?.join("\n").trim() ||
      (name === "output" && outputNotes?.[locale]);
    if (!markdown || markdown.includes("@{"))
      throw Error("Missing or unresolved section " + name);
    statement[locale][name] = md.render(markdown).trim();
  }
}
const samples = [...source.matchAll(/@\{example\.(\w+)\}/g)].map((m) => m[1]);
process.stdout.write(JSON.stringify({ statement, samples }));
