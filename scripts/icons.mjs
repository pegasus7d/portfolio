/**
 * Draws the site's icon, a lighthouse with its beam, and writes every size of it.
 * Run `bun run icons` after changing a drawing here or a shared colour in app/globals.css.
 * There are two drawings: a small one on a 16 px grid with few parts, and a large one with round shapes.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const css = readFileSync(at("app/globals.css"), "utf8");
const colour = (name) => {
  const found = css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`));
  if (!found) throw new Error(`--${name} is not a plain colour in app/globals.css any more. Pick another one in scripts/icons.mjs.`);
  return found[1];
};
const night = colour("bg"), beam = colour("gold"), lamp = colour("gold-bright"), wall = colour("text-primary"), cap = colour("bad");
if (!readFileSync(at("lib/site.ts"), "utf8").includes(`"${night}"`)) throw new Error(`nightBlue in lib/site.ts is not --bg (${night}). Change it there too, or the browser bar and the icon will not match.`);

const svg = (size, corner, art) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"><clipPath id="a"><rect width="${size}" height="${size}" rx="${corner}"/></clipPath><g clip-path="url(#a)"><path fill="${night}" d="M0 0h${size}v${size}H0z"/>${art}</g></svg>`;

/** For tabs. Straight edges sit on whole pixels at 16, 32 and 48, and one dark stripe is all that fits. */
const small = svg(16, 3, `<path fill="${beam}" d="M8 3l8-3v9L8 6z"/><path fill="${cap}" d="M3 3a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2z"/><path fill="${lamp}" d="M4 3h4v3H4z"/><path fill="${wall}" d="M3 6h6v1H8v3H4V7H3zM3 12h6v4H3z"/>`);

/** For home screens. The tower keeps away from the edges, and only the light runs off the side. */
const large = (corner, scale) => svg(512, corner, `<g transform="translate(256 256) scale(${scale}) translate(-256 -256)"><path fill="${beam}" d="M250 176L700-20V416L250 226z"/><path fill="${cap}" d="M180 44h20v24a88 88 0 0 1 78 88H102a88 88 0 0 1 78-88z"/><path fill="${lamp}" d="M128 164h124v74H128z"/><path fill="${wall}" d="M94 246h192v28H94zM128 282h124l5 46H123zM118 366h144l5 46H113zM108 452h164l3 24H105z"/></g>`);

const png = (drawing, size, box) => sharp(Buffer.from(drawing), { density: (72 * size) / box }).resize(size, size).png({ compressionLevel: 9 });

/** An .ico file is a short list of sizes followed by the pictures themselves */
async function ico(sizes) {
  const pictures = await Promise.all(sizes.map((size) => png(small, size, 16).toBuffer()));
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

writeFileSync(at("app/icon.svg"), `${small}\n`);
writeFileSync(at("app/favicon.ico"), await ico([16, 32, 48]));
await png(large(0, 0.92), 180, 512).removeAlpha().toFile(at("app/apple-icon.png"));
await png(large(96, 1), 192, 512).toFile(at("public/icons/site-192.png"));
await png(large(96, 1), 512, 512).toFile(at("public/icons/site-512.png"));
// Android may cut this one to a circle, so the tower stays inside the middle 80%
await png(large(0, 0.76), 512, 512).removeAlpha().toFile(at("public/icons/site-maskable-512.png"));
console.log("Drew the icon in every size.");
