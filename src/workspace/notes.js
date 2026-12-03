const marks = {
  bold: ['**', '**', 'bold text'],
  italic: ['*', '*', 'italic text'],
  underline: ['++', '++', 'underlined text'],
}

const blocks = {
  text: ['', 'Text'],
  heading: ['# ', 'Heading'],
  heading2: ['## ', 'Heading'],
  heading3: ['### ', 'Heading'],
  heading4: ['#### ', 'Heading'],
  bullet: ['- ', 'List item'],
  numbered: ['1. ', 'List item'],
  checklist: ['- [ ] ', 'Checklist item'],
  toggle: ['> ', 'Toggle title'],
}
const blockPrefix = /^(?:#{1,4} |- \[[ xX]\] |[-*] |\d+\. |> )/

export function formatSelection(field, format) {
  const [start, end] = [field.selectionStart, field.selectionEnd]
  const block = blocks[format]
  const [before, after, placeholder] = block ? [block[0], '', block[1]] : marks[format]
  const from = block && start > 0 ? field.value.lastIndexOf('\n', start - 1) + 1 : start
  const lineEnd = field.value.indexOf('\n', Math.max(start, end - 1))
  const to = block ? (lineEnd === -1 ? field.value.length : lineEnd) : end
  const selected = field.value.slice(from, to)
  let value
  let selectionLength
  if (block) {
    const lines = selected.split('\n').map((line) => line.replace(blockPrefix, ''))
    if (!selected && format !== 'text') lines[0] = placeholder
    if (format === 'toggle') {
      const [title, ...body] = lines
      value = before + title + '\n' + (body.length ? body : ['Toggle content']).map((line) => '  ' + line).join('\n')
      selectionLength = title.length
    } else {
      value = lines.map((line, index) => (format === 'numbered' ? (index + 1) + '. ' : before) + line).join('\n')
      selectionLength = value.length - before.length
    }
  } else {
    value = before + (selected || placeholder) + after
    selectionLength = value.length - before.length - after.length
  }
  if (field.maxLength >= 0 && field.value.length - (to - from) + value.length > field.maxLength) return false
  field.setRangeText(value, from, to, 'end')
  field.focus()
  const selectionStart = from + before.length
  field.setSelectionRange(selectionStart, selectionStart + selectionLength)
  field.dispatchEvent(new Event('input', { bubbles: true }))
}

function inline(text, escape) {
  return escape(text).replace(/\*\*([^*]+)\*\*|\*([^*]+)\*|\+\+([^+]+)\+\+/g,
    (_match, bold, italic, underline) => bold ? '<strong>' + bold + '</strong>' :
      italic ? '<em>' + italic + '</em>' : '<u>' + underline + '</u>')
}

export function notePreview(note, escape, editable = false) {
  if (!note) return ''
  const lines = note.split('\n')
  const result = []
  let list = ''
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index]
    const heading = line.match(/^(#{1,4}) (.*)$/)
    const check = line.match(/^- \[([ xX])\] (.*)$/)
    const item = !check && line.match(/^(?:([-*])|(\d+)\.) (.*)$/)
    const nextList = item ? (item[2] ? 'ol' : 'ul') : ''
    if (list !== nextList) {
      if (list) result.push('</' + list + '>')
      if (nextList) result.push('<' + nextList + '>')
      list = nextList
    }
    if (heading) {
      const tag = 'h' + (heading[1].length + 2)
      result.push('<' + tag + '>' + inline(heading[2], escape) + '</' + tag + '>')
    } else if (check) {
      result.push('<label class="note-check"><input type="checkbox" data-note-line="' + index + '"' +
        (check[1] === ' ' ? '' : ' checked') + (editable ? '' : ' disabled') + '><span class="note-check-mark t-check" aria-hidden="true">'+
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>'+
        '</span><span>' + inline(check[2], escape) + '</span></label>')
    } else if (item) {
      result.push('<li>' + inline(item[3], escape) + '</li>')
    } else if (line.startsWith('> ')) {
      const body = []
      while (lines[index + 1]?.startsWith('  ')) body.push(inline(lines[++index].slice(2), escape))
      result.push('<details class="note-toggle"><summary>' + inline(line.slice(2), escape) + '</summary>' +
        (body.length ? '<p>' + body.join('\n') + '</p>' : '') + '</details>')
    } else if (line || index < lines.length - 1) {
      result.push('<p>' + (inline(line, escape) || '<br>') + '</p>')
    }
  }
  if (list) result.push('</' + list + '>')
  return result.join('')
}
