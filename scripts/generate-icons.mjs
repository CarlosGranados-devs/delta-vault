import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();

/**
 * Isotipo DeltaVault: una Δ geométrica con aspecto de bóveda.
 * Verde esmeralda #00C087 sobre fondo oscuro #0B0E11.
 */
function iconSvg({ maskable = false } = {}) {
  const scale = maskable ? 0.72 : 1;
  return `<svg width="512" height="512" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
      <stop stop-color="#10161C"/>
      <stop offset="1" stop-color="#080B0F"/>
    </linearGradient>
    <linearGradient id="mark" x1="20" y1="16" x2="46" y2="50" gradientUnits="userSpaceOnUse">
      <stop stop-color="#5EEAD4"/>
      <stop offset="0.55" stop-color="#00C087"/>
      <stop offset="1" stop-color="#00A876"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="46%" r="52%">
      <stop offset="0" stop-color="#00C087" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#00C087" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="64" height="64" fill="#0B0E11"/>
  ${
    maskable
      ? ""
      : `<rect x="1" y="1" width="62" height="62" rx="16" fill="url(#bg)" stroke="#00C087" stroke-opacity="0.28" stroke-width="1.2"/>
  <rect x="4.5" y="4.5" width="55" height="55" rx="13" fill="none" stroke="#FFFFFF" stroke-opacity="0.04" stroke-width="1"/>`
  }
  <g transform="translate(32 32) scale(${scale}) translate(-32 -32)">
    <circle cx="32" cy="31" r="25" fill="url(#glow)"/>
    <path d="M32 13.5 51.5 49h-39L32 13.5Z" fill="url(#mark)"/>
    <path d="M32 25.5 43 45.5H21L32 25.5Z" fill="#0B0E11"/>
  </g>
</svg>`;
}

const iconsDir = path.join(root, "public", "icons");
const appDir = path.join(root, "src", "app");
const publicDir = path.join(root, "public");
await mkdir(iconsDir, { recursive: true });

const standardSvg = iconSvg();
const maskableSvg = iconSvg({ maskable: true });
const standard = Buffer.from(standardSvg);
const maskable = Buffer.from(maskableSvg);

await sharp(standard).resize(192, 192).png().toFile(path.join(iconsDir, "icon-192.png"));
await sharp(standard).resize(512, 512).png().toFile(path.join(iconsDir, "icon-512.png"));
await sharp(maskable).resize(512, 512).png().toFile(path.join(iconsDir, "icon-maskable-512.png"));
await sharp(standard).resize(180, 180).png().toFile(path.join(appDir, "apple-icon.png"));

await writeFile(path.join(publicDir, "isotype.svg"), standardSvg, "utf8");
await writeFile(path.join(appDir, "icon.svg"), standardSvg, "utf8");

console.log("Identidad DeltaVault generada en public/icons, public/isotype.svg y src/app/icon.svg");
