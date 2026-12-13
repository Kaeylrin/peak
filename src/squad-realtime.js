// Broadcasts only signal that data changed; reads still use the normal RLS policies.
export function createSquadRealtime(client, onChange) {
  let channel, squadId = '', generation = 0
  function close() {
    generation++
    squadId = ''
    if (channel) void Promise.resolve(client.removeChannel(channel)).catch(() => {})
    channel = null
  }
  function select(id) {
    if (id === squadId) return
    close()
    if (!id) return
    squadId = id
    const current = generation
    channel = client.channel('squad:' + id, {config:{private:true}})
      .on('broadcast', {event:'change'}, () => {
        if (generation === current) onChange()
      })
      .subscribe((status) => {
        if (generation === current && status === 'SUBSCRIBED') onChange()
      })
  }
  return {select, close}
}
