let socket: WebSocket | null = null
const listeners: Array<(msg: any) => void> = []

function resolveWsUrl(): string {
  const envUrl = (import.meta.env.VITE_WS_URL || '').trim()

  if (envUrl) {
    const base = envUrl.replace(/^http/, 'ws').replace(/\/$/, '')
    return base.endsWith('/ws') ? `${base}/live` : `${base}/ws/live`
  }

  // Default: same origin. Works behind a cloud reverse proxy and Vite dev proxy.
  const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
  const base = `${proto}://${window.location.host}`
  return `${base}/ws/live`
}

export function connectWS(onMessage: (msg: any) => void) {
  if (socket) return socket
  listeners.push(onMessage)
  const wsUrl = resolveWsUrl()
  socket = new WebSocket(wsUrl)
  socket.onopen = () => {
    console.log('[WS] connected', wsUrl)
  }
  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data)
      listeners.forEach((fn) => fn(data))
    } catch (e) {
      console.warn('[WS] bad message', e)
    }
  }
  socket.onclose = () => {
    console.log('[WS] closed')
    socket = null
  }
  socket.onerror = (e) => console.error('[WS] error', e)
  return socket
}

export function disconnectWS() {
  if (socket) {
    socket.close()
    socket = null
  }
}

export function broadcastWS(msg: any) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(msg))
  }
}
