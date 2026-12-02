import { useState } from 'react'
import Dialog from '../components/Dialog'
import IconButton from '../components/IconButton'
import Icon from '../Icon'
import { loads } from '../workspace/model'
import NoteEditor from './NoteEditor'

export default function TaskEditor({ task, isActive, onSave, onDelete, onClose }) {
  const [note, setNote] = useState(task?.note ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)

  function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const title = form.get('title').trim()
    if (!title) {
      const input = event.currentTarget.elements.title
      input.value = ''
      input.reportValidity()
      return
    }

    onSave({
      ...task,
      id: task?.id ?? crypto.randomUUID(),
      icon: task?.icon ?? 'file',
      title,
      group: form.get('group').trim(),
      load: form.get('load'),
      minutes: Number(form.get('minutes')),
      note,
    })
  }

  return (
    <Dialog title={task ? 'Edit task' : 'New task'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>Task name<input name="title" defaultValue={task?.title} required maxLength={90} autoFocus /></label>
        <label>Project<input name="group" defaultValue={task?.group} placeholder="Personal" maxLength={50} /></label>
        <div className="form-row">
          <label>Energy load<select name="load" defaultValue={task?.load ?? 'Medium'}>
            {Object.keys(loads).map((load) => <option key={load}>{load}</option>)}
          </select></label>
          <label>Minutes<input name="minutes" type="number" min="1" max="180" required defaultValue={task?.minutes ?? 25} /></label>
        </div>
        <div className="form-notes"><span>Task notes</span><NoteEditor value={note} onChange={setNote} /></div>
        <div className="editor-actions">
          {confirmDelete && <p role="status">Delete this task and its notes?</p>}
          {task && <IconButton icon="trash" label={confirmDelete ? 'Confirm delete task' : 'Delete task'}
            disabled={isActive} onClick={() => confirmDelete ? onDelete(task.id) : setConfirmDelete(true)} />}
          <button type="submit" className="icon-button primary-button" aria-label="Save task" title="Save task">
            <Icon name="check" />
          </button>
        </div>
      </form>
    </Dialog>
  )
}
