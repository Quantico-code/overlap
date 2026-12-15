import { readFile } from 'node:fs/promises'
import sharp from 'sharp'

const svg = await readFile(new URL('../public/favicon.svg', import.meta.url))
for (const size of [192, 512]) {
  const pad = Math.round(size * 0.2)
  await sharp(svg, { density: 600 })
    .resize(size - pad * 2, size - pad * 2)
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#0B0D12' })
    .flatten({ background: '#0B0D12' })
    .png().toFile(`public/icon-${size}.png`)
}
