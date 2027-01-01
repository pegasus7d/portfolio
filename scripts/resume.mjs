/**
 * Reads the words out of the resume PDF, so the page can show them at any size.
 * Run `bun run resume` after changing the PDF (needs pdftohtml: brew install poppler).
 * `--check` only asks if the words still belong to the current PDF. It needs nothing installed.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PDF = fileURLToPath(new URL("../public/assets/resume-new.pdf", import.meta.url));
const OUT = fileURLToPath(new URL("../components/resume/resume.json", import.meta.url));
const pdf = createHash("sha256").update(readFileSync(PDF)).digest("hex");

if (process.argv.includes("--check")) {
  if (JSON.parse(readFileSync(OUT, "utf8")).pdf === pdf) process.exit(0);
  console.error(
    "The resume shown on the page is older than the PDF.\n    Why: visitors would read one thing and download another.\n    Fix: run `bun run resume`, then look at the result on the page.",
  );
  process.exit(1);
}

const xml = execFileSync("pdftohtml", ["-xml", "-i", "-stdout", PDF], { encoding: "utf8" });
const decode = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
const plain = (s) =>
  decode(s.replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
/** Bold words are kept between ** marks */
const marked = (s) =>
  decode(
    s
      .replace(/<b>(\s*)<\/b>/g, "$1")
      .replace(/<b>(\s*)(.*?)(\s*)<\/b>/g, "$1**$2**$3")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();
const stop = (why, line) => {
  throw new Error(`${why}: ${line}\nThe PDF has a new layout. Teach scripts/resume.mjs about it.`);
};

const fonts = Object.fromEntries(
  [...xml.matchAll(/<fontspec id="(\d+)" size="(\d+)" family="[^"]*" color="([^"]+)"/g)].map(([, id, size, color]) => [
    id,
    { size: Number(size), blue: color !== "#000000" },
  ]),
);
const lines = [...xml.matchAll(/<text top="\d+" left="(\d+)"[^>]*font="(\d+)">(.*)<\/text>/g)].map(
  ([, left, font, html]) => ({
    left: Number(left),
    ...fonts[font],
    html,
    text: plain(html),
    href: html.match(/href="([^"]+)"/)?.[1],
  }),
);

const resume = { pdf, name: "", role: "", place: "", links: [], sections: [] };
const left = [];
for (const line of lines) {
  const { text, size, href } = line,
    section = resume.sections.at(-1),
    entry = section?.entries.at(-1);
  if (text === "|" || text === "•") continue;
  // The phone number stays in the PDF only
  if (href?.startsWith("tel:")) continue;
  left.push(text);
  if (line.blue && !resume.name) resume.name = text;
  else if (line.blue) resume.sections.push({ title: text, entries: [], rows: [] });
  else if (!section) {
    if (href) resume.links.push({ label: text, href });
    else if (size === 16) resume.role = text;
    else resume.place = text;
  } else if (size === 18 && line.left <= 20) {
    const [title, note = ""] = text.split("|").map((s) => s.trim());
    section.entries.push({ title, note, href: href ?? "", org: "", dates: "", where: [], points: [], tools: "" });
  } else if (!entry) {
    if (line.left <= 20) section.rows.push({ label: text.replace(/\s*:$/, ""), text: "" });
    else if (section.rows.length) {
      const row = section.rows.at(-1);
      row.text = `${row.text} ${text}`.trim();
    } else stop("Text before any entry", text);
  } else if (size === 18) entry.note = text;
  else if (size === 16 && line.left <= 20) entry.org = text;
  else if (size === 16 && /\d{4}/.test(text)) entry.dates = text;
  else if (size === 16) entry.where.push(text);
  else if (line.left <= 20) entry.tools = text.replace(/^Technologies \/ Skills Used\s*:\s*/, "");
  else if (entry.points.length && !entry.points.at(-1).replace(/\*/g, "").endsWith("."))
    entry.points[entry.points.length - 1] += ` ${marked(line.html)}`;
  else entry.points.push(marked(line.html));
}

// Every word of the PDF has to arrive, and no word that is not in it
const words = (s) =>
  s
    .replace(/Technologies \/ Skills Used|\*\*/g, "")
    .split(/[\s|:]+/)
    .filter(Boolean)
    .sort()
    .join(" ");
const shown = [
  resume.name,
  resume.role,
  resume.place,
  ...resume.links.map((l) => l.label),
  ...resume.sections.flatMap((s) => [
    s.title,
    ...s.entries.flatMap((e) => [e.title, e.note, e.org, e.dates, ...e.where, ...e.points, e.tools]),
    ...s.rows.flatMap((r) => [r.label, r.text]),
  ]),
];
if (words(left.join(" ")) !== words(shown.join(" ")))
  stop("Some words were lost", "compare the PDF with components/resume/resume.json");
const json = JSON.stringify(resume, null, 2);
if (/\+?\d{10,}/.test(json.replace(pdf, ""))) stop("A phone number got through", "it must stay out of the page");
writeFileSync(OUT, `${json}\n`);
console.log(`Read ${left.length} lines from the PDF.`);
