
import { Resvg } from '@resvg/resvg-js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'build')

mkdirSync(outDir, { recursive: true })

const LOGO_W = 595.28
const LOGO_H = 632.47

const logo = readFileSync(
  join(root, 'src/renderer/public/logo.svg'),
  'utf8'
)

const background = readFileSync(
  join(root, 'src/renderer/public/background.svg'),
  'utf8'
)

const inner = logo
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')

const backgroundInner = background
  .replace(/^[\s\S]*?<svg[^>]*>/, '')
  .replace(/<\/svg>\s*$/, '')

function iconSvg(size) {
  const scale = (size * 0.84) / LOGO_H
  const w = LOGO_W * scale
  const h = LOGO_H * scale
  const x = (size - w) / 2
  const y = (size - h) / 2
  const radius = size * 0.50

  return `
    <svg xmlns="http://www.w3.org/2000/svg"
      width="${size}"
      height="${size}"
      viewBox="0 0 ${size} ${size}">

      <defs>
        <clipPath id="rounded">
          <rect
            width="${size}"
            height="${size}"
            rx="${radius}"
          />
        </clipPath>
      </defs>

      <g clip-path="url(#rounded)">

        <!-- Background -->
        <rect
          width="${size}"
          height="${size}"
          fill="#0c0c0d"
        />

        ${backgroundInner}

        <!-- Logo -->
        <g transform="translate(${x} ${y}) scale(${scale})">
          ${inner}
        </g>

      </g>
    </svg>
  `
}

function renderPng(size) {
  return new Resvg(iconSvg(size), {
    fitTo: { mode: 'width', value: size }
  })
    .render()
    .asPng()
}

// PNG-in-ICO container (Windows Vista+)
function pngToIco(png) {
  const header = Buffer.alloc(6)

  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(1, 4)

  const entry = Buffer.alloc(16)

  entry.writeUInt8(0, 0)
  entry.writeUInt8(0, 1)
  entry.writeUInt8(0, 2)
  entry.writeUInt8(0, 3)

  entry.writeUInt16LE(1, 4)
  entry.writeUInt16LE(32, 6)
  entry.writeUInt32LE(png.length, 8)
  entry.writeUInt32LE(22, 12)

  return Buffer.concat([header, entry, png])
}

writeFileSync(join(outDir, 'icon.png'), renderPng(512))
writeFileSync(join(outDir, 'icon.ico'), pngToIco(renderPng(256)))

console.log('Wrote build/icon.png (512px) and build/icon.ico (256px)')