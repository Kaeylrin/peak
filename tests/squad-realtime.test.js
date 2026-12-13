import test from 'node:test'
import assert from 'node:assert/strict'
import { createSquadRealtime } from '../src/squad-realtime.js'

test('subscribes privately, refreshes on reconnect, and ignores old squad events', () => {
  const channels=[], removed=[]
  const client={
    channel(name,options){
      const entry={name,options,on(_type,_filter,callback){this.change=callback;return this},subscribe(callback){this.status=callback;return this}}
      channels.push(entry);return entry
    },
    removeChannel(channel){removed.push(channel)},
  }
  let changes=0
  const realtime=createSquadRealtime(client,()=>changes++)
  realtime.select('one')
  assert.deepEqual(channels[0].options,{config:{private:true}})
  channels[0].status('SUBSCRIBED');channels[0].change()
  assert.equal(changes,2)
  realtime.select('one');assert.equal(channels.length,1)
  realtime.select('two');channels[0].change();channels[0].status('SUBSCRIBED')
  assert.equal(changes,2);assert.equal(removed.length,1)
  channels[1].change();assert.equal(changes,3)
  realtime.close();channels[1].change();assert.equal(changes,3)
})
