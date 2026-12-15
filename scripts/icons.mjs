import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const svg = await readFile(path.join(publicDir, "favicon.svg"));

for (const size of [192, 512]) {
  const padding = Math.round(size * 0.2);
  const inner = size - padding * 2;
  const icon = await sharp(svg, { density: 384 })
    .resize(inner, inner, { fit: "contain" })
    .png()
    .toBuffer();
  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: "#0B0D12",
    },
  })
    .composite([{ input: icon, top: padding, left: padding }])
    .png()
    .toFile(path.join(publicDir, `icon-${size}.png`));
}
