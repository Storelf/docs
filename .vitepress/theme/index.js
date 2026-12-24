import DefaultTheme from 'vitepress/theme'
import { onBeforeUnmount, onMounted } from 'vue'
import Devices from './Devices.js'
import Where from './Where.js'
import './style.css'

// Desktop pictures are small on a phone: a tap shows them in full, and they can be scrolled.
function enlarge(event) {
  const picture = event.target.closest?.('.vp-doc img')
  if (!picture || picture.closest('a')) return
  const dialog = document.createElement('dialog')
  dialog.className = 'enlarged'
  const large = new Image()
  large.src = picture.currentSrc || picture.src
  large.alt = picture.alt
  dialog.append(large)
  dialog.addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => dialog.remove())
  document.body.append(dialog)
  dialog.showModal()
}

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('Devices', Devices)
    app.component('Where', Where)
  },
  setup() {
    onMounted(() => document.addEventListener('click', enlarge))
    onBeforeUnmount(() => document.removeEventListener('click', enlarge))
  },
}
