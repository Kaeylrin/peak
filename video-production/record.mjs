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
  if (packet.method === 'Runtime.exceptionThrown') exceptions.push(packet.params.exceptionDetails.exception?.description??packet.params.exceptionDetails.text)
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
const movements=[]
let epoch=0
let x=1085,y=165
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const hold=seconds=>delay(seconds*1000)
const viewport={width:1280,height:660}
const frameRate=60

const target = (selector) => evaluate(`(() => {
  const element=document.querySelector(${JSON.stringify(selector)});
  if(!element)throw new Error('Missing target: '+${JSON.stringify(selector)});
  const bounds=element.getBoundingClientRect();
  return {x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2,
    visible:bounds.top>=18&&bounds.bottom<=${viewport.height-17}};
})()`)
const caption=async (text)=> {
  const start=Date.now()/1000-epoch
  const [title,instruction]=text.split('  /  ')
  captions.push({ start, title, instruction })
  console.log(title, start.toFixed(1))
}

const audioMonitor = `(() => {
  const connect = AudioNode.prototype.connect;
  const monitors = new WeakMap();
  window.peakTakes=[];
  AudioNode.prototype.connect = function(destination,...args) {
    const result = connect.call(this,destination,...args);
    const context = this.context;
    if(destination!==context.destination) return result;
    try {
      let take = monitors.get(context);
      if(!take) {
        const monitor=context.createMediaStreamDestination();
        const recorder=new MediaRecorder(monitor.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000});
        take={monitor,recorder,stream:monitor.stream,parts:[],epoch:Date.now()/1000};
        monitors.set(context,take);
        window.peakTakes.push(take);
        recorder.addEventListener('dataavailable',({data})=>{if(data.size)take.parts.push(data)});
        recorder.start(1000);
      }
      connect.call(this,take.monitor);
    } catch {}
    return result;
  };
})()`

async function saveRecording(parts, filename, count) {
  const file=openSync(join(out,filename),'w')
  try {
    for(let index=0;index<count;index++){
      const chunk=await evaluate(`new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result.slice(reader.result.indexOf('base64,')+7))
        reader.onerror=()=>reject(reader.error)
        reader.readAsDataURL(${parts}[${index}])
      })`,true)
      writeSync(file,Buffer.from(chunk,'base64'))
    }
  } finally {closeSync(file)}
}

async function startVideo() {
  const result=await send('Runtime.evaluate',{userGesture:true,awaitPromise:true,returnByValue:true,expression:`(async()=>{
    const stream=await navigator.mediaDevices.getDisplayMedia({
      video:{displaySurface:'browser',width:{ideal:${viewport.width}},height:{ideal:${viewport.height}},frameRate:{ideal:${frameRate},max:${frameRate}}},
      audio:false,preferCurrentTab:true,selfBrowserSurface:'include',monitorTypeSurfaces:'exclude',
    })
    const settings=stream.getVideoTracks()[0].getSettings()
    window.peakViewport={stream,parts:[]}
    if(settings.displaySurface!=='browser')throw Error('Select the Peak browser tab')
    return settings
  })()`})
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text)
  assert.equal(result.result.value.frameRate,frameRate)

  // Chrome opens a sharing indicator that changes the available tab height.
  // Size the window after it appears, then verify the captured pixels.
  await delay(600)
  const window=await send('Browser.getWindowForTarget')
  const [width,height]=await evaluate('[innerWidth,innerHeight]')
  await send('Browser.setWindowBounds',{windowId:window.windowId,bounds:{
    width:window.bounds.width+viewport.width-width,
    height:window.bounds.height+viewport.height-height,
  }})
  await until(()=>evaluate(`innerWidth===${viewport.width} && innerHeight===${viewport.height}`))
  await evaluate(`(async()=>{
    const video=document.createElement('video')
    video.srcObject=window.peakViewport.stream
    video.muted=true
    await video.play()
    let stable=0
    while(stable<3){
      const frame=await new Promise(resolve=>video.requestVideoFrameCallback((_,frame)=>resolve(frame)))
      stable=frame.width===${viewport.width}&&frame.height===${viewport.height}?stable+1:0
    }
    video.srcObject=null
  })()`,true)
  epoch=await evaluate(`(()=>{
    const {stream}=window.peakViewport
    const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:16000000})
    recorder.addEventListener('dataavailable',({data})=>{if(data.size)window.peakViewport.parts.push(data)})
    window.peakViewport.recorder=recorder
    const start=Date.now()/1000
    recorder.start(1000)
    return start
  })()`)
}

async function finishTake() {
  const segments=await evaluate(`Promise.all(window.peakTakes.map(async({recorder,stream,parts,epoch})=>{
    if(recorder.state!=='inactive')await new Promise(resolve=>{recorder.addEventListener('stop',resolve,{once:true});recorder.stop()})
    stream.getTracks().forEach(track=>track.stop())
    return {count:parts.length,epoch}
  }))`,true)
  const audio=[]
  for(let segment=0;segment<segments.length;segment++){
    const {count,epoch:start}=segments[segment]
    if(!count)continue
    const filename='tab-audio-'+segment+'.webm'
    await saveRecording(`window.peakTakes[${segment}].parts`,filename,count)
    audio.push({filename,offset:Math.max(0,start-epoch)})
  }
  return audio
}
async function move(tx,ty,held=false) {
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
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,buttons:held?1:0})
    if(progress<1)await delay(10)
  }
  span.end=Date.now()/1000-epoch
  movements.push(span)
}
async function press(selector, after=0.5, leftInset=null) {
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
    const clickX=leftInset===null?r.x:await evaluate(node+'.getBoundingClientRect().left+'+leftInset)
    await move(clickX,r.y)
    if(await isTarget())break
  }
  assert.ok(await isTarget(),'The visible click target moved or was obscured: '+selector)
  await hold(0.12)
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1})
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1})
  if(after)await hold(after)
}
async function chooseEnergy(scope, level) {
  const selector=scope+' .t-mslider-track'
  const {width,thumb}=await evaluate(`(()=>{
    const track=document.querySelector(${JSON.stringify(selector)})
    return {width:track.getBoundingClientRect().width,thumb:track.querySelector('.t-mslider-thumb').offsetWidth}
  })()`)
  await press(selector,.55,thumb/2+(width-thumb)*(level-1)/4)
}


async function typeText(words) {
  let charIndex=0
  for(const ch of words.join('')){
    await send('Input.insertText',{text:ch})
    await delay(ch==='\n'?155:ch===' '?85:46+((charIndex++*17)%31))
  }
}
async function dragBy(selector, distance) {
  let start=await target(selector)
  if(!start.visible||start.y+distance>viewport.height-8||start.y+distance<8){
    await evaluate('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",behavior:"smooth"})')
    await hold(.48)
    start=await target(selector)
  }
  await move(start.x,start.y)
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1})
  await move(start.x,start.y+distance,true)
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1})
  await hold(.56)
}
async function chooseTime(id, minute, drag=false) {
  await press('#'+id+'-picker',.4)
  if(drag)await dragBy('[data-wheel=minute] [aria-selected=true]',-36*minute)
  else await press('[data-wheel=minute] [data-value="'+minute+'"]',.4)
  await press('#overlay [data-act=apply-time]',.45)
}
try {
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Page.addScriptToEvaluateOnNewDocument',{source:audioMonitor})
  const window=await send('Browser.getWindowForTarget')
  await send('Browser.setWindowBounds',{windowId:window.windowId,bounds:{windowState:'normal'}})
  await send('Browser.setWindowBounds',{windowId:window.windowId,bounds:{width:viewport.width+16,height:viewport.height+152}})
  await send('Emulation.setLocaleOverride',{locale:'en_US'})
  const launch=new URL('#home',origin)
  launch.searchParams.set('recording',String(Date.now()))
  await send('Page.navigate',{url:launch.href})
  await until(()=>evaluate("!!document.querySelector('#preview-main .next')&&!document.documentElement.hasAttribute('data-peak-loading')"))
  if (await evaluate("localStorage.getItem('peak.v2')!==null")) throw Error('Use a fresh recording profile without any saved Peak data')
  assert.equal(await evaluate('document.documentElement.dataset.theme'),'light')
  await evaluate('document.fonts.ready.then(()=>true)',true)

  await startVideo()
  await caption('Peak  /  Plan around your energy, focus on one task, and review your day.')
  await hold(0.8)
  const float=await target('.f-energy')
  await move(float.x+65,float.y-42)
  await move(float.x-10,float.y+24)
  await hold(0.6)
  await caption('Navigate Peak  /  Jump to Features or Guide, or go straight to the workspace.')
  await press('.pill-nav a[href="#features"]',0.75)
  await press('.pill-nav a[href="#guide"]',0.75)
  await press('.pill-nav a[href="#app"]',0.85)
  await until(()=>evaluate("!!document.querySelector('[data-act=focus-add]')"))
  await caption('Today  /  Plan your day around the time you have.')
  await hold(1.35)
  await press('#page [data-act=focus-add]',0.3)
  await typeText(['Review',' adviser notes',' 30m'])
  await press('[data-form=add] button[type=submit]',1.1)
  await caption('Clock Speed  /  Move the slider to the energy level that fits.')
  await chooseEnergy('#page [data-energy-action="energy"]',3)


  await caption('Task weight  /  One bar is Light, two are Medium, and three are Heavy.')
  await press('#page .next [data-act=weight-task]',0.65)
  await press('#overlay [data-act=set-task-weight][data-v=light]',0.8)
  await caption('Task notes  /  Open Edit and keep a checklist beside your task.')
  await press('#page .task-row [data-act=edit-task]',0.4)

  await caption('Task details  /  Change the weight and use the toolbar to add a checklist.')
  await press('#edit-weight-trigger',0.40)
  await press('#edit-weight-options [data-value=medium]',0.40)
  await press('button[data-id=edit-note][data-v=heading2]',0.35)
  await typeText(['Review checklist','\n'])
  await press('button[data-id=edit-note][data-v=checklist]',0.35)
  await typeText(['Read adviser feedback'])
  await hold(0.52)
  await press('[data-form=edit] button[type=submit]',0.5)

  await caption('Reorder tasks  /  Drag a handle to move a task. The arrow buttons also work.')
  await press('#addin',0.25)
  await typeText(['Check references 15m light'])
  await press('[data-form=add] button[type=submit]',0.65)
  const rowDistance=await evaluate(`(()=>{
    const [first,second]=document.querySelectorAll('.t-reorder-item')
    return second.offsetTop-first.offsetTop
  })()`)
  await dragBy('.t-reorder-item:first-child [data-reorder-handle]',rowDistance)
  assert.match(await evaluate("document.querySelector('.t-reorder-item .ttl').textContent"),/Check references/)

  await caption('Notes  /  Create a standalone note. Peak saves as you write.')
  await press('#side [data-v=notes]',0.55)
  await press('#page [data-act=new-note]',0.35)
  await typeText(['Project outline'])
  await press('button[data-id=workspace-note][data-v=bullet]',0.35)
  await typeText(['Collect sources','\n- Sketch the draft'])
  await press('#notes-search',0.3)
  await typeText(['sources'])
  assert.match(await evaluate("document.getElementById('notes-list').textContent"),/Project outline/)
  await press('#side [data-v=today]',0.45)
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
  await caption('Choose a date  /  Roll the month, day, or year and confirm the date.')
  await press('#page [data-act=choose-date]',0.4)
  const neighboringDay=await evaluate("(()=>{const choice=document.querySelector('[data-wheel=day] [aria-selected=true]');return +(choice.nextElementSibling||choice.previousElementSibling).dataset.value})()")
  await press('[data-wheel=day] [data-value="'+neighboringDay+'"]',0.45)
  await press('#overlay [data-act=apply-date]',0.45)
  await press('#slot-task-trigger',0.36)
  await press('#slot-task-options button:last-child',0.4)
  assert.match(await evaluate("document.getElementById('slot-task-trigger').textContent"),/Send the revised outline/)
  await caption('Choose a time  /  Drag the time wheel and confirm the hour and minute.')
  await chooseTime('slot-time',4,true)
  assert.equal(await evaluate("document.getElementById('slot-time').value"),'09:04')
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
  await chooseEnergy('#overlay [data-energy-action="recheck"]',3)

  await caption('Review  /  See all-time totals, monthly focus, and session history.')
  await press('#side [data-v=review]',1.5)
  assert.equal(await evaluate("document.querySelector('#page h1').textContent"),'Review')
  await caption('Log past focus  /  Add work you completed outside Peak, then filter the history.')
  await press('#page [data-act=log-focus]',0.45)
  await typeText(['Read source articles'])
  await press('[data-act=choose-session-date]',0.45)
  const previous=await evaluate(`(()=>{
    const date=new Date()
    date.setDate(date.getDate()-1)
    return [date.getFullYear(),date.getMonth()+1,date.getDate()]
  })()`)
  for(const [index,column] of ['year','month','day'].entries()){
    const selector='[data-wheel='+column+'] [data-value="'+previous[index]+'"]'
    if(await evaluate('document.querySelector('+JSON.stringify(selector)+').getAttribute("aria-selected")==="false"'))await press(selector,0.42)
  }
  await press('#overlay [data-act=apply-date]',0.42)
  await chooseTime('session-start',15)
  await chooseTime('session-end',15)
  await press('[data-form=manual-focus] button[type=submit]',0.7)
  assert.match(await evaluate("document.getElementById('history-results').textContent"),/Read source articles/)
  await press('#history-source-trigger',0.45)
  await press('#history-source-options [data-value=manual]',0.65)
  await caption('Focus calendar  /  Pick a day in the last 16 weeks to see your logged focus.')
  await press('.heat-grid button[data-level="3"]',1.1)
  await caption('Settings  /  Adjust timers, appearance, and sound. Export a backup any time.')
  await press('#side [data-act=settings]',0.85)
  await press('#overlay [data-act=theme]',0.85)
  await press('#overlay [data-act=sound-preview]',0.65)
  await caption('Sound effects  /  Use the switch in Settings to turn interface sounds off or on.')
  await press('#overlay [data-act=effects]',0.8)
  await press('#overlay [data-act=effects]',0.7)
  await press('#overlay [data-act=close]',0.35)

  await caption('Throttle  /  On a low-energy day, bring lighter tasks forward.')
  await press('#side [data-v=today]',0.45)
  await chooseEnergy('#page [data-energy-action="energy"]',2)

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


  const {count,finish}=await evaluate(`(async()=>{
    const {recorder,stream,parts}=window.peakViewport
    const finish=Date.now()/1000
    await new Promise(resolve=>{recorder.addEventListener('stop',resolve,{once:true});recorder.stop()})
    stream.getTracks().forEach(track=>track.stop())
    return {count:parts.length,finish}
  })()`,true)
  const seconds=finish-epoch
  const video='viewport.webm'
  await saveRecording('window.peakViewport.parts',video,count)
  const audio=await finishTake()
  if(!audio.length)throw Error('The browser did not produce application audio')
  writeFileSync(join(out,'take.json'),JSON.stringify({captions,seconds,audio,movements,video},null,2)+'\n')
  console.log('One continuous browser take with native audio saved to '+out)
} finally {
  await evaluate(`[window.peakViewport,...(window.peakTakes||[])].forEach(take=>take?.stream.getTracks().forEach(track=>track.stop()))`).catch(()=>{})
  socket.close()
}
