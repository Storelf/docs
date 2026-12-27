// Takes the pictures of the guides, in English and Chinese, from the demo store of the
// Storelf product: npm run shots -- [name or part of a name …]
// Every picture is described in pictures.mjs. A label that no longer exists stops with an error,
// so the words in the guides stay the words on the screen.
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import pictures from './pictures.mjs'

const root = resolve(import.meta.dirname, '..')
const product = resolve(root, process.env.STORELF_PRODUCT || '../kshop/kshop-tenant')
const demo = (await import(pathToFileURL(join(product, 'tests/browser/shots.config.mjs')))).default
const { chromium } = createRequire(join(product, 'x.js'))('@playwright/test')
const wanted = process.argv.slice(2)
const chosen = Object.entries(pictures).filter(([name]) => !wanted.length || wanted.some(part => (part in pictures ? name === part : name.includes(part))))
// Not shown: the menu's fold button, and the name of the demo store's plan beside the logo. Plans change.
const own = 'button.w-3.h-24, img + span[class*="text-[0.5rem]"]'
const locales = { en: 'en-AU', zh: 'zh-CN' }
const views = {
  desktop: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 },
  // Small, so that the words of the menus can be read on a phone.
  way: { viewport: { width: 860, height: 620 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}

// In every picture it is 10:05 on a Wednesday in the middle of a month: the first visits are going on, the others
// still to come, and the calendar has days left. Returns how many seconds from now that is; back in time would end the sign-in.
const clock = new Intl.DateTimeFormat('en-AU', { timeZone: demo.timezone, weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
let ten
function untilTen() {
  for (let minute = Math.ceil(Date.now() / 60000) * 60000; !ten; minute += 60000) {
    const { weekday, day, hour, minute: past } = Object.fromEntries(clock.formatToParts(minute).map(({ type, value }) => [type, value]))
    if (weekday === 'Wed' && day >= 8 && day <= 14 && `${hour}:${past}` === '10:05') ten = minute
  }
  return Math.round((ten - Date.now()) / 1000)
}

const answers = async () => { try { return (await fetch(demo.start.ready)).status < 500 } catch { return false } }
let server
if (!(await answers())) {
  const [command, ...args] = demo.start.command
  // The age of a sign-in is taken from its file, by the real clock: let it last longer than the days ahead.
  const time = { SESSION_LIFETIME: '60000', PHP_INI_SCAN_DIR: `:${join(root, 'scripts/clock')}`, SHOTS_CLOCK: join(root, 'scripts/clock'), SHOTS_LATER: String(untilTen() - 120) }
  server = spawn(command, args, { cwd: product, env: { ...process.env, ...demo.start.env, ...time }, stdio: 'ignore', detached: true })
  for (let i = 0; i < 120 && !(await answers()); i++) await new Promise(done => setTimeout(done, 1000))
}

// Finds a free place on the ring for each number: the side that pictures.mjs asks for, or else the next one
// where the number covers no words, icon, checkbox or other number. Returns the middles, and the numbers that fit nowhere.
function place({ boxes, clip, first }) {
  const radius = 13, away = 16
  const things = []
  const add = ({ left, right, top, bottom }, element, name) => { if (right > left && bottom > top) things.push({ left, right, top, bottom, element, name }) }
  const visible = element => element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const { data, parentElement } = walk.currentNode
    if (!data.trim() || !visible(parentElement)) continue
    const range = document.createRange()
    range.selectNodeContents(walk.currentNode)
    // The letters themselves, without the empty space above and below them.
    for (const { left, right, top, bottom, height } of range.getClientRects()) add({ left, right, top: top + height * 0.2, bottom: bottom - height * 0.2 }, parentElement, data.trim())
  }
  for (const small of document.querySelectorAll('svg, img, input[type=checkbox], input[type=radio], [role=switch]')) {
    const box = small.getBoundingClientRect()
    if (box.width <= 64 && box.height <= 64 && visible(small)) add(box, small, small.matches('svg, img') ? 'an icon' : 'a checkbox or switch')
  }
  // What stands in a field is not in the page's text: measured here. Dates and times fill the field.
  const pen = document.createElement('canvas').getContext('2d')
  for (const field of document.querySelectorAll('input:not([type=checkbox], [type=radio], [type=hidden], [type=file], [type=range], [type=color]), select, textarea')) {
    const words = field.matches('select') ? field.selectedOptions[0]?.text : field.value || field.placeholder
    const timed = field.matches('[type=date], [type=time], [type=month], [type=datetime-local]')
    if (!(words || timed) || !visible(field)) continue
    const box = field.getBoundingClientRect(), style = getComputedStyle(field), line = parseFloat(style.fontSize)
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    const left = box.left + parseFloat(style.paddingLeft), right = box.right - parseFloat(style.paddingRight)
    const wide = timed ? right - left : Math.min(right - left, pen.measureText(words).width)
    const start = /right|end/.test(style.textAlign) ? right - wide : style.textAlign === 'center' ? (left + right - wide) / 2 : left
    const top = field.matches('textarea') ? box.top + parseFloat(style.paddingTop) : box.top + (box.height - line) / 2
    add({ left: start, right: start + wide, top, bottom: top + line }, field, words || 'a date or time')
  }
  const under = ([x, y]) => things.find(({ left, right, top, bottom, element }) => {
    const px = Math.min(Math.max(x, left), right), py = Math.min(Math.max(y, top), bottom)
    if (Math.hypot(px - x, py - y) >= radius) return false
    // Words behind an open box, or cut off, are not in the picture.
    const seen = document.elementFromPoint(Math.min(Math.max(px, left + 1), right - 1), Math.min(Math.max(py, top + 1), bottom - 1))
    return seen && (seen.contains(element) || element.contains(seen))
  })
  const taken = [], problems = []
  for (const [index, { x, y, width, height, side }] of boxes.entries()) {
    const right = x + width, bottom = y + height, across = x + width / 2, down = y + height / 2
    const places = {
      left: [x - away, down], right: [right + away, down], corner: [x - 6, y - 6], 'top right': [right + 6, y - 6],
      'bottom right': [right + 6, bottom + 6], 'bottom left': [x - 6, bottom + 6], top: [across, y - away], bottom: [across, bottom + away],
    }
    const free = ([px, py]) => px - radius >= clip.x && py - radius >= clip.y && px + radius <= clip.x + clip.width && py + radius <= clip.y + clip.height
      && taken.every(([ox, oy]) => Math.hypot(ox - px, oy - py) >= radius * 2) && !under([px, py])
    const at = [places[side], ...Object.values(places)].find(free)
    if (!at) problems.push(`number ${first + index} has no free place: at ${side} it covers “${under(places[side])?.name.slice(0, 40) ?? 'the edge or another number'}”`)
    taken.push(at || places[side])
  }
  return { places: taken, problems }
}

// Rings and numbers are drawn over the page: they move with the words in either language.
function annotate({ boxes, places, first }) {
  const layer = document.createElement('div')
  layer.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none'
  for (const [index, { x, y, width, height }] of boxes.entries()) {
    const at = places[index]
    const ring = document.createElement('div')
    ring.style.cssText = `position:absolute;left:${x - 5}px;top:${y - 5}px;width:${width + 10}px;height:${height + 10}px;box-sizing:border-box;border:2.5px solid #e8590c;border-radius:${Math.min(16, height / 2 + 5)}px`
    const badge = document.createElement('div')
    badge.textContent = first + index
    badge.style.cssText = `position:absolute;left:${at[0] - 13}px;top:${at[1] - 13}px;width:26px;height:26px;box-sizing:border-box;border:2px solid #fff;border-radius:50%;background:#e8590c;color:#fff;font:700 14px/22px system-ui,sans-serif;text-align:center;box-shadow:0 1px 4px #0005`
    layer.append(ring, badge)
  }
  document.documentElement.append(layer)
}

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
const encoder = await browser.newPage()
// Chrome writes WebP itself: a quarter of the size of a PNG, and no extra package.
const webp = async png => Buffer.from(await encoder.evaluate(async data => {
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
  const canvas = new OffscreenCanvas(image.width, image.height)
  canvas.getContext('2d').drawImage(image, 0, 0)
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality: 0.86 })).arrayBuffer())
  let text = ''
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(text)
}, png.toString('base64')), 'base64')

// Puts the drawn designs on the store's gift cards, through the form a store owner uses.
async function uploadCards(page, { t, go, openAdmin }, show) {
  const small = page.viewportSize()
  await page.setViewportSize({ width: 1180, height: 900 })
  await openAdmin()
  await go('/admin/gift-cards/products')
  for (const [name, file] of [['Harbour Gift Card', 'gift-harbour'], ['Spa Day Gift Card', 'gift-spa'], ['Festive Gift Card', 'gift-festive']]) {
    await page.locator('main').getByRole('row').filter({ hasText: name }).getByRole('button', { name: t('More', '更多') }).click()
    await page.getByRole('menuitem', { name: t('Edit', '编辑'), exact: true }).click()
    const inputs = page.locator('input[type=file]')
    await inputs.first().waitFor({ state: 'attached' })
    await page.waitForTimeout(400)
    const picture = join(root, 'scripts/art', `${file}.jpg`)
    await inputs.nth(0).setInputFiles(picture)
    await inputs.nth(1).setInputFiles(picture)
    const [answer] = await Promise.all([
      page.waitForResponse(response => /gift-cards\/products\/\d+$/.test(response.url()) && response.request().method() !== 'GET'),
      page.locator('form').last().locator('button[type=submit]').or(page.getByRole('button', { name: t(/^Save|^Update/, /^保存|^更新/) })).last().click(),
    ])
    const paths = [...new Set((await answer.text()).replaceAll('\\/', '/').match(/gift-cards\/(?:thumbs\/)?[\w-]+\.jpg/g) || [])]
    if (!paths.length) throw new Error(`the design of ${name} was not saved: ${answer.status()}`)
    for (const path of paths) await show(url => url.pathname.endsWith(path), `scripts/art/${file}.jpg`)
    await page.waitForTimeout(500)
  }
  await page.setViewportSize(small)
}

// Requests still on their way when the page closes must not stop the other pictures.
async function close(context) {
  await context.unrouteAll({ behavior: 'ignoreErrors' })
  await context.close()
}

async function take(name, picture, language, again = true) {
  const context = await browser.newContext({ ...views[picture.view || 'desktop'], locale: locales[language], timezoneId: demo.timezone, ...picture.context })
  const later = untilTen()
  await context.addInitScript(ahead => {
    const Real = Date
    window.Date = class extends Real {
      constructor(...time) { super(...(time.length ? time : [Real.now() + ahead])) }
      static now() { return Real.now() + ahead }
    }
  }, later * 1000)
  const store = { 'X-Playwright-Test': randomUUID(), 'X-Shots-Later': String(later) }
  await context.route(url => url.hostname.endsWith('localhost'), route => route.continue({ headers: { ...route.request().headers(), ...store } }))
  await context.route(url => !url.hostname.endsWith('localhost') && url.protocol.startsWith('http'), route => route.request().resourceType() === 'image'
    ? route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }) : route.fulfill({ status: 204, body: '' }))
  // The store's own logo, icon and pictures, and the Storelf logo. The demo store has no web
  // address for uploads, so they are answered here.
  const show = (pattern, file) => context.route(pattern, route => route.fulfill({ contentType: file.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg', body: readFileSync(join(root, file)) }))
  await show(/tenant-defaults\/favicon\.png/, 'scripts/art/mark.svg')
  await show(/\/logo(-dark)?\.png/, 'public/logo.svg')
  await show(/\/harbour\/logo\.svg/, 'scripts/art/logo.svg')
  await show(/\/harbour\/logo-dark\.svg/, 'scripts/art/logo-dark.svg')
  await show(/\/harbour\/hero\.jpg/, 'scripts/art/hero.jpg')
  // The central site tells the admin its plan, and does not run here. Two stores need Advanced.
  await context.route(url => url.hostname.endsWith('localhost') && url.pathname.startsWith('/admin'), async route => {
    const request = route.request()
    if (request.method() !== 'GET' || !['document', 'xhr', 'fetch'].includes(request.resourceType())) return route.fallback()
    const response = await route.fetch({ headers: { ...request.headers(), ...store }, maxRedirects: 0 })
    if (response.status() >= 300 && response.status() < 400) return route.fallback()
    if (!/html|json/.test(response.headers()['content-type'] || '')) return route.fulfill({ response })
    const body = (await response.text()).replace(/(plan_name(?:"|&quot;):(?:"|&quot;))Starter/g, '$1Advanced').replace(/(plan_slug(?:"|&quot;):(?:"|&quot;))starter/g, '$1advanced').replace(/(plan_is_free(?:"|&quot;):)true/g, '$1false')
    return route.fulfill({ response, body })
  })
  // The light logo for dark themes is not one of the options that the demo store can be given below.
  if (picture.darkLogo) await context.route(url => url.hostname.endsWith('localhost'), async route => {
    if (route.request().method() !== 'GET' || route.request().resourceType() !== 'document') return route.fallback()
    const response = await route.fetch({ headers: { ...route.request().headers(), ...store }, maxRedirects: 0 })
    if (response.status() !== 200) return route.fallback()
    return route.fulfill({ response, body: (await response.text()).replace(/(logo_dark_url(?:"|&quot;):)null/g, (all, key) => `${key}${key.slice(13, -1)}/harbour/logo-dark.svg${key.slice(13, -1)}`) })
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  const t = (en, zh) => (language === 'en' ? en : zh)
  const go = async path => {
    await page.goto(demo.baseURL + path, { waitUntil: 'load' })
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
  }
  // By the clock of the store.
  const daysAgo = days => new Date(Date.now() + later * 1000 - days * 864e5).toLocaleDateString('en-CA', { timeZone: demo.timezone })
  const tools = { page, t, go, language, daysAgo, main: page.locator('main'), panel: page.getByRole('dialog').last(), button: (en, zh, options) => page.getByRole('button', { name: t(en, zh), exact: true, ...options }), text: (en, zh, options) => page.getByText(t(en, zh), { exact: true, ...options }), openAdmin: () => page.goto(demo.baseURL + demo.open) }
  try {
    // Registered for GST, takes tips, and its storefront speaks the reader's language.
    await page.request.post(`${demo.baseURL}/__playwright/store`, {
      headers: store, data: { options: { gst_registered: true, abn: '99 999 999 060', checkout_tips_enabled: true, storefront_locale: language, logo_url: `${demo.baseURL}/harbour/logo.svg`, storefront_hero_image_url: `${demo.baseURL}/harbour/hero.jpg`, ...picture.options }, auto_confirm_bookings: picture.confirm },
    })
    if (picture.cards) await uploadCards(page, tools, show)
    if (!picture.customer) await tools.openAdmin()
    if (picture.path) await go(typeof picture.path === 'function' ? picture.path(tools) : picture.path)
    await picture.act?.(tools)
    await page.waitForTimeout(700)
    // Also in a preview of the storefront; the preview of an email runs no scripts and would never answer.
    for (const frame of page.frames().filter(frame => frame.url().startsWith(demo.baseURL))) await frame.addStyleTag({ content: `${demo.hide.join(',')}{visibility:hidden!important} *{caret-color:transparent!important;scrollbar-width:none!important} ${own}{visibility:hidden!important}` })
    await page.evaluate(() => document.activeElement?.blur())
    // Pages scroll inside a box: a window as tall as its contents shows everything.
    if (!picture.fixed) {
      const { width, height } = page.viewportSize()
      const tall = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, ...[...document.querySelectorAll('main, main *, [role=dialog], [role=dialog] *')].filter(box => /auto|scroll/.test(getComputedStyle(box).overflowY)).map(box => box.scrollHeight + box.getBoundingClientRect().top)))
      if (tall > height) await page.setViewportSize({ width, height: Math.min(Math.ceil(tall), 3200) })
      await page.waitForTimeout(400)
    }
    const boxes = []
    for (const mark of picture.marks?.(tools) || []) {
      const [target, side = 'corner'] = Array.isArray(mark) ? mark : [mark]
      const box = await target.first().boundingBox()
      if (!box) throw new Error(`number ${boxes.length + 1} is not on the page`)
      boxes.push({ ...box, side })
    }
    const size = page.viewportSize()
    let clip = { x: 0, y: 0, ...size }
    if (picture.crop) {
      const { around = [], left, top, right, bottom, space = 22 } = await picture.crop(tools)
      const all = (await Promise.all(around.map(target => target.first().boundingBox()))).concat(boxes)
      const x = left ?? Math.min(...all.map(box => box.x)) - space
      const y = top ?? Math.min(...all.map(box => box.y)) - space
      const x2 = right ?? Math.max(...all.map(box => box.x + box.width)) + space
      const y2 = bottom ?? Math.max(...all.map(box => box.y + box.height)) + space
      clip = { x: Math.max(0, x), y: Math.max(0, y) }
      clip.width = Math.min(size.width, x2) - clip.x
      clip.height = Math.min(size.height, y2) - clip.y
    }
    const first = picture.first || 1
    const { places, problems } = await page.evaluate(place, { boxes, clip, first })
    if (problems.length) throw Object.assign(new Error(problems.join(', ')), { final: true })
    await page.evaluate(annotate, { boxes, places, first })
    const file = join(root, 'public/images', language, `${name}.webp`)
    mkdirSync(join(file, '..'), { recursive: true })
    const image = await webp(await page.screenshot({ clip }))
    await picture.after?.(tools)
    writeFileSync(file, image)
    console.log(`${language} ${name}  ${Math.round(clip.width)}×${Math.round(clip.height)}  ${Math.round(image.length / 1024)} KB`)
  } catch (error) {
    // Once more: a busy computer is slow to answer.
    if (again && !error.final) { await close(context); return take(name, picture, language, false) }
    process.exitCode = 1
    console.log(`! ${language} ${name}: ${error.message.split('\n').slice(0, 3).join(' ')}`)
    if (process.env.SHOW_FAILED) await page.screenshot({ path: join(process.env.SHOW_FAILED, `${language}-${name}.png`) }).catch(() => {})
  }
  await close(context)
}

try {
  const queue = chosen.flatMap(([name, picture]) => Object.keys(locales).map(language => [name, picture, language]))
  await Promise.all([1, 2, 3].map(async () => { while (queue.length) await take(...queue.shift()) }))
} finally {
  await browser.close()
  if (server) try { process.kill(-server.pid, 'SIGTERM') } catch { /* already gone */ }
}
