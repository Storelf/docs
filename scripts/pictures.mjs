// What each picture shows. t(English, Chinese) picks the words of the screen.
// marks: what the numbers 1, 2, 3 … in the picture point at, in the order of the guide's list.
// first: the first number, for phone screens that stand side by side and share one list.
import { routes } from '../.vitepress/where.mjs'

// The page without the menu on the left, down to the lowest of the things found.
const down = (find, more = {}) => async tools => ({ left: 270, top: 66, right: 1180, around: [find(tools)].flat(), ...more })
// Only the panel that is open.
const panel = async ({ page }) => {
  const dialog = page.getByRole('dialog').last()
  const [left, bottom] = await dialog.evaluate(box => [box.querySelector('h2').getBoundingClientRect().left, Math.max(...[...box.querySelectorAll('button, input, textarea, p')].map(item => item.getBoundingClientRect().bottom))])
  return { left: left - 20, top: 0, right: 1180, bottom: bottom + 24 }
}
// The form with the booking rules of the first store.
const bookingRules = async ({ page, t, go }) => {
  await go('/admin/booking-settings')
  await exact(page, t('Edit', '编辑')).first().click()
  await page.locator('#deposit_rule').waitFor()
}
const askDeposit = async tools => {
  const { page, t } = tools
  await bookingRules(tools)
  await page.locator('#deposit_rule').click()
  await page.getByText(t('Share of the price', '按价格的百分比'), { exact: true }).filter({ visible: true }).last().click()
  await page.locator('#deposit_rule_value').fill('20')
}
const complete = ({ page, t }) => page.getByRole('button', { name: t(/^Complete sale/, /^完成收款/) })
const exact = (scope, name) => scope.getByRole('button', { name, exact: true })
const field = (scope, name) => scope.getByLabel(name, { exact: true })
const open = async (tools, name) => { await tools.page.getByText(name, { exact: true }).first().click(); await tools.page.getByRole('dialog').getByRole('heading').first().waitFor() }
const form = (page, heading) => page.locator('form, [role=dialog], .modal, div').filter({ hasText: heading }).filter({ has: page.locator('input') }).last()

// The reminder with words of the store's own.
async function writeReminder({ page, t, go }) {
  await go(`/admin/settings/emails/booking_reminder?language=${t('en', 'zh')}`)
  await page.locator('#email-subject').fill(t('See you soon, {{first_name}}', '{{first_name}}，到时见'))
  await page.locator('#email-body').fill(t('# See you soon\n\n{{greeting}}\n\nYour booking is coming up. Please come **ten minutes** early.', '# 到时见\n\n{{greeting}}\n\n你的预约快到了，请提前**十分钟**到店。'))
  await page.locator('#email-closing').fill(t('There is free parking behind the building.', '店后面有免费停车位。'))
  await page.frameLocator('iframe').getByText(t('free parking', '免费停车位')).waitFor()
}

async function sell({ page, t, go }, staff, { services = 1, tip } = {}) {
  await go('/admin/checkout')
  await exact(page, staff).click()
  for (let i = 0; i < services; i++) await page.getByRole('button', { name: /Remedial massage/ }).click()
  if (tip) await page.getByRole('spinbutton', { name: staff }).or(page.getByLabel(staff).and(page.locator('input'))).last().fill(String(tip))
  await exact(page, t('EFTPOS', 'EFTPOS')).click()
  await complete({ page, t }).click()
  await page.waitForURL(/\/admin\/sales\/\d+/)
}
// What the steps of a way through the menus point at.
const target = ({ page, t }, { on, label }) => {
  const name = t(...label)
  if (on === 'card') return page.locator('main a').filter({ has: page.getByText(name, { exact: true }) }).first()
  if (on === 'tab') return page.locator('main').getByRole('link', { name, exact: true }).or(page.locator('main').getByRole('tab', { name, exact: true })).first()
  return page.getByRole('link', { name, exact: true }).first()
}
// One picture for each way: every step is pressed, and the last one must open the right page.
const ways = Object.fromEntries(Object.entries(routes).map(([name, { path, steps }]) => [`to-${name}`, {
  path: '/admin/dashboard', view: 'way', fixed: true,
  act: async tools => {
    for (const [index, step] of steps.slice(0, -1).entries()) {
      await target(tools, step).click()
      await target(tools, steps[index + 1]).waitFor()
    }
    await tools.page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {})
    if (steps.at(-1).on === 'card') await target(tools, steps.at(-1)).evaluate(card => card.scrollIntoView({ block: 'center' }))
  },
  marks: tools => steps.map(step => [target(tools, step), step.on === 'menu' || step.on === 'foot' ? 'right' : 'corner']),
  after: async tools => {
    await target(tools, steps.at(-1)).click()
    await tools.page.waitForURL(url => url.pathname === path || url.pathname.startsWith(`${path}/`))
  },
}]))

export default {
  ...ways,
  // The home page of this site
  cover: { path: '/admin/bookings/today', crop: async () => ({ left: 0, top: 0, right: 1180, bottom: 840 }) },
  // Getting to know the admin
  'admin-map': {
    path: '/admin/business/services/list', view: 'way', fixed: true,
    marks: ({ page, t }) => [
      [page.getByRole('link', { name: t('Home', '首页'), exact: true }).locator(`xpath=ancestor::*[contains(., "${t('Reports', '报表')}")][1]`), 'right'],
      page.locator('main').getByRole('link', { name: t('Team', '员工'), exact: true }).locator(`xpath=ancestor::*[contains(., "${t('Timesheets', '工时')}")][1]`),
      [page.getByRole('link', { name: t('View storefront', '查看店铺前台') }), 'right'],
      [page.getByRole('link', { name: t('Settings', '设置'), exact: true }).first(), 'right'],
      [page.getByRole('button', { name: t(/notifications/i, '查看通知') }), 'bottom'],
      [page.getByRole('button', { name: /user menu/i }), 'bottom'],
    ],
  },
  home: {
    path: '/admin/dashboard', crop: async () => ({ left: 0, top: 0, right: 1180 }),
    marks: ({ page, button, t }) => [
      [page.getByRole('link', { name: t('Home', '首页'), exact: true }), 'right'],
      button('Accept', '接受'),
      page.getByText(t('See who', '查看'), { exact: true }),
      page.getByText(t('Bookings today', '今日预约')).locator('xpath=..'),
      page.getByText(t('New booking', '新建预约'), { exact: true }),
      page.getByLabel(t('Hide amounts', '隐藏金额')),
    ],
  },
  settings: {
    path: '/admin/settings', crop: down(({ page, t }) => page.getByText(t('My preferences', '我的偏好'), { exact: true }).last()),
    marks: ({ page, t }) => [
      [t('Stores', '门店'), 0], [t('Booking rules', '预约规则'), 0], [t('Appearance', '外观'), 0], [t('Card payments', '收款账户'), 0], [t('Admin access', '后台权限'), 0],
    ].map(([name]) => page.locator('main a').filter({ has: page.getByText(name, { exact: true }) })),
  },
  stores: {
    path: '/admin/business/locations/list', crop: down(({ page }) => page.locator('main table tbody tr').last()),
    marks: ({ page, t }) => [page.getByText(t('Add store', '添加门店'), { exact: true }), page.locator('main table tbody tr').first()],
  },

  // Bookings
  today: {
    path: '/admin/bookings/today', crop: down(({ page }) => page.getByText('Infrared sauna')),
    marks: ({ page, t }) => [
      page.getByText(t('Today', '今日'), { exact: true }).locator('xpath=..'),
      page.getByText(t('New booking', '新建预约'), { exact: true }),
      page.getByRole('button', { name: t('Hours for Mia Chen', 'Mia Chen 的上班时间') }),
      page.getByText('Poppy Green').locator('xpath=..'),
      page.getByText('Lily Turner').locator('xpath=..'),
      page.getByText(t('Add someone for today', '添加今天上班的人')),
      page.getByText(t(/Booking requests waiting for you/, /待你处理的预约申请/)),
    ],
  },
  'booking-request': {
    path: '/admin/bookings/today', act: tools => open(tools, 'Lily Turner'), crop: panel,
    marks: ({ panel, page, t }) => [page.getByText(t(/^Answer by/, /^请在/)), exact(panel, t('Approve', '批准')), exact(panel, t('Decline', '拒绝')), exact(panel, t('Change time', '改时间'))],
  },
  'booking-details': {
    path: '/admin/bookings/today', act: tools => open(tools, 'Poppy Green'), crop: panel,
    marks: ({ panel, t }) => [
      panel.getByRole('link', { name: t('Check out', '收款'), exact: true }), exact(panel, t('Mark arrived', '标记到店')), exact(panel, t('No-show', '未到店')), exact(panel, t('Change time', '改时间')),
      exact(panel, t('+15 min', '+15 分钟')), field(panel, t('Staff notes', '内部备注')),
    ],
  },
  'booking-new': {
    path: '/admin/bookings/today', crop: panel,
    act: async ({ page, panel, t }) => {
      await page.getByText(t('New booking', '新建预约'), { exact: true }).click()
      await panel.locator('#board-service').getByRole('button', { name: /^Remedial/ }).click()
      await panel.getByRole('button', { name: /Mia Chen/ }).click()
      await exact(panel, t('Cash', '现金')).click()
    },
    marks: ({ panel, t }) => [
      exact(panel, t('Change', '更换')), panel.getByRole('button', { name: /Mia Chen/ }), panel.getByRole('tablist'), exact(panel, t('Cash', '现金')),
      field(panel, t('Price', '价格')), panel.getByRole('searchbox'), panel.getByRole('button', { name: t(/^Book and take/, /^登记并收款/) }),
    ],
  },
  'staff-today': {
    path: '/admin/bookings/today', act: async ({ page, t }) => {
      await page.getByText(t('Add someone for today', '添加今天上班的人')).click()
      await page.getByLabel(t('Name', '姓名'), { exact: true }).fill('Kim Lee')
      await page.getByLabel('Remedial massage').check()
    }, crop: panel,
    marks: ({ page, panel, t }) => [page.getByLabel(t('Who is working?', '谁来上班？')), panel.getByRole('group'), field(panel, t('From', '从')), exact(panel, t('Save', '保存'))],
  },
  week: {
    path: '/admin/bookings/calendar', crop: down(({ page }) => page.getByText('Lily Turner').locator('xpath=..'), { bottom: 1000 }),
    marks: ({ page }) => [page.getByText('Leo Ferrari').locator('xpath=..'), page.getByText('Sophie Tran').first().locator('xpath=..'), page.getByText('Mia Chen').first()],
  },
  'booking-rules': {
    path: '/admin/booking-settings', crop: down(({ page, t }) => page.getByText(t(/^Automatically confirm/, /^自动确认/)).locator('xpath=..')),
    marks: ({ page, t }) => [
      page.getByText(t('Set up online bookings', '设置在线预约')), exact(page, t('Edit', '编辑')), page.getByText(t(/^How far ahead/, /^客人可以预约未来/)).locator('xpath=..'),
      page.getByText(t(/^Deposit when booking online/, /^网上预约收订金/)).locator('xpath=..'), page.getByText(t(/^SMS to customers/, /^发给顾客的短信/)).locator('xpath=..'),
      page.getByText(t(/^Bookings without payment/, /^无需付款的预约/)).locator('xpath=..'), page.getByText(t(/^Automatically confirm/, /^自动确认/)).locator('xpath=..'),
    ],
  },
  'deposit-rule': {
    path: '/admin/booking-settings', act: askDeposit,
    crop: async ({ page, t }) => ({ around: [page.getByRole('heading', { name: t('Deposit when booking online', '网上预约收订金') }), page.getByText(t(/^Paying confirms the booking/, /^顾客付款后，预约立即确认/)), page.getByRole('link', { name: t('How deposits work', '订金怎么用') })] }),
    marks: ({ page }) => [page.locator('#deposit_rule'), page.locator('#deposit_rule_value')],
  },
  'booking-texts': {
    path: '/admin/booking-settings', act: async tools => {
      await bookingRules(tools)
      await tools.page.locator('#text_messages').click()
    },
    crop: async ({ page, t }) => ({ around: [page.locator('#text_messages_title'), page.getByText(t('Reminder, confirmation and changes', '提醒、确认和变更'), { exact: true }).last()], space: 12 }),
    marks: ({ page, t }) => [[page.getByText(t('No SMS', '不发短信'), { exact: true }).last(), 'right'], [page.getByText(t('Reminder the day before', '前一天提醒'), { exact: true }).last(), 'right'], [page.getByText(t('Reminder, confirmation and changes', '提醒、确认和变更'), { exact: true }).last(), 'right']],
  },
  'google-links': {
    path: '/admin/booking-settings', crop: async ({ page, t }) => ({ left: 270, right: 1180, around: [page.getByText(t('Booking links for Google', 'Google 预约链接')), page.getByText('Deep tissue massage').first()] }),
    marks: ({ page, t }) => [...[0, 1, 3].map(number => page.locator('main').getByText(t('Copy', '复制'), { exact: true }).nth(number))],
  },

  // What customers see
  'storefront-menu': {
    cards: true, customer: true, view: 'phone', path: '/', fixed: true, crop: async () => ({ left: 0, top: 0, right: 390, bottom: 620 }),
    act: ({ page }) => page.locator('header button:visible').last().click(),
    marks: ({ page, t }) => [page.locator('header button:visible').first(), page.locator('header a:visible').filter({ hasText: t('Gift cards', '礼品卡') }), page.locator('header a:visible').filter({ hasText: t('Book now', '立即预约') })],
  },
  'book-service': {
    customer: true, view: 'phone', path: '/book', fixed: true,
    act: async ({ page }) => page.evaluate(() => document.querySelector('#step-service').scrollIntoView({ block: 'start' })).then(() => page.mouse.wheel(0, -90)),
    marks: ({ page }) => [page.locator('#step-service').getByText('Deep tissue massage').locator('xpath=ancestor::*[contains(., "$145")][1]')],
  },
  'book-time': {
    first: 2, customer: true, view: 'phone', path: '/book', fixed: true, act: async ({ page, t }) => {
      await page.locator('#step-service').getByText('Remedial massage').click()
      await page.locator('#step-staff').getByText('Mia Chen').click()
      await page.waitForTimeout(1500)
      const days = page.locator('table button:enabled')
      const times = page.locator('#step-time fieldset label:not(.cursor-not-allowed), #step-time [role=group] label:not(.cursor-not-allowed)')
      for (let day = 1; day < await days.count(); day++) {
        await days.nth(day).click()
        await page.waitForTimeout(1500)
        if (await times.count() > 6) break
      }
      await times.nth(4).click()
      await page.locator('table').first().evaluate(box => window.scrollTo(0, box.getBoundingClientRect().top + scrollY - 190))
    },
    marks: ({ page }) => [page.locator('table').first()],
  },
  'deposit-book': {
    view: 'phone', path: '/book', fixed: true, act: async tools => {
      const { page, t, go } = tools
      await page.setViewportSize({ width: 1180, height: 820 })
      await askDeposit(tools)
      const save = page.getByRole('button', { name: t('Save changes', '保存更改') })
      await save.click()
      await save.waitFor({ state: 'hidden' })
      await page.setViewportSize({ width: 390, height: 780 })
      await go('/book')
      const store = page.locator('#step-location label')
      if (await store.count()) await store.first().click()
      await page.locator('#step-service').getByText('Remedial massage').click()
      await page.locator('aside').getByRole('button').evaluate(button => window.scrollTo(0, button.getBoundingClientRect().bottom + scrollY - 700))
    },
    marks: ({ page, t }) => [page.getByText(t('Deposit to pay now', '现在支付订金')).locator('xpath=ancestor::dl[1]'), page.locator('aside').getByRole('button')],
  },
  'book-details': {
    first: 3, customer: true, view: 'phone', path: '/book', fixed: true, act: async ({ page, t }) => {
      const name = page.getByLabel(t('Full name', '姓名'))
      await name.fill('Olivia Bennett')
      await page.getByLabel(t('Email address', /邮箱|电子邮件/)).fill('olivia.bennett@example.com')
      await page.getByLabel(t('Phone number', /电话|手机/)).fill('0491 570 006')
      await name.evaluate(box => window.scrollTo(0, box.getBoundingClientRect().top + scrollY - 260))
    },
    marks: ({ page, t }) => [page.getByLabel(t('Full name', '姓名'))],
  },

  // Checkout
  checkout: {
    path: '/admin/checkout', act: async tools => {
      const { page, t } = tools
      await exact(page, 'Mia Chen').click()
      await page.getByRole('button', { name: /Remedial massage/ }).click()
      await exact(page, t('Cash', '现金')).click()
    },
    crop: down(tools => complete(tools), { space: 36 }),
    marks: tools => { const { page, t } = tools; return [
      exact(page, 'Mia Chen'), page.getByRole('button', { name: /Remedial massage/ }), page.getByRole('searchbox'),
      page.getByPlaceholder(t('Mobile', '手机')).or(page.getByLabel(t('Mobile', '手机'))), exact(page, t('EFTPOS', 'EFTPOS')), complete(tools),
    ] },
  },
  'checkout-split': {
    path: '/admin/checkout', act: async tools => {
      const { page, t } = tools
      await exact(page, 'Mia Chen').click()
      await page.getByRole('button', { name: /Remedial massage/ }).click()
      await page.getByLabel(t('Price', '价格'), { exact: true }).fill('100')
      await page.getByLabel(t(/^Why not/, /^为什么不是/)).fill(t('Regular customer', '老顾客'))
      await exact(page, t('Cash', '现金')).click()
      await exact(page, 'EFTPOS').click()
      await page.getByLabel(t('Amount', '金额'), { exact: true }).nth(0).fill('60')
      await page.getByLabel(t('Amount', '金额'), { exact: true }).nth(1).fill('40')
    },
    crop: async tools => ({ around: [tools.page.getByRole('heading', { name: tools.t('Sale', '本单'), exact: true }).locator('xpath=ancestor::*[contains(@class,"rounded")][1]'), complete(tools)], space: 18 }),
    marks: tools => { const { page, t } = tools; return [
      page.getByLabel(t('Price', '价格'), { exact: true }), page.getByLabel(t(/^Why not/, /^为什么不是/)), page.getByLabel(t('Amount', '金额'), { exact: true }).nth(0), page.getByLabel(t('Amount', '金额'), { exact: true }).nth(1),
      page.getByText(t('Paid in full', '已收齐')),
    ] },
  },
  sale: {
    path: '/admin/sales/40', act: async ({ page, t }) => { await exact(page, t('More', '更多')).last().click() },
    crop: down(({ page, t }) => exact(page, t('Send invoice', '发送发票')), { space: 50 }),
    marks: ({ page, t }) => [page.getByText(t('Print receipt', '打印小票')), page.getByText(t('Print A4', '打印 A4')), page.getByRole('menuitem', { name: t('Void sale', '作废') }), exact(page, t('Send invoice', '发送发票'))],
  },
  'daily-sales': {
    path: ({ daysAgo }) => `/admin/sales?date=${daysAgo(2)}`, crop: down(({ page }) => page.locator('main table').first(), { space: 20 }),
    marks: ({ page, t }) => [page.getByLabel(t('Previous day', '前一天')).locator('xpath=..'), page.getByText(t('Revenue', '营业额'), { exact: true }).first().locator('xpath=..'), page.getByLabel(t('Hide amounts', '隐藏金额'))],
  },
  'tax-details': {
    path: '/admin/settings/checkout', act: ({ page }) => page.getByText('HARBOUR STUDIO PTY LTD').waitFor(),
    crop: async ({ page, t }) => ({ around: [page.getByText(t('Invoices and tax', '发票和税务'), { exact: true }), page.getByText('HARBOUR STUDIO PTY LTD'), page.getByRole('button', { name: t('Save', '保存') }).first()], space: 30 }),
    marks: ({ page, t }) => [page.locator('#abn').locator('xpath=../..'), page.getByRole('switch', { name: t('Registered for GST', '已登记 GST') }), page.getByRole('button', { name: t('Save', '保存') }).first()],
  },
  'checkout-settings': {
    path: '/admin/settings/checkout', act: ({ page, t }) => page.getByLabel(t('Staff commission', '员工分成')).fill('50'),
    crop: async ({ page, t }) => ({ around: [page.getByText(t('Take tips at checkout', '收款时加小费')).locator('xpath=..'), page.getByRole('switch', { name: t('Health fund', '健康基金') }), page.getByText('Westfund'), exact(page, t('Add', '添加')), page.getByText(t(/^For stores whose services/, /^适合可由/))], space: 30 }),
    marks: ({ page, t }) => [page.getByRole('switch', { name: t('Take tips at checkout', '收款时加小费') }), page.getByLabel(t('Staff commission', '员工分成')), page.getByRole('switch', { name: t('Health fund', '健康基金') })],
  },

  // Gift cards
  'gift-shop': { cards: true, customer: true, view: 'phone', path: '/gift-cards', fixed: true, act: ({ page }) => page.getByRole('article').first().evaluate(card => window.scrollTo(0, card.getBoundingClientRect().top + scrollY - 90)), marks: ({ page }) => [page.getByRole('article').first().getByRole('link')] },
  'gift-amount': { cards: true, customer: true, view: 'phone', path: '/gift-card/2', fixed: true, first: 2, marks: ({ page }) => [page.getByText(/^(AU)?\$250$/).first().locator('xpath=ancestor::*[contains(., "$400")][1]'), page.getByText(/\$250$/).last()] },
  'gift-products': {
    cards: true, path: '/admin/gift-cards/products', crop: down(({ page }) => page.locator('main table').last(), { space: 20 }),
    marks: ({ page, t }) => [page.getByText(t('Add gift card', '添加礼品卡'), { exact: true }), page.getByText('$250, $400'), page.locator('main table tbody tr').first().getByRole('button').last()],
  },
  storefront: { cards: true, customer: true, path: '/', crop: async () => ({ left: 0, top: 0, right: 1180, bottom: 1250 }),
    marks: ({ page }) => [page.locator('header a').first(), page.locator('main h1').first(), page.locator('main a[href$="/book"]').first(), page.getByText('Acupuncture', { exact: true }).first().locator('xpath=ancestor::*[contains(., "$120")][1]'), page.locator('main img').first(), page.locator('main a[href*="/gift-card/"]').first()],
  },
  'gift-orders': {
    path: '/admin/gift-cards/orders', crop: down(({ page }) => page.locator('main table tbody tr').nth(5), { space: 6 }),
    marks: ({ page, t }) => [page.getByText(t('Gift cards sold', '售出的礼品卡')).locator('xpath=..'), page.getByRole('searchbox').or(page.getByPlaceholder(t(/^Search order/, /^搜索订单/))), page.locator('main table tbody tr').nth(1).locator('td').nth(4), page.locator('main table tbody tr').nth(1).getByRole('button').last()],
  },
  'gift-card': {
    path: '/admin/gift-cards/orders', act: async ({ page, t }) => {
      await page.locator('main table tbody tr').nth(2).getByRole('button').last().click()
      await page.getByRole('menuitem', { name: t('View', '查看') }).click()
      await page.getByText(t('Gift card details', '礼品卡详情')).waitFor()
      await page.waitForTimeout(900)
    },
    crop: async ({ panel }) => ({ around: [panel], space: 0 }),
    marks: ({ panel: card, t }) => [card.getByText('$150.00').first(), card.getByRole('button', { name: t('Transactions', /交易/) }), card.getByRole('button', { name: t('Gift card aftercare', /售后/) }), card.getByRole('button', { name: t(/Redeem balance/i, /核销|兑换/) }).last()],
  },
  'gift-redeem': {
    path: '/admin/gift-cards/redemption', crop: down(({ page }) => page.locator('main table tbody tr').nth(3), { space: 6 }),
    marks: ({ page, t }) => [page.locator('#redemption-keyword'), page.getByRole('button', { name: t('Scan QR code', '扫描二维码') }), page.getByText(t('Recent redemptions', '最近核销'))],
  },
  'gift-sell': {
    path: '/admin/checkout', act: async ({ page, t }) => {
      await page.getByRole('tab', { name: t('Sell a gift card', '卖礼品卡') }).click()
      await exact(page, t('Add an e-gift card', '添加电子卡')).click()
      await page.getByLabel(t('Price', '价格'), { exact: true }).fill('100')
      await page.getByLabel(t('Name', '姓名'), { exact: true }).fill('Olivia Bennett')
      await page.getByLabel(t('Email', '邮箱'), { exact: true }).fill('olivia.bennett@example.com')
      await exact(page, 'EFTPOS').click()
    },
    crop: down(tools => complete(tools), { space: 36 }),
    marks: tools => { const { page, t } = tools; return [
      page.getByRole('tab', { name: t(/^Sell a gift card/, /^卖礼品卡/) }), exact(page, t('Add an e-gift card', '添加电子卡')), exact(page, t('Add a printed card', '添加实体卡')),
      page.getByLabel(t('Price', '价格'), { exact: true }), page.getByLabel(t('Email', '邮箱'), { exact: true }), complete(tools),
    ] },
  },

  // Customers
  customer: {
    path: '/admin/customers/3', crop: down(({ page, t }) => page.getByText(t('Member since', '会员开始时间')).last(), { space: 40 }),
    marks: ({ page, t }) => [page.getByText('Platinum').first(), page.getByText(t('Visits', '到店次数')).first().locator('xpath=..'), page.getByText(t('Offers and news', '优惠和消息')).locator('xpath=..'), page.getByText(t('New booking', '新建预约'), { exact: true }).last()],
  },
  customers: {
    path: '/admin/customers', crop: down(({ page }) => page.locator('main table tbody tr').nth(5), { space: 6 }),
    marks: ({ page, t }) => [page.getByText(t('Add customer', '添加顾客'), { exact: true }), page.getByPlaceholder(t(/^Search name/, /^搜索姓名/)), page.getByText(t('Points', '积分'), { exact: true }).first()],
  },
  tiers: {
    path: '/admin/loyalty/tiers', crop: down(({ page, t }) => page.getByText(t('Add a reward', '添加奖励')), { left: 270 }),
    marks: ({ page, t }) => [page.getByText('Gold', { exact: true }).first(), page.getByLabel(t(/^Award points/, /^结账时给积分/)).or(page.getByText(t('Award points at checkout', '结账时给积分'))), page.getByLabel(t(/^Points per/, /^每付/)), page.getByText(t('Add a reward', '添加奖励'))],
  },
  marketing: {
    path: '/admin/marketing', crop: down(({ page }) => page.locator('main table tbody tr').nth(3), { space: 6 }),
    marks: ({ page, t }) => [page.getByText(t('On', '已开启'), { exact: true }).first(), page.getByText(t('Booked or bought after', '之后预约或消费')).first(), page.getByRole('link', { name: t(/^Set up/, /^设置: /) }).first(), page.locator('main table tbody').getByText(t('Came back', '已回来'), { exact: true }).first()],
  },
  'marketing-birthday': {
    path: '/admin/marketing/birthday', crop: down(({ page }) => page.locator('#marketing-subject')),
    marks: ({ page, t }) => [page.getByText(t('Send this message automatically', '自动发送这条消息')), page.locator('#marketing-days'), page.locator('label[for=marketing-email]'), page.locator('#marketing-points'), page.getByRole('heading', { name: t('Preview', '预览') })],
  },
  reviews: {
    path: '/admin/feedback', crop: down(({ page }) => page.getByRole('listitem').filter({ hasText: 'Great treatment' }).first(), { space: 8 }),
    marks: ({ page, t }) => [page.getByText(t('Average rating', '平均评分')).locator('xpath=..'), page.getByText(t(/^Asked for contact/, /^希望联系/)).first(), page.getByText(t('Mark as contacted', '标为已联系')).first(), page.locator('main').getByText(t('Settings', '设置'), { exact: true })],
  },
  'review-settings': {
    path: '/admin/feedback-settings', crop: down(({ page, t }) => page.getByText(t('Download PNG', '下载 PNG')), { left: 270 }),
    marks: ({ page, t }) => [page.getByText(t('Ask customers for reviews', '邀请顾客评价')), page.getByText(t('Google and private message together', 'Google 和私下留言并排')), page.getByText(t('Stars first', '先打星'), { exact: true }), page.getByText(t('Download SVG', '下载 SVG'))],
  },

  // Services and team
  services: {
    path: '/admin/business/services/list', crop: down(({ page }) => page.locator('main table tbody tr').nth(5), { space: 6 }),
    marks: ({ page, t }) => [page.getByText(t('Add service', '添加服务'), { exact: true }), page.getByText(t('Resources', '资源'), { exact: true }), page.getByText('5 people').or(page.getByText('5 人', { exact: true })).first()],
  },
  team: {
    path: '/admin/business/staff/list', act: async ({ page, t }) => { await page.getByRole('row').filter({ hasText: 'Priya' }).getByRole('button', { name: t('More', '更多') }).click() },
    crop: down(({ page }) => page.locator('main table tbody tr').last(), { space: 40 }),
    marks: ({ page, t }) => [page.getByText(t('Add team member', '添加员工'), { exact: true }), page.getByText(t('10% commission', '分成 10%')).first(), page.getByRole('row').filter({ hasText: 'Mia Chen' }).getByText(t('Front Desk', '前台')), page.getByRole('menuitem', { name: t('Give admin access', '开通后台权限') }), page.getByRole('menuitem', { name: t('Invite to the staff app', '邀请使用员工端') })],
  },
  roster: {
    path: '/admin/roster', crop: down(({ page }) => page.locator('main table').last(), { space: 14 }),
    marks: ({ page, t }) => [exact(page, t('Approve', '批准')), page.getByText(t(/^Bookings on these days/, /^这几天有/)), page.locator('main table').getByRole('button', { name: /^Mia Chen/ }), page.locator('main table').getByRole('button', { name: /^Jordan Blake.*19:00/ }).last()],
  },
  'roster-hours': {
    path: '/admin/roster', act: async ({ page }) => { await page.locator('main table').getByRole('button', { name: /Mia Chen/ }).first().click(); await page.getByRole('dialog').getByRole('heading').first().waitFor() }, crop: panel,
    marks: ({ panel, t }) => [panel.getByRole('radio').first().locator('xpath=ancestor::*[2]'), panel.getByRole('button', { name: t('Tue · Add hours', '周二 · 再加一段') }), field(panel, t('Starts on', '从哪天开始')), exact(panel, t('Add time off', '添加休假'))],
  },
  timesheets: {
    path: '/admin/timesheets', crop: down(({ page }) => page.locator('main table').last(), { space: 14 }),
    marks: ({ page, t }) => [page.getByText('8:58–?').first(), page.getByText(t('Total', '合计'), { exact: true })],
  },
  access: {
    path: '/admin/teams', crop: down(({ page }) => page.locator('[data-team-roles] li').filter({ hasText: /Accountant|财务/ }), { space: 4 }),
    marks: ({ page, t }) => [exact(page, t('Add', '添加')), page.locator('main').getByRole('button', { name: /Mia Chen/ }), exact(page, t('Create role', '新建角色'))],
  },
  role: {
    path: '/admin/teams',
    act: async ({ page, t }) => {
      await page.setViewportSize({ width: 1180, height: 1300 })
      await exact(page, t('Create role', '新建角色')).click()
      await page.locator('#team-role-name').fill(t('Weekend desk', '周末前台'))
      await page.locator('#team-role-start').click()
      await page.getByRole('option', { name: t('Front Desk', '前台'), exact: true }).click()
      await page.waitForTimeout(400)
    },
    crop: async ({ page }) => { const box = await page.locator('#team-role-form').boundingBox(); return { left: box.x - 40, top: box.y - 70, right: box.x + box.width + 40, bottom: box.y + box.height + 90 } },
    marks: ({ page }) => [page.locator('#team-role-start'), page.locator('[data-area=bookings]').getByRole('radio').first().locator('xpath=../..'), page.locator('[data-switch=refunds]').getByRole('switch')],
  },

  // Reports and settings
  report: {
    path: '/admin/reports/sales', crop: down(({ page, t }) => page.getByText(t('How customers paid', '顾客怎么付款')).first(), { space: 190 }),
    marks: ({ page, t }) => [page.getByText(t('This month', '本月'), { exact: true }).first().locator('xpath=..'), page.getByText(t('Revenue', '营业额'), { exact: true }).first().locator('xpath=..'), page.getByText(t('Without gift cards and vouchers', '不含礼品卡和代金券')).locator('xpath=..'), page.getByText(t('Download CSV', '下载 CSV')).first()],
  },
  themes: {
    cards: true, path: '/admin/settings/storefront',
    // Three themes in a row, and only those for one kind of business, so that they fit in one picture.
    act: async ({ page, t }) => {
      await page.setViewportSize({ width: 1440, height: 1000 })
      await page.getByRole('button', { name: t('Kind of business', '行业') }).click()
      await page.getByRole('option', { name: t('Hair & beauty', '美发与美容') }).click()
      await page.getByRole('button', { name: t('Photos', '实拍'), exact: true }).click()
      await page.waitForTimeout(1200)
    },
    crop: ({ page }) => ({ around: [page.locator('section[aria-labelledby=themes-heading]')], space: 28 }),
    marks: ({ page, t }) => [page.getByRole('button', { name: t('Kind of business', '行业') }), page.getByRole('group', { name: t('Filter themes', '筛选主题') }), page.getByRole('button', { name: t('Dramatic', '酷炫大片'), exact: true }).locator('xpath=..'), page.locator('main').getByText(t('Try on my store', '用我的店铺试看'), { exact: true }).first()],
  },
  'theme-try': {
    cards: true, darkLogo: true, path: '/admin/settings/storefront', fixed: true,
    act: async ({ page, t }) => {
      await page.getByRole('listitem').filter({ hasText: t('Black & gold', '黑金') }).getByRole('button').last().click()
      await page.getByRole('radio').nth(4).click()
      await page.getByRole('dialog').frameLocator('iframe').locator('main h1').waitFor()
      await page.waitForTimeout(1500)
    },
    marks: ({ panel, t }) => [[panel.getByRole('button', { name: t('Previous theme', '上一个主题') }).locator('xpath=..'), 'left'], panel.getByRole('radio').nth(4), [panel.getByRole('button', { name: t('Tablet', '平板') }).locator('xpath=..'), 'left'], panel.getByRole('button', { name: t('Use this theme', '使用此主题') })],
  },
  appearance: {
    cards: true, path: '/admin/settings/storefront-appearance', fixed: true,
    act: ({ page }) => page.frameLocator('iframe').locator('main h1').waitFor(),
    marks: ({ page, t }) => [page.getByRole('tablist').first(), page.getByRole('group', { name: t('Logo', 'Logo'), exact: true }), page.getByRole('group', { name: t('Logo for dark backgrounds', '深色背景用的 Logo') }), page.getByRole('group', { name: t('Browser icon', '浏览器图标') }), page.locator('iframe').first()],
  },
  pages: {
    path: '/admin/settings/pages', crop: down(({ page }) => page.locator('main table tbody tr').last(), { space: 40 }),
    marks: ({ page, t }) => [page.getByText(t('General text', '通用内容'), { exact: true }).first(), page.getByRole('button', { name: t('Add page', '添加页面') })],
  },
  digest: {
    path: '/admin/settings/daily-digest', crop: async ({ page, t }) => ({ around: [page.getByRole('switch').first(), exact(page, t('Save', '保存')).first()], space: 36 }),
    marks: ({ page, t }) => [page.getByText(t('Email me every day', '每天给我发邮件')), page.getByText(t('Allow daily emails for this store', '允许这家店发送每日邮件'))],
  },
  texts: {
    path: '/admin/settings/texts', crop: down(({ page }) => page.locator('main table tbody tr').nth(4), { space: 6 }),
    marks: ({ page, t }) => [page.getByText(t('Left in your plan this month', '本月套餐剩余')), page.getByText(t('Bought SMS left', '已购短信剩余')), page.getByRole('link', { name: t('Buy SMS', '购买短信') }), page.locator('main table').first().locator('thead th').last()],
  },
  'customer-emails': {
    path: '/admin/settings/emails', crop: down(({ page, t }) => page.locator('main').getByText(t('Request declined', '申请被拒绝'), { exact: true }).filter({ visible: true }).first(), { space: 40 }),
    act: async tools => {
      await writeReminder(tools)
      const saved = tools.page.waitForResponse(response => response.request().method() === 'GET' && response.url().includes('booking_reminder'))
      await exact(tools.page, tools.t('Save', '保存')).click()
      await saved
      await tools.go('/admin/settings/emails')
    },
    marks: ({ page, t }) => [page.locator('main').getByRole('link', { name: t('Reminder', '预约提醒'), exact: true }).filter({ visible: true }).first(), page.locator('main table').getByText(t('English', '中文'), { exact: true }).filter({ visible: true }).first(), page.locator('main table').first().getByRole('switch').first()],
  },
  'store-emails': {
    path: '/admin/settings/store-emails', crop: down(({ page }) => page.getByRole('switch').nth(8), { space: 40 }),
    marks: ({ page, t }) => [page.getByText(t('Sent to', '发送到'), { exact: true }), page.getByRole('switch').first()],
  },
  'customer-email': {
    // Wide enough for the preview to stand beside the words.
    path: '/admin/settings/emails', act: writeReminder, context: { viewport: { width: 1360, height: 900 } }, crop: async ({ page }) => ({ left: 500, top: 66, right: 1360, around: [page.locator('iframe')], space: 10 }),
    marks: ({ page, t }) => [
      page.locator('#email-language'), page.locator('#email-subject'), page.locator('#email-body'), page.locator('main form p.border-dashed'), page.locator('#email-closing'),
      exact(page, t('Greeting', '称呼')), exact(page, t('Send me a test', '给我发一封测试')), exact(page, t('Save', '保存')), page.locator('main').getByText(t('Preview', '预览'), { exact: true }).last(),
    ],
  },
  activity: {
    path: '/admin/settings/activity', crop: down(({ page }) => page.locator('main table tbody tr').nth(4), { space: 6 }),
    marks: ({ page, t }) => [page.locator('main label').filter({ hasText: t('Any day', '所有日期') }), page.locator('main select').first(), page.locator('main select').nth(1), page.getByText('Front desk Mac').first()],
  },

  // The case study: half of every service for the person who did it
  'commission-person': {
    path: '/admin/business/staff/list', act: async ({ page, t }) => {
      await page.getByText('Priya Nair').first().click()
      await page.getByLabel(t(/^Commission \(%\)/, /^分成比例/)).fill('40')
    },
    crop: async ({ page, t }) => ({ around: [page.getByText(t('Edit staff member', '编辑员工')), page.getByLabel(t(/^Hire date/, /^入职日期/)), page.getByLabel(t(/^First name/, /^名/)), page.getByLabel(t(/^Commission \(%\)/, /^分成比例/))], space: 34 }),
    marks: ({ page, t }) => [page.getByLabel(t(/^Commission \(%\)/, /^分成比例/))],
  },
  'staff-pay': {
    act: async tools => {
      const { page, t, go } = tools
      await go('/admin/settings/checkout')
      await page.getByLabel(t('Staff commission', '员工分成')).fill('50')
      await exact(page.locator('form').filter({ has: page.getByLabel(t('Staff commission', '员工分成')) }), t('Save', '保存')).click()
      await page.waitForTimeout(1200)
      await go('/admin/business/staff/list')
      await page.getByText('Priya Nair').first().click()
      await page.getByLabel(t(/^Commission \(%\)/, /^分成比例/)).fill('40')
      await exact(page, t('Save changes', '保存更改')).last().click()
      await page.waitForTimeout(1500)
      await sell(tools, 'Alex Morgan')
      await sell(tools, 'Alex Morgan', { tip: 10 })
      await sell(tools, 'Priya Nair')
      await go('/admin/staff-pay')
    },
    crop: down(({ page }) => page.locator('main p').last()),
    marks: ({ page, t }) => [page.getByLabel(t('Previous day', '前一天')).locator('xpath=..'), page.getByText('50%').first(), page.getByText('40%').first(), page.locator('main table').last().getByText('$110.00').first()],
  },
}
