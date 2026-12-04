import { X } from 'lucide-react'

export function ReaderDialog({ dialog, title, children }) {
  return (
    <dialog
      className="reader-dialog"
      ref={dialog}
      aria-label={title}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current.close()
      }}
    >
      <div className="reader-dialog-content">
        <header className="reader-dialog-header">
          <h2>{title}</h2>
          <button className="icon-button" type="button" aria-label="关闭" onClick={() => dialog.current.close()}><X size={19} aria-hidden="true" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
