// Generates the PWA icons in public/icons from one SVG drawing.
// Run with: npm run icons
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const GREEN = "#3E6B48";
const SAND = "#F2E8D8";
const DUNE = "#E6D3B0";
const TERRA = "#BF6440";

// Date-palm from the prototype's #palm symbol (viewBox 0 0 60 100).
const palm = (fill) => `
  <path d="M31 100 C32 78 28 58 31 38" fill="none" stroke="${fill}" stroke-width="4" stroke-linecap="round"/>
  <g fill="${fill}">
    <path d="M31 38 C22 28 10 28 1 40 C12 33 21 34 31 40Z"/>
    <path d="M31 38 C26 22 15 16 5 20 C16 21 24 28 30 40Z"/>
    <path d="M31 38 C30 22 36 10 46 8 C38 15 34 25 32 40Z"/>
    <path d="M31 38 C40 26 52 26 59 36 C49 31 41 33 32 40Z"/>
    <path d="M31 38 C39 34 50 40 54 52 C46 43 39 40 31 40Z"/>
    <path d="M31 38 C23 36 13 42 9 54 C17 45 24 41 31 40Z"/>
    <circle cx="27" cy="44" r="2.6"/><circle cx="32" cy="45" r="2.6"/><circle cx="29.5" cy="48.5" r="2.4"/>
  </g>`;

/**
 * @param {number} size  output size in px
 * @param {number} art   share of the canvas the palm scene may use (maskable icons need ≤ 0.8 safe zone)
 * @param {boolean} rounded  rounded corners (regular icons) or full bleed (maskable / Apple)
 */
function svg(size, art, rounded) {
  const r = rounded ? size * 0.22 : 0;
  const box = size * art; // the scene's square
  const off = (size - box) / 2;
  // Scene in a 100×100 space: sun, dune, palm.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${r}" fill="${GREEN}"/>
  <g transform="translate(${off} ${off}) scale(${box / 100})">
    <circle cx="72" cy="28" r="11" fill="${TERRA}" opacity=".9"/>
    <path d="M4 86 Q50 70 96 84 L96 92 Q50 84 4 94Z" fill="${DUNE}"/>
    <g transform="translate(22 4) scale(0.92 0.88)">${palm(SAND)}</g>
  </g>
</svg>`;
}

const out = new URL("../public/icons/", import.meta.url);
await mkdir(out, { recursive: true });

const jobs = [
  ["icon-192.png", 192, 0.78, true],
  ["icon-512.png", 512, 0.78, true],
  ["icon-maskable-512.png", 512, 0.6, false],
  ["apple-touch-icon.png", 180, 0.7, false],
];

for (const [name, size, art, rounded] of jobs) {
  const png = await sharp(Buffer.from(svg(size, art, rounded))).png().toBuffer();
  await writeFile(new URL(name, out), png);
  console.log("wrote public/icons/" + name);
}
await writeFile(new URL("icon.svg", out), svg(512, 0.78, true));
console.log("wrote public/icons/icon.svg");
