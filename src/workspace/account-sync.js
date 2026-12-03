export function createAccountSync({client,userId,blank,parse,read,write,remove,apply,report,canRefresh}) {
  const key='peak.pending-workspace.'+userId
  let revision=0, synced='', pending, conflict, ready=false, closed=false, inFlight, timer
  let loadVersion=0, polling=false
  const compare=(snapshot)=>JSON.stringify(snapshot,(_,value)=>
    value&&typeof value==='object'&&!Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b))) : value)
  function decode(snapshot) {
    return parse(JSON.stringify(snapshot))
  }
  function persist() {
    return write(key,JSON.stringify(pending))
  }
  function accept(row) {
    const state=row?decode(row.snapshot):blank()
    revision=row?.revision??0
    synced=compare(state)
    return state
  }
  async function fetchRow() {
    const {data,error}=await client.from('peak_personal_workspaces').select('snapshot,revision').eq('user_id',userId).maybeSingle()
    if(error)throw error
    return data
  }
  function sync() {
    if(closed||!ready||!pending||conflict)return inFlight
    if(inFlight)return inFlight
    clearTimeout(timer)
    const attempt=pending
    report('saving')
    inFlight=(async()=>{
      try {
        const {data,error}=await client.rpc('peak_save_personal_workspace',{
          expected_revision:attempt.revision,next_snapshot:attempt.snapshot,
        })
        if(error)throw error
        if(closed)return
        if(data===null){
          const row=await fetchRow()
          if(closed)return
          // A request can succeed on the server even when its response is lost.
          if(!row||compare(decode(row.snapshot))!==compare(attempt.snapshot)){
            conflict={row}
            report('conflict')
            return
          }
          revision=row.revision
        }else revision=data
        synced=compare(attempt.snapshot)
        if(pending===attempt){
          if(read(key)===JSON.stringify(attempt))remove(key)
          pending=null
          report('synced')
        }else{
          pending.revision=revision
          persist()
          timer=setTimeout(sync,0)
        }
      }catch{
        if(!closed)report('unsynced')
      }
    })().finally(()=>{inFlight=null})
    return inFlight
  }
  return {
    async load(){
      const run=++loadVersion
      const row=await fetchRow()
      if(closed||run!==loadVersion)return
      const cloud=accept(row)
      try{
        const saved=JSON.parse(read(key))
        if(saved&&Number.isInteger(saved.revision))pending={...saved,snapshot:decode(saved.snapshot)}
      }catch{/* A malformed recovery copy cannot replace the cloud workspace. */}
      ready=true
      apply(pending?.snapshot??cloud)
      report(pending?'saving':'synced')
      if(pending)void sync()
    },
    save(snapshot){
      if(!ready||closed)return false
      const json=compare(snapshot)
      if(json===(pending?compare(pending.snapshot):synced))return true
      pending={revision:pending?.revision??revision,snapshot}
      const saved=persist()
      if(!conflict){
        report('saving')
        clearTimeout(timer)
        timer=setTimeout(sync,350)
      }
      return saved
    },
    async poll(){
      if(closed||!ready)return
      if(pending){await sync();return}
      if(polling||!canRefresh())return
      polling=true
      try{
        const row=await fetchRow()
        if(!closed&&!pending&&canRefresh()&&(row?.revision??0)>revision){
          apply(accept(row))
          report('synced')
        }
      }catch{/* A failed background check leaves the displayed workspace intact. */}
      finally{polling=false}
    },
    async flush(){
      while(pending&&!closed&&!conflict){
        const attempt=pending
        await sync()
        if(pending===attempt)break
      }
      return !pending
    },
    hasRecovery(){return !pending||read(key)===JSON.stringify(pending)},
    resolve(keepLocal){
      if(!conflict)return
      const cloud=accept(conflict.row)
      conflict=null
      if(keepLocal){
        pending.revision=revision
        persist()
        void sync()
      }else{
        if(read(key)===JSON.stringify(pending))remove(key)
        pending=null
        apply(cloud)
        report('synced')
      }
    },
    close(){closed=true;clearTimeout(timer)},
  }
}
