// One-off generator for the My Projects app icon. (The project icons
// themselves are each app's own artwork, not generated here.)
// Purple "app tile" chassis (matches olamov-stream) + a per-app glyph, rendered
// to /public/System/Icons/<name>.png (48) and the 16/32/48/96/144 variants.
const { mkdirSync, writeFileSync } = require("fs");
const { join } = require("path");
const sharp = require("sharp");

const OUT = "public/System/Icons";
const SIZES = [16, 32, 48, 96, 144];
const BASE = 48;

const TILE_AND_GLOSS = `
  <defs>
    <clipPath id="clip"><rect x="24" y="24" width="464" height="464" rx="104"/></clipPath>
    <linearGradient id="tile" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8a2be2"/>
      <stop offset="0.55" stop-color="#5b17b0"/>
      <stop offset="1" stop-color="#360a70"/>
    </linearGradient>
    <linearGradient id="gloss" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
  </defs>`;

const wrap = (extraDefs, glyph) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
    ${TILE_AND_GLOSS}
    ${extraDefs || ""}
    <g clip-path="url(#clip)">
      <rect x="24" y="24" width="464" height="464" fill="url(#tile)"/>
      <rect x="24" y="24" width="464" height="230" fill="url(#gloss)"/>
      ${glyph}
    </g>
    <rect x="24" y="24" width="464" height="464" rx="104" fill="none" stroke="#cc00ff" stroke-opacity="0.55" stroke-width="8"/>
    <rect x="28" y="28" width="456" height="456" rx="100" fill="none" stroke="#1a0033" stroke-opacity="0.5" stroke-width="3"/>
  </svg>`;

// --- My Projects: 2x2 grid of the four project accent colors ---
const projects = wrap(
  "",
  `<rect x="150" y="150" width="96" height="96" rx="20" fill="#cc00ff"/>
   <rect x="266" y="150" width="96" height="96" rx="20" fill="#f7b500"/>
   <rect x="150" y="266" width="96" height="96" rx="20" fill="#ff2d95"/>
   <rect x="266" y="266" width="96" height="96" rx="20" fill="#c9b3f0"/>`
);

const icons = {
  "olamov-projects": projects,
};

const run = async () => {
  for (const [name, svg] of Object.entries(icons)) {
    const buffer = Buffer.from(svg);

    // eslint-disable-next-line no-await-in-loop
    await sharp(buffer)
      .resize(BASE, BASE)
      .png()
      .toFile(join(OUT, `${name}.png`));

    for (const size of SIZES) {
      const dir = join(OUT, `${size}x${size}`);

      mkdirSync(dir, { recursive: true });
      // eslint-disable-next-line no-await-in-loop
      await sharp(buffer)
        .resize(size, size)
        .png()
        .toFile(join(dir, `${name}.png`));
    }

    // Keep the source SVG for future tweaks.
    writeFileSync(join(OUT, `${name}.svg`), svg);
    process.stdout.write(`wrote ${name} (base + ${SIZES.join(",")})\n`);
  }
};

run().catch((error) => {
  process.stderr.write(`${error}\n`);
  process.exit(1);
});
