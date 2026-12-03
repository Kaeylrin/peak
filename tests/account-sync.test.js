import assert from 'node:assert/strict'
import test from 'node:test'
import { createAccountSync } from '../src/workspace/account-sync.js'

function fixture(userId='owner') {
  const rows=new Map(), storage=new Map(), reports=[]
  let available=true, current
  const options={
    userId, blank:()=>({tasks:[]}), parse:JSON.parse, canRefresh:()=>true,
    read:(key)=>storage.get(key), write:(key,value)=>{storage.set(key,value);return true},
    remove:(key)=>storage.delete(key), apply:(state)=>{current=state}, report:(status)=>reports.push(status),
    client:{
      from:()=>({ select:()=>({ eq:(_,id)=>({ maybeSingle:async()=>({data:rows.get(id)}) }) }) }),
      rpc:async(_, {expected_revision,next_snapshot})=>{
        if(!available)return {error:Error('Offline')}
        const revision=rows.get(userId)?.revision??0
        if(revision!==expected_revision)return {data:null}
        rows.set(userId,{revision:revision+1,snapshot:next_snapshot})
        return {data:revision+1}
      },
    },
  }
  return {options,rows,storage,reports,current:()=>current,offline:()=>{available=false},online:()=>{available=true}}
}

test('opens an empty account without uploading or changing guest data, and syncs edits',async()=>{
  const f=fixture()
  f.storage.set('peak.v2','guest data')
  const sync=createAccountSync(f.options)
  await sync.load()
  assert.deepEqual(f.current(),{tasks:[]})
  assert.equal(f.rows.size,0)
  sync.save({tasks:['account task']})
  assert.equal(await sync.flush(),true)
  assert.deepEqual(f.rows.get('owner').snapshot,{tasks:['account task']})
  assert.equal(f.storage.get('peak.v2'),'guest data')
  sync.close()
})

test('recovers queued edits after signing in again and refuses to overwrite a newer device silently',async()=>{
  const f=fixture()
  let sync=createAccountSync(f.options)
  await sync.load()
  f.offline()
  sync.save({tasks:['pending edit']})
  assert.equal(await sync.flush(),false)
  assert.equal(sync.hasRecovery(),true)
  sync.close()

  f.rows.set('owner',{revision:1,snapshot:{tasks:['saved on another device']}})
  f.online()
  sync=createAccountSync(f.options)
  await sync.load()
  assert.deepEqual(f.current(),{tasks:['pending edit']})
  assert.equal(await sync.flush(),false)
  assert.equal(f.reports.at(-1),'conflict')
  sync.resolve(false)
  assert.deepEqual(f.current(),{tasks:['saved on another device']})
  assert.equal(f.storage.size,0)
  sync.close()
})

test('a stale device can replace the current version only after choosing its edits',async()=>{
  const f=fixture()
  f.rows.set('owner',{revision:1,snapshot:{tasks:['initial']}})
  const sync=createAccountSync(f.options)
  await sync.load()
  f.rows.set('owner',{revision:2,snapshot:{tasks:['new cloud version']}})
  sync.save({tasks:['explicit replacement']})
  assert.equal(await sync.flush(),false)
  assert.equal(f.rows.get('owner').revision,2)
  sync.resolve(true)
  assert.equal(await sync.flush(),true)
  assert.deepEqual(f.rows.get('owner'),{revision:3,snapshot:{tasks:['explicit replacement']}})
  sync.close()
})

test('an older load cannot overwrite a later workspace load',async()=>{
  const f=fixture()
  const reads=[]
  f.options.client.from=()=>({select:()=>({eq:()=>({maybeSingle:()=>new Promise(resolve=>reads.push(resolve))})})})
  const sync=createAccountSync(f.options)
  const first=sync.load()
  const second=sync.load()
  reads[1]({data:{revision:2,snapshot:{tasks:['newer']}}})
  await second
  reads[0]({data:{revision:1,snapshot:{tasks:['older']}}})
  await first
  assert.deepEqual(f.current(),{tasks:['newer']})
  sync.close()
})

test('overlapping background checks share one request and keep edits made while waiting',async()=>{
  const f=fixture()
  const sync=createAccountSync(f.options)
  await sync.load()
  let finish, requests=0
  f.options.client.from=()=>({select:()=>({eq:()=>({maybeSingle:()=>{
    requests++
    return new Promise(resolve=>{finish=resolve})
  }})})})
  const check=sync.poll()
  await sync.poll()
  assert.equal(requests,1)
  sync.save({tasks:['edit made during refresh']})
  finish({data:{revision:1,snapshot:{tasks:['remote snapshot']}}})
  await check
  assert.deepEqual(f.current(),{tasks:[]})
  assert.equal(await sync.flush(),true)
  assert.deepEqual(f.rows.get('owner').snapshot,{tasks:['edit made during refresh']})
  sync.close()
})
