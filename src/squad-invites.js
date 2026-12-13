const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const code = /^PEAK-[A-Z0-9]{6}$/

export function parseSquadInvite(value) {
  const text = value.trim()
  const token = text.includes('?') ? new URLSearchParams(text.slice(text.indexOf('?') + 1)).get('invite') : text
  if (uuid.test(token ?? '')) return { type: 'token', value: token }
  const normalized = text.toUpperCase()
  if (code.test(normalized)) return { type: 'code', value: normalized }
  return null
}
