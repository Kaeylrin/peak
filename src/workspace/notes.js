const marks = {
  bold: ['**', '**', 'bold text'],
  italic: ['*', '*', 'italic text'],
  underline: ['++', '++', 'underlined text'],
  heading: ['# ', '', 'Heading'],
  heading2: ['## ', '', 'Heading'],
  heading3: ['### ', '', 'Heading'],
  checklist: ['- [ ] ', '', 'Checklist item'],
}

export function formatSelection(field, format) {
  const [start, end] = [field.selectionStart, field.selectionEnd]
  const [before, after, placeholder] = marks[format]
  const lineStart = start === 0 ? 0 : field.value.lastIndexOf('\n', start - 1) + 1
  const lineFormat = after === ''
  const from = lineFormat ? lineStart : start
  const lineEnd = field.value.indexOf('\n', Math.max(start, end - 1))
  const to = lineFormat ? (lineEnd === -1 ? field.value.length : lineEnd) : end
  const selected = field.value.slice(from, to) || placeholder
  const value = lineFormat ? selected.split('\n').map((line) =>
    before + line.replace(/^(?:#{1,3} |- \[[ xX]\] )/, '')).join('\n') : before + selected + after
  field.setRangeText(value, from, to, 'end')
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
      const heading = line.match(/^(#{1,3}) (.*)$/)
      const check = line.match(/^- \[([ xX])\] (.*)$/)
      if (heading) {
        const tag = 'h' + (heading[1].length + 2)
        return '<' + tag + '>' + heading[2] + '</' + tag + '>'
      }
      if (check) return '<label class="note-check"><input type="checkbox" data-note-line="' + index + '"' +
        (check[1] === ' ' ? '' : ' checked') + (editable ? '' : ' disabled') + '><span>' + check[2] + '</span></label>'
      return '<p>' + (line || '<br>') + '</p>'
    }).join('')
}
