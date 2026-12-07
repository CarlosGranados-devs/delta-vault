import sharp from "sharp";
import { mkdir, copyFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();

function iconSvg({ maskable = false } = {}) {
  const scale = maskable ? 0.74 : 1;
  return `<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0B0E11"/>
      <stop offset="0.55" stop-color="#0C1217"/>
      <stop offset="1" stop-color="#0A1A17"/>
    </linearGradient>
    <linearGradient id="line" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#00C087"/>
      <stop offset="1" stop-color="#5EEAD4"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="55%">
      <stop offset="0" stop-color="#00C087" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#00C087" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <circle cx="256" cy="226" r="220" fill="url(#glow)"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <rect x="86" y="86" width="340" height="340" rx="92" fill="#0E151B" stroke="#203039" stroke-width="2"/>
    <rect x="86" y="86" width="340" height="340" rx="92" fill="none" stroke="#00C087" stroke-opacity="0.18" stroke-width="1"/>
    <rect x="126" y="342" width="24" height="44" rx="9" fill="#00C087" opacity="0.18"/>
    <rect x="164" y="314" width="24" height="72" rx="9" fill="#00C087" opacity="0.26"/>
    <rect x="202" y="332" width="24" height="54" rx="9" fill="#00C087" opacity="0.18"/>
    <rect x="240" y="286" width="24" height="100" rx="9" fill="#00C087" opacity="0.22"/>
    <rect x="278" y="252" width="24" height="134" rx="9" fill="#00C087" opacity="0.3"/>
    <polyline points="130,318 190,262 238,290 302,202 370,156" fill="none" stroke="url(#line)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="370" cy="156" r="26" fill="#00C087"/>
    <circle cx="370" cy="156" r="11" fill="#0B0E11"/>
  </g>
</svg>`;
}

const iconsDir = path.join(root, "public", "icons");
const appDir = path.join(root, "src", "app");
await mkdir(iconsDir, { recursive: true });

const standard = Buffer.from(iconSvg());
const maskable = Buffer.from(iconSvg({ maskable: true }));

await sharp(standard).resize(192, 192).png().toFile(path.join(iconsDir, "icon-192.png"));
await sharp(standard).resize(512, 512).png().toFile(path.join(iconsDir, "icon-512.png"));
await sharp(maskable).resize(512, 512).png().toFile(path.join(iconsDir, "icon-maskable-512.png"));
await sharp(standard).resize(512, 512).png().toFile(path.join(appDir, "icon.png"));
await sharp(standard).resize(180, 180).png().toFile(path.join(appDir, "apple-icon.png"));

console.log("Iconos generados en public/icons y src/app");
