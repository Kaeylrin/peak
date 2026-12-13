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

export async function joinSquadInvite(client, invite) {
  const {data,error} = invite.type === 'code'
    ? await client.rpc('peak_join_code', {invite_code:invite.value})
    : await client.rpc('peak_join', {invite:invite.value})
  if (error) throw error
  if (invite.type === 'code') {
    if (data?.error) throw Error(data.error)
    if (!data?.squad_id) throw Error('Could not join the squad. Please try again.')
    return data.squad_id
  }
  if (!data) throw Error('Could not join the squad. Please try again.')
  return data
}
