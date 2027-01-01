/**
 * Saves a finished picture in the sizes a page needs. AVIF for nearly everyone, and one WebP of the wide ones for the rest.
 * node scripts/render/sizes.mjs <picture.png> public/world/<name> <width> [<width> ...]
 */
import sharp from "sharp";

const [picture, to, ...widths] = process.argv.slice(2);
if (!widths.length) {
  console.error(
    "Say what to save: node scripts/render/sizes.mjs deck.png public/world/integrations-deck-wide 1440 2880",
  );
  process.exit(1);
}
/** The same picture on a sharper screen may be pressed harder: nobody sees single dots there */
const sizes = widths.map(Number).sort((a, b) => a - b);
for (const [i, width] of sizes.entries()) {
  const small = sharp(picture).resize(width, null, { kernel: "lanczos3" }),
    { size } = await small
      .clone()
      .avif({ quality: i ? 38 : 50, effort: 7, chromaSubsampling: "4:2:0" })
      .toFile(`${to}-${width}.avif`);
  console.log(`${to}-${width}.avif  ${Math.round(size / 1024)} KB`);
}
if (sizes[0] >= 1000) {
  const { size } = await sharp(picture)
    .resize(sizes[0])
    .webp({ quality: 62, effort: 6 })
    .toFile(`${to}-${sizes[0]}.webp`);
  console.log(`${to}-${sizes[0]}.webp  ${Math.round(size / 1024)} KB`);
}
