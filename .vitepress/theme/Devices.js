import { useData, withBase } from 'vitepress'
import { h } from 'vue'

// Set to true once the app is in the App Store and on Google Play.
const released = false

const words = {
  en: { label: 'Where you can do this', web: 'Web admin', counter: 'Mac and iPad', phone: 'Phone', staff: 'Staff phone', only: 'Only in the web admin, in any browser.', storefront: 'Storefront', both: 'Customers use your storefront. You set it up in the web admin.', soon: 'app coming soon', about: '/app/overview' },
  zh: { label: '可以在哪里操作', web: '网页后台', counter: 'Mac 和 iPad', phone: '手机', staff: '员工手机', only: '只在网页后台操作，用任何浏览器都可以。', storefront: '店铺前台', both: '顾客在店铺前台使用，你在网页后台设置。', soon: 'App 即将推出', about: '/zh/app/overview' },
}
export const anchors = { counter: 'mac-ipad', phone: 'phone', staff: 'staff-phone' }

/** The devices a page is about, right under its title: <Devices on="counter phone staff" />, or on="storefront" for what customers use. */
export default {
  props: { on: { type: String, default: '' } },
  setup(props) {
    const { lang } = useData()
    return () => {
      const text = words[lang.value.startsWith('zh') ? 'zh' : 'en']
      if (props.on === 'storefront') return h('nav', { class: 'devices', 'aria-label': text.label }, [h('span', { class: 'device here' }, text.storefront), h('span', { class: 'device here' }, text.web), h('span', { class: 'soon' }, text.both)])
      const others = props.on.split(' ').filter(Boolean)
      return h('nav', { class: 'devices', 'aria-label': text.label }, [
        h('span', { class: 'device here' }, text.web),
        ...others.map(name => h('a', { class: 'device', href: `#${anchors[name]}` }, text[name])),
        others.length ? (released ? null : h('a', { class: 'soon', href: withBase(text.about) }, text.soon)) : h('span', { class: 'soon' }, text.only),
      ])
    }
  },
}
