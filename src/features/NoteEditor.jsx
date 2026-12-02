import { useRef, useState } from 'react'
import IconButton from '../components/IconButton'

const formats = [
  { icon: 'bold', label: 'Bold', prefix: '**', suffix: '**' },
  { icon: 'italic', label: 'Italic', prefix: '*', suffix: '*' },
  { icon: 'underline', label: 'Underline', prefix: '++', suffix: '++' },
  { icon: 'heading', label: 'Heading', prefix: '# ' },
  { icon: 'checklist', label: 'Checklist item', prefix: '- [ ] ' },
]

function inline(text) {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\+\+[^+]+\+\+)/g).map((part, index) => {
    if (index % 2 === 0) return part
    if (part.startsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>
    if (part.startsWith('++')) return <u key={index}>{part.slice(2, -2)}</u>
    return <em key={index}>{part.slice(1, -1)}</em>
  })
}

export default function NoteEditor({ value, onChange, label = 'Task notes', autoPreview = false }) {
  const field = useRef(null)
  const [preview, setPreview] = useState(autoPreview)
  const lines = value.split('\n')

  function format({ prefix, suffix }) {
    const input = field.current
    const start = suffix ? input.selectionStart : value.slice(0, input.selectionStart).lastIndexOf('\n') + 1
    const end = input.selectionEnd
    const selected = value.slice(start, end)
    const next = value.slice(0, start) + prefix + selected + (suffix ?? '') + value.slice(end)
    if (next.length > input.maxLength) return
    onChange(next)
    requestAnimationFrame(() => {
      input.focus()
      input.setSelectionRange(start + prefix.length, end + prefix.length)
    })
  }

  function toggleCheck(index, checked) {
    const next = [...lines]
    next[index] = next[index].replace(/^- \[[ xX]\]/, checked ? '- [x]' : '- [ ]')
    onChange(next.join('\n'))
  }

  return (
    <div className="notes-editor" role="group" aria-label={label}>
      <div className="notes-toolbar">
        {formats.map((item) => (
          <IconButton key={item.icon} icon={item.icon} label={item.label} size={16}
            disabled={preview} onClick={() => format(item)} />
        ))}
        <IconButton icon={preview ? 'edit' : 'eye'} label={preview ? 'Edit notes' : 'Preview notes'} size={16}
          onClick={() => setPreview(!preview)} />
      </div>
      {preview ? (
        <div className="note-preview">
          {!value.trim() ? <p>No notes yet.</p> : lines.map((line, index) => {
            if (line.startsWith('# ')) return <h3 key={index}>{inline(line.slice(2))}</h3>
            if (/^- \[[ xX]\] /.test(line)) {
              return <label key={index} className="note-check"><input type="checkbox" checked={line[3].toLowerCase() === 'x'}
                onChange={(event) => toggleCheck(index, event.target.checked)} />{inline(line.slice(6))}</label>
            }
            return <p key={index}>{inline(line) || '\u00a0'}</p>
          })}
        </div>
      ) : (
        <textarea ref={field} aria-label={label} rows="4" maxLength={10000}
          placeholder="Add notes or a checklist" value={value} onChange={(event) => onChange(event.target.value)} />
      )}
    </div>
  )
}
