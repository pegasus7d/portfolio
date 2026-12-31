/**
 * Draws the site's icon, a blue d on black, and writes every size of it.
 * Run `bun run icons` after changing the drawing here.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

/** The letter d of the Geist font, as a shape, so the icon looks the same on every computer */
const letter = "M268 -12Q199 -12 148 22Q98 56 71 118Q44 180 44 265Q44 350 71 412Q98 474 148 508Q199 542 268 542Q321 542 365 520Q409 497 431 456V710H515V0H439L436 80Q414 37 369 12Q324 -12 268 -12ZM285 68Q356 68 394 121Q431 174 431 265Q431 357 394 410Q356 462 285 462Q215 462 174 410Q132 357 132 265Q132 174 174 121Q215 68 285 68Z";
const black = "#0a0a0a", blue = "#3b82f6";
const svg = (ground, scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${ground}<path fill="${blue}" transform="translate(16 16) scale(${scale}) translate(-5.18 6.75) scale(.019 -.019)" d="${letter}"/></svg>`;

/** For tabs and most home screens: round corners and a thin blue edge */
const framed = svg(`<rect width="32" height="32" rx="7" fill="${black}"/><rect x=".75" y=".75" width="30.5" height="30.5" rx="6.25" fill="none" stroke="${blue}" stroke-opacity=".45" stroke-width="1.5"/>`);
/** For phones that cut the corners themselves: black to the edge, no frame that could be cut */
const full = svg(`<path fill="${black}" d="M0 0h32v32H0z"/>`, 1.1);

const png = (drawing, size) => sharp(Buffer.from(drawing), { density: (72 * size) / 32 }).resize(size, size).png({ compressionLevel: 9 });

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

writeFileSync(at("app/icon.svg"), `${framed}\n`);
writeFileSync(at("app/favicon.ico"), await ico([16, 32, 48]));
await png(full, 180).removeAlpha().toFile(at("app/apple-icon.png"));
await png(framed, 192).toFile(at("public/icons/site-192.png"));
await png(framed, 512).toFile(at("public/icons/site-512.png"));
await png(full, 512).removeAlpha().toFile(at("public/icons/site-maskable-512.png"));
console.log("Drew the icon in every size.");
