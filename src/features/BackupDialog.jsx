import { useRef, useState } from 'react'
import Dialog from '../components/Dialog'
import IconButton from '../components/IconButton'
import { downloadBackup, parseBackup } from '../workspace/backup'

export default function BackupDialog({ workspace, onRestore, onClose }) {
  const picker = useRef(null)
  const [pending, setPending] = useState(null)
  const [message, setMessage] = useState('')

  async function readFile(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setPending(null)
    try {
      const backup = parseBackup(await file.text())
      setPending(backup)
      setMessage(`Restore ${backup.tasks.length} tasks and replace this device’s current workspace?`)
    } catch {
      setMessage('This file could not be read as a Peak backup.')
    }
  }

  return (
    <Dialog title="Workspace backup" onClose={onClose}>
      <p className="dialog-copy">Export your workspace before clearing browser data or moving to another device.</p>
      <input ref={picker} type="file" accept=".json,application/json" hidden onChange={readFile} />
      {message && <p className="dialog-copy" role="status">{message}</p>}
      <div className="editor-actions">
        <IconButton icon="download" label="Download backup" onClick={() => downloadBackup(workspace)} />
        <IconButton icon="upload" label="Choose backup to restore" onClick={() => picker.current.click()} />
        {pending && <IconButton icon="check" label="Confirm restore" className="primary-button" onClick={() => onRestore(pending)} />}
      </div>
    </Dialog>
  )
}
