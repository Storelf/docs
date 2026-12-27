import { readFileSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { defineConfig } from 'vitepress'
import { sections } from './pages.mjs'
import { directions } from './where.mjs'

const hostname = 'https://docs.storelf.com'
const locales = {
  root: {
    title: 'Storelf Docs',
    lang: 'en-AU',
    og: 'en_AU',
    description: 'How to run your store with Storelf: bookings, checkout, gift cards, customers, staff and reports. Guides with pictures, use cases and case studies.',
    sourceLabel: 'Read this page on the web',
  },
  zh: {
    title: 'Storelf 文档',
    lang: 'zh-CN',
    og: 'zh_CN',
    description: '用 Storelf 打理店铺：预约、收款、礼品卡、顾客、员工和报表。带标注截图的使用指南、使用场景和案例。',
    sourceLabel: '在网页上阅读',
  },
}

const text = (labels, chinese) => labels[chinese ? 1 : 0]

function sidebar(chinese) {
  const prefix = chinese ? '/zh' : ''
  return sections.map(({ title, pages }) => ({
    text: text(title, chinese),
    collapsed: false,
    items: pages.map(([path, ...labels]) => ({ text: text(labels, chinese), link: `${prefix}/${path}` })),
  }))
}

function navigation(chinese) {
  const prefix = chinese ? '/zh' : ''
  const items = [
    ['Get started', '快速开始', 'start/overview', 'start'],
    ['Guides', '使用指南', 'bookings/today', '(bookings|checkout|gift-cards|customers|team|reports|settings)'],
    ['Storelf app', 'Storelf App', 'app/overview', 'app'],
    ['Use cases', '使用场景', 'use-cases/', 'use-cases'],
    ['Case studies', '案例', 'case-studies/', 'case-studies'],
  ]
  return {
    nav: [
      ...items.map(([en, zh, path, match]) => ({ text: chinese ? zh : en, link: `${prefix}/${path}`, activeMatch: `^${prefix}/${match}/` })),
      { text: 'Storelf', link: 'https://www.storelf.com' },
    ],
    sidebar: sidebar(chinese),
  }
}

// Page path without extension, as served with clean URLs: '' for the home page.
const pagePath = relativePath => relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
const pageUrl = relativePath => `${hostname}/${pagePath(relativePath)}`

const pageSummaries = new Map()
const publisher = { '@type': 'Organization', '@id': 'https://www.storelf.com/#organization', name: 'Storelf', url: 'https://www.storelf.com/' }
const website = {
  '@type': 'WebSite', '@id': `${hostname}/#website`, name: locales.root.title, url: `${hostname}/`,
  inLanguage: [locales.root.lang, locales.zh.lang], publisher: { '@id': publisher['@id'] },
}

function head({ pageData, siteConfig }) {
  if (pageData.isNotFound || pageData.relativePath === '404.md') return [['meta', { name: 'robots', content: 'noindex, follow' }]]
  const isChinese = pageData.relativePath.startsWith('zh/')
  const locale = isChinese ? locales.zh : locales.root
  const english = isChinese ? pageData.relativePath.slice(3) : pageData.relativePath
  const chinese = `zh/${english}`
  const url = pageUrl(pageData.relativePath)
  const isHome = pageData.frontmatter.layout === 'home'
  const name = isHome ? locale.title : pageData.title
  const title = isHome ? name : `${name} | ${locale.title}`
  const description = pageData.description || locale.description
  const tags = [
    ['link', { rel: 'canonical', href: url }],
    ['link', { rel: 'alternate', type: 'text/markdown', href: `${hostname}/${pageData.relativePath}` }],
    ['meta', { property: 'og:type', content: isHome ? 'website' : 'article' }],
    ['meta', { property: 'og:site_name', content: locale.title }],
    ['meta', { property: 'og:locale', content: locale.og }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { name: 'twitter:card', content: 'summary' }],
  ]
  if (siteConfig.pages.includes(chinese) && siteConfig.pages.includes(english)) {
    tags.push(
      ['link', { rel: 'alternate', hreflang: 'en-AU', href: pageUrl(english) }],
      ['link', { rel: 'alternate', hreflang: 'zh-CN', href: pageUrl(chinese) }],
      ['link', { rel: 'alternate', hreflang: 'x-default', href: pageUrl(english) }],
      ['meta', { property: 'og:locale:alternate', content: isChinese ? locales.root.og : locales.zh.og }],
    )
  }
  const page = {
    '@type': isHome ? 'WebPage' : 'TechArticle', '@id': `${url}#page`, name, description, url, inLanguage: locale.lang,
    isPartOf: { '@id': website['@id'] }, publisher: { '@id': publisher['@id'] },
    ...(isHome ? {} : { headline: name, mainEntityOfPage: url }),
    ...(pageData.lastUpdated ? { dateModified: new Date(pageData.lastUpdated).toISOString() } : {}),
  }
  const data = { '@context': 'https://schema.org', '@graph': [publisher, website, page] }
  tags.push(['script', { type: 'application/ld+json' }, JSON.stringify(data).replace(/</g, '\\u003c')])
  return tags
}

function llmsText(chinese) {
  const locale = chinese ? locales.zh : locales.root
  const lines = [`# ${locale.title}`, '', `> ${locale.description}`, '']
  for (const group of sidebar(chinese)) {
    lines.push(`## ${group.text}`, '')
    for (const item of group.items) {
      const path = item.link.slice(1)
      const { title, description } = pageSummaries.get(path)
      lines.push(`- [${title || item.text}](${hostname}/${path}${path.endsWith('/') ? 'index' : ''}.md)${description ? `: ${description}` : ''}`)
    }
    lines.push('')
  }
  lines.push(chinese ? `- [English index](${hostname}/llms.txt)` : `- [简体中文索引](${hostname}/zh/llms.txt)`, '')
  return lines.join('\n')
}

// Every guide is also published as Markdown, for tools that read plain text.
async function writeMarkdown(siteConfig, path) {
  const outputPath = join(siteConfig.outDir, path)
  const { frontmatter } = pageSummaries.get(pagePath(path))
  const locale = path.startsWith('zh/') ? locales.zh : locales.root
  let body = (await readFile(join(siteConfig.srcDir, path), 'utf8')).replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim()
  if (frontmatter.layout === 'home') {
    const { hero = {}, features = [] } = frontmatter
    body = [
      `# ${[hero.name, hero.text].filter(Boolean).join(' ')}`, '', hero.tagline, '',
      ...features.map(({ title, link, details }) => `- [${title}](${link}): ${details}`),
    ].join('\n')
  }
  body = body.replace(/^<Where to="([\w-]+)"[^>]*>$/gm, (_, name) => {
    const { chip, title, steps } = directions(name, path.startsWith('zh/'))
    return `**${chip}** · ${title}\n\n${steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}`
  })
  await mkdir(dirname(outputPath), { recursive: true })
  await writeFile(outputPath, `> [${locale.sourceLabel}](${pageUrl(path)})\n\n${body}\n`)
}

// Pictures are taken at twice their size. Their real size keeps small panels small, and the page still while it loads.
function pictureSize(src) {
  const file = readFileSync(join(import.meta.dirname, '../public', src))
  const [width, height] = file.toString('latin1', 12, 16) === 'VP8X'
    ? [file.readUIntLE(24, 3) + 1, file.readUIntLE(27, 3) + 1]
    : [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff]
  return [Math.round(width / 2), Math.round(height / 2)]
}

const editPattern = 'https://github.com/Storelf/docs/edit/main/:path'

export default defineConfig({
  title: locales.root.title,
  description: locales.root.description,
  cleanUrls: true,
  lastUpdated: true,
  srcExclude: ['README.md'],
  sitemap: { hostname },
  markdown: {
    config(md) {
      // Vue would fill in the {{…}} of `code` in a sentence, and show nothing. VitePress only prevents that in blocks.
      const code = md.renderer.rules.code_inline
      md.renderer.rules.code_inline = (tokens, index, ...rest) => {
        tokens[index].attrSet('v-pre', '')
        return code(tokens, index, ...rest)
      }
      const image = md.renderer.rules.image
      md.renderer.rules.image = (tokens, index, ...rest) => {
        const src = tokens[index].attrGet('src')
        if (src?.startsWith('/images/')) {
          const [width, height] = pictureSize(src)
          tokens[index].attrSet('width', String(width))
          tokens[index].attrSet('height', String(height))
        }
        return image(tokens, index, ...rest)
      }
    },
  },
  transformPageData(pageData) {
    pageSummaries.set(pagePath(pageData.relativePath), {
      title: pageData.title, description: pageData.frontmatter.description, frontmatter: pageData.frontmatter,
    })
  },
  transformHead: head,
  async buildEnd(siteConfig) {
    await Promise.all(siteConfig.pages.filter(path => path !== '404.md').map(path => writeMarkdown(siteConfig, path)))
    await Promise.all([
      writeFile(join(siteConfig.outDir, 'llms.txt'), llmsText(false)),
      writeFile(join(siteConfig.outDir, 'zh', 'llms.txt'), llmsText(true)),
    ])
  },
  head: [
    ['meta', { name: 'theme-color', content: '#2f6e67' }],
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
  ],
  themeConfig: {
    logo: { light: '/logo.svg', dark: '/logo-dark.svg', alt: 'Storelf' },
    siteTitle: 'Docs',
    socialLinks: [{ icon: 'github', link: 'https://github.com/Storelf/docs' }],
    search: {
      provider: 'local',
      options: {
        locales: {
          zh: {
            translations: {
              button: { buttonText: '搜索文档', buttonAriaLabel: '搜索文档' },
              modal: {
                displayDetails: '显示详细结果', resetButtonTitle: '清除搜索', backButtonTitle: '关闭搜索', noResultsText: '没有结果',
                footer: { selectText: '打开', navigateText: '浏览', closeText: '关闭' },
              },
            },
          },
        },
      },
    },
    editLink: { pattern: editPattern, text: 'Edit this page on GitHub' },
  },
  locales: {
    root: { label: 'English', lang: 'en-AU', themeConfig: navigation(false) },
    zh: {
      label: '简体中文', lang: 'zh-CN', title: locales.zh.title, description: locales.zh.description,
      themeConfig: {
        ...navigation(true),
        siteTitle: '文档',
        editLink: { pattern: editPattern, text: '在 GitHub 上编辑此页' },
        outline: { label: '本页内容' },
        docFooter: { prev: '上一页', next: '下一页' },
        lastUpdated: { text: '最后更新' },
        returnToTopLabel: '返回顶部', sidebarMenuLabel: '目录', langMenuLabel: '切换语言', darkModeSwitchLabel: '外观',
      },
    },
  },
})
