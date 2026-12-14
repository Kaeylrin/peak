import assert from 'node:assert/strict'
import { closeSync, mkdirSync, openSync, readFileSync, writeFileSync, writeSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createFrameCapture, offlineAudio } from './frame-capture.mjs'
import { loadEnv } from 'vite'
import { squadRecordingFixture } from './squad-fixture.mjs'

const origin = new URL(process.env.PEAK_ORIGIN ?? 'http://localhost:5173/')
if (!['localhost', '127.0.0.1'].includes(origin.hostname)) throw Error('Record a local Peak server')
const cdp = process.env.PEAK_CDP ?? 'http://127.0.0.1:9223'
const [tab] = (await (await fetch(cdp+'/json/list')).json()).filter(item=>item.type==='page')
if(!tab)throw Error('Open a single blank tab in the isolated recording browser')
const out=resolve(process.argv[2] ?? 'video-production/work')
const notesScene=process.env.PEAK_SCENE==='notes'
const squadScene=process.env.PEAK_SCENE==='squad'
mkdirSync(out,{recursive:true})
const socket = new WebSocket(tab.webSocketDebuggerUrl)
await new Promise(resolve => socket.addEventListener('open', resolve, { once: true }))
let commandId = 0
const responses = new Map()
const exceptions = []
let budgetExpired
socket.addEventListener('message', ({ data }) => {
  const packet = JSON.parse(data)
  if (packet.method === 'Emulation.virtualTimeBudgetExpired') budgetExpired?.()
  if (packet.id) responses.get(packet.id)?.(packet)
  if (packet.method === 'Runtime.exceptionThrown') exceptions.push(packet.params.exceptionDetails.exception?.description??packet.params.exceptionDetails.text)
})
function send(method, params = {}, timeout = 8500) {
  const id = ++commandId
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(method + ' timed out')), timeout)
    responses.set(id, ({ result, error }) => {
      clearTimeout(timer)
      responses.delete(id)
      if (error) reject(new Error(error.message))
      else resolve(result)
    })
    socket.send(JSON.stringify({ id, method, params }))
  })
}
async function evaluate(expression, awaitPromise = false, timeout) {
  const output = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise }, timeout)
  if (output.exceptionDetails) throw new Error(output.exceptionDetails.exception?.description || output.exceptionDetails.text)
  return output.result.value
}
async function until(condition) {
  for (let tries = 0; tries < 80; tries++) {
    if (await condition()) return
    await delay(100)
  }
  throw new Error('Timeout: ' + condition + ' ' + JSON.stringify(exceptions))
}
const captions=[]
const movements=[]
let take
let x=1085,y=165
const delay=ms=>take?take.advance(ms):new Promise(resolve=>setTimeout(resolve,ms))
const hold=seconds=>delay(seconds*1000)
const viewport={width:1920,height:990}
const frameRate=60
const checkpoint=()=>writeFileSync(join(out,'trace.json'),JSON.stringify({captions,movements,seconds:take.seconds()})+'\n')

const target = (selector) => evaluate(`(() => {
  const element=document.querySelector(${JSON.stringify(selector)});
  if(!element)throw new Error('Missing target: '+${JSON.stringify(selector)});
  const bounds=element.getBoundingClientRect();
  return {x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2,
    visible:bounds.top>=18&&bounds.bottom<=${viewport.height-17}};
})()`)
const caption=async (text)=> {
  const start=take.seconds()
  const [title,instruction]=text.split('  /  ')
  captions.push({ start, title, instruction })
  checkpoint()
  console.log(title, start.toFixed(1))
}

async function finishAudio() {
  const result=await evaluate(`(async()=>{
    const context=window.peakAudio;
    if(!context)throw new Error('Peak did not schedule any app sounds');
    window.peakAudioBuffer=await context.startRendering();
    return {offset:(context.started-window.peakRecordingStart)/1000};
  })()`,true,120000)
  const filename='app-cues.wav'
  const sampleRate=48000
  const samples=Math.ceil((take.seconds()-result.offset)*sampleRate)
  const header=Buffer.alloc(44)
  header.write('RIFF');header.writeUInt32LE(samples*4+36,4);header.write('WAVEfmt ',8)
  header.writeUInt32LE(16,16);header.writeUInt16LE(1,20);header.writeUInt16LE(2,22)
  header.writeUInt32LE(sampleRate,24);header.writeUInt32LE(sampleRate*4,28)
  header.writeUInt16LE(4,32);header.writeUInt16LE(16,34);header.write('data',36)
  header.writeUInt32LE(samples*4,40)
  const fd=openSync(join(out,filename),'w')
  try{
    writeSync(fd,header)
    for(let at=0;at<samples;at+=65536){
      const chunk=await evaluate(`(()=>{
        const audio=window.peakAudioBuffer;
        const left=audio.getChannelData(0),right=audio.getChannelData(1);
        const pcm=new Int16Array(${Math.min(65536,samples-at)*2});
        for(let frame=0;frame<pcm.length/2;frame++){
          for(const [channel,data] of [left,right].entries()){
            pcm[frame*2+channel]=Math.round(32767*Math.min(1,Math.max(-1,data[${at}+frame])));
          }
        }
        const bytes=new Uint8Array(pcm.buffer);
        let binary='';
        for(let index=0;index<bytes.length;index+=16384)binary+=String.fromCharCode(...bytes.subarray(index,index+16384));
        return btoa(binary);
      })()`)
      writeSync(fd,Buffer.from(chunk,'base64'))
    }
  }finally{closeSync(fd)}
  return [{filename,offset:Math.max(0,result.offset)}]
}

async function input(method,params) {
  const acknowledged=send('Input.'+method,params)
  await delay(1000/frameRate)
  await acknowledged
}

async function move(tx,ty,held=false) {
  const sx=x,sy=y
  const started=take.seconds()
  const duration=Math.max(265,Math.min(560,Math.hypot(tx-sx,ty-sy)*0.58))
  const span={start:started,from:[sx,sy],to:[tx,ty],end:0}
  if(squadScene){
    await delay(duration)
    x=tx;y=ty
    await input('dispatchMouseEvent',{type:'mouseMoved',x,y,buttons:0})
    span.end=take.seconds()
    movements.push(span)
    checkpoint()
    return
  }
  let progress=0
  while(progress<1){
    progress=Math.min(1,(take.seconds()-started)*1000/duration)
    const eased=progress*progress*(3-2*progress)
    x=sx+(tx-sx)*eased
    y=sy+(ty-sy)*eased
    await input('dispatchMouseEvent',{type:'mouseMoved',x,y,buttons:held?1:0})
  }
  span.end=take.seconds()
  movements.push(span)
  checkpoint()
}
async function scrollSquadTarget(node, block='center'){
  const {from,to}=await evaluate(`(()=>{
    const bounds=${node}.getBoundingClientRect()
    const target=scrollY+bounds.top-(${JSON.stringify(block)}==='end'?innerHeight-bounds.height:(innerHeight-bounds.height)/2)
    return {from:scrollY,to:Math.max(0,Math.min(target,document.documentElement.scrollHeight-innerHeight))}
  })()`)
  for(let frame=1;frame<=24;frame++){
    const progress=frame/24
    const eased=progress*progress*(3-2*progress)
    await evaluate('window.scrollTo({top:'+String(from+(to-from)*eased)+',behavior:"instant"})')
    await delay(1000/frameRate)
  }
}
async function press(selector, after=0.5, leftInset=null) {
  const node='document.querySelector('+JSON.stringify(selector)+')'
  await until(()=>evaluate('Boolean('+node+')'))
  const isTarget=()=>evaluate(node+'.contains(document.elementFromPoint('+x+','+y+'))')
  for(let attempt=0;attempt<3;attempt++){
    let r=await target(selector)
    if(!r.visible||attempt){
      if(squadScene)await scrollSquadTarget(node)
      else{
        await evaluate(node+'.scrollIntoView({block:"center",behavior:"smooth"})')
        await delay(460)
      }
      r=await target(selector)
    }
    const clickX=leftInset===null?r.x:await evaluate(node+'.getBoundingClientRect().left+'+leftInset)
    await move(clickX,r.y)
    if(await isTarget())break
  }
  assert.ok(await isTarget(),'The visible click target moved or was obscured: '+selector)
  await hold(0.12)
  await input('dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1})
  await input('dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1})
  if(after)await hold(after)
}
async function chooseEnergy(scope, level) {
  const selector=scope+' .t-mslider-track'
  const {width,thumb}=await evaluate(`(()=>{
    const track=document.querySelector(${JSON.stringify(selector)})
    return {width:track.getBoundingClientRect().width,thumb:track.querySelector('.t-mslider-thumb').getBoundingClientRect().width}
  })()`)
  await press(selector,.55,thumb/2+(width-thumb)*(level-1)/4)
}


async function typeText(words) {
  let charIndex=0
  for(const ch of words.join('')){
    await input('insertText',{text:ch})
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
  await input('dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1})
  await move(start.x,start.y+distance,true)
  await input('dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1})
  await hold(.56)
}
async function chooseTime(id, minute, drag=false) {
  await press('#'+id+'-picker',.4)
  if(drag)await dragBy('[data-wheel=minute] [aria-selected=true]',-36*minute)
  else await press('[data-wheel=minute] [data-value="'+minute+'"]',.4)
  await press('#overlay [data-act=apply-time]',.45)
}
async function recordNotesScene(){
  await caption('Notes  /  Write in one document. Your changes save automatically.')
  await press('#side [data-v=notes]',.55)
  await press('#page [data-act=new-note]',.35)
  await typeText(['Project outline'])
  await press('button[data-id=workspace-note][data-v=bullet]',.35)
  await typeText(['Collect sources','\n- Sketch the draft'])
  await caption('Read your note  /  Switch to Read for a clean, formatted document.')
  await press('[data-act=note-mode][data-v=read]',1.2)
  await press('#notes-search',.3)
  await typeText(['sources'])
  assert.match(await evaluate("document.getElementById('notes-list').textContent"),/Project outline/)
  await press('[data-act="clear-field"][data-id="notes-search"]',.45)
  await press('[data-act="clear-field"][data-id="notes-search"]',.4)
  await press('#side [data-v=today]',.45)
}
async function recordSquadScene(){
  const form=name=>'[data-squad-form="'+name+'"]'
  const action=name=>'[data-squad-action="'+name+'"]'
  const submit=name=>form(name)+' button[type=submit]'
  await caption('Create a Squad  /  Start a shared space for a project or study group.')
  await hold(1)
  await press(form('create')+' input',.15)
  await typeText(['Field Notes'])
  await press(submit('create'),.8)
  await until(()=>evaluate("document.querySelector('.squad-content h2')?.textContent==='Field Notes'"))
  await caption('Add shared work  /  A new board task starts in Queue.')
  await press(form('item')+' input',.15)
  await typeText(['Review field notes'])
  await press(submit('item'),.7)
  assert.match(await evaluate("document.querySelector('[data-squad-items]').textContent"),/Review field notes/)
  await caption('Move a task  /  Move work into In progress as teammates get started.')
  await press(action('stage')+'[data-value=working]',.8)
  assert.match(await evaluate("document.querySelector('.squad-board section:nth-child(2)').textContent"),/Review field notes/)
  await caption('Group focus  /  The owner starts one countdown for the whole Squad.')
  await press(submit('timer'),1.65)
  assert.equal(await evaluate("document.querySelector('[data-group-clock]').dataset.state"),'running')
  await press(action('stop'),.65)
  assert.equal(await evaluate("document.querySelector('[data-group-clock]').dataset.state"),'ready')
  await caption('Profile privacy  /  Choose what teammates see. Focus minutes and active status are optional.')
  await press(action('profile'),1)
  await until(()=>evaluate("Boolean(document.querySelector('[data-squad-form=profile]'))"))
  await press(form('profile')+' input[name=stats]',.6)
  await press(submit('profile'),.65)
  await caption('Invite a teammate  /  Share a single-use link or code. Both expire after 24 hours.')
  await press(action('back'),.65)
  await press(action('invite'),1.5)
  assert.equal(await evaluate("document.querySelector('[aria-label=\"Invite code\"]').value"),'PEAK-7K2M9Q')
  const code=await target(action('copy-code'))
  await move(code.x,code.y)
  await hold(2.6)
}
try {
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Page.addScriptToEvaluateOnNewDocument',{source:offlineAudio})
  if(squadScene){
    const configured=process.env.VITE_SUPABASE_URL??loadEnv('development',process.cwd(),'VITE_').VITE_SUPABASE_URL
    if(!configured)throw Error('The recording app needs a Supabase URL to enable Squad.')
    const api=new URL(configured)
    const key='sb-'+api.hostname.split('.')[0]+'-auth-token'
    await send('Network.enable')
    await send('Network.setBlockedURLs',{urls:[api.origin+'/*','wss://'+api.host+'/*']})
    await send('Page.addScriptToEvaluateOnNewDocument',{source:'('+squadRecordingFixture.toString()+')('+JSON.stringify(api.origin)+','+JSON.stringify(key)+')'})
  }
  if(notesScene){
    const fixture=JSON.parse(readFileSync(process.env.PEAK_SCENE_FIXTURE,'utf8'))
    await send('Page.addScriptToEvaluateOnNewDocument',{source:'localStorage.setItem("peak.v2",'+JSON.stringify(JSON.stringify(fixture))+');localStorage.setItem("peak.theme","light");'})
  }
  await send('Emulation.setDeviceMetricsOverride',{
    width:viewport.width,height:viewport.height,deviceScaleFactor:1,mobile:false,
  })
  await send('Emulation.setLocaleOverride',{locale:'en_US'})
  const launch=new URL(squadScene?'#squad':notesScene?'#today':'#home',origin)
  launch.searchParams.set('recording',String(Date.now()))
  await send('Page.navigate',{url:launch.href})
  await until(()=>evaluate(squadScene?"!!document.querySelector('[data-squad-form=create]')":"!!document.querySelector('#preview-main .next')&&!document.documentElement.hasAttribute('data-peak-loading')"))
  if (!notesScene&&await evaluate("localStorage.getItem('peak.v2')!==null")) throw Error('Use a fresh recording profile without any saved Peak data')
  assert.equal(await evaluate('document.documentElement.dataset.theme'),'light')
  await evaluate('document.fonts.ready.then(()=>true)',true)

  await evaluate(`(()=>{
    const style=document.createElement('style');
    style.textContent=${JSON.stringify(squadScene?'html{zoom:1.2}':'html{zoom:1.5} a[href="#squad"],a[href="#account"]{display:none!important}')};
    document.head.append(style);
  })()`)
  if(notesScene){
    x=506.5;y=891.90625
    for(let frame=0;frame<8;frame++){await send('HeadlessExperimental.beginFrame');await delay(60)}
    await evaluate("window.scrollTo({top:scrollY+document.querySelector('.today-plan').getBoundingClientRect().top-353.90625,behavior:'instant'})")
    await send('HeadlessExperimental.beginFrame')
  }
  take=await createFrameCapture({
    send,waitForBudget:()=>new Promise(resolve=>{budgetExpired=resolve}),viewport,frameRate,out,
  })
  await evaluate('window.peakRecordingStart=performance.now()')
  await delay(34)
  if(squadScene){
    await recordSquadScene()
  }else if(notesScene){
    await recordNotesScene()
  }else{
  await caption('Peak  /  Plan around your energy, focus on one task, and review your day.')
  await hold(0.8)
  const float=await target('.f-energy')
  await move(float.x+65,float.y-42)
  await move(float.x-10,float.y+24)
  await hold(0.6)
  await caption('Workspace preview  /  The three stacked cards preview Today, Pipeline, and Review.')
  await evaluate("window.scrollTo({top:document.querySelector('.stack').getBoundingClientRect().top+scrollY-98,behavior:'smooth'})")
  await hold(1.25)
  await caption('Navigate Peak  /  Jump to Features or Guide, or go straight to the workspace.')
  await press('.pill-nav a[href="#features"]',0.75)
  await press('.pill-nav a[href="#guide"]',0.75)
  await press('.pill-nav a[href="#app"]',0.85)
  await until(()=>evaluate("!!document.querySelector('[data-act=focus-add]')"))
  await caption('Workspace Guide  /  Read the lessons in a dialog without leaving your workspace.')
  await press('#side a[href="#guide"]',.75)
  assert.ok(await evaluate("document.querySelector('#overlay .guide-sheet')!==null"))
  await press('#overlay details:nth-child(3) summary',.8)
  await press('#overlay [data-act=close]',.65)
  assert.ok(await evaluate("document.querySelector('#overlay video').paused"))
  await caption('Today  /  Plan your day around the time you have.')
  await hold(.8)
  await press('#page [data-act=focus-add]',0.3)
  await press('[data-form=add] button[type=submit]',0.55)
  assert.equal(await evaluate("document.getElementById('addin').getAttribute('aria-invalid')"),'true')
  await typeText(['Review',' adviser notes',' 30m'])
  await press('[data-form=add] button[type=submit]',1.1)
  await caption('Clock Speed  /  Move the slider to the energy level that fits.')
  await chooseEnergy('#page [data-energy-action="energy"]',3)
  await caption('Default session  /  Change the preset without interrupting your plan.')
  await press('#page .focus-presets [data-n="15"]',.45)
  assert.match(await evaluate("document.querySelector('#page [data-next-duration]').textContent"),/15 min/)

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
    return second.getBoundingClientRect().top-first.getBoundingClientRect().top
  })()`)
  await dragBy('.t-reorder-item:first-child [data-reorder-handle]',rowDistance)
  assert.match(await evaluate("document.querySelector('.t-reorder-item .ttl').textContent"),/Check references/)

  await recordNotesScene()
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
  await press('#page [data-act="filter"][data-f="medium"]',.4)
  await press('#page [data-act="filter"][data-f="all"]',.35)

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

  await caption('Focus Music  /  Browse tracks here. Press Play to listen while you work.')
  await press('#music-slot [data-next-track]',0.65)
  await press('#music-slot [data-next-track]',0.65)
  await caption('Music controls  /  Choose a track with Next. Press Play when you are ready to listen.')
  const musicPlay=await target('#music-slot .music-play')
  await move(musicPlay.x,musicPlay.y)
  await hold(1.2)

  await caption('Focus timer  /  Start a session, park a thought, or take a pause.')
  await press('#page .next [data-act=start10]',0.7)
  await press('#parkin',0.2)
  await typeText(['Check the deadline'])
  await press('[data-form=park] button',0.55)
  await press('#overlay [data-act=pause]',0.55)
  await press('#overlay [data-act=pause]',0.5)
  await press('#overlay [data-act=add5]',0.45)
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
  const effects=await target('#overlay [data-act=effects]')
  await move(effects.x,effects.y)
  await hold(1.5)
  await caption('Keep a backup  /  Export your workspace as JSON, or restore it from a saved file.')
  for(const selector of ['#overlay [data-act=export]','#overlay [data-act=import]']){
    const {x,y}=await target(selector)
    await move(x,y)
    await hold(.65)
  }
  await press('#overlay [data-act=close]',0.35)

  await caption('Throttle  /  On a low-energy day, bring lighter tasks forward.')
  await press('#side [data-v=today]',0.45)
  await chooseEnergy('#page [data-energy-action="energy"]',2)
  await press('#page [data-act=show-plan]',.45)
  await press('#page [data-act=show-plan]',.45)

  await caption('End day  /  Write a reflection and decide what carries over.')
  await press('#page [data-act=shutdown]',0.5)
  await press('#refl',0.25)
  await typeText(['One short session helped me get started.'])
  await hold(0.65)
  await press('#overlay [data-act=shut-confirm][data-m=keep]',1.7)
  await caption('Privacy and Terms  /  Dedicated policy pages explain storage, backups, and external services.')
  await evaluate("document.querySelector('#workspace-footer').scrollIntoView({behavior:'smooth',block:'end'})")
  await hold(.8)
  const policyLink=await target('#workspace-footer a[href$="privacy.html"]')
  await move(policyLink.x,policyLink.y)
  await hold(.9)
  const termsLink=await target('#workspace-footer a[href$="terms.html"]')
  await move(termsLink.x,termsLink.y)
  await hold(.9)
  await evaluate("window.scrollTo({top:0,behavior:'smooth'})")
  await hold(.8)
  await caption('Workspace ready  /  Your plan, habits, and focus history stay in this browser.')
  await hold(3)
  assert.ok(await evaluate("document.querySelector('#page').textContent.includes('Day closed')"))
  }
  const video=await take.close()
  const timeline={captions,seconds:take.seconds(),movements,video,capture:take.capture}
  writeFileSync(join(out,'timeline.json'),JSON.stringify(timeline,null,2)+'\n')
  console.log('Viewport complete. Rendering the app audio.')
  await send('Emulation.setVirtualTimePolicy',{policy:'advance'})
  const releaseClock=setTimeout(()=>{void send('Emulation.setVirtualTimePolicy',{policy:'advance'}).catch(()=>{})},2000)
  let audio
  try{audio=await finishAudio()}finally{clearTimeout(releaseClock)}
  writeFileSync(join(out,'take.json'),JSON.stringify({...timeline,audio},null,2)+'\n')
  console.log('One continuous browser take with frame-synchronized app audio saved to '+out)
} finally {
  take?.stop()
  socket.close()
}
