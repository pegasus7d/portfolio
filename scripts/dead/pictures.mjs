/** Pictures, films and other files in public/ whose name is written nowhere. */
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { code, content, styles, words } from "./read.mjs";

const text = [...code, ...content, ...styles].map((f) => f.text).join("\n") + readFileSync("package.json", "utf8");
/** Browsers and search engines ask for these by themselves */
const ASKED_FOR = /^public\/(robots\.txt|\.well-known\/.*|google[\w]+\.html)$/;

export const unusedPictures = () =>
  readdirSync("public", { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && f.name !== ".DS_Store")
    .flatMap((f) => {
      const file = path.join(f.parentPath, f.name),
        { name } = path.parse(f.name);
      // The code may write the whole name, or only the first part: <img src={`/icons/${logo}.svg`} />
      if (ASKED_FOR.test(file) || text.includes(f.name) || words.has(name)) return [];
      return [{ file, line: 1, name: f.name, what: `${Math.max(1, Math.round(statSync(file).size / 1024))} KB` }];
    });
