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
  const { data, problems } = await page.evaluate(async ({ png, crop, marks = [], first = 1, phone }) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob())
    const [left, top, width, height] = crop.map((part, index) => part * (index % 2 ? image.height : image.width))
    // The same size on the page as the other pictures, so the numbers are too.
    const scale = Math.min(1, (phone ? 780 : 2000) / width)
    const canvas = new OffscreenCanvas(Math.round(width * scale), Math.round(height * scale))
    const draw = canvas.getContext('2d')
    draw.imageSmoothingQuality = 'high'
    draw.drawImage(image, left, top, width, height, 0, 0, canvas.width, canvas.height)
    // Letters under a number: rows or columns of the picture where dark and light change more than once.
    const { data } = draw.getImageData(0, 0, canvas.width, canvas.height), radius = 26
    const light = (x, y) => { const at = (y * canvas.width + x) * 4; return data[at] * 0.3 + data[at + 1] * 0.59 + data[at + 2] * 0.11 }
    const covers = ([cx, cy]) => {
      let lines = 0
      for (const across of [true, false]) for (let line = -radius + 2; line < radius - 1; line++) {
        const half = Math.floor(Math.sqrt(radius * radius - line * line)), at = step => Math.round(across ? light(Math.round(cx) + step, Math.round(cy) + line) : light(Math.round(cx) + line, Math.round(cy) + step))
        let changes = 0, before = at(-half)
        for (let step = -half + 1; step < half; step++) if (Math.abs(at(step) - before) > 55) { changes++; before = at(step) }
        if (changes > 1) lines++
      }
      return lines > 2
    }
    const taken = [], problems = []
    // All rings first: none runs over a number.
    const rings = marks.map(mark => {
      const [x, y, w, h] = [(mark[0] * image.width - left) * scale - 8, (mark[1] * image.height - top) * scale - 8, mark[2] * image.width * scale + 16, mark[3] * image.height * scale + 16]
      draw.lineWidth = 5; draw.strokeStyle = '#e8590c'
      draw.beginPath(); draw.roundRect(x, y, w, h, Math.min(32, h / 2)); draw.stroke()
      return [x, y, w, h]
    })
    rings.forEach(([x, y, w, h], index) => {
      // The corner, or else the next place on the ring where the number covers no letters and no other number.
      const [x2, y2] = [x + w, y + h], inside = ([px, py]) => [Math.min(Math.max(px, 28), canvas.width - 28), Math.min(Math.max(py, 28), canvas.height - 28)]
      const places = [[x + 4, y + 2], [x - 24, y + h / 2], [x2 - 4, y + 2], [x2 + 24, y + h / 2], [x + 4, y2 - 2], [x2 - 4, y2 - 2], [x + w / 2, y - 18], [x + w / 2, y2 + 18]].map(inside)
      const free = places.find(place => taken.every(([ox, oy]) => Math.hypot(ox - place[0], oy - place[1]) >= radius * 2) && !covers(place))
      if (!free) problems.push(first + index)
      const [cx, cy] = free || places[0]
      taken.push([cx, cy])
      draw.fillStyle = '#fff'; draw.beginPath(); draw.arc(cx, cy, 26, 0, 7); draw.fill()
      draw.fillStyle = '#e8590c'; draw.beginPath(); draw.arc(cx, cy, 22, 0, 7); draw.fill()
      draw.fillStyle = '#fff'; draw.font = '700 28px system-ui, sans-serif'; draw.textAlign = 'center'; draw.textBaseline = 'middle'
      draw.fillText(String(first + index), cx, cy + 1)
    })
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality: 0.86 })).arrayBuffer())
    let text = ''
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return { data: btoa(text), problems }
  }, { png, ...picture, crop: picture.crop || (picture.phone ? [0, 0.06, 1, 0.94] : [0, 0, 1, 1]) })
  if (problems.length) { process.exitCode = 1; console.log(`! ${language} ${name}: no free place for number ${problems.join(', ')}`) }
  mkdirSync(join(root, 'public/images', language), { recursive: true })
  writeFileSync(join(root, 'public/images', language, `${name}.webp`), Buffer.from(data, 'base64'))
}
await browser.close()
