const marks = {
  bold: ['**', '**', 'bold text'],
  italic: ['*', '*', 'italic text'],
  underline: ['++', '++', 'underlined text'],
  heading: ['## ', '', 'Heading'],
  checklist: ['- [ ] ', '', 'Checklist item'],
}

export function formatSelection(field, format) {
  const [start, end] = [field.selectionStart, field.selectionEnd]
  const [before, after, placeholder] = marks[format]
  const lineStart = field.value.lastIndexOf('\n', start - 1) + 1
  const lineFormat = format === 'heading' || format === 'checklist'
  const from = lineFormat ? lineStart : start
  const selected = field.value.slice(from, end) || placeholder
  const value = lineFormat ? selected.split('\n').map((line) => before + line).join('\n') : before + selected + after
  field.setRangeText(value, from, end, 'end')
  field.focus()
  field.setSelectionRange(from + before.length, from + value.length - after.length)
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

function inline(text, escape) {
  return escape(text).replace(/\*\*([^*]+)\*\*|\*([^*]+)\*|\+\+([^+]+)\+\+/g,
    (_match, bold, italic, underline) => bold ? '<strong>' + bold + '</strong>' :
      italic ? '<em>' + italic + '</em>' : '<u>' + underline + '</u>')
}

export function notePreview(note, escape, editable = false) {
  return note.split('\n').filter((line, i, lines) => line || i < lines.length - 1)
    .map((line) => inline(line, escape))
    .map((line, index) => {
      const heading = line.match(/^#{1,3} (.*)$/)
      const check = line.match(/^- \[([ xX])\] (.*)$/)
      if (heading) return '<h3>' + heading[1] + '</h3>'
      if (check) return '<label class="note-check"><input type="checkbox" data-note-line="' + index + '"' +
        (check[1] === ' ' ? '' : ' checked') + (editable ? '' : ' disabled') + '><span>' + check[2] + '</span></label>'
      return '<p>' + (line || '<br>') + '</p>'
    }).join('')
}
