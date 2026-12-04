import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { downloadBackup, planRestore, readBackup } from '../library-backup.js'
import { lineSpacings, themes } from '../library-storage.js'
import { useLibrary } from '../library.jsx'

const allRestoreOptions = { restoreBookmarks: true, restoreReadLater: true, restoreParagraphBookmarks: true, restorePositions: true, restorePreferences: true }

function restoreSummary({ bookmarks, readLater, paragraphBookmarks, positions, preferences }) {
  const items = []
  if (bookmarks) items.push(`${bookmarks} 部收藏`)
  if (readLater) items.push(`${readLater} 部待读`)
  if (paragraphBookmarks) items.push(`${paragraphBookmarks} 条段落书签`)
  if (positions) items.push(`${positions} 章进度`)
  if (preferences) items.push('阅读设置')
  return items.join('、')
}

export function ShelfBackup() {
  const library = useLibrary()
  const input = useRef(null)
  const dialog = useRef(null)
  const restoreButton = useRef(null)
  const [choice, setChoice] = useState(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [problem, setProblem] = useState('')
  const [options, setOptions] = useState(allRestoreOptions)
  const preview = choice && restoreSummary(planRestore(library, choice.backup, options).counts)

  async function chooseBackup(event) {
    const file = event.currentTarget.files[0]
    event.currentTarget.value = ''
    if (!file) return

    setMessage('')
    setProblem('')
    setOptions(allRestoreOptions)
    setLoading(true)
    try {
      const backup = await readBackup(file)
      setChoice({ backup, name: file.name })
      dialog.current?.showModal()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  function changeOption(event) {
    const { name, checked } = event.currentTarget
    setOptions((previous) => ({ ...previous, [name]: checked }))
  }

  function confirmRestore() {
    const counts = library.restoreBackup(choice.backup, options)
    if (!counts) {
      setProblem('浏览器无法写入备份。当前书架数据已保留。')
      return
    }

    const summary = restoreSummary(counts)
    setMessage(summary ? `已恢复${summary}。` : '书架数据已是最新状态。')
    dialog.current.close()
  }

  return (
    <section className="shelf-backup" aria-labelledby="shelf-backup-title">
      <div className="shelf-backup-row">
        <div>
          <h2 id="shelf-backup-title">书架备份</h2>
          <p>保存收藏、待读、段落书签、逐章进度和阅读设置。导入作品的正文请保留原始文件。</p>
        </div>
        <div className="shelf-backup-actions">
          <button className="button button-secondary" type="button" onClick={() => downloadBackup(library)}>
            <Download size={17} aria-hidden="true" />导出备份
          </button>
          <button className="button button-secondary" type="button" ref={restoreButton} disabled={loading} onClick={() => input.current.click()}>
            <Upload size={17} aria-hidden="true" />恢复备份
          </button>
          <input ref={input} type="file" accept=".json,application/json" hidden onChange={chooseBackup} />
        </div>
      </div>
      <div className="backup-message" role="status">{loading ? '正在读取备份…' : message}</div>

      <dialog className="shelf-dialog" ref={dialog} aria-labelledby="restore-title" aria-describedby="restore-description" onClose={() => {
        setChoice(null)
        restoreButton.current?.focus()
      }}>
        <h2 id="restore-title">恢复书架备份</h2>
        <p id="restore-description">补回缺失的书架记录，采用较新的章节进度。</p>
        {choice && (
          <div className="backup-preview">
            <p className="backup-file">{choice.name}</p>
            <p aria-live="polite">{preview ? `将恢复${preview}。` : '这个备份无需合入新记录。'}</p>
            <div className="backup-options" role="group" aria-label="恢复内容">
              <label className="backup-settings">
                <input type="checkbox" name="restoreBookmarks" checked={options.restoreBookmarks} onChange={changeOption} />
                <span>恢复收藏</span>
              </label>
              {Object.keys(choice.backup.readLater).length > 0 && <label className="backup-settings">
                <input type="checkbox" name="restoreReadLater" checked={options.restoreReadLater} onChange={changeOption} />
                <span>恢复待读</span>
              </label>}
              <label className="backup-settings">
                <input type="checkbox" name="restoreParagraphBookmarks" checked={options.restoreParagraphBookmarks} onChange={changeOption} />
                <span>恢复段落书签</span>
              </label>
              <label className="backup-settings">
                <input type="checkbox" name="restorePositions" checked={options.restorePositions} onChange={changeOption} />
                <span>恢复章节进度</span>
              </label>
              <label className="backup-settings">
                <input type="checkbox" name="restorePreferences" checked={options.restorePreferences} onChange={changeOption} />
                <span>
                  使用备份中的阅读设置
                  <small>{choice.backup.preferences.fontSize}px · {lineSpacings.find(({ id }) => id === choice.backup.preferences.lineSpacing).name}行距 · {themes.find(({ id }) => id === choice.backup.preferences.theme).name}</small>
                </span>
              </label>
            </div>
            {choice.backup.skipped > 0 && <p>已跳过 {choice.backup.skipped} 条当前书库中没有对应作品或章节的记录。</p>}
          </div>
        )}
        {problem && <p className="backup-problem" role="alert">{problem}</p>}
        <div className="shelf-dialog-actions">
          <button className="button button-secondary" type="button" onClick={() => dialog.current.close()}>取消</button>
          <button className="button button-primary" type="button" onClick={confirmRestore} disabled={!preview}>确认恢复</button>
        </div>
      </dialog>
    </section>
  )
}
