import { useEffect, useRef } from 'react'
import IconButton from './IconButton'

export default function Dialog({ title, onClose, children }) {
  const dialog = useRef(null)

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog ref={dialog} className="task-editor glass" aria-labelledby="dialog-title" onCancel={onClose}>
      <div className="panel-heading">
        <h2 id="dialog-title">{title}</h2>
        <IconButton icon="close" label={`Close ${title.toLowerCase()}`} onClick={onClose} />
      </div>
      {children}
    </dialog>
  )
}
