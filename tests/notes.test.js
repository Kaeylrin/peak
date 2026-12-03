import assert from 'node:assert/strict'
import test from 'node:test'
import { formatSelection, notePreview } from '../src/workspace/notes.js'
import { parsePeakBackup } from '../src/workspace/peak-plan.js'

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function textarea(value, start = 0, end = value.length) {
  return {
    value, selectionStart: start, selectionEnd: end,
    setRangeText(text, from, to) { this.value = this.value.slice(0, from) + text + this.value.slice(to) },
    focus() {},
    setSelectionRange(from, to) { this.selectionStart = from; this.selectionEnd = to },
    dispatchEvent() {},
  }
}

test('block formatting replaces prefixes, preserves surrounding lines, and numbers selections', () => {
  const field = textarea('Before\n# One\n- Two\nAfter', 9, 18)
  formatSelection(field, 'numbered')
  assert.equal(field.value, 'Before\n1. One\n2. Two\nAfter')
  field.setSelectionRange(8, 8)
  formatSelection(field, 'heading4')
  assert.equal(field.value, 'Before\n#### One\n2. Two\nAfter')
  formatSelection(field, 'text')
  assert.equal(field.value, 'Before\nOne\n2. Two\nAfter')
})

test('toggle content and lists render safely, and checklist indices stay aligned', () => {
  const field = textarea('More\n<script>')
  formatSelection(field, 'toggle')
  assert.equal(field.value, '> More\n  <script>')
  const html = notePreview(field.value + '\n- Apple\n- Banana\n1. First\n2. Second\n- [x] Checked', escape, true)
  assert.match(html, /<details[^>]*><summary>More<\/summary><p>&lt;script&gt;<\/p><\/details>/)
  assert.match(html, /<ul><li>Apple<\/li><li>Banana<\/li><\/ul><ol><li>First<\/li><li>Second<\/li><\/ol>/)
  assert.match(html, /data-note-line="6" checked/)
})

test('formatting keeps standalone notes within the stored note limit', () => {
  const field = Object.assign(textarea('Text'), { maxLength: 7 })
  assert.equal(formatSelection(field, 'bold'), false)
  assert.equal(field.value, 'Text')
  formatSelection(field, 'heading')
  assert.equal(field.value, '# Text')
})

test('Notes backups round-trip alongside older Quick Capture entries', () => {
  const captures = [{ id: 'capture', text: 'Earlier capture' }, { id: 'note', title: 'Project outline', text: '', standalone: true }]
  const workspace = {
    v: 2, tasks: [], captures, sessions: [], habits: [], energy: {}, closed: {}, notes: {}, active: null, sample: false,
    settings: { focus: 25, brk: 5, capacity: 300, sound: true }, view: 'notes',
  }
  assert.deepEqual(parsePeakBackup(JSON.stringify(workspace)), workspace)
  workspace.captures.push({ id: 'invalid', text: '' })
  assert.throws(() => parsePeakBackup(JSON.stringify(workspace)))
})
