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
const chosen = Object.entries(pictures).filter(([name]) => !wanted.length || wanted.some(part => name.includes(part)))
// Not shown: the menu's fold button, and the name of the demo store's plan beside the logo. Plans change.
const own = 'button.w-3.h-24, img + span[class*="text-[0.5rem]"]'
const locales = { en: 'en-AU', zh: 'zh-CN' }
const views = {
  desktop: { viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 },
  // Small, so that the words of the menus can be read on a phone.
  way: { viewport: { width: 860, height: 620 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
}

const answers = async () => { try { return (await fetch(demo.start.ready)).status < 500 } catch { return false } }
let server
if (!(await answers())) {
  const [command, ...args] = demo.start.command
  server = spawn(command, args, { cwd: product, env: { ...process.env, ...demo.start.env }, stdio: 'ignore', detached: true })
  for (let i = 0; i < 120 && !(await answers()); i++) await new Promise(done => setTimeout(done, 1000))
}

// Rings and numbers are drawn over the page: they move with the words in either language.
function annotate({ boxes, first }) {
  const layer = document.createElement('div')
  layer.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none'
  for (const [index, { x, y, width, height, side }] of boxes.entries()) {
    const ring = document.createElement('div')
    ring.style.cssText = `position:absolute;left:${x - 5}px;top:${y - 5}px;width:${width + 10}px;height:${height + 10}px;box-sizing:border-box;border:2.5px solid #e8590c;border-radius:${Math.min(16, height / 2 + 5)}px`
    const at = { left: [x - 12, y + height / 2], right: [x + width + 5, y + height / 2], top: [x + width / 2, y - 5], bottom: [x + width / 2, y + height + 5], corner: [x - 6, y - 6] }[side]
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
  const id = randomUUID()
  await context.route(url => url.hostname.endsWith('localhost'), route => route.continue({ headers: { ...route.request().headers(), 'X-Playwright-Test': id } }))
  await context.route(url => !url.hostname.endsWith('localhost') && url.protocol.startsWith('http'), route => route.request().resourceType() === 'image'
    ? route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }) : route.fulfill({ status: 204, body: '' }))
  // The store's own logo, icon and pictures, and the Storelf logo. The demo store has no web
  // address for uploads, so they are answered here.
  const show = (pattern, file) => context.route(pattern, route => route.fulfill({ contentType: file.endsWith('.svg') ? 'image/svg+xml' : 'image/jpeg', body: readFileSync(join(root, file)) }))
  await show(/tenant-defaults\/favicon\.png/, 'scripts/art/mark.svg')
  await show(/\/logo(-dark)?\.png/, 'public/logo.svg')
  await show(/\/harbour\/logo\.svg/, 'scripts/art/logo.svg')
  await show(/\/harbour\/hero\.jpg/, 'scripts/art/hero.jpg')
  // The central site tells the admin its plan, and does not run here. Two stores need Advanced.
  await context.route(url => url.hostname.endsWith('localhost') && url.pathname.startsWith('/admin'), async route => {
    const request = route.request()
    if (request.method() !== 'GET' || !['document', 'xhr', 'fetch'].includes(request.resourceType())) return route.fallback()
    const response = await route.fetch({ headers: { ...request.headers(), 'X-Playwright-Test': id }, maxRedirects: 0 })
    if (response.status() >= 300 && response.status() < 400) return route.fallback()
    if (!/html|json/.test(response.headers()['content-type'] || '')) return route.fulfill({ response })
    const body = (await response.text()).replace(/(plan_name(?:"|&quot;):(?:"|&quot;))Starter/g, '$1Advanced').replace(/(plan_slug(?:"|&quot;):(?:"|&quot;))starter/g, '$1advanced').replace(/(plan_is_free(?:"|&quot;):)true/g, '$1false')
    return route.fulfill({ response, body })
  })
  const page = await context.newPage()
  page.setDefaultTimeout(15000)
  const t = (en, zh) => (language === 'en' ? en : zh)
  const go = async path => {
    await page.goto(demo.baseURL + path, { waitUntil: 'load' })
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
  }
  const tools = { page, t, go, language, main: page.locator('main'), panel: page.getByRole('dialog').last(), button: (en, zh, options) => page.getByRole('button', { name: t(en, zh), exact: true, ...options }), text: (en, zh, options) => page.getByText(t(en, zh), { exact: true, ...options }), openAdmin: () => page.goto(demo.baseURL + demo.open) }
  try {
    // Registered for GST, takes tips, and its storefront speaks the reader's language.
    await page.request.post(`${demo.baseURL}/__playwright/store`, {
      headers: { 'X-Playwright-Test': id }, data: { options: { gst_registered: true, abn: '99 999 999 060', checkout_tips_enabled: true, storefront_locale: language, logo_url: `${demo.baseURL}/harbour/logo.svg`, storefront_hero_image_url: `${demo.baseURL}/harbour/hero.jpg`, ...picture.options }, auto_confirm_bookings: picture.confirm },
    })
    if (picture.cards) await uploadCards(page, tools, show)
    if (!picture.customer) await tools.openAdmin()
    if (picture.path) await go(typeof picture.path === 'function' ? picture.path(tools) : picture.path)
    await picture.act?.(tools)
    await page.waitForTimeout(700)
    await page.addStyleTag({ content: `${demo.hide.join(',')}{visibility:hidden!important} *{caret-color:transparent!important;scrollbar-width:none!important} ${own}{visibility:hidden!important}` })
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
    await page.evaluate(annotate, { boxes, first: picture.first || 1 })
    const file = join(root, 'public/images', language, `${name}.webp`)
    mkdirSync(join(file, '..'), { recursive: true })
    const image = await webp(await page.screenshot({ clip }))
    await picture.after?.(tools)
    writeFileSync(file, image)
    console.log(`${language} ${name}  ${Math.round(clip.width)}×${Math.round(clip.height)}  ${Math.round(image.length / 1024)} KB`)
  } catch (error) {
    // Once more: a busy computer is slow to answer.
    if (again) { await close(context); return take(name, picture, language, false) }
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
