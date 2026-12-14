import { localSlot } from './workspace/energy.js'
import { passwordChecks, validNewPassword } from './password-policy.js'
import { accountErrorMessage } from './auth-errors.js'
import { joinSquadInvite, parseSquadInvite } from './squad-invites.js'
import { createSquadRealtime } from './squad-realtime.js'
import { createSquadClock } from './squad-clock.js'
import './squad-auth.css'
import './squad-ui.css'

const stages = [['queued','Queue'],['working','In progress'],['done','Done']]
const dayLabel = new Intl.DateTimeFormat(undefined,{dateStyle:'long'})
const monthLabel = new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'})
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i
const photoSource = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/
const normalize = (date) => localSlot(date).slice(0,10)
const today = () => normalize(new Date())
const response = ({data,error}) => {
  if(error)throw error
  return data
}

export function createSquad({escape,cue,navigate,focusTotal,clearInviteRoute,authChanged,exportGuest,beforeSignOut,requestSignOut}) {
  const url=import.meta.env.VITE_SUPABASE_URL
  const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  const configured=Boolean(url&&key)
  let client,session,loading,authReady=false,connectError='',busy=false,version=0,fetching=false,root,mode,activeId,person,realtime,realtimeTimer,realtimePending=false
  let creatingAccount=false,profileDirty=false,profileRevision=0,googleEnabled=false
  const serverClock=createSquadClock()
  let clockUnavailable=false
  let squads=[],members=[],items=[],profiles=[],ownProfile,inviteLink='',inviteCode='',view='board',profileLoaded=false,photosLoadedAt=0
  let calendarMonth=new Date(new Date().getFullYear(),new Date().getMonth(),1)
  let selectedDay=today()
  let pendingInvite='',attemptedInvite=''
  try{pendingInvite=sessionStorage.getItem('peak.squad.invite')||''}catch{/* Session storage is optional. */}
  const callback=()=>new URL(location.pathname+(mode==='account'?'#account':'#squad'),location.origin).href
  const safe=(value)=>escape(value??'')
  const action=(name,label,attrs='')=>'<button type="button" class="btn line sm" data-squad-action="'+name+'" '+attrs+'>'+label+'</button>'
  const heading=(title,description)=>'<div class="head"><div><h1>'+title+'</h1><p class="sub">'+description+'</p></div></div>'
  const message=(text,kind='status')=>{
    const field=root?.querySelector('[data-squad-status]')
    if(field){field.dataset.kind=kind;field.textContent=text;}
  }
  const active=()=>squads.find(({id})=>id===activeId)
  const isOwner=()=>active()?.owner_id===session?.user.id
  function avatar(profile) {
    if(photoSource.test(profile?.photo??''))return '<img class="squad-avatar" src="'+safe(profile.photo)+'" alt="">'
    const initials=(profile?.display_name||'Squad member').trim().split(/\s+/).slice(0,2).map((word)=>Array.from(word)[0]).join('')
    return '<span class="squad-avatar" aria-hidden="true">'+safe(initials.toUpperCase())+'</span>'
  }
  function account() {
    const title=creatingAccount?'Create your Peak account':'Sign in to Peak'
    return '<section class="card glass squad-auth auth-card'+(creatingAccount?' auth-card-signup':'')+'" aria-labelledby="squad-auth-heading"><div class="auth-intro"><span class="label">YOUR PEAK ACCOUNT</span><h1 id="squad-auth-heading">'+title+'</h1>'+
      '<p class="muted">Your personal workspace, in sync. Your Squad, together.</p></div>'+
      '<details class="workspace-warning auth-guest"><summary>What happens to my guest progress?</summary><p>Your guest progress stays in this browser and returns when you sign out. To move it to your account, export a backup now and restore it in Settings after signing in.</p>'+
      action('export-guest','Export guest backup')+'</details>'+
      '<form data-squad-form="auth" class="auth-form" novalidate><div class="auth-field"><label for="auth-email">Email address</label><input class="t-input" id="auth-email" name="email" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" aria-describedby="auth-email-error" placeholder="you@example.com" required><p class="auth-error" id="auth-email-error" aria-live="polite"></p></div>'+
      '<div class="auth-field"><label for="auth-password">Password</label><div class="auth-password"><input class="t-input" id="auth-password" name="password" type="password" autocomplete="'+(creatingAccount?'new-password':'current-password')+'" aria-describedby="auth-password-error'+(creatingAccount?' password-requirements':'')+'" required><button type="button" class="auth-show" data-squad-action="show-password" aria-controls="auth-password" aria-pressed="false">Show</button></div><p class="auth-error" id="auth-password-error" aria-live="polite"></p></div>'+
      (creatingAccount?'<div id="password-requirements" class="auth-requirements"><p>Password must include</p><ul>'+[['length','12 or more characters'],['lowercase','A lowercase letter'],['uppercase','An uppercase letter'],['number','A number'],['symbol','A symbol']].map(([key,label])=>'<li data-password-check="'+key+'" aria-label="'+label+': not met"><span aria-hidden="true">○</span> '+label+'</li>').join('')+'</ul></div>':'')+
      '<button class="btn primary auth-submit" type="submit" value="'+(creatingAccount?'signup':'signin')+'">'+(creatingAccount?'Create account':'Sign in')+'</button></form>'+
      '<div class="auth-divider" data-google-option'+(googleEnabled?'':' hidden')+'><span>or</span></div><button class="btn line" type="button" data-squad-action="google" data-google-option'+(googleEnabled?'':' hidden')+'>Continue with Google</button>'+
      '<div class="squad-auth-switch"><span class="muted">'+(creatingAccount?'Already have an account?':'New to Squad?')+'</span> '+
      '<button class="linkbtn" type="button" data-squad-action="auth-mode">'+(creatingAccount?'Sign in':'Create an account')+'</button></div>'+
      '<p class="squad-status muted" data-squad-status role="status"></p></section>'
  }
  function profileHTML() {
    if(!profileLoaded)return '<section class="card glass squad-auth"><p role="status">Loading profile…</p></section>'
    const user=person?profiles.find((entry)=>entry.user_id===person):ownProfile
    if(person){
      const role=person===active()?.owner_id?'Owner':'Member'
      const online=user?.share_online&&user.last_seen&&Date.now()-Date.parse(user.last_seen)<25_000
      return '<section class="card glass squad-profile-card"><div class="card-head"><h2>'+safe(user?.display_name||'Squad member')+'</h2>'+avatar(user)+'</div>'+
        '<p class="muted">'+role+(online?' · Active in Squad':'')+'</p>'+(user?.bio?'<p>'+safe(user.bio)+'</p>':'')+
        (user?.focus_minutes!=null?'<p>'+user.focus_minutes+' shared focus minutes</p>':'')+action('back','Back to Squad')+'</section>'
    }
    return '<section class="card glass squad-profile-card"><div class="squad-profile-header"><div><span class="label">Your profile</span><h2>Make it yours</h2><p class="muted">Introduce yourself to your Squad.</p></div>'+avatar(user)+'</div>'+
      '<form data-squad-form="profile"><label>Display name<input name="name" type="text" maxlength="60" value="'+safe(user?.display_name)+'" placeholder="What should your Squad call you?" required></label>'+
      '<label>Short bio <small class="muted">Optional · up to 240 characters</small><textarea name="bio" rows="3" maxlength="240" placeholder="A little about you">'+safe(user?.bio)+'</textarea></label>'+
      '<label>Profile photo <small class="muted">PNG, JPEG or WebP · up to 128 KB</small><input name="photo" type="file" accept="image/png,image/jpeg,image/webp"></label>'+
      (user?.photo?'<label class="squad-checkbox"><input type="checkbox" name="removePhoto"> Remove current photo</label>':'')+
      '<fieldset class="squad-privacy"><legend>What your Squad can see</legend><p class="muted">Choose what you want to share with teammates.</p>'+
      '<label class="squad-checkbox"><input type="checkbox" name="stats"'+(user?.focus_minutes!=null?' checked':'')+'><span>Share my total focus minutes</span></label>'+
      '<label class="squad-checkbox"><input type="checkbox" name="online"'+(user?.share_online?' checked':'')+'><span>Show when I’m active in Squad</span></label></fieldset>'+
      '<div class="actions"><button type="submit" class="btn primary">Save profile</button>'+action('back','Back to Squad')+action('signout','Sign out')+'</div></form></section>'
  }
  function panel() {
    return '<div class="squad-layout"><section class="card glass squad-index"><div class="card-head"><div><span class="label">Your spaces</span><h2>Your squads</h2></div>'+action('profile','Profile')+'</div>'+
      '<div class="squad-list" data-squad-list></div><form data-squad-form="create"><label>New squad<input name="name" type="text" maxlength="80" required></label>'+
      '<button class="btn line sm" type="submit">Create squad</button></form>'+
      '<form data-squad-form="join"><label>Invite link or code<input name="invite" type="text" placeholder="Paste an invite" value="'+safe(pendingInvite)+'" required></label>'+
      '<button class="btn line sm" type="submit">Join squad</button></form>'+action('signout','Sign out')+'</section>'+
      '<section class="card glass squad-content"><div data-squad-content></div></section></div>'
  }
  function render() {
    if(!root?.isConnected)return
    root.classList.toggle('squad-entry',!session)
    if(!configured||connectError){
      root.innerHTML='<section class="card glass squad-auth"><h1>Coming Soon</h1>'+
        '<p class="muted">You can still plan, take notes, and track focus in the guest workspace.</p>'+
        '<div class="actions"><a class="btn primary" href="#app">Open Peak</a></div></section>'
      return
    }
    if(!authReady){
      root.innerHTML='<section class="card glass squad-auth"><p role="status">Opening Squad…</p></section>'
      return
    }
    if(!session){root.innerHTML=account();return}
    if(mode==='account'){navigate('today');return}
    const title=mode==='profile'?'Profile':'Squad'
    root.innerHTML=heading(title,mode==='profile'?'Choose what your teammates can see.':'Plan and focus with your team.')+
      '<p class="squad-status muted" data-squad-status role="status"></p>'+
      (mode==='profile'?profileHTML():panel())
    if(mode==='squad')paint()
  }
  const rendered=new WeakMap()
  function swap(element,html){
    if(element&&rendered.get(element)!==html){element.innerHTML=html;rendered.set(element,html)}
  }
  function row(item){
    const id=safe(item.id)
    return '<li class="row squad-item"><div class="squad-item-title"><strong>'+safe(item.title)+'</strong>'+
      (item.scheduled_on?'<small class="muted">'+dayLabel.format(new Date(item.scheduled_on+'T12:00'))+'</small>':'')+'</div><div class="squad-item-actions">'+
      stages.filter(([stage])=>stage!==item.stage).map(([stage,label])=>action('stage',label,'data-id="'+id+'" data-value="'+stage+'" aria-label="Move '+safe(item.title)+' to '+label+'"')).join('')+
      (isOwner()||item.created_by===session.user.id?'<button type="button" class="squad-item-remove" data-squad-action="delete" data-id="'+id+'" aria-label="Remove '+safe(item.title)+'" title="Remove task"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>':'')+'</div></li>'
  }
  function calendar() {
    const year=calendarMonth.getFullYear(),month=calendarMonth.getMonth()
    const count=new Date(year,month+1,0).getDate()
    const prefix=(new Date(year,month,1).getDay()+6)%7
    const cells=Array.from({length:count},(_,index)=>{
      const date=new Date(year,month,index+1,12),day=normalize(date)
      const planned=items.filter((item)=>item.scheduled_on===day).length
      return action('day',String(index+1)+(planned?'<span class="squad-calendar-dot" aria-hidden="true"></span>':''),
        'data-day="'+day+'" aria-label="'+safe(dayLabel.format(date)+', '+planned+' tasks')+'" aria-pressed="'+(day===selectedDay)+'"')
    }).join('')
    return '<div class="card-head"><h3>'+safe(monthLabel.format(calendarMonth))+'</h3><div class="actions">'+action('month','Previous month','data-delta="-1"')+action('month','Next month','data-delta="1"')+'</div></div>'+
      '<div class="squad-calendar">'+['Mo','Tu','We','Th','Fr','Sa','Su'].map((day)=>'<span class="muted">'+day+'</span>').join('')+
      '<span></span>'.repeat(prefix)+cells+'</div><h3>'+safe(dayLabel.format(new Date(selectedDay+'T12:00')))+'</h3>'+
      '<ul class="rows">'+(items.filter((item)=>item.scheduled_on===selectedDay).map(row).join('')||'<li class="squad-empty">Nothing planned for this day yet.</li>')+'</ul>'
  }
  function paint() {
    if(!root?.isConnected||mode!=='squad'||!session)return
    swap(root.querySelector('[data-squad-list]'),squads.map((squad)=>action('select',safe(squad.name),
      'data-id="'+safe(squad.id)+'" aria-pressed="'+(squad.id===activeId)+'"')).join('')||'<p class="muted">Create or join a squad to get started.</p>')
    const squad=active()
    const host=root.querySelector('[data-squad-content]')
    if(!squad){
      delete host.dataset.id
      swap(host,'<div class="squad-welcome"><span class="label">Better together</span><h2>A little space for big plans.</h2><p class="muted">Create a squad or join with an invite to plan tasks, share dates, and focus together.</p></div>')
      return
    }
    if(host?.dataset.id!==squad.id){
      host.dataset.id=squad.id
      host.innerHTML='<div class="card-head"><h2>'+safe(squad.name)+'</h2><div class="actions">'+
        action('leave','Leave squad')+'</div></div><div data-squad-members></div><div data-squad-timer></div>'+
        '<div class="actions squad-view-switch">'+action('view','Board','data-value="board"')+action('view','Calendar','data-value="calendar"')+'</div>'+
        '<form data-squad-form="item"><label>Shared task<input name="title" type="text" maxlength="160" required></label>'+
        '<button class="btn primary sm" type="submit" data-squad-add>Add task</button></form><div data-squad-items></div>'
      rendered.delete(host)
    }
    swap(host.querySelector('[data-squad-members]'),'<div class="card-head"><h3>Members</h3>'+
      (isOwner()?action('invite','Create invite'):'')+'</div><div class="squad-avatars">'+members.map((member)=>{
        const profile=profiles.find(({user_id})=>user_id===member.user_id)
        const label=profile?.display_name||'Squad member'
        return action('member',avatar(profile)+'<span>'+safe(label)+'</span>',
          'data-id="'+safe(member.user_id)+'" aria-label="View profile for '+safe(label)+'"')
      }).join('')+'</div>'+
      (inviteLink&&isOwner()?'<div class="squad-invite"><p class="muted">Share the code or link. Each invite can be used once and expires after 24 hours.</p><div class="squad-invite-row"><label>Invite code<input aria-label="Invite code" readonly value="'+safe(inviteCode)+'"></label>'+action('copy-code','Copy code')+'</div><div class="squad-invite-row"><label>Invite link<input aria-label="Invite link" readonly value="'+safe(inviteLink)+'"></label>'+action('copy','Copy link')+'</div></div>':''))
    swap(host.querySelector('[data-squad-timer]'),'<div class="squad-timer-heading"><div><span class="label">Focus together</span><h3>Group focus</h3><p class="muted">'+(isOwner()?'Set a timer for everyone in your squad.':'Your squad owner controls the shared timer.')+'</p></div><span class="mono squad-timer-clock" data-group-clock></span></div>'+
      (isOwner()?'<form data-squad-form="timer" class="squad-timer-form"><label>Duration <span class="muted">(minutes)</span><input name="minutes" type="number" min="1" max="120" value="25" required></label>'+
        '<div class="actions"><button type="submit" class="btn primary sm">Start focus</button>'+action('stop','Stop timer','disabled')+'</div></form>':''))
    for(const button of host.querySelectorAll('[data-squad-action="view"]'))button.setAttribute('aria-pressed',String(button.dataset.value===view))
    host.querySelector('[data-squad-add]').textContent=view==='calendar'?'Add to selected day':'Add task'
    swap(host.querySelector('[data-squad-items]'),view==='calendar'?calendar():'<div class="squad-board">'+stages.map(([stage,title])=>{
      const group=items.filter((item)=>item.stage===stage)
      return '<section><h3>'+title+' <span class="squad-count">'+group.length+'</span></h3><ul class="rows">'+(group.map(row).join('')||'<li class="squad-empty">No tasks here yet.</li>')+'</ul></section>'
    }).join('')+'</div>')
    clock()
  }
  function clock(){
    const target=root?.querySelector('[data-group-clock]')
    if(!target)return
    const end=active()?.timer_ends_at
    const serverNow=serverClock.now()
    const seconds=end&&serverNow!==null?Math.max(0,Math.ceil((Date.parse(end)-serverNow)/1000)):null
    const label=!end?'Ready to focus':seconds===null?(clockUnavailable?'Clock unavailable':'Syncing timer…'):seconds?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'Focus complete'
    if(target.textContent!==label)target.textContent=label
    target.dataset.state=!end?'ready':seconds===null?'syncing':seconds?'running':'complete'
    const stop=root?.querySelector('[data-squad-action="stop"]')
    if(stop)stop.disabled=!end||seconds===0
  }
  function queueRealtimeRefresh(){
    if(!session||mode!=='squad'||!root?.isConnected)return
    if(document.hidden||busy||fetching){realtimePending=true;return}
    realtimePending=false
    clearTimeout(realtimeTimer)
    realtimeTimer=setTimeout(()=>{
      realtimeTimer=null
      if(document.hidden||busy||fetching){realtimePending=true;return}
      void refresh(true)
    },100)
  }
  function flushRealtimeRefresh(){
    if(realtimePending&&!busy&&!fetching&&!document.hidden)queueRealtimeRefresh()
  }
  async function refresh(force=false, propagate=false) {
    if(!session||!root?.isConnected||(!force&&fetching))return
    const run=++version
    const userId=session.user.id
    fetching=true
    try{
      const sentAt=performance.now()
      const clockRequest=mode==='squad'?client.rpc('peak_server_time').then((result)=>({result,receivedAt:performance.now()})):Promise.resolve(null)
      const [nextSquads,profile,clockResult]=await Promise.all([
        client.from('peak_squads').select('id,name,owner_id,timer_ends_at').order('name').then(response),
        force||!profileLoaded?client.from('peak_profiles').select('*').eq('user_id',userId).maybeSingle().then(response):ownProfile,
        clockRequest,
      ])
      if(run!==version||!root?.isConnected)return
      if(clockResult){
        clockUnavailable=Boolean(clockResult.result.error)||!serverClock.sync(clockResult.result.data,sentAt,clockResult.receivedAt)
      }
      const changed=!nextSquads.some(({id})=>id===activeId)
      squads=nextSquads;ownProfile=profile;profileLoaded=true
      if(changed){activeId=squads[0]?.id;inviteLink='';inviteCode='';members=[];items=[];profiles=[];photosLoadedAt=0}
      if(mode==='squad')realtime?.select(activeId||'')
      if(activeId){
        const [roster,tasks]=await Promise.all([
          client.from('peak_squad_members').select('user_id').eq('squad_id',activeId).then(response),
          client.from('peak_squad_items').select('*').eq('squad_id',activeId).order('created_at').then(response),
        ])
        if(run!==version||!root?.isConnected)return
        const ids=roster.map(({user_id})=>user_id)
        const loadPhotos=force||Date.now()-photosLoadedAt>60_000||ids.some((id)=>!members.some((member)=>member.user_id===id))
        const fields=loadPhotos?'*':'user_id,display_name,bio,focus_minutes,share_online,last_seen'
        const details=ids.length?response(await client.from('peak_profiles').select(fields).in('user_id',ids)):[]
        if(run!==version||!root?.isConnected)return
        if(loadPhotos)photosLoadedAt=Date.now()
        members=roster;items=tasks
        profiles=loadPhotos?details:details.map((entry)=>({...entry,photo:profiles.find((profile)=>profile.user_id===entry.user_id)?.photo}))
        if(person&&!roster.some(({user_id})=>user_id===person))person=null
      }
      if(ownProfile?.share_online&&mode==='squad'&&!document.hidden){
        void client.from('peak_profiles').update({last_seen:new Date().toISOString()}).eq('user_id',userId).then(()=>{})
      }
      if(mode==='squad')paint()
      else if(force&&!profileDirty)render()
    }catch(error){
      if(propagate)throw error
      if(run===version)message(error.message||'Could not load Squad. Check the connection and try again.','error')
    }finally{if(run===version){fetching=false;flushRealtimeRefresh()}}
  }
  let tick=0
  setInterval(()=>{
    if(!root?.isConnected||root.hidden||document.hidden)return
    clock()
    if(++tick%6===0&&mode==='squad'&&!busy)void refresh()
  },1000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)flushRealtimeRefresh()})
  async function connect() {
    try{
      const {createClient}=await import('@supabase/supabase-js')
      client=createClient(url,key,{auth:{flowType:'pkce'}})
      realtime=createSquadRealtime(client,queueRealtimeRefresh)
      void fetch(new URL('/auth/v1/settings',url),{headers:{apikey:key}}).then((result)=>result.ok?result.json():null).then((settings)=>{
        googleEnabled=settings?.external?.google===true
        root?.querySelectorAll('[data-google-option]').forEach((element)=>{element.hidden=!googleEnabled})
      }).catch(()=>{})
      client.auth.onAuthStateChange((event,next)=>{
        if(authReady&&session?.user.id===next?.user.id&&event!=='INITIAL_SESSION'){session=next;return}
        authReady=true
        session=next
        realtime.close();clearTimeout(realtimeTimer);realtimePending=false
        version++;fetching=false;squads=[];members=[];items=[];profiles=[];ownProfile=null;activeId=null;person=null;inviteLink='';inviteCode='';profileLoaded=false;profileDirty=false;photosLoadedAt=0
        queueMicrotask(()=>{authChanged(session,client);render();if(session){if(mode==='squad'&&pendingInvite)void autoJoinPending();else void refresh(true)}})
      })
    }catch{connectError=true;authChanged(null);render()}
  }
  function withView(page, nextMode, hash){
    if(!page){
      if(root){root.replaceChildren();root=null;version++;fetching=false;person=null;profileDirty=false;realtime?.close();clearTimeout(realtimeTimer);realtimePending=false}
      return
    }
    root=page.querySelector('[data-squad-view]')
    mode=nextMode
    if(mode!=='squad'){realtime?.close();clearTimeout(realtimeTimer);realtimePending=false}
    if(!root)return
    const invite=new URLSearchParams(hash.split('?')[1]).get('invite')
    if(invite&&uuid.test(invite)){
      pendingInvite=invite
      attemptedInvite=''
      try{sessionStorage.setItem('peak.squad.invite',invite)}catch{/* Sign-in can still proceed. */}
    }
    render()
    if(!configured)return
    withView.start()
    if(session&&mode==='squad'&&pendingInvite)void autoJoinPending()
    else if(session&&mode!=='account')void refresh(true)
  }
  async function photo(file){
    if(!file?.size)return null
    if(file.size>131072||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Choose a PNG, JPEG, or WebP image up to 128 KB.')
    return new Promise((resolve,reject)=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result)
      reader.onerror=()=>reject(Error('Could not read the photo.'))
      reader.readAsDataURL(file)
    })
  }
  async function run(work,success='Saved.'){
    if(busy||!client)return
    busy=true
    const oldRoot=root
    oldRoot.setAttribute('aria-busy','true')
    const authButtons=[...oldRoot.querySelectorAll('.auth-card button')].filter((button)=>!button.disabled)
    authButtons.forEach((button)=>{button.disabled=true})
    message('Working…')
    try{await work();message(success);cue('success')}
    catch(error){message(oldRoot.querySelector('.auth-card')?accountErrorMessage(error):(error.message||'Unable to complete that action.'),'error');cue('error')}
    finally{busy=false;oldRoot.removeAttribute('aria-busy');authButtons.forEach((button)=>{button.disabled=false});flushRealtimeRefresh();if(session&&pendingInvite&&mode==='squad')queueMicrotask(()=>void autoJoinPending())}
  }
  function clearPendingInvite(){
    pendingInvite=''
    const input=root?.querySelector('[data-squad-form="join"] [name="invite"]')
    if(input){input.value='';input.defaultValue=''}
    try{sessionStorage.removeItem('peak.squad.invite')}catch{/* Optional storage. */}
    clearInviteRoute()
  }
  async function autoJoinPending(){
    if(busy||!session||mode!=='squad'||!root?.isConnected)return
    const invite=parseSquadInvite(pendingInvite), userId=session.user.id
    if(!invite||invite.type!=='token')return
    const attempt=userId+':'+invite.value
    if(attemptedInvite===attempt)return
    attemptedInvite=attempt
    await run(async()=>{
      const joined=await joinSquadInvite(client,invite)
      if(session?.user.id!==userId)throw Error('Your account changed. Open the invite again to join.')
      activeId=joined
      if(pendingInvite===invite.value)clearPendingInvite()
      await refresh(true,true)
    },'You joined the squad.')
  }
  function authError(input,text) {
    const error=root.querySelector('#auth-'+input.name+'-error')
    error.textContent=text
    input.setAttribute('aria-invalid','true')
    input.classList.remove('is-shaking')
    void input.offsetWidth
    input.classList.add('is-shaking')
    input.focus()
    cue('error')
  }
  function validateAuth(form) {
    const email=form.elements.email, password=form.elements.password
    email.value=email.value.trim()
    if(!email.value||email.validity.typeMismatch){authError(email,'Enter a valid email address.');return false}
    if(!password.value){authError(password,'Enter your password.');return false}
    if(creatingAccount&&!validNewPassword(password.value)){authError(password,'Complete all the password requirements below.');return false}
    return true
  }
  document.addEventListener('invalid',(event)=>{
    const input=event.target
    if(!root?.contains(input)||!input.closest('[data-squad-form]:not([data-squad-form="auth"])'))return
    event.preventDefault()
    input.setAttribute('aria-invalid','true')
    input.classList.remove('is-shaking')
    void input.offsetWidth
    input.classList.add('t-input','is-shaking')
    message(input.validity.valueMissing?'Please fill in the required field.':input.validationMessage,'error')
    cue('error')
  },true)
  document.addEventListener('submit',(event)=>{
    const form=event.target.closest('[data-squad-form]')
    if(!form||!root?.contains(form))return
    event.preventDefault()
    if(form.dataset.squadForm==='auth'&&!validateAuth(form))return
    const fields=new FormData(form)
    const name=form.dataset.squadForm
    const submittingUser=session?.user.id
    const submittingProfileRevision=profileRevision
    void run(async()=>{
      if(name==='auth'){
        const credentials={email:fields.get('email').trim(),password:fields.get('password')}
        if(event.submitter?.value==='signup'){
          if(!validNewPassword(credentials.password))throw Error('Use at least 12 characters, including an uppercase letter, a lowercase letter, a number, and a symbol.')
          const data=response(await client.auth.signUp({...credentials,options:{emailRedirectTo:callback()}}))
          if(!data.session){message('Check your email to confirm your account.');return}
        }else response(await client.auth.signInWithPassword(credentials))
        return
      }
      if(name==='create')activeId=response(await client.rpc('peak_create_squad',{squad_name:fields.get('name').trim()}))
      if(name==='join'){
        const invite=parseSquadInvite(fields.get('invite'))
        if(!invite)throw Error('Paste a valid Squad invite link or code, such as PEAK-A1B2C3.')
        activeId=await joinSquadInvite(client,invite)
        clearPendingInvite()
      }
      if(name==='item')response(await client.from('peak_squad_items').insert({
        squad_id:activeId,title:fields.get('title').trim(),scheduled_on:view==='calendar'?selectedDay:null,
      }))
      if(name==='timer')response(await client.rpc('peak_group_timer',{squad:activeId,minutes:+fields.get('minutes')}))
      if(name==='profile'){
        const shareOnline=fields.has('online')
        const existingPhoto=ownProfile?.photo??null
        const image=await photo(fields.get('photo'))
        if(session?.user.id!==submittingUser)throw Error('Your account changed. Open your profile again before saving.')
        response(await client.from('peak_profiles').upsert({
          user_id:submittingUser,display_name:fields.get('name').trim(),bio:fields.get('bio').trim(),
          photo:image??(fields.has('removePhoto')?null:existingPhoto),
          focus_minutes:fields.has('stats')?focusTotal():null,
          share_online:shareOnline,last_seen:shareOnline?new Date().toISOString():null,
        }))
        if(profileRevision===submittingProfileRevision)profileDirty=false
      }
      if(['create','join','item'].includes(name))form.reset()
      await refresh(true,true)
    },name==='auth'&&event.submitter?.value==='signup'?'Check your email for a confirmation link.':'Saved.')
  })
  document.addEventListener('input',(event)=>{
    if(root?.contains(event.target)&&event.target.matches('[data-squad-form]:not([data-squad-form="auth"]) input, [data-squad-form]:not([data-squad-form="auth"]) textarea')){
      if(event.target.getAttribute('aria-invalid')==='true')message('')
      event.target.removeAttribute('aria-invalid');event.target.classList.remove('is-shaking')
    }
    if(root?.contains(event.target)&&event.target.closest('[data-squad-form="auth"]')){
      const input=event.target
      input.removeAttribute('aria-invalid');input.classList.remove('is-shaking')
      const error=root.querySelector('#auth-'+input.name+'-error')
      if(error)error.textContent=''
      if(input.name==='password')for(const [name,met] of Object.entries(passwordChecks(input.value))){
        const item=root.querySelector('[data-password-check="'+name+'"]')
        if(item){item.dataset.met=String(met);item.firstElementChild.textContent=met?'✓':'○';item.setAttribute('aria-label',item.textContent.slice(2).trim()+': '+(met?'met':'not met'))}
      }
    }
    if(root?.contains(event.target)&&event.target.closest('[data-squad-form="profile"]')){profileDirty=true;profileRevision++}
  })
  document.addEventListener('change',(event)=>{
    if(event.isTrusted&&root?.contains(event.target)&&event.target.matches('[data-squad-form] input[type="checkbox"], [data-squad-form] input[type="file"]'))cue('toggle')
    if(root?.contains(event.target)&&event.target.closest('[data-squad-form="profile"]')){profileDirty=true;profileRevision++}
  })
  function confirmTaskRemoval(id){
    if(busy||!session||root.querySelector('[data-squad-delete]'))return
    const item=items.find((task)=>task.id===id)
    if(!item||(!isOwner()&&item.created_by!==session.user.id))return

    const squadId=activeId, userId=session.user.id, squadRoot=root
    const dialog=document.createElement('dialog')
    dialog.className='overlay'
    dialog.dataset.squadDelete=''
    dialog.setAttribute('aria-labelledby','squad-delete-title')
    dialog.setAttribute('aria-describedby','squad-delete-description')
    dialog.innerHTML='<form class="sheet t-modal" method="dialog"><h2 id="squad-delete-title">Remove shared task?</h2>'+
      '<p id="squad-delete-description">“'+safe(item.title)+'” will be removed for everyone in this squad.</p>'+
      '<div class="actions"><button type="submit" class="btn line" value="cancel" autofocus>Keep task</button>'+
      '<button type="submit" class="btn primary" value="remove">Remove task</button></div></form>'
    dialog.addEventListener('close',()=>{
      const confirmed=dialog.returnValue==='remove'&&dialog.isConnected
      dialog.remove()
      if(!confirmed){cue('close');return}
      if(root!==squadRoot||mode!=='squad'||activeId!==squadId||session?.user.id!==userId)return
      void run(async()=>{
        response(await client.from('peak_squad_items').delete().eq('squad_id',squadId).eq('id',id).select('id').single())
        await refresh(true,true)
      },'Task removed.')
    },{once:true})
    root.append(dialog)
    dialog.showModal()
    cue('open')
  }
  document.addEventListener('click',(event)=>{
    const button=event.target.closest('[data-squad-action]')
    if(!button||!root?.contains(button))return
    const {squadAction:action,id,value,delta,day}=button.dataset
    if(action==='export-guest'){exportGuest();return}
    if(action==='signout'){requestSignOut();return}
    if(action==='delete'){confirmTaskRemoval(id);return}
    if(action==='show-password'){
      const input=root.querySelector('#auth-password'), visible=input.type==='password'
      input.type=visible?'text':'password';button.textContent=visible?'Hide':'Show';button.setAttribute('aria-pressed',String(visible));cue('toggle');return
    }
    if(action==='auth-mode'){
      if(busy)return
      const email=root.querySelector('[name="email"]').value
      creatingAccount=!creatingAccount
      render()
      const input=root.querySelector('[name="email"]')
      input.value=email
      input.focus()
      cue('tap')
      return
    }
    if(action==='profile'||action==='member'||action==='back'){
      profileDirty=false
      person=action==='member'&&id!==session?.user.id?id:null
      navigate(action==='back'?'squad':'profile');cue('tap');return
    }
    if(action==='view'||action==='month'||action==='day'){
      if(action==='view')view=value
      if(action==='day')selectedDay=day
      if(action==='month'){
        calendarMonth=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth()+Number(delta),1)
        selectedDay=normalize(calendarMonth)
      }
      paint();cue('select');return
    }
    if(action==='select'){
      if(busy)return
      activeId=id;inviteLink='';inviteCode='';members=[];items=[];profiles=[];photosLoadedAt=0;realtime?.select(id);paint();void refresh(true);cue('select');return
    }
    if(action==='leave'&&button.dataset.confirm!=='yes'){
      button.dataset.confirm='yes';
      button.textContent='Confirm leave';
      message('Leaving gives ownership to the next member. An empty squad is removed.');
      cue('warning');return;
    }
    void run(async()=>{
      if(action==='google')response(await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback()}}))
      if(action==='invite'){
        const invite=response(await client.rpc('peak_invite_code',{squad:activeId}))
        inviteLink=callback()+'?invite='+invite.token;inviteCode=invite.code;paint()
      }
      if(action==='copy')await navigator.clipboard.writeText(inviteLink)
      if(action==='copy-code')await navigator.clipboard.writeText(inviteCode)
      if(action==='leave'){
        response(await client.rpc('peak_leave',{squad:activeId}))
      }
      if(action==='stage')response(await client.from('peak_squad_items').update({stage:value}).eq('squad_id',activeId).eq('id',id).select('id').single())
      if(action==='stop')response(await client.rpc('peak_group_timer',{squad:activeId,minutes:0}))
      if(!['copy','copy-code','invite','google'].includes(action))await refresh(true,true)
    },action==='copy'?'Invite link copied.':action==='copy-code'?'Invite code copied.':'Saved.')
  })
  withView.configured=configured
  withView.start=()=>{if(configured&&!loading)loading=connect()}
  withView.signOut=async()=>{
    await beforeSignOut()
    response(await client.auth.signOut({scope:'local'}))
  }
  return withView
}
