// Numbers the screens the app saved and puts them with the other pictures:
// node scripts/app-shots.mjs FOLDER [NAMES]   with FOLDER/{en,zh-Hans}/{pad,pad-pin,pad-private,phone,phone-staff}/*.png
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import pictures from './app-pictures.mjs'

const root = resolve(import.meta.dirname, '..')
const { chromium } = createRequire(join(resolve(root, process.env.STORELF_PRODUCT || '../kshop/kshop-tenant'), 'x.js'))('@playwright/test')
const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
const page = await browser.newPage()
for (const [language, folder] of [['en', 'en'], ['zh', 'zh-Hans']]) for (const [name, { zh, ...base }] of Object.entries(pictures)) {
  if (process.argv[3] && !process.argv.slice(3).includes(name)) continue
  const picture = language === 'zh' ? { ...base, ...zh } : base
  const png = readFileSync(join(process.argv[2], folder, `${picture.file}.png`)).toString('base64')
  const data = await page.evaluate(async ({ png, crop, marks = [], first = 1, phone }) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob())
    const [left, top, width, height] = crop.map((part, index) => part * (index % 2 ? image.height : image.width))
    // The same size on the page as the other pictures, so the numbers are too.
    const scale = Math.min(1, (phone ? 780 : 2000) / width)
    const canvas = new OffscreenCanvas(Math.round(width * scale), Math.round(height * scale))
    const draw = canvas.getContext('2d')
    draw.imageSmoothingQuality = 'high'
    draw.drawImage(image, left, top, width, height, 0, 0, canvas.width, canvas.height)
    marks.forEach((mark, index) => {
      const [x, y, w, h] = [(mark[0] * image.width - left) * scale - 8, (mark[1] * image.height - top) * scale - 8, mark[2] * image.width * scale + 16, mark[3] * image.height * scale + 16]
      draw.lineWidth = 5; draw.strokeStyle = '#e8590c'
      draw.beginPath(); draw.roundRect(x, y, w, h, Math.min(32, h / 2)); draw.stroke()
      const [cx, cy] = [Math.max(28, x + 4), y + 2]
      draw.fillStyle = '#fff'; draw.beginPath(); draw.arc(cx, cy, 26, 0, 7); draw.fill()
      draw.fillStyle = '#e8590c'; draw.beginPath(); draw.arc(cx, cy, 22, 0, 7); draw.fill()
      draw.fillStyle = '#fff'; draw.font = '700 28px system-ui, sans-serif'; draw.textAlign = 'center'; draw.textBaseline = 'middle'
      draw.fillText(String(first + index), cx, cy + 1)
    })
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality: 0.86 })).arrayBuffer())
    let text = ''
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return btoa(text)
  }, { png, ...picture, crop: picture.crop || (picture.phone ? [0, 0.06, 1, 0.94] : [0, 0, 1, 1]) })
  mkdirSync(join(root, 'public/images', language), { recursive: true })
  writeFileSync(join(root, 'public/images', language, `${name}.webp`), Buffer.from(data, 'base64'))
}
await browser.close()
