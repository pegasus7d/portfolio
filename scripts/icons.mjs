/**
 * Draws the site's icon, a gold crown on black, and writes every size of it.
 * Run `bun run icons` after changing the drawing here. With --check it only looks if every file is this drawing.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

/** Three points and a band below them, in one shape. Few and large parts, because a tab shows it 16 points wide. */
const crown = "M6 10l5 5.2L16 7l5 8.2L26 10l-1.8 11H7.8zM7.8 22.6h16.4v2.8H7.8z";
const black = "#0a0a0a",
  blue = "#3b82f6",
  /** --gold in app/globals.css, the colour of every lamp */
  gold = "#ffd79a";
const svg = (ground) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${ground}<path fill="${gold}" d="${crown}"/></svg>`;

/** For tabs and most home screens: round corners and a thin blue edge */
const framed = svg(
  `<rect width="32" height="32" rx="7" fill="${black}"/><rect x=".75" y=".75" width="30.5" height="30.5" rx="6.25" fill="none" stroke="${blue}" stroke-opacity=".45" stroke-width="1.5"/>`,
);
/** For phones that cut the corners themselves: black to the edge, no frame that could be cut */
const full = svg(`<path fill="${black}" d="M0 0h32v32H0z"/>`);

const png = (drawing, size) =>
  sharp(Buffer.from(drawing), { density: (72 * size) / 32 })
    .resize(size, size)
    .png({ compressionLevel: 9 });

/** An .ico file is a short list of sizes followed by the pictures themselves */
async function ico(sizes) {
  const pictures = await Promise.all(sizes.map((size) => png(framed, size).toBuffer()));
  const head = Buffer.alloc(6 + 16 * sizes.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(sizes.length, 4);
  let offset = head.length;
  sizes.forEach((size, i) => {
    const entry = 6 + 16 * i;
    head.writeUInt8(size, entry);
    head.writeUInt8(size, entry + 1);
    head.writeUInt16LE(1, entry + 4);
    head.writeUInt16LE(32, entry + 6);
    head.writeUInt32LE(pictures[i].length, entry + 8);
    head.writeUInt32LE(offset, entry + 12);
    offset += pictures[i].length;
  });
  return Buffer.concat([head, ...pictures]);
}

/** Every file of the icon. All of them come from the drawing above, so none can be changed alone. */
const SIZES = [16, 32, 48];
const FILES = {
  "app/icon.svg": Buffer.from(`${framed}\n`),
  "app/favicon.ico": await ico(SIZES),
  "app/apple-icon.png": await png(full, 180).removeAlpha().toBuffer(),
  "public/icons/site-192.png": await png(framed, 192).toBuffer(),
  "public/icons/site-512.png": await png(framed, 512).toBuffer(),
  "public/icons/site-maskable-512.png": await png(full, 512).removeAlpha().toBuffer(),
};

/** The pictures in a file: an .ico holds several, one behind the other */
const picturesIn = (file, data) =>
  file.endsWith(".ico")
    ? Array.from({ length: data.readUInt16LE(4) }, (_, i) =>
        data.subarray(data.readUInt32LE(18 + 16 * i), data.readUInt32LE(18 + 16 * i) + data.readUInt32LE(14 + 16 * i)),
      )
    : [data];
/** Two pictures that nobody can tell apart. Another version of sharp may pack the same picture in other bytes. */
async function looksSame(file, one, other) {
  if (one.equals(other)) return true;
  if (file.endsWith(".svg")) return false;
  try {
    const [a, b] = await Promise.all(
      [one, other].map((data) =>
        Promise.all(picturesIn(file, data).map((p) => sharp(p).ensureAlpha().raw().toBuffer())),
      ),
    );
    return (
      a.length === b.length &&
      a.every((p, i) => p.length === b[i].length && p.every((v, k) => Math.abs(v - b[i][k]) <= 3))
    );
  } catch {
    return false; /* not a picture we know, so not ours */
  }
}

if (process.argv.includes("--check")) {
  const other = [];
  for (const [file, data] of Object.entries(FILES))
    if (!existsSync(at(file)) || !(await looksSame(file, readFileSync(at(file)), data))) other.push(file);
  if (other.length) {
    console.error(
      `The site's icon is not the same everywhere: ${other.join(", ")}.\n    Why: a tab, a phone and a search result would show different icons. favicon.ico was still the triangle of Next.js long after the others had changed.\n    Fix: change the drawing in scripts/icons.mjs, run \`bun run icons\` and commit every file it writes.`,
    );
    process.exit(1);
  }
} else {
  for (const [file, data] of Object.entries(FILES)) writeFileSync(at(file), data);
  console.log("Drew the icon in every size.");
}
