// Where each part of Storelf is, and what to press to get there: <Where to="booking-rules" />.
// scripts/shots.mjs walks the steps of the admin itself, so a renamed or moved menu is noticed.
// menu, tab, card: [English label, Chinese label] of what is pressed. say: a step in words.
const menu = (en, zh) => ({ on: 'menu', label: [en, zh] })
const tab = (en, zh) => ({ on: 'tab', label: [en, zh] })
const say = (en, zh) => ({ say: [en, zh] })
const settings = { on: 'foot', label: ['Settings', '设置'] }
const card = (path, en, zh) => ({ place: 'admin', path, steps: [settings, { on: 'card', label: [en, zh] }] })
const admin = (path, ...steps) => ({ place: 'admin', path, steps })

/** Places in the admin that the menus lead to. Each has a picture with the steps numbered. */
export const routes = {
  home: admin('/admin/dashboard', menu('Home', '首页')),
  bookings: admin('/admin/bookings/today', menu('Bookings', '预约')),
  checkout: admin('/admin/checkout', menu('Checkout', '收款')),
  'sell-gift-card': admin('/admin/checkout', menu('Checkout', '收款'), tab('Sell a gift card', '卖礼品卡')),
  customers: admin('/admin/customers', menu('Customers', '顾客')),
  marketing: admin('/admin/marketing', menu('Customers', '顾客'), tab('Automated messages', '自动消息')),
  'gift-redeem': admin('/admin/gift-cards/redemption', menu('Gift cards', '礼品卡'), tab('Redeem', '核销')),
  'gift-orders': admin('/admin/gift-cards/orders', menu('Gift cards', '礼品卡'), tab('Orders', '订单')),
  'gift-products': admin('/admin/gift-cards/products', menu('Gift cards', '礼品卡'), tab('Products', '产品')),
  sales: admin('/admin/sales', menu('Sales', '销售')),
  'staff-pay': admin('/admin/staff-pay', menu('Sales', '销售'), tab('Staff pay', '员工薪水')),
  reviews: admin('/admin/feedback', menu('Reviews', '评价')),
  services: admin('/admin/business/services/list', menu('Services & team', '服务与团队')),
  team: admin('/admin/business/staff/list', menu('Services & team', '服务与团队'), tab('Team', '员工')),
  roster: admin('/admin/roster', menu('Services & team', '服务与团队'), tab('Roster', '排班')),
  timesheets: admin('/admin/timesheets', menu('Services & team', '服务与团队'), tab('Timesheets', '工时')),
  reports: admin('/admin/reports/sales', menu('Reports', '报表')),
  settings: admin('/admin/settings', settings),
  stores: card('/admin/business/locations/list', 'Stores', '门店'),
  'checkout-settings': card('/admin/settings/checkout', 'Checkout settings', '收款设置'),
  'booking-rules': card('/admin/booking-settings', 'Booking rules', '预约规则'),
  tiers: card('/admin/loyalty/tiers', 'Membership tiers', '会员等级'),
  'review-settings': card('/admin/feedback-settings', 'Reviews', '评价'),
  themes: card('/admin/settings/storefront', 'Storefront', '店铺前台'),
  appearance: card('/admin/settings/storefront-appearance', 'Appearance', '外观'),
  pages: card('/admin/settings/pages', 'Pages', '页面管理'),
  'web-address': card('/admin/settings/custom-domain', 'Web address', '网址'),
  'card-payments': card('/admin/settings/payments/stripe-connect', 'Card payments', '收款账户'),
  access: card('/admin/teams', 'Admin access', '后台权限'),
  texts: card('/admin/settings/texts', 'SMS', '短信'),
  'customer-emails': card('/admin/settings/emails', 'Emails to customers', '顾客邮件'),
  'store-emails': card('/admin/settings/store-emails', 'Emails to your store', '店铺通知邮件'),
  activity: card('/admin/settings/activity', 'Activity log', '操作记录'),
  'daily-email': card('/admin/settings/daily-digest', 'Daily email', '每日邮件'),
}

const from = (route, ...more) => ({ ...routes[route], route, steps: [...routes[route].steps, ...more] })
const counter = (...steps) => ({ place: 'counter', steps })
const side = (en, zh) => say(`On the left, press **${en}**.`, `在左侧点**${zh}**。`)
const phone = (...steps) => ({ place: 'phone', steps })
const bar = (en, zh) => say(`At the bottom, press **${en}**.`, `在最下面点**${zh}**。`)
const press = (en, zh) => say(`Press **${en}**.`, `点**${zh}**。`)
const more = bar('More', '更多')
const staff = (...steps) => ({ place: 'staff', steps })
const me = bar('Me', '我的')
const oneBooking = say('Press the booking.', '点那个预约。')
const site = say('Open the web address of your store.', '打开你店铺的网址。')

export const where = {
  ...Object.fromEntries(Object.entries(routes).map(([name, route]) => [name, { ...route, route: name }])),
  // The admin, a few steps further than the menus
  day: from('bookings', press('Day', '日')),
  request: from('bookings', say('Press a yellow booking.', '点一个黄色的预约。')),
  booking: from('bookings', say('Press a confirmed booking.', '点一个已确认的预约。')),
  'new-booking': from('bookings', say('At the top right, press **New booking**.', '点右上角的**新建预约**。')),
  'staff-today': from('bookings', press('Add someone for today', '添加今天上班的人')),
  'google-links': from('booking-rules', say('Scroll down to **Booking links for Google**.', '往下找到 **Google 预约链接**。')),
  'booking-settings': from('booking-rules', say('At the right of the store, press **Edit**.', '点门店右边的**编辑**。')),
  bill: from('checkout', say('Press who did it, then the service.', '点谁做的，再点做了什么服务。')),
  sale: from('sales', say('Press a sale in the list.', '在列表里点一单。'), say('To void it, press **⋯** at the top right.', '要作废，点右上角的 **⋯** 。')),
  'gift-card': from('gift-orders', say('At the right of the card, press **⋯**, then **View**.', '点这张卡右边的 **⋯** ，再点**查看**。')),
  customer: from('customers', say('Press a customer in the list.', '在列表里点一位顾客。')),
  'marketing-birthday': from('marketing', say('Under **Birthday**, press **Set up**.', '在**生日祝福**下面点**设置**。')),
  'team-more': from('team', say('For numbers 4 and 5: at the right of a person, press **⋯**.', '要看到 4 和 5，点一位员工右边的 **⋯** 。')),
  role: from('access', say('Press **Create role**.', '点**新建角色**。')),
  'customer-email': from('customer-emails', say('Press an email in the list, such as **Reminder**.', '在列表里点一封邮件，例如**预约提醒**。')),
  'theme-try': from('themes', say('Under a theme, press **Try on my store**.', '在一个主题下面点**用我的店铺试看**。')),
  'staff-member': from('team', say('Press the name of the person.', '点这位员工的名字。')),
  'roster-hours': from('roster', say('Press a name on the left of the roster.', '点排班左边的名字。')),

  // What customers see
  storefront: { place: 'storefront', steps: [say('Open the web address of your store. From the admin, press **View storefront** at the bottom of the menu on the left.', '打开你店铺的网址。从后台打开：在左侧菜单最下面点**查看店铺前台**。')] },
  book: { place: 'storefront', steps: [site, press('Book now', '立即预约')] },
  'gift-shop': { place: 'storefront', steps: [site, say('Press the menu at the top right, then **Gift cards**. On a computer, **Gift cards** is at the top.', '点右上角的菜单，再点**礼品卡**。用电脑打开时，**礼品卡**就在顶部。')] },

  // The app on Mac and iPad
  'counter-today': counter(say('Open the app: it starts here. From anywhere else, press **Today** on the left.', '打开 App 就是这里。在别的画面时，在左侧点**今日**。')),
  'counter-new': counter(side('Today', '今日'), say('Press **Walk-in**, or **New booking** at the top right.', '点**到店顾客**，或点右上角的**新预约**。')),
  'counter-calendar': counter(side('Calendar', '日历'), oneBooking),
  'counter-checkout': counter(side('Checkout', '收款')),
  'counter-price': counter(side('Checkout', '收款'), say('Add the services, then press one of them on the bill on the right.', '加好服务，再点右边单子里的一项。')),
  'counter-sales': counter(side('Sales', '销售'), press('Show sales', '显示销售'), say('Press a sale.', '点一单。')),
  'counter-sell-card': counter(side('Gift cards', '礼品卡'), press('Sell a gift card', '出售礼品卡')),
  'counter-redeem': counter(side('Gift cards', '礼品卡'), say('Scan the card, or enter its number and PIN.', '扫卡，或输入卡号和 PIN。')),
  'counter-customers': counter(side('Customers', '顾客'), press('Show customers', '显示顾客'), say('Press a customer.', '点一位顾客。')),
  'counter-points': counter(side('Customers', '顾客'), press('Show customers', '显示顾客'), say('Press a customer, then **Adjust points**.', '点一位顾客，再点**调整积分**。')),
  'counter-reviews': counter(side('Reviews', '评价'), say('Press a review.', '点一条评价。')),
  'counter-reports': counter(side('Reports', '报表'), press('Show reports', '显示报表')),
  'counter-pay': counter(side('Reports', '报表'), press('Show reports', '显示报表'), say('Scroll down to **Staff pay**.', '往下找到**员工薪水**。')),
  'counter-lock': counter(say('At the bottom left, press the name of the person who is using it.', '点左下角正在使用的人的名字。')),
  'counter-clock': counter(say('On the lock screen, press **Clock in or out**.', '在锁定画面点**打卡**。')),
  'counter-hidden': counter(side('Customers', '顾客')),
  'counter-settings': counter(side('Settings', '设置')),

  // The app on a phone
  'phone-today': phone(bar('Today', '今日')),
  'phone-new': phone(bar('Today', '今日'), say('At the top right, press **+**.', '点右上角的 **+** 。')),
  'phone-calendar': phone(bar('Calendar', '日历'), oneBooking, press('Reschedule', '改期')),
  'phone-checkout': phone(bar('Checkout', '收款')),
  'phone-bill': phone(bar('Checkout', '收款'), say('Add the services, then press one of them.', '加好服务，再点其中一项。')),
  'phone-sales': phone(more, press('Sales', '销售')),
  'phone-sale': phone(more, press('Sales', '销售'), say('Press a sale.', '点一单。')),
  'phone-sell-card': phone(more, press('Gift cards', '礼品卡'), press('Sell a gift card', '出售礼品卡')),
  'phone-scan': phone(bar('Checkout', '收款'), say('At the top, press the scan button.', '点顶部的扫码按钮。')),
  'phone-gift-cards': phone(more, press('Gift cards', '礼品卡'), say('Press a card to see its history.', '点一张卡，可以看它的记录。')),
  'phone-customer': phone(more, press('Customers', '顾客'), say('Press a customer.', '点一位顾客。')),
  'phone-review': phone(more, press('Reviews', '评价'), say('Press a review.', '点一条评价。')),
  'phone-reports': phone(more, press('Reports', '报表')),
  'phone-activity': phone(more, press('Settings', '设置'), press('Activity log', '操作记录')),
  'phone-leave': phone(more, press('Time off requests', '请假申请')),
  'phone-search': phone(bar('Search', '搜索')),
  'phone-notices': phone(more, press('Notifications', '通知')),
  'phone-settings': phone(more, press('Settings', '设置')),
  'phone-delete': phone(more, press('Settings', '设置'), say('Scroll down and press **Delete account**.', '往下找到**删除账号**并点它。')),

  // The app of someone who sees only their own work
  'staff-today-phone': staff(bar('Today', '今日')),
  'staff-calendar': staff(bar('My calendar', '我的日历')),
  'staff-earnings': staff(bar('Earnings', '收入')),
  'staff-hours': staff(me, press('My hours', '我的班表')),
  'staff-leave': staff(me, say('Press **My hours** or **Time off**.', '点**我的班表**或**休假**。')),
  'staff-me': staff(me),
}

const words = {
  en: {
    admin: ['Web admin', 'How to get there'], storefront: ['Storefront', 'How customers get there'],
    counter: ['App on Mac and iPad', 'How to get there'], phone: ['App on your phone', 'How to get there'], staff: ['App on a staff phone', 'How to get there'],
    menu: name => `In the menu on the left, press **${name}**.`, foot: name => `At the bottom of the menu on the left, press **${name}**.`,
    tab: name => `At the top of the page, press **${name}**.`, card: name => `Press **${name}**.`,
  },
  zh: {
    admin: ['网页后台', '怎么打开'], storefront: ['店铺前台', '顾客怎么打开'],
    counter: ['App：Mac 和 iPad', '怎么打开'], phone: ['App：手机', '怎么打开'], staff: ['App：员工手机', '怎么打开'],
    menu: name => `在左侧菜单点**${name}**。`, foot: name => `在左侧菜单最下面点**${name}**。`,
    tab: name => `在页面上方点**${name}**。`, card: name => `点**${name}**。`,
  },
}

/** What to show for a place, in one language: { place, chip, title, steps, picture }. */
export function directions(name, chinese) {
  const found = where[name]
  if (!found) throw new Error(`No way to "${name}" in .vitepress/where.mjs`)
  const text = words[chinese ? 'zh' : 'en']
  const [chip, title] = text[found.place]
  return {
    place: found.place, chip, title,
    steps: found.steps.map(step => (step.say ? step.say[+chinese] : text[step.on](step.label[+chinese]))),
    picture: found.route && `/images/${chinese ? 'zh' : 'en'}/to-${found.route}.webp`,
  }
}
