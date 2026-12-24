// Draws the pictures of the made-up store Harbour Studio: gift card designs and the home page
// picture. Run with: node scripts/art/make.mjs
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const { chromium } = createRequire(resolve(import.meta.dirname, '../../../kshop/kshop-tenant/x.js'))('@playwright/test')
let seed = 11
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const wave = (y, height, length, shift, w, h) => {
  let path = `M${-length + shift} ${y}`
  for (let x = -length + shift; x < w + length; x += length) path += ` c${length * 0.25} ${-height} ${length * 0.25} ${-height} ${length / 2} 0 s${length * 0.25} ${height} ${length / 2} 0`
  return `${path} V${h} H${-length} Z`
}
const grain = '<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .9 0"/></filter>'
const speckle = (w, h) => `<rect width="${w}" height="${h}" filter="url(#grain)" opacity=".16" style="mix-blend-mode:overlay"/>`

function harbour(w, h, { sun = [0.66, 0.44], size = 0.15, boats = [[0.27, 0.62, 1], [0.41, 0.6, 0.55]] } = {}) {
  const sea = h * 0.6
  const [cx, cy, r] = [w * sun[0], h * sun[1], h * size]
  const hill = (base, rise, points, fill) => {
    let path = `M0 ${base}`
    for (let i = 0; i < points; i++) path += ` Q${((i + 0.5) * w) / points} ${base - rise * (0.55 + random())} ${((i + 1) * w) / points} ${base - rise * 0.25 * random()}`
    return `<path d="${path} V${sea + 4} H0Z" fill="${fill}"/>`
  }
  const glints = Array.from({ length: 34 }, (_, i) => {
    const y = sea + 10 + (i / 34) ** 1.25 * h * 0.3
    const wide = r * (0.35 + random() * 0.75) * (1 + i / 34)
    return `<rect x="${cx - wide / 2 + (random() - 0.5) * r * (0.5 + i / 24)}" y="${y}" width="${wide}" height="${h * 0.0055}" rx="${h * 0.003}" fill="#ffe3b3" opacity="${0.85 - i / 48}"/>`
  }).join('')
  const boat = ([x, y, scale]) => {
    const s = h * 0.0017 * scale
    return `<g transform="translate(${w * x} ${h * y}) scale(${s})"><path d="M4-150 C44-100 62-50 66-14 H4Z" fill="#fff6e8"/><path d="M-6-128 C-34-84-46-44-48-14 H-6Z" fill="#f8d9b8"/><path d="M-58-6 H78 C68 16 52 24 34 24 H-26 C-42 24-52 12-58-6Z" fill="#123f3c"/><rect x="-3" y="-158" width="5" height="152" fill="#123f3c"/><path d="M-50 32 H70 L40 58 H-20Z" fill="#fff6e8" opacity=".18"/></g>`
  }
  return `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#2b6f78"/><stop offset=".38" stop-color="#7fb0a5"/><stop offset=".7" stop-color="#f6cf9b"/><stop offset="1" stop-color="#f3a878"/></linearGradient>
    <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#e2a586"/><stop offset=".2" stop-color="#5f9b95"/><stop offset="1" stop-color="#174f4d"/></linearGradient>
    <radialGradient id="glow"><stop stop-color="#fff1cf" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd99a" stop-opacity=".5"/><stop offset="1" stop-color="#ffd99a" stop-opacity="0"/></radialGradient>${grain}</defs>
    <rect width="${w}" height="${sea}" fill="url(#sky)"/><circle cx="${cx}" cy="${cy}" r="${r * 3.1}" fill="url(#glow)"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff0cc"/>
    <g fill="#fff" opacity=".22"><rect x="${w * 0.07}" y="${h * 0.27}" width="${w * 0.2}" height="${h * 0.012}" rx="9"/><rect x="${w * 0.12}" y="${h * 0.302}" width="${w * 0.12}" height="${h * 0.01}" rx="9"/><rect x="${w * 0.72}" y="${h * 0.12}" width="${w * 0.2}" height="${h * 0.011}" rx="9"/><rect x="${w * 0.78}" y="${h * 0.152}" width="${w * 0.12}" height="${h * 0.01}" rx="9"/></g>
    ${hill(sea, h * 0.2, 4, '#7fa79f')}${hill(sea, h * 0.13, 6, '#4d857f')}
    <rect y="${sea}" width="${w}" height="${h - sea}" fill="url(#sea)"/>${glints}${boats.map(boat).join('')}
    <path d="${wave(h * 0.86, h * 0.028, w * 0.27, 20, w, h)}" fill="#1f5f5b" opacity=".75"/><path d="${wave(h * 0.93, h * 0.026, w * 0.22, -60, w, h)}" fill="#123f3c"/>${speckle(w, h)}`
}

function spa(w, h) {
  const leaf = (x, y, length, turn, fill, vein) => `<g transform="translate(${x} ${y}) rotate(${turn})"><path d="M0 0 C${length * 0.24} ${-length * 0.24} ${length * 0.2} ${-length * 0.72} 0 ${-length} C${-length * 0.2} ${-length * 0.72} ${-length * 0.24} ${-length * 0.24} 0 0Z" fill="${fill}"/><path d="M0 0 V${-length * 0.93}" stroke="${vein}" stroke-width="${length * 0.012}" fill="none"/>${[[0.22, 0.1], [0.36, 0.115], [0.5, 0.1], [0.64, 0.07]].map(([at, out]) => `<path d="M0 ${-length * at} q${length * out * 0.6} ${-length * 0.03} ${length * out} ${-length * 0.09} M0 ${-length * at} q${-length * out * 0.6} ${-length * 0.03} ${-length * out} ${-length * 0.09}" stroke="${vein}" stroke-width="${length * 0.007}" fill="none"/>`).join('')}</g>`
  const fan = (x, y, length, from, to, count, fills, vein) => Array.from({ length: count }, (_, i) => leaf(x, y, length * (0.78 + 0.22 * Math.sin((Math.PI * (i + 0.5)) / count)), from + ((to - from) * i) / (count - 1), fills[i % fills.length], vein)).join('')
  const stone = (x, y, rx, ry, id) => `<ellipse cx="${x}" cy="${y + ry * 0.35}" rx="${rx * 1.02}" ry="${ry}" fill="#8b6b57" opacity=".22"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id})"/><ellipse cx="${x - rx * 0.25}" cy="${y - ry * 0.45}" rx="${rx * 0.42}" ry="${ry * 0.2}" fill="#fff" opacity=".16"/>`
  const petal = (turn, length, wide, fill) => `<path transform="rotate(${turn})" d="M0 0 C${wide} ${-length * 0.3} ${wide * 0.9} ${-length * 0.85} 0 ${-length} C${-wide * 0.9} ${-length * 0.85} ${-wide} ${-length * 0.3} 0 0Z" fill="${fill}"/>`
  const lotus = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${[-78, 78].map(turn => petal(turn, 118, 25, '#e9a99c')).join('')}${[-54, 54].map(turn => petal(turn, 132, 29, '#f0bcb0')).join('')}${[-28, 28].map(turn => petal(turn, 142, 32, '#f7d2c8')).join('')}${petal(0, 148, 33, '#fde9e2')}<ellipse cy="2" rx="46" ry="9" fill="#c98577" opacity=".5"/></g>`
  return `<defs><linearGradient id="wall" x2="1" y2="1"><stop stop-color="#fbf1e6"/><stop offset="1" stop-color="#ecd3bf"/></linearGradient>
    <linearGradient id="s1" x2="0" y2="1"><stop stop-color="#8d9a98"/><stop offset="1" stop-color="#4c5a59"/></linearGradient><linearGradient id="s2" x2="0" y2="1"><stop stop-color="#a7b1ae"/><stop offset="1" stop-color="#6a7776"/></linearGradient>${grain}</defs>
    <rect width="${w}" height="${h}" fill="url(#wall)"/><circle cx="${w * 0.6}" cy="${h * 0.43}" r="${h * 0.36}" fill="#e9b89c" opacity=".55"/><circle cx="${w * 0.6}" cy="${h * 0.43}" r="${h * 0.27}" fill="#f4d3bc" opacity=".8"/>
    ${fan(w * 0.02, h * 1.02, h * 0.82, 4, 82, 7, ['#2f6e67', '#3f8279', '#24574f'], '#a9cbbf')}${fan(w * 1.0, h * -0.04, h * 0.66, 182, 262, 6, ['#7fa88f', '#5f9180', '#94b89c'], '#dbe9da')}
    <path d="M0 ${h * 0.83} H${w} V${h} H0Z" fill="#d9b79f"/><path d="M0 ${h * 0.83} H${w}" stroke="#fff" stroke-opacity=".45" stroke-width="3"/>
    ${fan(w * -0.02, h * 1.1, h * 0.52, 14, 74, 5, ['#1b4d47', '#2a655d'], '#7fb0a5')}
    ${stone(w * 0.6, h * 0.8, w * 0.135, h * 0.063, 's1')}${stone(w * 0.597, h * 0.7, w * 0.105, h * 0.052, 's2')}${stone(w * 0.603, h * 0.615, w * 0.075, h * 0.042, 's1')}${lotus(w * 0.6, h * 0.575, h * 0.00165)}
    ${speckle(w, h)}`
}

function festive(w, h) {
  const star = (x, y, r, opacity) => `<path transform="translate(${x} ${y})" d="M0 ${-r} C${r * 0.12} ${-r * 0.12} ${r * 0.12} ${-r * 0.12} ${r} 0 C${r * 0.12} ${r * 0.12} ${r * 0.12} ${r * 0.12} 0 ${r} C${-r * 0.12} ${r * 0.12} ${-r * 0.12} ${r * 0.12} ${-r} 0 C${-r * 0.12} ${-r * 0.12} ${-r * 0.12} ${-r * 0.12} 0 ${-r}Z" fill="#ffe3a3" opacity="${opacity}"/>`
  const bauble = (x, y, r, id, extra = '') => `<path d="M${x} -10 V${y - r}" stroke="#f2c879" stroke-width="3"/><rect x="${x - r * 0.17}" y="${y - r * 1.16}" width="${r * 0.34}" height="${r * 0.24}" rx="5" fill="#f2c879"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>${extra}<ellipse cx="${x - r * 0.36}" cy="${y - r * 0.42}" rx="${r * 0.2}" ry="${r * 0.32}" fill="#fff" opacity=".35" transform="rotate(35 ${x - r * 0.36} ${y - r * 0.42})"/>`
  const ball = (id, light, dark) => `<radialGradient id="${id}" cx=".35" cy=".3" r=".85"><stop stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient>`
  const band = (x, y, r) => `<path d="M${x - r * 0.98} ${y - r * 0.12} Q${x} ${y + r * 0.2} ${x + r * 0.98} ${y - r * 0.12} L${x + r * 0.96} ${y + r * 0.2} Q${x} ${y + r * 0.52} ${x - r * 0.96} ${y + r * 0.2}Z" fill="#fff4dc" opacity=".85"/>`
  return `<defs><radialGradient id="night" cx=".5" cy=".2" r="1.1"><stop stop-color="#2c7268"/><stop offset="1" stop-color="#0f3531"/></radialGradient>${ball('b1', '#f28a66', '#b8402f')}${ball('b2', '#ffe2a0', '#d59a3a')}${ball('b3', '#a5d8cc', '#3d8379')}${grain}</defs>
    <rect width="${w}" height="${h}" fill="url(#night)"/>${Array.from({ length: 60 }, () => `<circle cx="${random() * w}" cy="${random() * h}" r="${1 + random() * 3.5}" fill="#ffe9bd" opacity="${0.15 + random() * 0.5}"/>`).join('')}
    ${star(w * 0.13, h * 0.3, 44, 0.95)}${star(w * 0.88, h * 0.72, 54, 0.9)}${star(w * 0.72, h * 0.18, 26, 0.7)}${star(w * 0.3, h * 0.78, 30, 0.75)}${star(w * 0.52, h * 0.88, 18, 0.7)}
    ${bauble(w * 0.29, h * 0.42, h * 0.13, 'b3')}${bauble(w * 0.5, h * 0.56, h * 0.185, 'b1', band(w * 0.5, h * 0.56, h * 0.185))}${bauble(w * 0.72, h * 0.44, h * 0.14, 'b2')}${speckle(w, h)}`
}

// The studio's name, quiet in a corner like on a printed card.
const name = (w, h, title, ink, y = 0.12) => `<g font-family="Georgia, 'Times New Roman', serif" fill="${ink}"><text x="${w * 0.065}" y="${h * y}" font-size="${h * 0.066}" letter-spacing="1">Harbour Studio</text><text x="${w * 0.067}" y="${h * (y + 0.062)}" font-family="Avenir Next, Helvetica, sans-serif" font-size="${h * 0.029}" letter-spacing="${h * 0.0075}" opacity=".85">${title}</text></g>`
const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch())
for (const [file, w, h, art] of [
  ['gift-harbour', 1200, 750, () => harbour(1200, 750) + name(1200, 750, 'GIFT CARD', '#fffaf0')],
  ['gift-spa', 1200, 750, () => spa(1200, 750) + name(1200, 750, 'SPA DAY', '#24574f')],
  ['gift-festive', 1200, 750, () => festive(1200, 750) + name(1200, 750, 'SEASON’S GREETINGS', '#fff4dc', 0.9)],
  ['hero', 1800, 1100, () => harbour(1800, 1100, { sun: [0.7, 0.4], size: 0.13, boats: [[0.5, 0.64, 1.1], [0.6, 0.605, 0.6], [0.24, 0.6, 0.45]] })],
]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  await page.setContent(`<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${art()}</svg>`)
  await page.screenshot({ path: resolve(import.meta.dirname, `${file}.jpg`), type: 'jpeg', quality: 88 })
  await page.close()
}
await browser.close()
