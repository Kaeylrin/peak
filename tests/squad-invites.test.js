import test from 'node:test'
import assert from 'node:assert/strict'
import { joinSquadInvite, parseSquadInvite } from '../src/squad-invites.js'

test('accepts links, legacy tokens, and six-character invite codes', () => {
  const token = '12345678-1234-1234-1234-123456789abc'
  assert.deepEqual(parseSquadInvite('https://peak.example/#squad?invite='+token), {type:'token',value:token})
  assert.deepEqual(parseSquadInvite(token), {type:'token',value:token})
  for (const code of ['PEAK-ABCDEF', 'PEAK-123456', 'peak-a1b2c3']) {
    assert.deepEqual(parseSquadInvite(' '+code+' '), {type:'code',value:code.toUpperCase()})
  }
  for (const value of ['PEAK-ABC', 'PEAK-ABCDEF7', 'PEAK-AB CD1', '']) assert.equal(parseSquadInvite(value), null)
})

test('joins links and codes and preserves server errors', async () => {
  const calls=[]
  const client={rpc:async(name,args)=>{calls.push({name,args});return {data:name==='peak_join'?'squad-1':{squad_id:'squad-2'},error:null}}}
  assert.equal(await joinSquadInvite(client,{type:'token',value:'token'}),'squad-1')
  assert.equal(await joinSquadInvite(client,{type:'code',value:'PEAK-ABC123'}),'squad-2')
  assert.deepEqual(calls,[{name:'peak_join',args:{invite:'token'}},{name:'peak_join_code',args:{invite_code:'PEAK-ABC123'}}])
  await assert.rejects(joinSquadInvite({rpc:async()=>({data:{error:'Invite expired'},error:null})},{type:'code',value:'PEAK-ABC123'}),/Invite expired/)
  await assert.rejects(joinSquadInvite({rpc:async()=>({data:null,error:Error('Network error')})},{type:'token',value:'token'}),/Network error/)
})
