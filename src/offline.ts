import { base } from './assets'

export function startOffline(setStatus: (value: string) => void) {
  if (!import.meta.env.PROD) return
  if (!('serviceWorker' in navigator)) {
    setStatus('ออฟไลน์ใช้ได้บน HTTPS หรือ localhost')
    return
  }

  const service = navigator.serviceWorker
  let timer: number | undefined
  let disposed = false
  let port: MessagePort | undefined

  function schedule() {
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      const controller = service.controller
      if (!controller || disposed) return
      port?.close()
      const channel = new MessageChannel()
      port = channel.port1
      setStatus('กำลังเตรียมออฟไลน์…')
      port.onmessage = ({ data }) => {
        if (!disposed) setStatus(data.ready ? 'พร้อมใช้ออฟไลน์' : 'แคชยังไม่ครบ · ลองโหลดหน้าใหม่')
        channel.port1.close()
      }
      controller.postMessage({ type: 'cache-offline' }, [channel.port2])
    }, 1200)
  }

  function onControllerChange() {
    port?.close()
    if (document.readyState === 'complete') schedule()
  }
  service.addEventListener('controllerchange', onControllerChange)
  window.addEventListener('online', schedule)
  window.addEventListener('load', schedule, { once: true })
  if (document.readyState === 'complete') schedule()

  service.register(new URL('sw.js', base)).catch(() => {
    if (!disposed) setStatus('เตรียมออฟไลน์ไม่สำเร็จ')
  })

  return () => {
    disposed = true
    window.clearTimeout(timer)
    port?.close()
    service.removeEventListener('controllerchange', onControllerChange)
    window.removeEventListener('online', schedule)
    window.removeEventListener('load', schedule)
  }
}
