import assert from 'node:assert/strict'
import { closeSync, mkdirSync, openSync, writeFileSync, writeSync } from 'node:fs'
import { join, resolve } from 'node:path'

const origin = new URL(process.env.PEAK_ORIGIN ?? 'http://localhost:5173/')
if (!['localhost', '127.0.0.1'].includes(origin.hostname)) throw Error('Record a local Peak server')
const cdp = process.env.PEAK_CDP ?? 'http://127.0.0.1:9223'
const [tab] = (await (await fetch(cdp+'/json/list')).json()).filter(item=>item.type==='page')
if(!tab)throw Error('Open a single blank tab in the isolated recording browser')
const out=resolve(process.argv[2] ?? 'video-production/work')
mkdirSync(out,{recursive:true})
const socket = new WebSocket(tab.webSocketDebuggerUrl)
await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }))
let commandId = 0
const responses = new Map()
const exceptions = []
socket.addEventListener('message', ({ data }) => {
  const packet = JSON.parse(data)
  if (packet.id) responses.get(packet.id)?.(packet)
  if (packet.method === 'Runtime.exceptionThrown') exceptions.push(packet.params.exceptionDetails.text)
})
function send(method, params = {}) {
  const id = ++commandId
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(method + ' timed out')), 8500)
    responses.set(id, ({ result, error }) => {
      clearTimeout(timer)
      responses.delete(id)
      if (error) reject(new Error(error.message))
      else resolve(result)
    })
    socket.send(JSON.stringify({ id, method, params }))
  })
}
async function evaluate(expression, awaitPromise = false) {
  const output = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise })
  if (output.exceptionDetails) throw new Error(output.exceptionDetails.exception?.description || output.exceptionDetails.text)
  return output.result.value
}
async function until(condition) {
  for (let tries = 0; tries < 80; tries++) {
    if (await condition()) return
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error('Timeout: ' + condition + ' ' + JSON.stringify(exceptions))
}
const captions=[]
const frames=[]
const movements=[]
const clicks=[]
let epoch=0
let x=1085,y=165
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const hold=seconds=>delay(seconds*1000)
socket.addEventListener('message',({data})=>{
  const packet=JSON.parse(data)
  if(packet.method!=='Page.screencastFrame')return
  const {sessionId,metadata,data:jpeg}=packet.params
  void send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  if(!epoch||!metadata.timestamp)return
  const filename='frame-'+String(frames.length).padStart(5,'0')+'.jpg'
  writeFileSync(join(out,filename),Buffer.from(jpeg,'base64'))
  frames.push({ filename, at:metadata.timestamp })
})

const target = (selector) => evaluate(`(() => {
  const element=document.querySelector(${JSON.stringify(selector)});
  if(!element)throw new Error('Missing target: '+${JSON.stringify(selector)});
  const bounds=element.getBoundingClientRect();
  return {x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2,
    visible:bounds.top>=22&&bounds.bottom<=700};
})()`)
const caption=async (text)=> {
  const start=await evaluate('(performance.now()-window.peakTake.start)/1000')
  const [title,instruction]=text.split('  /  ')
  captions.push({ start, title, instruction })
  console.log(title, start.toFixed(1))
}

async function recordingWindow() {
  try {
    return await send('Browser.getWindowForTarget',{targetId:tab.id})
  } catch (error) {
    if (!error.message.includes('Browser window not found')) throw error
    // Some headless builds register a browser window only after the first capture.
    const probe=await send('Runtime.evaluate',{
      expression:`(async()=>{
        const stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false,preferCurrentTab:true})
        const surface=stream.getVideoTracks()[0]?.getSettings().displaySurface
        stream.getTracks().forEach(track=>track.stop())
        return surface
      })()`,
      awaitPromise:true,userGesture:true,returnByValue:true,
    })
    if (probe.result?.value!=='browser') throw error
    return send('Browser.getWindowForTarget',{targetId:tab.id})
  }
}

async function startTake() {
  const result=await send('Runtime.evaluate',{
    expression:`(async()=>{
      const stream=await navigator.mediaDevices.getDisplayMedia({
        video:{frameRate:{ideal:60}},
        audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},
        preferCurrentTab:true,
      })
      const videoTrack=stream.getVideoTracks()[0]
      const initial=videoTrack?.getSettings()
      const audio=stream.getAudioTracks()[0]
      if(initial?.displaySurface!=='browser'||!audio?.label.toLowerCase().includes('tab audio')) {
        stream.getTracks().forEach(track=>track.stop())
        throw Error('Expected an isolated browser tab with tab audio')
      }
      videoTrack.stop()
      const type='audio/webm;codecs=opus'
      const recorder=new MediaRecorder(new MediaStream([audio]),{mimeType:type,audioBitsPerSecond:192000})
      const parts=[]
      window.peakTake={recorder,stream,parts,start:0}
      recorder.addEventListener('dataavailable',(event)=>{if(event.data.size)parts.push(event.data)})
      await new Promise((resolve,reject)=>{
        recorder.addEventListener('start',()=>{window.peakTake.start=performance.now();resolve()},{once:true})
        recorder.addEventListener('error',event=>reject(event.error),{once:true})
        recorder.start(1000)
      })
      return {epoch:(performance.timeOrigin+window.peakTake.start)/1000,audio:audio.getSettings()}
    })()`,
    awaitPromise:true,userGesture:true,returnByValue:true,
  })
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function finishTake() {
  const count=await evaluate(`(async()=>{
    const {recorder,stream,parts}=window.peakTake
    await new Promise(resolve=>{recorder.addEventListener('stop',resolve,{once:true});recorder.stop()})
    stream.getTracks().forEach(track=>track.stop())
    return parts.length
  })()`,true)
  const file=openSync(join(out,'tab-audio.webm'),'w')
  try {
    for(let index=0;index<count;index++){
      const chunk=await evaluate(`new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result.slice(reader.result.indexOf('base64,')+7))
        reader.onerror=()=>reject(reader.error)
        reader.readAsDataURL(window.peakTake.parts[${index}])
      })`,true)
      writeSync(file,Buffer.from(chunk,'base64'))
    }
  } finally {closeSync(file)}
}
async function move(tx,ty) {
  const sx=x,sy=y
  const started=performance.now()
  const duration=Math.max(265,Math.min(560,Math.hypot(tx-sx,ty-sy)*0.58))
  const span={start:Date.now()/1000-epoch,from:[sx,sy],to:[tx,ty],end:0}
  let progress=0
  while(progress<1){
    progress=Math.min(1,(performance.now()-started)/duration)
    const eased=progress*progress*(3-2*progress)
    x=sx+(tx-sx)*eased
    y=sy+(ty-sy)*eased
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y})
    if(progress<1)await delay(10)
  }
  span.end=Date.now()/1000-epoch
  movements.push(span)
}
async function press(selector, after=0.5, leftInset=0) {
  const node='document.querySelector('+JSON.stringify(selector)+')'
  await until(()=>evaluate('Boolean('+node+')'))
  const isTarget=()=>evaluate(node+'.contains(document.elementFromPoint('+x+','+y+'))')
  for(let attempt=0;attempt<3;attempt++){
    let r=await target(selector)
    if(!r.visible||attempt){
      await evaluate(node+'.scrollIntoView({block:"center",behavior:"smooth"})')
      await delay(460)
      r=await target(selector)
    }
    const clickX=leftInset?await evaluate(node+'.getBoundingClientRect().left+'+leftInset):r.x
    await move(clickX,r.y)
    if(await isTarget())break
  }
  assert.ok(await isTarget(),'The visible click target moved or was obscured: '+selector)
  await hold(0.12)
  clicks.push({at:Date.now()/1000-epoch,x,y})
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1})
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1})
  if(after)await hold(after)
}


async function typeText(words) {
  let charIndex=0
  for(const ch of words.join('')){
    await send('Input.insertText',{text:ch})
    await delay(ch==='\n'?155:ch===' '?85:46+((charIndex++*17)%31))
  }
}
async function typeTime() {
  for (const character of '0930a') {
    const digit=character!=='a'
    const key={key:character,code:digit?'Digit'+character:'KeyA',windowsVirtualKeyCode:digit?character.charCodeAt(0):65}
    await send('Input.dispatchKeyEvent',{type:'keyDown',...key,text:character,unmodifiedText:character})
    await send('Input.dispatchKeyEvent',{type:'keyUp',...key})
    await delay(125)
  }
}
try {
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1.375,mobile:false,screenWidth:1280,screenHeight:720})
  await send('Emulation.setLocaleOverride',{locale:'en_US'})
  await send('Page.navigate',{url:new URL('#home',origin).href})
  await until(()=>evaluate("!!document.querySelector('#preview-main .next')&&!document.documentElement.hasAttribute('data-peak-loading')"))
  const {windowId}=await recordingWindow()
  await send('Browser.setWindowBounds',{windowId,bounds:{width:1822,height:1184}})
  if (await evaluate("localStorage.getItem('peak.v2')!==null")) throw Error('Use a fresh recording profile without any saved Peak data')
  await evaluate('document.fonts.ready.then(()=>true)',true)

  const tracks=await startTake()
  epoch=tracks.epoch
  await send('Page.startScreencast',{format:'jpeg',quality:93,maxWidth:1760,maxHeight:990,everyNthFrame:1})
  await until(()=>frames.length>0)
  await caption('Peak  /  Plan around your energy, focus on one task, and review your day.')
  await hold(0.8)
  await press('#landing .pill-nav [data-act=theme]',0.65)
  const float=await target('.f-energy')
  await move(float.x+65,float.y-42)
  await move(float.x-10,float.y+24)
  await hold(0.6)
  await press('.hero .ctas a.primary',0.85)
  await until(()=>evaluate("!!document.querySelector('[data-act=focus-add]')"))
  await caption('Today  /  Plan your day around the time you have.')
  await hold(1.35)
  await press('#page [data-act=focus-add]',0.3)
  await typeText(['Review',' adviser notes',' 30m'])
  await press('[data-form=add] button[type=submit]',1.1)
  await caption('Clock Speed  /  Check in to get a task that fits your energy.')
  await press('#page [data-act=energy][data-n="3"]',0.9)


  await caption('Task weight  /  One bar is Light, two are Medium, and three are Heavy.')
  await press('#page .next [data-act=weight-task]',0.65)
  await press('#overlay [data-act=set-task-weight][data-v=light]',0.8)
  await caption('Task notes  /  Open Edit and keep a checklist beside your task.')
  await press('#page .task-row [data-act=edit-task]',0.4)

  await caption('Task details  /  Change the weight in the accordion or add a checklist.')
  await press('#edit-weight-trigger',0.40)
  await press('#edit-weight-options [data-value=medium]',0.40)
  await press('#edit-note',0.35)
  await typeText(['## Review checklist','\n- [ ] Read adviser feedback','\n- [ ] Update the outline'])
  await hold(0.52)
  await press('[data-form=edit] button[type=submit]',0.5)
  await caption('Quick Capture  /  Jot down ideas and send them to your Backlog.')
  await press('#page [data-act=capture]',0.45)
  await typeText(['Send',' the revised outline'])
  await press('[data-form=capture] button[type=submit]',0.45)
  await press('[data-act=capture-task][data-target=backlog]',0.55)
  await press('#overlay [data-act=close]',0.45)
  await press('#side [data-v=backlog]',0.65)
  await caption('Backlog  /  Search saved work and narrow it by task weight.')
  await press('#backlog-search',0.2)
  await typeText(['revised'])
  await hold(0.6)
  assert.match(await evaluate("document.getElementById('backlog-count').textContent"),/^1 of /)

  await caption('Energy Map  /  Spot patterns in your check-ins and plan a time to work.')
  await press('#side [data-v=energy-map]',0.7)
  await press('#slot-task-trigger',0.36)
  await press('#slot-task-options button:last-child',0.4)
  assert.match(await evaluate("document.getElementById('slot-task-trigger').textContent"),/Send the revised outline/)
  await press('#slot-time',0.25,15)
  await typeTime()
  assert.equal(await evaluate("document.getElementById('slot-time').value"),'09:30')
  await hold(0.45)
  await press('[data-form=schedule] button[type=submit]',0.95)
  assert.ok(await evaluate("!!document.querySelector('[data-act=unschedule]')"))
  await press('#side [data-v=today]',0.4)

  await caption('Daily habits  /  Add a small habit and check it off.')
  await press('#habit-in',0.2)
  await typeText(['Read 10 pages'])
  await press('[data-form=habit] button',0.4)
  await press('#page [data-act=habit]',0.7)

  await caption('Focus Music  /  Preview tracks and play them while working.')
  await press('#music-slot [data-next-track]',0.65)
  await press('#music-slot [data-next-track]',0.65)

  await caption('Focus timer  /  Start a session, park a thought, or take a pause.')
  await press('#page .next [data-act=start10]',0.7)
  await press('#parkin',0.2)
  await typeText(['Check the deadline'])
  await press('[data-form=park] button',0.55)
  await press('#overlay [data-act=pause]',0.55)
  await press('#overlay [data-act=pause]',0.5)
  await press('[data-act=minimize-focus]',0.5)

  await caption('Pipeline  /  Follow a task through focus, cooldown, and completion.')
  await press('#side [data-v=pipeline]',0.75)
  await press('#page [data-act=resume-focus]',0.55)
  await press('#overlay [data-act=end]',0.55)
  await press('#overlay [data-act=outcome][data-o=done]',0.65)
  await press('#overlay [data-act=skip-break]',0.55)
  await press('#overlay [data-act=recheck][data-n="3"]',0.7)

  await caption('Review  /  Check your focus history and weekly benchmark.')
  await press('#side [data-v=review]',2.25)
  assert.equal(await evaluate("document.querySelector('#page h1').textContent"),'Review')
  await caption('Settings  /  Adjust timers, appearance, and sound. Export a backup any time.')
  await press('#side [data-act=settings]',0.85)
  await press('#overlay [data-act=theme]',0.85)
  await press('#overlay [data-act=sound-preview]',0.65)
  await press('#overlay [data-act=close]',0.35)

  await caption('Throttle  /  On a low-energy day, bring lighter tasks forward.')
  await press('#side [data-v=today]',0.45)
  await press('#page [data-act=energy][data-n="2"]',0.95)

  await caption('End day  /  Write a reflection and decide what carries over.')
  await press('#page [data-act=shutdown]',0.5)
  await press('#refl',0.25)
  await typeText(['One short session helped me get started.'])
  await hold(0.65)
  await press('#overlay [data-act=shut-confirm][data-m=keep]',1.7)
  await caption('Workspace ready  /  Your plan, habits, and focus history stay in this browser.')
  await hold(3)
  assert.ok(await evaluate("document.querySelector('#page').textContent.includes('Day closed')"))
  assert.deepEqual(exceptions,[])


  const seconds=await evaluate('(performance.now()-window.peakTake.start)/1000')
  await send('Page.stopScreencast')
  await finishTake()
  const concat=['ffconcat version 1.0']
  let start=epoch
  for(let index=0;index<frames.length;index++){
    const {filename}=frames[index]
    const end=frames[index+1]?.at??epoch+seconds
    const duration=end-start
    if(duration<=0)continue
    concat.push("file '"+filename+"'",'option framerate 1000','duration '+duration.toFixed(6))
    start=end
  }
  concat.push("file '"+frames.at(-1).filename+"'",'option framerate 1000')
  writeFileSync(join(out,'viewport.ffconcat'),concat.join('\n')+'\n')
  writeFileSync(join(out,'take.json'),JSON.stringify({captions,seconds,tracks,movements,clicks},null,2)+'\n')
  console.log(frames.length+' browser frames with native audio and interaction timings saved to '+out)
} finally {
  await evaluate('window.peakTake?.stream.getTracks().forEach(track=>track.stop())').catch(()=>{})
  socket.close()
}
