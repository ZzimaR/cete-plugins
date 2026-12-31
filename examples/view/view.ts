import { mount } from '../../plans/ui.ts'

let count = 0
const button = document.createElement('button')
document.body.append(button)
const view = mount(({ language, dark }) => {
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
  const draw = () => { button.textContent = (language === 'zh' ? '计数 ' : 'Count ') + count }
  button.onclick = () => { count++; draw() }
  draw()
})
window.addEventListener('pagehide', view.dispose, { once: true })
