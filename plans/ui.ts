// The parent initiates one private channel. A view never receives a desktop bridge or an account ID.
export type Surface = 'page' | 'panel' | 'dialog'
export interface Snapshot {
  language: 'en' | 'zh'
  surface: Surface
  dark: boolean
  reducedMotion: boolean
  connected: boolean
  models: string[]
  limits: { group: string; name: string; remaining: number; resetAt?: number }[]
}

export function mount(render: (state: Snapshot) => void) {
  let channel: MessagePort | undefined
  function connect(event: MessageEvent) {
    if (channel || event.source !== parent || event.origin !== 'cete://app' ||
        event.data !== 'cete.view.v1' || event.ports.length !== 1) return
    channel = event.ports[0]!
    channel.onmessage = message => render(message.data)
    channel.postMessage('ready')
  }
  window.addEventListener('message', connect)
  return {
    refresh: () => channel?.postMessage('refresh'),
    close: () => channel?.postMessage('close'),
    dispose() {
      window.removeEventListener('message', connect)
      channel?.close()
    },
  }
}
