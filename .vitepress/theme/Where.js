import { useData, withBase } from 'vitepress'
import { h } from 'vue'
import { directions } from '../where.mjs'

const words = text => text.split('**').map((part, index) => (index % 2 ? h('strong', part) : part))

/**
 * Which part of Storelf the next picture shows, and what to press to get there: <Where to="booking-rules" />.
 * With "again" the picture of the menus is left out, because it is higher on the page.
 */
export default {
  props: { to: { type: String, required: true }, again: { type: Boolean, default: false } },
  setup(props) {
    const { lang } = useData()
    return () => {
      const chinese = lang.value.startsWith('zh')
      const { place, chip, title, steps, picture } = directions(props.to, chinese)
      return h('div', { class: ['where', place] }, [
        h('p', { class: 'title' }, [h('a', { class: 'place', href: withBase(`${chinese ? '/zh' : ''}/start/find#${place}`) }, chip), h('span', title)]),
        h('ol', steps.map(step => h('li', h('span', words(step))))),
        picture && !props.again ? h('img', { src: withBase(picture), alt: steps.join(' ').replaceAll('**', ''), width: 860, height: 620, loading: 'lazy' }) : null,
      ])
    }
  },
}
