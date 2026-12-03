import { useCallback, useEffect, useRef, useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { downloadOfflineEdition, offlineReady, offlineSupported, offlineUpdateChannel, removeOfflineEdition } from '../offline-edition.js'

export function OfflineReading() {
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(true)
  const [message, setMessage] = useState('')
  const updates = useRef(null)
  const statusRequest = useRef(0)

  const refresh = useCallback(async () => {
    const request = ++statusRequest.current
    const available = await offlineReady().catch(() => false)
    if (request === statusRequest.current) setReady(available)
  }, [])

  useEffect(() => {
    if (!offlineSupported) return
    let mounted = true

    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(offlineUpdateChannel) : null
    updates.current = channel

    function refreshFromAnotherTab() {
      setMessage('')
      refresh()
    }

    channel?.addEventListener('message', refreshFromAnotherTab)
    refresh().finally(() => { if (mounted) setBusy(false) })
    window.addEventListener('focus', refresh)
    return () => {
      mounted = false
      statusRequest.current += 1
      channel?.close()
      updates.current = null
      window.removeEventListener('focus', refresh)
    }
  }, [refresh])

  async function manageEdition() {
    setBusy(true)
    setMessage(ready ? '正在移除离线内容…' : '正在下载离线内容…')
    try {
      if (ready) await removeOfflineEdition()
      else await downloadOfflineEdition()
      setMessage(ready ? '已移除离线内容。' : '已下载离线内容。')
    } catch {
      setMessage(ready ? '暂时无法移除离线内容。请重试。' : '暂时无法下载离线内容。请联网后重试。')
    } finally {
      updates.current?.postMessage('changed')
      await refresh()
      setBusy(false)
    }
  }

  if (!offlineSupported) return null

  const ActionIcon = ready ? Trash2 : Download
  return (
    <section className="shelf-backup" aria-labelledby="offline-reading-title">
      <div className="shelf-backup-row">
        <div>
          <h2 id="offline-reading-title">离线阅读</h2>
          <p>{ready ? '全部作品已保存到当前浏览器，可以离线阅读。' : '保存当前书库，断网后也能打开作品和书架。'}</p>
        </div>
        <button className="button button-secondary" type="button" onClick={manageEdition} disabled={busy}>
          <ActionIcon size={17} aria-hidden="true" />{ready ? '移除离线版' : '下载离线版'}
        </button>
      </div>
      <div className="backup-message" role="status">{message}</div>
    </section>
  )
}
