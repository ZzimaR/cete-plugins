import { mount } from './ui.ts'

/** A package may instead supply an entirely different view.ts. No markup comes from account data. */
export function overview(name: string) {
  const style = document.createElement('style')
  style.textContent = `
    :root{font:13px system-ui;color:CanvasText;background:transparent}
    body{margin:0;line-height:1.5}h2{font-size:16px;margin:0}header,section{display:flex;align-items:center;gap:8px}
    header{justify-content:space-between}small{opacity:.7;font-size:12px}
    ul{padding:0;list-style:none;margin:12px 0}li{padding:6px 0;border-bottom:1px solid color-mix(in srgb,CanvasText 12%,transparent)}
    button{border:1px solid color-mix(in srgb,CanvasText 20%,transparent);border-radius:6px;cursor:pointer;
    background:transparent;color:inherit;font:inherit;padding:4px 10px}button:hover{background:color-mix(in srgb,CanvasText 6%,transparent)}
    progress{appearance:none;width:100%;height:6px;display:block;margin:6px 0;border:0}
    progress::-webkit-progress-bar{background:color-mix(in srgb,CanvasText 12%,transparent);border-radius:4px}
    progress::-webkit-progress-value{background:Highlight;border-radius:4px}
    section{margin-top:16px}section span{flex:1}p{margin:8px 0}
  `
  document.head.append(style)
  const el = (tag: string, text = '') => {
    const node = document.createElement(tag)
    node.textContent = text
    return node
  }
  const api = mount(state => {
    document.documentElement.style.colorScheme = state.dark ? 'dark' : 'light'
    const zh = state.language === 'zh'
    const header = el('header')
    const button = el('button', zh ? '刷新' : 'Refresh')
    button.onclick = api.refresh
    header.append(el('h2', state.surface === 'dialog' ? (zh ? '方案概览' : 'Plan overview') : name), button)
    const count = state.models.length
    document.body.replaceChildren(header, el('small', !state.connected ? (zh ? '未连接' : 'Not connected')
      : zh ? '已连接 · ' + count + ' 个模型' : 'Connected · ' + count + ' models'))
    for (const row of state.limits) {
      const line = el('section')
      const label = row.group && row.group !== row.name ? row.group + ' · ' + row.name : row.name
      line.append(el('span', label), el('b', Math.round(row.remaining) + '%'))
      const bar = document.createElement('progress')
      bar.max = 100
      bar.value = row.remaining
      bar.setAttribute('aria-label', row.name)
      document.body.append(line, bar)
      if (row.resetAt) {
        const reset = new Date(row.resetAt).toLocaleString(zh ? 'zh-CN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' })
        document.body.append(el('small', (zh ? '重置时间 ' : 'Resets ') + reset))
      }
    }
    if (state.surface !== 'panel') {
      const list = el('ul')
      for (const model of state.models) list.append(el('li', model))
      document.body.append(list)
    }
  })
  window.addEventListener('pagehide', api.dispose, { once: true })
}
