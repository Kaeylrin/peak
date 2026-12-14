// Used only by the recording browser. All Squad data lives in this tab.
export function squadRecordingFixture(apiOrigin, sessionKey) {
  const userId = '00000000-0000-4000-8000-000000000001'
  const squadId = '00000000-0000-4000-8000-000000000002'
  const inviteToken = '00000000-0000-4000-8000-000000000003'
  const user = { id: userId, aud: 'authenticated', role: 'authenticated' }
  const session = { access_token: 'demo.demo.demo', refresh_token: 'demo', token_type: 'bearer',
    expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user }
  localStorage.setItem(sessionKey, JSON.stringify(session))
  localStorage.setItem('peak.theme', 'light')

  let squad = null
  let profile = { user_id: userId, display_name: 'Alex', bio: '', photo: null, share_online: false }
  const tasks = []
  const originalFetch = window.fetch.bind(window)
  window.fetch = async (input, options) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url, location.href)
    if (url.origin !== apiOrigin) return originalFetch(input, options)
    const request = new Request(input, options)
    const body = ['POST', 'PATCH'].includes(request.method) ? await request.json().catch(() => ({})) : {}
    const resource = url.pathname.split('/').at(-1)
    let data = null
    switch (resource) {
      case 'settings': data = { external: { email: true, google: false } }; break
      case 'user': data = user; break
      case 'peak_personal_workspaces': data = []; break
      case 'peak_squads': data = squad ? [squad] : []; break
      case 'peak_squad_members': data = [{ user_id: userId }]; break
      case 'peak_profiles':
        if (request.method === 'POST') profile = { ...profile, ...body }
        data = [profile]
        break
      case 'peak_create_squad':
        squad = { id: squadId, name: body.squad_name, owner_id: userId, timer_ends_at: null }
        data = squadId
        break
      case 'peak_invite_code': data = { token: inviteToken, code: 'PEAK-7K2M9Q' }; break
      case 'peak_squad_items':
        if (request.method === 'POST') {
          tasks.push({ ...body, id: 'demo-task-' + tasks.length, created_by: userId, stage: 'queued' })
        } else if (request.method === 'PATCH') {
          const task = tasks.find(({ id }) => url.searchParams.get('id') === 'eq.' + id)
          Object.assign(task, body)
          data = { id: task.id }
        } else data = tasks
        break
      case 'peak_server_time': data = new Date().toISOString(); break
      case 'peak_group_timer':
        squad.timer_ends_at = body.minutes ? new Date(Date.now() + body.minutes * 60000).toISOString() : null
        break
      default: return Response.json({ message: 'Unhandled recording request' }, { status: 400 })
    }
    return Response.json(data)
  }
}
