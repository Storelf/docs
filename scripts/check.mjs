// Checks the guides before they are published: both languages, pictures, numbers and words.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { sections } from '../.vitepress/pages.mjs'
import { directions, where } from '../.vitepress/where.mjs'
import appPictures from './app-pictures.mjs'
import pictures from './pictures.mjs'

const root = resolve(import.meta.dirname, '..')
const problems = []
const ways = new Set()
const anchors = { counter: 'mac-ipad', phone: 'phone', staff: 'staff-phone' }
const files = readdirSync(root, { recursive: true }).filter(file => file.endsWith('.md') && !/^(node_modules|\.vitepress|public)/.test(file) && file !== 'README.md')
const listed = new Set(['index.md', ...sections.flatMap(({ pages }) => pages.map(([path]) => `${path}${path.endsWith('/') ? 'index' : ''}.md`))])

// Stands in for the browser, only to count the marks of a picture.
const anything = new Proxy(function () {}, { get: (_, key) => (key === Symbol.toPrimitive ? () => '' : anything), apply: () => anything })
const tools = { page: anything, panel: anything, main: anything, button: anything, text: anything, t: english => english }
const marks = name => (pictures[name] ? pictures[name].marks?.(tools).length : appPictures[name]?.marks?.length) || 0

for (const page of listed) for (const file of [page, `zh/${page}`]) if (!files.includes(file)) problems.push(`${file}: missing`)
for (const file of files) {
  const chinese = file.startsWith('zh/')
  const add = message => problems.push(`${file}: ${message}`)
  const source = readFileSync(join(root, file), 'utf8')
  if (!listed.has(chinese ? file.slice(3) : file)) add('not in .vitepress/pages.mjs')
  if (!/^description: \S/m.test(source)) add('no description')
  // The privacy policy has to name who handles the data.
  if (/users\.au/i.test(source) && !file.endsWith('app/privacy.md')) add('names something that is not for customers')
  if (/platform fee[^.\n]*\d+(\.\d+)?%|平台费[^。\n]*\d+(\.\d+)?%/i.test(source)) add('gives a platform fee, which is not decided')
  if (/\b(Starter|Basic|Advanced|Enterprise)\b|plans? or above|(higher|every|free|paid) plans?\b|免费套餐|所有套餐|以上套餐|套餐越高/.test(source)) add('says what a plan includes, which changes; describe the feature only')
  if (/\bappointments?\b/i.test(source)) add('says "appointment"; the product says "booking"')
  if (!chinese && /[一-鿿]/.test(source)) add('Chinese words on an English page')
  for (const [, link] of source.matchAll(/\]\((\/[^)#]*)/g)) {
    if (link.startsWith('/images/')) {
      if (!link.startsWith(chinese ? '/images/zh/' : '/images/en/')) add(`picture in the other language: ${link}`)
      if (!existsSync(join(root, 'public', link))) add(`no such picture: ${link}`)
    } else if (chinese !== link.startsWith('/zh/')) add(`link to the other language: ${link}`)
  }
  // A page about a feature says on which devices it works, and explains each of them.
  const page = chinese ? file.slice(3) : file
  if (/^(bookings|checkout|gift-cards|customers|team|reports|settings)\//.test(page)) {
    const [tag, on = ''] = source.match(/^<Devices(?: on="([a-z ]+)")? \/>$/m) || []
    if (!tag) add('does not say on which devices it works')
    for (const [name, anchor] of Object.entries(anchors)) if (on.split(' ').includes(name) !== source.includes(`{#${anchor}}`)) add(`${anchor}: the list of devices and the sections differ`)
    if (chinese && !readFileSync(join(root, page), 'utf8').includes(tag)) add('other devices than the English page')
  }
  // Before each picture stands which part of Storelf it shows and what to press to get there.
  const found = /^<Where to="([\w-]+)"( again)? \/>$/gm
  const shows = [...source.matchAll(found)]
  if (page !== 'start/find.md') source.split('\n\n').forEach((part, index, parts) => {
    const inside = parts.slice(0, index).findLast(before => /^<\/?div/.test(before))?.startsWith('<div class="phones">')
    // The website starter is not a part of Storelf: no menu leads to it.
    if (/\/website-starter[\w-]*\.webp\)$/.test(part)) return
    if ((part.startsWith('<div class="phones">') || (part.startsWith('![') && !inside)) && !parts[index - 1].startsWith('<Where ')) add(`does not say how to get to: ${part.slice(0, 80)}`)
  })
  const seen = new Set()
  for (const [, name, again] of shows) {
    if (!where[name]) { add(`no way to ${name} in .vitepress/where.mjs`); continue }
    const { picture } = directions(name, chinese)
    if (!picture) continue
    if (!existsSync(join(root, 'public', picture))) add(`no such picture: ${picture}`)
    if (!again === seen.has(picture)) add(`${name}: ${again ? 'its way is not shown on this page yet' : 'its way is already shown on this page, add "again"'}`)
    seen.add(picture)
    ways.add(where[name].route)
  }
  if (chinese && shows.join() !== [...readFileSync(join(root, page), 'utf8').matchAll(found)].join()) add('other ways than the English page')
  // Every number in a picture is explained in the list right under it. Phone screens side by side share one list.
  const blocks = source.split(/(<div class="phones">[\s\S]*?<\/div>)/).flatMap(part => (part.startsWith('<div') ? [part] : part.split(/(!\[[^\]]*\]\([^)]*\))/)))
  blocks.forEach((block, index) => {
    const shown = [...block.matchAll(/!\[([^\]]*)\]\(\/images\/\w+\/([\w-]+)\.webp\)/g)]
    if (!shown.length) return
    for (const [, alt, name] of shown) if (!alt) add(`${name} has no description for people who cannot see it`)
    const numbers = shown.reduce((sum, [, , name]) => sum + marks(name), 0)
    const explained = (blocks[index + 1] || '').match(/^(?:\{\.\w+\})?\s*((?:\d+\. .+\n)+)/)?.[1].trim().split('\n').length || 0
    if (numbers && numbers !== explained) add(`${shown.map(([, , name]) => name).join(', ')}: ${numbers} numbers, ${explained} explained`)
  })
}
const used = new Set(files.flatMap(file => [...readFileSync(join(root, file), 'utf8').matchAll(/\/images\/\w+\/([\w-]+)\.webp/g)].map(match => match[1])))
for (const route of ways) used.add(`to-${route}`)
for (const name of [...Object.keys(pictures), ...Object.keys(appPictures)]) if (!used.has(name)) problems.push(`picture ${name} is not used`)
if (existsSync(join(root, '.vitepress/dist'))) for (const file of files) {
  const built = path => join(root, '.vitepress/dist', path)
  if (!existsSync(built(file.replace(/\.md$/, '.html')))) { problems.push(`${file}: not built`); continue }
  if (/\*\*/.test(readFileSync(built(file.replace(/\.md$/, '.html')), 'utf8').replace(/<script[\s\S]*?<\/script>|<code[\s\S]*?<\/code>/g, ''))) problems.push(`${file}: bold text shows its stars`)
  const text = readFileSync(built(file.replace(/\.md$/, '.html')), 'utf8').replace(/<script\b[\s\S]*?<\/script>/g, '')
  for (const [, code] of readFileSync(join(root, file), 'utf8').matchAll(/`([^`\n]*\{\{[^`\n]*)`/g)) if (!text.includes(`>${code}</code>`)) problems.push(`${file}: the page does not show ${code}`)
  // VitePress checks pages, not the headings after a #.
  for (const [, path, heading] of readFileSync(join(root, file), 'utf8').matchAll(/\]\((\/[^)#]*)#([^)]+)\)/g)) {
    const target = built(`${path.endsWith('/') ? `${path}index` : path}.html`)
    if (!existsSync(target) || !readFileSync(target, 'utf8').includes(`id="${heading}"`)) problems.push(`${file}: no heading ${path}#${heading}`)
  }
}

console.log(problems.length ? problems.join('\n') : `${files.length} pages and ${used.size} pictures in two languages are fine.`)
process.exitCode = problems.length ? 1 : 0
