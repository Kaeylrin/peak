import { readWorkspace } from './workspace/model.js'
import { downloadBackup, parseBackup } from './workspace/backup.js'
import { migrateWorkspace, parsePeakBackup } from './workspace/peak-plan.js'
import { dateFromSlot, hourlyEnergy, suggestedSlot } from './workspace/energy.js'
import { formatSelection, notePreview } from './workspace/notes.js'
import { setupInterfaceAudio } from './interface-audio.js'
import { revealNavigation, setupFloatingCards, slideNavigation } from './navigation-motion.js'
import { setupSelectAccordions } from './select-accordion.js'
import { setupMobileMenus } from './mobile-menu.js'
import { energySlider, setupEnergySliders } from './energy-slider.js'
import { formatWheelDate, formatWheelTime, mountDateWheel, mountTimeWheel } from './date-wheel.js'
import { brandImage, hydrateBranding, updateBranding } from './branding.js'
import { documents, releaseLabel } from './release-content.js'
import { setupTaskTooltips } from './task-tooltips.js'
import { taskDraft } from './workspace/task-draft.js'
import { moveParkedNotes, stopOrphanedTimer } from './workspace/focus-lifecycle.js'
import { dissolveInput, resetFieldEffects, showEmptyField } from './form-effects.js'
import { createFocusMusic } from './focus-music.js'
import { filterFocusHistory, focusMonths, manualFocusRange } from './workspace/focus-history.js'
import { setupTaskReorder } from './task-reorder.js'
import { focusCalendar, setupFocusCalendar } from './focus-calendar.js'
import { createSquad } from './squad.js'
import { createAccountSync } from './workspace/account-sync.js'

var root=document.documentElement;
var $=function(id){return document.getElementById(id)};
const appTitle=document.title;

/* ---------- icons ---------- */
var IC={
 today:'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z', list:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
 chart:'M4 20V10M10 20V4M16 20v-7M22 20H2', sliders:'M4 7h9M17 7h3M4 17h3M11 17h9M15 5a2 2 0 100 4 2 2 0 000-4zM9 15a2 2 0 100 4 2 2 0 000-4z',
 plus:'M12 5v14M5 12h14', check:'M5 12l5 5 9-10', play:'M7 4l13 8-13 8z', up:'M6 15l6-6 6 6', down:'M6 9l6 6 6-6',
 trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', later:'M4 7h16M5 7v13h14V7M10 12h4',
 bolt:'M13 2L4 14h7l-1 8 9-12h-7z', moon:'M21 13A9 9 0 1111 3a7 7 0 0010 10z',
 sun:'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
 pause:'M8 5v14M16 5v14', clock:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2', flag:'M5 21V4h11l-2 4 2 4H5', back:'M15 6l-6 6 6 6',
 close:'M6 6l12 12M18 6L6 18', chevron:'M9 6l6 6-6 6', arrow:'M5 12h14M13 6l6 6-6 6', out:'M7 17L17 7M8 7h9v9',
 alert:'M12 3l10 18H2zM12 10v5M12 18h.01', heart:'M12 21s-8-5.5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.5-8 11-8 11z',
 eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', note:'M14 3H6v18h12V7zM14 3v4h4M9 13h6M9 17h4',
 guide:'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14',
 grip:'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
 squad:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-4M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM16 4a4 4 0 0 1 0 8',
 profile:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
 edit:'M4 20l4.5-1 11-11-3.5-3.5-11 11L4 20zM14.5 6l3.5 3.5',
 bullet:'M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01',
 numbered:'M10 7h11M10 17h11M3 4h2v5M3 9h4M3 14h4v2l-4 3v1h4',
 checklist:'M10 6h11M10 12h11M10 18h11M2 5l2 2 3-4M2 11l2 2 3-4M2 17l2 2 3-4',
 fold:'M3 6l4 3-4 3zM11 7h10M11 12h10M11 17h10',
 music:'M9 18V5l12-2v13M9 9l12-2M9 18a3 2 0 1 1-6 0 3 2 0 0 1 6 0ZM21 16a3 2 0 1 1-6 0 3 2 0 0 1 6 0Z',
 'next-track':'M5 5l11 7-11 7zM19 5v14',
 search:'M15.5 15.5L21 21M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
 menu:'M4 6h16M4 12h16M4 18h16',volume:'M3 9v6h4l5 4V5L7 9H3zM16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12',
 mute:'M3 9v6h4l5 4V5L7 9H3zM16 10l5 5m0-5-5 5',calendar:'M8 3v4m8-4v4M4 9h16M4 5h16v15H4z'
};
function svg(n,s,fill){return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+IC[n]+'"/></svg>'}
function hydrate(scope){
  (scope||document).querySelectorAll('[data-ic]').forEach(function(el){el.outerHTML=svg(el.dataset.ic,el.dataset.s||18,el.dataset.fill)});
}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* ---------- storage ---------- */
var KEY='peak.v2';
const RESET_KEY='peak.workspace-reset';
const MUTE_KEY='peak.mute-all';
function readLS(k){try{return localStorage.getItem(k)}catch{return null}}
function writeLS(k,v){try{localStorage.setItem(k,v);return true}catch{return false}}
function removeLS(k){try{localStorage.removeItem(k)}catch{/* Storage may be unavailable. */}}
function uid(){return crypto.randomUUID()}
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
var DEFAULTS={focus:25,brk:5,capacity:300,sound:true,effects:true};
function blank(){return {v:2,tasks:[],captures:[],sessions:[],habits:[],energy:{},energyLog:[],settings:Object.assign({},DEFAULTS),closed:{},notes:{},active:null,sample:false,view:'today',filter:'all'}}
function readGuest(){
  try{return parsePeakBackup(readLS(KEY))}catch{
    const legacy=readWorkspace({getItem:readLS});
    return ['peak-workspace','peak-tasks','peak-energy','peak-processes'].some((key)=>readLS(key)!==null)
      ? migrateWorkspace(legacy,blank()) : blank();
  }
}
var S=readGuest();
let accountId=null,accountSync=null,accountReady=false,authPending=false,syncStatus='';
const personalSnapshot=()=>structuredClone({...S,active:null,view:'today',filter:'all'});
const timerKey=()=> 'peak.account-timer.'+accountId;
function save(){
  if(stopOrphanedTimer(S,uid)){focusMinimized=false;focusMusic.stop();}
  if(accountId){
    if(!accountReady)return false;
    if(S.active)writeLS(timerKey(),JSON.stringify(S.active));
    else removeLS(timerKey());
    const queued=accountSync.save(personalSnapshot());
    if(!queued)toast('Browser storage is unavailable. Keep Peak open until your changes sync.');
    return queued;
  }
  if(authPending)return false;
  const saved=writeLS(KEY,JSON.stringify(S));
  if(!saved)toast('Peak could not save in this browser. Export a backup from Settings.');
  return saved;
}

/* ---------- helpers ---------- */
function fmt(m){m=Math.round(m);if(m<=0)return '0m';var h=Math.floor(m/60),r=m%60;return h?(r?h+'h '+r+'m':h+'h'):r+'m'}
function pad(n){return String(n).padStart(2,'0')}
function clock(ms){var s=Math.ceil(ms/1000);return pad(Math.floor(s/60))+':'+pad(s%60)}
function hr(h){var s=h%12===0?12:h%12;return s+(h%24<12?' AM':' PM')}
function find(id){return S.tasks.find(function(t){return t.id===id})}
function openPlan(){const today=dayKey();return S.tasks.filter((t)=>t.planned&&!t.done&&(!t.slot||t.slot.slice(0,10)<=today))}
function backlog(){return S.tasks.filter(function(t){return !t.planned&&!t.done})}
function sessionsOn(k){return S.sessions.filter(function(s){return dayKey(new Date(s.start))===k})}
function focusToday(){return sessionsOn(dayKey()).reduce(function(a,s){return a+s.dur},0)}
function doneToday(){var k=dayKey();return S.tasks.filter(function(t){return t.done&&t.doneAt&&dayKey(new Date(t.doneAt))===k})}
function rawRatio(){var d=S.tasks.filter(function(t){return t.done&&t.actual>0&&t.est>0});if(d.length<3)return null;var a=0,e=0;d.forEach(function(t){a+=t.actual;e+=t.est});return a/e}
function ratio(){var r=rawRatio();return r?Math.min(2,Math.max(1,r)):1}
function streak(){var set={};S.sessions.forEach(function(s){set[dayKey(new Date(s.start))]=1});var d=new Date(),n=0;if(!set[dayKey(d)])d.setDate(d.getDate()-1);while(set[dayKey(d)]){n++;d.setDate(d.getDate()-1)}return n}
function habitStreak(h){var d=new Date(),n=0;if(!h.days[dayKey(d)])d.setDate(d.getDate()-1);while(h.days[dayKey(d)]){n++;d.setDate(d.getDate()-1)}return n}
function energy(){return S.energy[dayKey()]||0}
var ENERGY=['Drained','Low','Okay','Good','Sharp'];
var LOADS={heavy:'Heavy',medium:'Medium',light:'Light'};
const WEIGHTS=['light','medium','heavy'];
let showFullPlan=false;
function energyFits(t,level){
  return !level||level>=4||t.load==='light'||(level===3&&t.load==='medium');
}
function recordEnergy(level){
  const at=Date.now();
  S.energy[dayKey()]=level;
  if(level)(S.energyLog??=[]).push({at,level});
  showFullPlan=false;
  cue('select');
}
function weightMeter(load){
  const count=WEIGHTS.indexOf(load)+1;
  return '<svg class="weight-meter" width="13" height="12" viewBox="0 0 13 12" aria-hidden="true">'+
    [5,8,12].map((height,index)=>'<rect x="'+index*5+'" y="'+(12-height)+'" width="3" height="'+height+'" rx=".75"'+
      (index<count?'':' class="weight-meter-empty"')+'/>').join('')+'</svg>';
}
function weightIndicator(load){
  const label='Weight: '+LOADS[load];
  return '<span class="weight-indicator" role="img" aria-label="'+label+'" title="'+label+'">'+weightMeter(load)+'</span>';
}
function taskEditControls(t){
  return '<span class="task-edit-controls"><button class="weight-trigger" type="button" data-act="weight-task" data-id="'+esc(t.id)+
    '" aria-haspopup="dialog" aria-label="Change weight for '+esc(t.title)+' (currently '+LOADS[t.load]+')" data-tooltip="'+LOADS[t.load]+
    ' weight · Click to change">'+weightMeter(t.load)+'</button>'+
    '<button class="edit-load" type="button" data-act="edit-task" data-id="'+esc(t.id)+'" aria-haspopup="dialog" aria-label="Edit '+esc(t.title)+'" data-tooltip="Edit task details">'+svg('edit',14)+'Edit</button></span>'
}
function loadOptions(current){
  return WEIGHTS.map((value)=>
    '<option value="'+value+'"'+(current===value?' selected':'')+'>'+LOADS[value]+'</option>').join('')
}
function sessionLen(t){var left=t?Math.max(5,t.est-(t.actual||0)):S.settings.focus;return Math.min(S.settings.focus,Math.max(5,Math.ceil(left/5)*5))}

function nextTask(){
  var e=energy(),open=openPlan().filter((t)=>energyFits(t,e));if(!open.length)return null;
  if(!e)return {t:open[0],why:'First in your plan.'};
  var want=e>=4?'heavy':e<=2?'light':'medium';
  var hit=open.find(function(t){return t.load===want});
  if(!hit)return {t:open[0],why:'First in your plan.'};
  var why=e>=4?'Energy is '+ENERGY[e-1].toLowerCase()+', so start with your hardest work.':e<=2?'Energy is '+ENERGY[e-1].toLowerCase()+'. Start small to get moving.':'Steady energy suits a medium task.';
  return {t:hit,why:why};
}
/* ---------- theme ---------- */
const themes = { light:'Light', dark:'Dark' }
let theme = root.dataset.theme

function applyTheme(){
  root.dataset.theme=theme
  updateBranding(theme)
  syncThemeControls()
}

function syncThemeControls(scope=document){
  for(const button of scope.querySelectorAll('[data-act="theme"]')){
    button.setAttribute('aria-label','Appearance: '+themes[theme]+'. Switch to '+(theme==='dark'?'light':'dark'));
    button.title=(theme==='dark'?'Switch to light mode':'Switch to dark mode');
    const icons=button.querySelector('.t-icon-swap');
    if(icons)icons.dataset.state=theme==='dark'?'a':'b';
    const label=button.querySelector('[data-theme-label]');
    if(label)label.textContent=themes[theme];
  }
}
function themeIcons(){
  return '<span class="t-icon-swap" data-state="'+(theme==='dark'?'a':'b')+'"><span class="t-icon" data-icon="a">'+svg('sun',20)+'</span><span class="t-icon" data-icon="b">'+svg('moon',20)+'</span></span>';
}

/* ---------- audio, toast ---------- */
let mutedAll=readLS(MUTE_KEY)==='true';
const {cue,prepare:prepareAudio,alarm:beep,syncMute,syncVolume}=setupInterfaceAudio(()=>S.settings,()=>mutedAll);
const selectAccordions=setupSelectAccordions(cue);
setupMobileMenus(cue);
setupEnergySliders((action,level,control)=>act(action,{n:level},control));
function syncMuteControls(scope=document){
  for(const button of scope.querySelectorAll('[data-act="mute-all"]')){
    button.setAttribute('aria-pressed',String(mutedAll));
    button.querySelector('.t-icon-swap').dataset.state=mutedAll?'b':'a';
    button.title=mutedAll?'Restore Peak sounds':'Mute all sound effects';
  }
  const notice=scope.querySelector('[data-muted-notice]');
  if(notice)notice.hidden=!mutedAll;
  const preview=scope.querySelector('[data-act="sound-preview"]');
  if(preview)preview.disabled=mutedAll||S.settings.effects===false;
}
var toastT=null,toastEl=$('toast');
function toast(m){toastEl.textContent=m;toastEl.hidden=false;clearTimeout(toastT);toastT=setTimeout(function(){toastEl.hidden=true},2600)}

/* ---------- shell ---------- */
var side=$('side'),page=$('page'),appMenu=$('app-menu'),ov=$('overlay'),landing=$('landing'),appwrap=$('appwrap');
const focusMusic=createFocusMusic(svg,cue);
var ovMode=null,resetArm=false,lastView='';
let editingId=null;
const taskDrafts=new Map();
const reflectionDrafts=new Map();
const addDrafts=new Map();
let captureDraft='';
let parkedDraft='';
let weightTrigger=null;
let dateTrigger=null;
let focusMinimized=false;
var NAV=[['today','Today','today'],['backlog','Backlog','list'],['pipeline','Pipeline','later'],['notes','Notes','note'],['energy-map','Energy Map','clock'],['review','Review','chart']];
const squadApp=$('squad-app');
const mountSquad=createSquad({
  escape:esc,cue,navigate:setView,
  authChanged:changeWorkspaceAccount,
  requestSignOut:()=>requestSignOut(),
  exportGuest:()=>{downloadBackup(readGuest());cue('success');toast('Guest backup exported');},
  beforeSignOut:async()=>{
    if(accountSync&&!await accountSync.flush()){
      if(!accountSync.hasRecovery())throw Error('Your latest changes aren’t backed up. Reconnect to sync or export a backup.');
      toast('Unsynced account changes stay in this browser for your next sign-in.');
    }
  },
  clearInviteRoute:()=>{
    if(!location.hash.startsWith('#squad?'))return;
    history.replaceState(history.state,'','#squad');
    previousRoute='#squad';
  },
  focusTotal:()=>S.sessions.reduce((total,session)=>total+session.dur,0),
});
authPending=mountSquad.configured;
function reportSync(status){
  if(syncStatus===status)return;
  syncStatus=status;
  const field=$('account-sync-status');
  if(field){field.innerHTML=syncMessage();field.dataset.state=status;}
}
function syncMessage(){
  if(syncStatus==='conflict')return '<strong>This account changed on another device.</strong> Keep the cloud version or replace it with the edits in this browser. <button class="btn line sm" data-act="sync-cloud" type="button">Use cloud version</button> <button class="btn line sm" data-act="sync-local" type="button">Keep my edits</button>';
  if(syncStatus==='unsynced')return '<strong>Changes are waiting to sync.</strong> <button class="btn line sm" data-act="sync-retry" type="button">Retry</button>';
  return syncStatus==='saving'?'Syncing changes…':'Synced account';
}
function loadAccount(){
  const current=accountSync;
  reportSync('loading');
  render();
  void current.load().catch(()=>{
    if(accountSync===current){reportSync('unavailable');render();}
  });
}
function changeWorkspaceAccount(session,client){
  const nextId=session?.user.id??null;
  authPending=false;
  syncLandingAccount(nextId);
  if(nextId===accountId){if(!appwrap.hidden)render();return;}
  accountSync?.close();
  accountId=nextId;
  accountReady=false;
  accountSync=null;
  focusMusic.stop();
  forgetWorkspaceDrafts();
  pendingBackup=null;ovMode=null;focusMinimized=false;backlogQuery='';showFullPlan=false;
  mapDay='';historyDays=0;historySource='all';historyLimit=12;
  page.replaceChildren();previousToday=null;
  S=nextId?blank():readGuest();
  syncVolume();
  if(!nextId){if(!appwrap.hidden)render();route();return;}
  accountSync=createAccountSync({
    client,userId:nextId,blank,parse:parsePeakBackup,read:readLS,write:writeLS,remove:removeLS,
    report:reportSync,
    canRefresh:()=>appwrap.hidden||(!ov.open&&!document.activeElement.matches('input,textarea,[contenteditable],[role="slider"]')),
    apply(snapshot){
      let active=S.active;
      if(!accountReady){
        try{active=JSON.parse(readLS(timerKey())||'null');}catch{active=null;}
      }
      const state={...structuredClone(snapshot),view:S.view,filter:S.filter,active};
      try{S=parsePeakBackup(JSON.stringify(state));}catch{S={...state,active:null};}
      accountReady=true;
      syncVolume();
      if(!appwrap.hidden)render();
    },
  });
  loadAccount();
}
function syncLandingAccount(userId){
  for(const link of landing.querySelectorAll('[data-account-link], a[href="#account"]')){
    link.dataset.accountLink='';
    link.href=userId?'#profile':'#account';
    link.textContent=userId?'Profile':'Sign in';
    let signout=link.nextElementSibling;
    if(!signout?.matches('[data-landing-signout]')){
      signout=document.createElement('button');
      signout.type='button';signout.dataset.act='account-signout';signout.dataset.landingSignout='';
      signout.className=link.classList.contains('navbtn')?'navbtn landing-signout':'link landing-signout';
      signout.textContent='Sign out';link.after(signout);
    }
    signout.hidden=!userId;
  }
}
setInterval(()=>{if(!document.hidden)void accountSync?.poll();},8000);
window.addEventListener('online',()=>void accountSync?.poll());
function navHTML(preview=false){
  var c=preview?{today:3,backlog:6}:{today:openPlan().length,backlog:backlog().length};
  if(preview)return NAV.map(([id,label,icon])=>'<div class="navbtn"'+(id==='today'?' aria-current="page"':'')+'>'+svg(icon,20)+label+(c[id]?'<em>'+c[id]+'</em>':'')+'</div>').join('')
  return NAV.map(function(n){return '<button class="navbtn" type="button" data-act="nav" data-v="'+n[0]+'"'+(S.view===n[0]?' aria-current="page"':'')+'>'+svg(n[2],20)+'<span>'+n[1]+'</span>'+(c[n[0]]?'<em>'+c[n[0]]+'</em>':'')+'</button>'}).join('');
}
function renderShell(){
  if(!side.childElementCount){
    const nav=navHTML();
    side.innerHTML='<a class="brand" href="#home" aria-label="Back to the site">'+brandImage('logo')+'</a>'+nav+'<div class="side-gap"></div>'+
      '<button class="navbtn" type="button" data-act="settings">'+svg('sliders',20)+'<span>Settings</span></button>'+
      '<button class="navbtn" type="button" data-act="theme">'+themeIcons()+'<span>Appearance</span><em data-theme-label>'+themes[theme]+'</em></button>'+
      '<a class="navbtn" href="#guide">'+svg('guide',20)+'<span>Guide</span></a>'+
      '<a class="navbtn" href="#home">'+svg('back',20)+'<span>Back to site</span></a>';
    appMenu.innerHTML=nav+'<button class="navbtn" type="button" data-act="settings">'+svg('sliders',20)+'<span>Settings</span></button>'+
      '<a class="navbtn" href="#guide">'+svg('guide',20)+'<span>Guide</span></a>';
    syncThemeControls(side);
  }
  for(const container of [side,appMenu]){
    const squad=container.querySelector('a[href="#squad"]');
    if(accountId&&!squad){
      const settings=container.querySelector('[data-act="settings"]');
      const anchor=document.createElement('a');
      anchor.href='#squad';
      anchor.className='navbtn';
      anchor.innerHTML=svg('squad',20)+'<span>Squad</span>';
      (container.querySelector('.side-gap')||settings).before(anchor);
    }else if(!accountId)squad?.remove();
    let signout=container.querySelector('[data-sidebar-signout]');
    if(accountId&&!signout){
      signout=document.createElement('button');signout.type='button';signout.className='navbtn';
      signout.dataset.act='account-signout';signout.dataset.sidebarSignout='';
      signout.innerHTML=svg('back',20)+'<span>Sign out</span>';container.append(signout);
    }else if(!accountId)signout?.remove();
  }
  const counts={today:openPlan().length,backlog:backlog().length};
  for(const container of [side,appMenu]){
    for(const button of container.querySelectorAll('[data-act="nav"]')){
      const {v}=button.dataset;
      if(v===S.view)button.setAttribute('aria-current','page');
      else button.removeAttribute('aria-current');
      const count=counts[v];
      let badge=button.querySelector('em');
      if(count){
        if(!badge){badge=document.createElement('em');button.append(badge);}
        if(badge.textContent!==String(count))badge.textContent=count;
      }else badge?.remove();
    }
  }
  slideNavigation(side,side.querySelector('[aria-current="page"]'));
}

/* ---------- views ---------- */
const expanded = new Set();
const clearedFields=new Map();
function fieldClearButton(id){
  const undo=clearedFields.has(id);
  const label=undo?'Undo clear':'Clear '+(id==='addin'?'task name':'search');
  return '<button class="t-clear-btn" type="button" data-act="clear-field" data-id="'+id+'" aria-label="'+label+'" data-tooltip="'+label+
    '"'+((undo||(id==='notes-search'?notesQuery:id==='backlog-search'?backlogQuery:''))?'':' hidden')+'>'+svg(undo?'back':'close',15)+'</button>';
}
function syncClearButton(field){
  const button=field.closest('.t-clear')?.querySelector('[data-act="clear-field"]');
  if(!button)return;
  const undo=clearedFields.has(field.id)&&!field.value;
  const label=undo?'Undo clear':'Clear '+(field.id==='addin'?'task name':'search');
  button.hidden=!undo&&!field.value;
  button.dataset.tooltip=label;
  button.setAttribute('aria-label',label);
  button.innerHTML=svg(undo?'back':'close',15);
}
function accordion(id,label,content){
  const open=expanded.has(id);
  return '<div class="t-acc" data-open="'+open+'"><button class="t-acc-head" type="button" data-act="accordion" data-id="'+id+
    '" aria-controls="'+id+'" aria-expanded="'+open+'">'+label+
    '<span class="t-acc-chevron" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6.5L8 10.5L12 6.5"/></svg></span></button>'+
    '<div class="t-acc-panel" id="'+id+'"'+(open?'':' inert')+'><div class="t-acc-panel-inner"><div class="acc-content">'+content+'</div></div></div></div>';
}
function setDisclosure(id,open){
  const panel=$(id);
  if(!panel)return;
  const item=panel.closest('.t-acc');
  if(open)for(const sibling of item.parentElement.children){
    const other=sibling.querySelector(':scope > .t-acc-panel');
    if(sibling!==item&&sibling.matches('.t-acc:not(.t-select)[data-open="true"]')&&other?.id)setDisclosure(other.id,false);
  }
  if(open)expanded.add(id);else expanded.delete(id);
  item.dataset.open=String(open);
  panel.previousElementSibling.setAttribute('aria-expanded',String(open));
  panel.inert=!open;
}
function requiredField(id,emptyMessage,markup){
  return '<div class="t-input-wrap" data-empty-message="'+emptyMessage+'">'+markup+
    '<p id="'+id+'-error" class="t-error-msg" role="alert"></p></div>';
}
function addForm(target,ph){
  const choices=['',...WEIGHTS].map((value)=>
    '<button class="weight-option" type="button" data-act="add-weight" data-v="'+value+'" aria-pressed="'+!value+'">'+
    (value?weightMeter(value)+LOADS[value]:'Auto')+'</button>').join('');
  const input=requiredField('addin','Enter a task name.','<div class="t-clear">'+
    '<input class="t-input" id="addin" type="text" placeholder="'+ph+'" aria-label="Add a task" aria-describedby="addprev addin-error" data-typing-sound required>'+
    fieldClearButton('addin')+'</div>');
  return '<form class="task-add" data-form="add" data-target="'+target+'" autocomplete="off"><div class="addform">'+input+'<button class="btn dark" type="submit">'+svg('plus',16)+'Add</button></div>'+
    '<input type="hidden" id="add-weight" value=""><div class="add-options"><div class="task-estimate">'+
    '<label for="add-minutes">Estimate (min)</label><input type="number" id="add-minutes" min="1" max="1440" step="1" placeholder="30" aria-describedby="addprev"></div>'+
    accordion('weight-options','Weight <span id="weight-label">Auto · Medium</span>',
      '<div class="weight-options" role="group" aria-label="Task weight">'+choices+'</div>')+
    '<div class="addprev" id="addprev">Try <b>Write intro 45m</b>. Auto uses the estimate unless you choose a weight.</div></div></form>';
}
function readTaskDraft(){
  return taskDraft($('addin').value,$('add-minutes').value,$('add-weight').value);
}
function addTask(draft,planned){
  S.tasks.push({id:uid(),...draft,planned,done:false,actual:0});
}
function noticeHTML(){
  return S.sample?'<div class="notice glass"><span>Example tasks and history are loaded so you can see how Peak works.</span><button class="btn line sm" type="button" data-act="clear-sample">Clear examples</button></div>':'';
}
function taskRow(t,i,n,dragEnabled){
  const handle=dragEnabled?'<span class="reorder-handle" data-reorder-handle aria-hidden="true" data-tooltip="Drag to reorder">'+svg('grip',18)+'</span>':'';
  return '<li class="row task-row t-reorder-item" data-reorder-id="'+esc(t.id)+'">'+handle+'<button class="cb t-check" role="checkbox" aria-checked="false" type="button" data-act="toggle" data-id="'+esc(t.id)+'" data-tooltip="Mark task complete" aria-label="Mark done: '+esc(t.title)+'">'+svg('check',16)+'</button>'+
    taskTitle(t)+taskEditControls(t)+
    '<div class="tools"><button class="tool play" type="button" data-tooltip="Start focus timer" data-act="start-task" data-id="'+esc(t.id)+'" aria-label="Focus on '+esc(t.title)+'">'+svg('play',16,true)+'</button>'+
    '<button class="tool minor rare" type="button" data-act="up" data-id="'+esc(t.id)+'" aria-label="Move task up" data-tooltip="Move task up"'+(i===0?' disabled':'')+'>'+svg('up',16)+'</button>'+
    '<button class="tool minor rare" type="button" data-act="down" data-id="'+esc(t.id)+'" aria-label="Move task down" data-tooltip="Move task down"'+(i===n-1?' disabled':'')+'>'+svg('down',16)+'</button>'+
    '<button class="tool minor" type="button" data-act="later" data-id="'+esc(t.id)+'" aria-label="Move to Backlog" data-tooltip="Move to Backlog">'+svg('later',16)+'</button>'+
    '<button class="tool minor" type="button" data-act="del" data-id="'+esc(t.id)+'" aria-label="Delete task" data-tooltip="Delete task">'+svg('trash',16)+'</button></div></li>';
}
function taskTitle(t){
  const slot=dateFromSlot(t.slot);
  return '<div class="rmain"><span class="ttl">'+esc(t.title)+'</span><span class="rmeta">'+t.est+' min'+(t.actual?' · '+fmt(t.actual)+' focused':'')+
    (slot?' · '+slot.toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'')+'</span></div>';
}
function capacityCard(done,real,cap,msg=''){
  const total=Math.max(cap,done+real,1);
  const pc=(n)=>(n/total*100).toFixed(1)+'%';
  return '<section class="card glass" aria-label="Capacity"><div class="cap-top"><div><div class="label">Today\'s capacity</div>'+
    '<div class="cap-big"><span><strong>'+fmt(done)+'</strong> focused</span><span><strong>'+fmt(real)+'</strong> to go</span></div></div>'+
    '<div class="cap-lim">Day limit '+fmt(cap)+'</div></div>'+
    '<div class="track" role="img" aria-label="'+fmt(done)+' focused, '+fmt(real)+' planned, limit '+fmt(cap)+'"><i class="seg-done" style="width:'+pc(done)+'"></i><i class="seg-plan" style="width:'+pc(real)+'"></i><b class="mark" style="left:'+pc(cap)+'"></b></div>'+msg+'</section>';
}
function nextCard(t,why,r,preview=false){
  const len=preview?25:sessionLen(t);
  const control=(label,style,action)=>preview?'<span class="btn '+style+'">'+label+'</span>':
    '<button class="btn big '+style+'" type="button" data-act="'+action+'" data-id="'+esc(t.id)+'">'+label+'</button>';
  return '<section class="card glass next" aria-label="Next up"><div class="meta"><span class="label">Next up</span></div>'+
    '<h2 class="big" title="'+esc(t.title)+'">'+esc(t.title)+'</h2>'+
    '<div class="meta">'+(preview?weightIndicator(t.load):taskEditControls(t))+'<span class="chip mono">'+t.est+' min</span>'+
    (r>1.05?'<span class="chip mono">about '+fmt(t.est*r)+' at your pace</span>':'')+'</div>'+
    '<p class="why">'+why+'</p><div class="actions">'+
    control(svg('play',18,true)+'<span data-next-duration>Start '+len+' min focus</span>','primary','start-task')+control('Just 10 minutes','line','start10')+
    '</div>'+(preview?'':'<div class="focus-presets"><span class="muted">Default session</span><div class="seg" role="group" aria-label="Default focus duration">'+[15,25,50,90].map((n)=>
      '<button type="button" data-act="len" data-n="'+n+'" aria-label="'+n+' minutes" aria-pressed="'+(S.settings.focus===n)+'">'+n+'m</button>').join('')+'</div></div>')+'</section>';
}
function renderPreview(){
  $('preview-energy').innerHTML=energySlider(4);
  $('preview-nav').innerHTML=navHTML(true);
  const plan=[{title:'Review adviser notes',load:'medium',est:45},{title:'Reply to group chat',load:'light',est:10}];
  $('preview-main').innerHTML='<div class="preview-heading"><h2>Today</h2><span class="muted">3 left · 1 done</span></div><div class="preview-dashboard">'+
    nextCard({title:'Write Chapter 3 methodology',load:'heavy',est:90},'Good energy suits a heavy task.',1.4,true)+
    '<section class="card glass preview-energy"><div class="label">Clock Speed</div><h3>How is your energy?</h3>'+energySlider(4)+'</section>'+
    capacityCard(45,125,300)+
    '<section class="card glass preview-habits"><div class="card-head"><h3>Daily habits</h3><span class="chip mono">1 / 2 today</span></div>'+
    '<div class="habit on"><span class="cb">'+svg('check',14)+'</span>Morning walk</div><div class="habit"><span class="cb"></span>Read 10 pages</div></section>'+
    '<section class="card glass preview-plan"><h3>Today’s plan</h3><ul class="rows">'+plan.map((t)=>
      '<li class="row"><span class="cb"></span>'+taskTitle(t)+weightIndicator(t.load)+'</li>').join('')+'</ul></section></div>';
}
function viewToday(){
  var k=dayKey(),d=new Date(),open=openPlan(),dn=doneToday(),closed=S.closed[k];
  const level=energy();
  const match=nextTask();
  const throttle=Boolean(level&&level<=2);
  const visible=throttle&&!showFullPlan?open.filter((t)=>energyFits(t,level)).slice(0,3):open;
  var planned=open.reduce(function(a,t){return a+Math.max(0,t.est-(t.actual||0))},0),r=ratio(),real=Math.round(planned*r),done=focusToday(),cap=S.settings.capacity;
  var over=done+real-cap,msg;
  if(over>0)msg='<p class="warn">'+svg('alert',18)+'Over your limit by '+fmt(over)+'. Move something to the backlog or it will not get done.</p>';
  else if(r>1.05)msg='<p class="muted">Estimates are padded by '+Math.round((r-1)*100)+'%, based on how long your tasks really take. Room for '+fmt(cap-done-real)+' more.</p>';
  else msg='<p class="muted">Room for '+fmt(cap-done-real)+' more. Add only what you can finish.</p>';
  var st=streak();
  var head='<div class="head"><div><div class="label">'+d.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})+'</div><h1>Today</h1><p class="sub">'+open.length+' left · '+dn.length+' done · '+fmt(done)+' focused</p></div>'+
    '<div class="head-actions">'+(st?'<span class="chip" title="Days in a row with a focus session">'+svg('bolt',14)+st+' day streak</span>':'')+
    captureButton()+'<button class="btn line" type="button" data-act="shutdown">'+svg('flag',16)+'End day</button></div></div>';
  var capHTML=capacityCard(done,real,cap,msg);
  var nextHTML;
  if(closed){
    nextHTML='<section class="card glass next empty"><span class="label">Day closed</span><h2 class="big">Done for today. Rest well.</h2><p class="muted">'+dn.length+' tasks finished, '+fmt(done)+' of focus. Tomorrow starts with what you carried over.</p><div class="actions"><button class="btn line" type="button" data-act="reopen">Reopen the day</button></div></section>';
  }else if(!open.length){
    var sg=backlog().slice(0,3);
    nextHTML='<section class="card glass next empty"><span class="label">'+(dn.length?'Plan complete':'Next up')+'</span><h2 class="big">'+(dn.length?'Everything planned is done.':'No task planned yet')+'</h2>'+
      '<p class="muted">'+(dn.length?'Close the day, or add one more small task.':'Add a few tasks below, or pull some from your backlog.')+'</p>'+
      (sg.length?'<div class="sugg">'+sg.map(function(t){return '<div class="row"><div class="rmain"><span class="ttl">'+esc(t.title)+'</span><span class="rmeta">'+t.est+' min</span></div>'+taskEditControls(t)+'<button class="btn sm line" type="button" data-act="plan" data-id="'+esc(t.id)+'">Add to today</button></div>'}).join('')+'</div>':'')+
      '<div class="actions"><button class="btn primary" type="button" data-act="focus-add">'+svg('plus',16)+'Add a task</button>'+
      (dn.length?'<button class="btn line" type="button" data-act="shutdown">'+svg('flag',16)+'End day</button>':'')+'</div></section>';
  }else if(match){
    const {t,why}=match;
    nextHTML=nextCard(t,why,r);
  }else{
    nextHTML='<section class="card glass next empty"><span class="label">Next up</span><h2 class="big">Make room for an easier task.</h2><p class="muted">Add a task that fits your current energy, or choose one from the full plan.</p></section>';
  }
  const totalTasks=open.length+dn.length;
  const progress=totalTasks?'<div class="day-progress"><label for="task-progress">'+dn.length+' of '+totalTasks+' tasks completed today</label><progress id="task-progress" value="'+dn.length+'" max="'+totalTasks+'"></progress></div>':'';
  var planCard='<section class="card glass" aria-label="Today\'s plan"><div class="card-head"><h2>Today\'s plan</h2><span class="muted mono" style="font-size:12px">press <kbd>n</kbd> to add</span></div><div class="today-progress">'+progress+'</div>'+addForm('today','Add a task to today')+
    '<div class="today-plan-results">'+(throttle?'<div class="card-head"><span class="muted">Throttle · up to 3 light tasks</span><button class="btn line sm" type="button" data-act="show-plan" aria-pressed="'+showFullPlan+'">'+(showFullPlan?'Show easy wins':'Show full plan')+'</button></div>':'')+
    (visible.length?'<ul class="rows t-reorder">'+visible.map((t)=>taskRow(t,open.indexOf(t),open.length,visible.length>1)).join('')+'</ul>':'<p class="muted">'+(open.length?'No light tasks in today’s plan.':'Nothing planned yet.')+'</p>')+
    (dn.length?'<div class="label rowlist-title">Done today</div><ul class="rows">'+dn.map(function(t){return '<li class="row done"><button class="cb t-check" role="checkbox" aria-checked="true" type="button" data-act="toggle" data-id="'+esc(t.id)+'" data-tooltip="Mark task incomplete" aria-label="Mark not done: '+esc(t.title)+'">'+svg('check',16)+'</button><div class="rmain"><span class="ttl">'+esc(t.title)+'</span><span class="rmeta">'+fmt(t.actual||0)+' of focus</span></div>'+taskEditControls(t)+'</li>'}).join('')+'</ul>':'')+'</div></section>';
  var energyCard='<section class="card glass energy-card check-in-card" aria-label="Energy"><div><div class="label">Clock Speed</div><h2>How is your energy?</h2><p class="muted">Check in to get a task that fits.</p></div>'+energySlider(level,'energy')+'</section>';
  const habitsDone=S.habits.filter((habit)=>habit.days[k]).length;
  var habitCard='<section class="card glass" aria-label="Habits"><div class="card-head"><h2>Daily habits</h2>'+
    (S.habits.length?'<span class="chip mono">'+habitsDone+' / '+S.habits.length+' today</span>':'')+'</div><div class="habit-results">'+
    (S.habits.length?S.habits.map(function(h){var on=!!h.days[k],hs=habitStreak(h);return '<div class="habit'+(on?' on':'')+'"><button class="cb t-check" role="checkbox" type="button" data-act="habit" data-id="'+esc(h.id)+'" aria-checked="'+on+'" aria-label="'+esc(h.name)+'">'+svg('check',14)+'</button><span class="hname">'+esc(h.name)+'</span><small>'+(hs?hs+'d':'')+'</small><button class="tool minor" type="button" data-act="habit-del" data-id="'+esc(h.id)+'" aria-label="Remove habit" data-tooltip="Remove habit">'+svg('close',14)+'</button></div>'}).join(''):'<p class="muted">Add one small habit you want to keep.</p>')+
    '</div><form class="addform" data-form="habit" autocomplete="off">'+requiredField('habit-in','Enter a habit name.',
      '<input class="t-input" id="habit-in" type="text" placeholder="New habit" aria-label="New habit" aria-describedby="habit-in-error" data-typing-sound required>')+
    '<button class="btn line" type="submit" aria-label="Add habit" data-tooltip="Add habit">'+svg('plus',16)+'</button></form></section>';
  return head+'<div class="today-notice">'+noticeHTML()+'</div><div class="today-grid"><div class="today-next">'+nextHTML+'</div>'+
    '<div class="today-energy">'+energyCard+'</div><div class="today-capacity">'+capHTML+'</div>'+
    '<div class="today-plan">'+planCard+'</div><div class="today-routines stack-col">'+habitCard+'<div id="music-slot"></div></div></div>';
}
let backlogQuery='';
const backlogFilters=[['all','All'],...Object.entries(LOADS)];
function viewBacklog(){
  const tasks=backlog();
  const filter=S.filter||'all';
  const head='<div class="head"><div><div class="label">Ideas and later</div><h1>Backlog</h1><p class="sub">Save future work and pull in only what fits today.</p></div><div class="head-actions">'+captureButton()+'</div></div>';
  const filters=backlogFilters.map(([key,label])=>'<button type="button" data-act="filter" data-f="'+key+
    '" aria-pressed="'+(filter===key)+'">'+label+' <span>'+tasks.filter((task)=>key==='all'||task.load===key).length+'</span></button>').join('');
  const rows=tasks.map((task)=>'<li class="row backlog-row" data-load="'+task.load+'">'+taskTitle(task)+taskEditControls(task)+
    '<div class="tools"><button class="btn sm line" type="button" data-act="plan" data-id="'+esc(task.id)+'">Add to today</button>'+
    '<button class="tool" type="button" data-act="del" data-id="'+esc(task.id)+'" aria-label="Delete task" data-tooltip="Delete task">'+svg('trash',16)+'</button></div></li>').join('');
  return head+noticeHTML()+'<section class="card glass"><h2>Add to Backlog</h2>'+addForm('backlog','Add a task for later')+'</section>'+
    '<section class="card glass"><div class="card-head"><h2>Saved tasks</h2><span class="muted" id="backlog-count" role="status"></span></div>'+
    (tasks.length?'<div class="backlog-controls"><div class="backlog-search t-clear">'+svg('search',18)+
      '<input type="search" id="backlog-search" placeholder="Search tasks" aria-label="Search backlog tasks" data-typing-sound value="'+esc(backlogQuery)+'">'+fieldClearButton('backlog-search')+'</div>'+
      '<div class="seg backlog-filters" role="group" aria-label="Filter by weight">'+filters+'</div></div>'+
      '<ul class="rows" id="backlog-rows">'+rows+'</ul><div id="backlog-no-match" class="workspace-empty" hidden><p>No tasks match your search or weight filter.</p>'+
      '<button class="btn line sm" type="button" data-act="clear-backlog-filters">Clear filters</button></div>':
      '<p class="workspace-empty">No saved tasks yet. Add an idea above, or send a note here from Quick Capture.</p>')+'</section>';
}
function updateBacklogResults(){
  const results=$('backlog-rows');
  if(!results)return;
  const filter=S.filter||'all';
  const query=backlogQuery.trim().toLocaleLowerCase();
  let count=0;
  for(const row of results.children){
    row.hidden=(filter!=='all'&&row.dataset.load!==filter)||!row.querySelector('.ttl').textContent.toLocaleLowerCase().includes(query);
    if(!row.hidden)count++;
  }
  for(const button of page.querySelectorAll('[data-act="filter"]'))button.setAttribute('aria-pressed',String(filter===button.dataset.f));
  $('backlog-no-match').hidden=count!==0;
  $('backlog-count').textContent=count+' of '+results.children.length+' tasks';
}
function viewPipeline(){
  const active=S.active;
  const focus=active&&['focus','check'].includes(active.phase);
  const cooling=active&&['break','breakdone'].includes(active.phase);
  const queued=S.tasks.filter((t)=>!t.done&&t.id!==active?.taskId);
  const done=S.tasks.filter((t)=>t.done&&t.id!==active?.taskId).sort((a,b)=>(b.doneAt||0)-(a.doneAt||0));
  const column=(label,icon,count,items,isActive=false)=>'<section class="card glass pipeline-column'+(isActive?' is-active':'')+
    '"><div class="card-head"><h2>'+svg(icon,18)+label+'</h2><span class="chip mono">'+count+'</span></div>'+items+'</section>';
  const card=(t,controls)=>'<li class="pipeline-task">'+taskTitle(t)+taskEditControls(t)+controls+'</li>';
  const activeCard=active?'<div class="pipeline-task"><strong>'+esc(active.title)+'</strong>'+
    '<span class="muted">'+(active.paused?'Paused':active.phase==='break'?'On a break':active.phase==='focus'?'Session running':'Check-in ready')+'</span>'+
    '<button class="btn primary sm" type="button" data-act="resume-focus">Open timer <span id="minimized-timer"></span></button></div>':'';
  const queueCards=queued.map((t)=>card(t,'<div class="pipeline-origin">'+
    (!t.planned?'Backlog':t.slot&&t.slot.slice(0,10)>dayKey()?'Scheduled':'Today')+'</div><div class="actions">'+
    (t.planned?'':'<button class="btn line sm" type="button" data-act="plan" data-id="'+esc(t.id)+'">Add to today</button>')+
    (!active&&energyFits(t,energy())?'<button class="btn line sm" type="button" data-act="start-task" data-id="'+esc(t.id)+'">Start focus</button>':'')+
    '</div>')).join('');
  return '<div class="head"><div><div class="label">Task flow</div><h1>Pipeline</h1><p class="sub">Follow each task from your queue through focus and cooldown.</p></div></div>'+
    '<div class="pipeline">'+column('Queue','list',queued.length,queueCards?'<ul class="rows">'+queueCards+'</ul>':'<p class="workspace-empty">No pending tasks.</p>')+
    column('In focus','bolt',focus?1:0,focus?activeCard:'<p class="workspace-empty">No active focus session.</p>',focus)+
    column('Cooldown','clock',cooling?1:0,cooling?activeCard:'<p class="workspace-empty">No active break.</p>',cooling)+
    column('Done','check',done.length,done.length?'<ul class="rows">'+done.map((t)=>card(t,'')).join('')+'</ul>':'<p class="workspace-empty">Completed tasks appear here.</p>')+
    '</div>';
}
let mapDay='';
function lowEnergySlot(task,slot,averages){
  const start=dateFromSlot(slot);
  const level=start?averages[start.getHours()]:null;
  return task?.load==='heavy'&&level!==null&&level<3;
}
function viewEnergyMap(){
  const day=mapDay||dayKey();
  const averages=hourlyEnergy(S.energyLog||[]);
  const tasks=S.tasks.filter((task)=>!task.done);
  const scheduled=tasks.filter((task)=>task.slot).sort((a,b)=>a.slot.localeCompare(b.slot));
  const dayTasks=scheduled.filter((task)=>task.slot.slice(0,10)===day);
  const hours=averages.map((level,hour)=>{
    const label=level===null?'No check-ins':level.toFixed(1)+' out of 5';
    return '<div class="energy-hour" data-level="'+(level===null?0:Math.round(level))+'" title="'+hr(hour)+', '+label+'"><span>'+hr(hour)+'</span><b>'+ (level===null?'–':level.toFixed(1))+'</b></div>';
  }).join('');
  const planControls=tasks.length?'<form class="slot-form" data-form="schedule"><div><label for="slot-task-trigger">Task</label><select id="slot-task" name="task" aria-label="Task" data-accordion-select required>'+
    tasks.map((t)=>'<option value="'+esc(t.id)+'">'+esc(t.title)+' · '+LOADS[t.load]+'</option>').join('')+'</select></div>'+
    timeField('slot-time','Time')+'<div class="actions">'+
    '<button class="btn line sm" type="button" data-act="suggest-slot">Suggest a time</button><button class="btn primary sm" type="submit">Schedule</button></div>'+
    '<p class="muted" id="slot-feedback" role="status"></p></form>':'<p class="muted">Add a task in Today or Backlog to schedule it here.</p>';
  const heatmap='<section class="card glass"><h2>Energy by hour</h2><p class="muted">Average Clock Speed rating at each local hour.</p>'+
    (!averages.some((level)=>level!==null)?'<p class="workspace-empty">Check in on Today to start seeing patterns here.</p>':'')+
    '<div class="energy-hours" aria-label="Average energy by local hour">'+hours+'</div>'+
    '<div class="energy-legend" aria-label="Energy scale">'+[['1–2','Low',1],['3','Okay',2],['4–5','High',3]].map(([range,label,rating])=>
      '<span><i class="energy-rungs" data-rating="'+rating+'" aria-hidden="true"><b></b><b></b><b></b></i>'+range+' '+label+'</span>').join('')+'</div></section>';
  return '<div class="head"><div><div class="label">Plan around your energy</div><h1>Energy Map</h1><p class="sub">See your typical energy by hour and schedule tasks for a day.</p></div></div>'+
    '<div class="energy-layout">'+
    '<section class="card glass"><div class="card-head"><h2>Schedule tasks</h2><input type="hidden" id="map-day" value="'+day+'">'+
    '<button class="btn line sm date-choice" type="button" data-act="choose-date" aria-haspopup="dialog" aria-label="Choose date, '+esc(formatWheelDate(day))+'">'+
    svg('calendar',17)+esc(formatWheelDate(day))+'</button></div>'+planControls+
    (dayTasks.length?'<ul class="rows">'+dayTasks.map((t)=>'<li class="row">'+taskTitle(t)+taskEditControls(t)+
      '<button class="btn line sm" type="button" data-act="unschedule" data-id="'+esc(t.id)+'">Unschedule</button>'+
      (lowEnergySlot(t,t.slot,averages)?'<span class="slot-warning">'+svg('alert',15)+' Usually a low-energy hour</span>':'')+'</li>').join('')+
    '</ul>':'<p class="muted">Nothing scheduled for this day.</p>')+
    (scheduled.some((task)=>task.slot.slice(0,10)!==day)?accordion('scheduled-dates','Other scheduled days',
      '<div class="actions">'+[...new Set(scheduled.map((task)=>task.slot.slice(0,10)))].filter((date)=>date!==day)
        .map((date)=>'<button class="btn line sm" type="button" data-act="map-date" data-v="'+date+'">'+date+'</button>').join('')+'</div>'):'')+
    '</section>'+heatmap+'</div>';
}
let historyDays=0,historySource='all',historyLimit=12;
const sessionTime=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'});
function sessionClock(session){
  const start=new Date(session.start);
  if(session.end===undefined)return 'Started '+sessionTime.format(start);
  const end=new Date(session.end);
  return sessionTime.format(start)+' – '+sessionTime.format(end)+
    (dayKey(start)!==dayKey(end)?' ('+formatWheelDate(dayKey(end))+')':'');
}
function historyRows(){
  const sessions=filterFocusHistory(S.sessions,historyDays,historySource);
  if(!sessions.length)return '<p class="workspace-empty">'+(S.sessions.length?'No sessions match these filters.':'Your recorded sessions will appear here.')+'</p>';
  let day='',list='';
  for(const session of sessions.slice(0,historyLimit)){
    const key=dayKey(new Date(session.start));
    if(key!==day){
      list+=(day?'</ul></section>':'')+'<section class="history-day"><h3>'+esc(formatWheelDate(key))+'</h3><ul class="rows">';
      day=key;
    }
    list+='<li class="row history-row"><div><strong>'+esc(session.taskTitle)+'</strong><div class="muted">'+esc(sessionClock(session))+'</div></div>'+
      '<div class="history-meta"><span class="chip">'+(session.source==='manual'?'Manual':'Timer')+'</span><b>'+fmt(session.dur)+'</b></div></li>';
  }
  return list+'</ul></section>'+(sessions.length>historyLimit?'<button class="btn line" type="button" data-act="more-history">Show more sessions</button>':'');
}
function sessionHistoryHTML(){
  const options=(values,current)=>values.map(([value,label])=>'<option value="'+value+'"'+(value===current?' selected':'')+'>'+label+'</option>').join('');
  return '<section class="card glass" aria-labelledby="history-title"><div class="card-head"><h2 id="history-title">Session history</h2>'+
    '<div class="history-filters"><select id="history-days" data-accordion-select aria-label="Session date range">'+options([[0,'All dates'],[7,'Last 7 days'],[30,'Last 30 days']],historyDays)+'</select>'+
    '<select id="history-source" data-accordion-select aria-label="Session source">'+options([['all','All sources'],['timer','Timer'],['manual','Manual']],historySource)+'</select></div></div>'+
    '<div class="history-results" id="history-results">'+historyRows()+'</div></section>';
}
function allTimeReview(){
  const months=focusMonths(S.sessions);
  const highest=Math.max(1,...months.map((month)=>month.minutes));
  const monthLabel=new Intl.DateTimeFormat(undefined,{month:'short'});
  const fullLabel=new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'});
  const total=S.sessions.reduce((minutes,session)=>minutes+session.dur,0);
  const metrics=[[fmt(total),'Total focus'],[S.sessions.length,'Recorded sessions'],[streak()+'d','Current streak']];
  return '<div class="review-overview"><section class="card glass"><h2>All-time focus</h2><div class="stats">'+
    metrics.map(([value,label])=>'<div class="stat"><b>'+value+'</b><span>'+label+'</span></div>').join('')+
    '</div></section><section class="card glass"><h2>Focus by month</h2><div class="chart month-chart" role="img" aria-label="'+
    esc(months.map(({date,minutes})=>fullLabel.format(date)+': '+fmt(minutes)).join(', '))+'">'+months.map(({date,minutes},index)=>
      '<div class="c'+(index===11?' hi':'')+'" title="'+esc(fullLabel.format(date)+' · '+fmt(minutes))+'"><i style="height:'+Math.max(3,Math.round(minutes/highest*84))+
      'px"></i><span>'+esc(monthLabel.format(date))+'</span></div>').join('')+'</div></section></div>';
}
function viewReview(){
  var days=[],i,map={};
  for(i=6;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);var o={k:dayKey(d),l:d.toLocaleDateString(undefined,{weekday:'short'}),min:0,today:i===0};days.push(o);map[o.k]=o}
  var total=0,count=0,timedCount=0,dis=0,h;
  const hours=Array(24).fill(0);
  const week=S.sessions.filter((session)=>map[dayKey(new Date(session.start))]);
  week.forEach(function(s){const start=new Date(s.start);map[dayKey(start)].min+=s.dur;total+=s.dur;count++;if(s.source!=='manual'){timedCount++;dis+=s.distractions||0;}hours[start.getHours()]+=s.dur});
  const maxd=Math.max(1,...days.map((day)=>day.min)),maxh=Math.max(1,...hours);
  var best=-1,bestv=0;for(h=0;h<24;h++){var v=hours[h]+hours[(h+1)%24];if(v>bestv){bestv=v;best=h}}
  var rr=rawRatio(),avgD=timedCount?dis/timedCount:0;
  var head='<div class="head"><div><h1>Review</h1><p class="sub">Your focus hours, completed tasks, and cooldowns.</p></div>'+
    '<button class="btn line" type="button" data-act="log-focus">'+svg('plus',16)+'Log past focus</button></div>';
  var stats='<section class="card glass"><h2>Last 7 days</h2><div class="stats"><div class="stat"><b>'+fmt(total)+'</b><span>Focus time</span></div><div class="stat"><b>'+count+'</b><span>Sessions</span></div><div class="stat"><b>'+(timedCount?avgD.toFixed(1):'—')+'</b><span>Distractions per timed session</span></div><div class="stat"><b>'+(rr?rr.toFixed(1)+'×':'None yet')+'</b><span>Real time vs estimate</span></div></div></section>';
  var chart='<section class="card glass"><h2>Focus minutes per day</h2>'+(!count?'<p class="workspace-empty">Your weekly chart starts after your first focus session.</p>':
    '<div class="chart" role="img" aria-label="'+esc(days.map((day)=>day.l+' '+day.min+' minutes').join(', '))+'">'+days.map(function(x){return '<div class="c'+(x.today?' hi':'')+'"><b>'+x.min+'</b><i style="height:'+Math.max(3,Math.round(x.min/maxd*110))+'px"></i><span>'+esc(x.l)+'</span></div>'}).join('')+'</div>')+'</section>';
  var hrs='<section class="card glass"><h2>When you focus</h2>'+(bestv?
    '<div class="hours" role="img" aria-label="'+esc(hours.flatMap((minutes,hour)=>minutes?[hr(hour)+' '+minutes+' minutes']:[]).join(', '))+'">'+hours.map(function(minutes,hour){
      const inBest=hour===best||hour===(best+1)%24;
      return '<div class="c'+(inBest?' hi':'')+'" title="'+hr(hour)+', '+minutes+' min"><i style="height:'+Math.max(2,Math.round(minutes/maxh*80))+'px"></i></div>';
    }).join('')+'</div><div class="hour-axis" aria-hidden="true"><span>12 AM</span><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div>':
    '<p class="workspace-empty">Log some focus time to see which hours you use most.</p>')+'</section>';
  var ins=[];
  if(best>=0&&bestv>0)ins.push(['clock','You logged the most focus time between '+hr(best)+' and '+hr(best+2)+'.']);
  if(rr)ins.push(['alert','Your tasks take about '+rr.toFixed(1)+' times your estimate. Peak pads your day by '+Math.round((ratio()-1)*100)+'% so the plan stays honest.']);
  if(timedCount)ins.push(['eye',avgD<1?'You rarely get distracted. Keep the parking lot habit.':'You log '+avgD.toFixed(1)+' distractions per session. Write the thought in the parking lot instead of acting on it.']);
  if(!ins.length)ins.push(['bolt','Finish a focus session and your patterns appear here.']);
  var insights='<section class="card glass"><h2>What this means</h2><ul class="insights">'+ins.map(function(x){return '<li>'+svg(x[0],18)+'<span>'+x[1]+'</span></li>'}).join('')+'</ul></section>';
  const completion=WEIGHTS.map((load)=>'<li class="row weight-summary">'+weightMeter(load)+'<span>'+LOADS[load]+'</span><strong>'+
    S.tasks.filter((task)=>task.done&&task.load===load&&task.doneAt&&map[dayKey(new Date(task.doneAt))]).length+
    '</strong></li>').join('');
  const breaks=week.filter((session)=>session.cooldown);
  const cooldown='<section class="card glass"><h2>Cooldowns</h2>'+(breaks.length?
    '<p>'+breaks.filter((s)=>s.cooldown==='completed').length+' finished · '+breaks.filter((s)=>s.cooldown==='skipped').length+
    ' skipped · '+breaks.filter((s)=>s.returned||s.cooldown==='returned').length+' followed by an energy check-in</p>':
    '<p class="muted">Your cooldown patterns appear after a focus session.</p>')+'</section>';
  const notes=week.filter((session)=>session.note).sort((a,b)=>b.start-a.start).map((session,index)=>
    accordion('review-note-'+index,esc(session.taskTitle)+' · '+esc(new Date(session.start).toLocaleDateString()),
      '<div class="note-preview">'+notePreview(session.note,esc)+'</div>')).join('');
  return head+noticeHTML()+allTimeReview()+sessionHistoryHTML()+stats+chart+focusCalendar(S.sessions,fmt,esc)+'<div class="cols"><div class="stack-col">'+hrs+
    '<section class="card glass"><h2>Completion by weight</h2><ul class="rows">'+completion+'</ul></section></div><div class="stack-col">'+
    insights+cooldown+'</div></div>'+(notes?'<section class="card glass"><h2>Session notes</h2>'+notes+'</section>':'');
}
function workspaceFooter(){return '<nav aria-label="Footer"><span class="footer-brand">'+brandImage('icon','Peak')+'</span><a href="#guide">Guide</a><a href="#changelog">Changelog</a><a href="'+import.meta.env.BASE_URL+'privacy.html">Privacy</a><a href="'+import.meta.env.BASE_URL+'terms.html">Terms</a><a href="#changelog" class="ver">'+releaseLabel+'</a></nav><div class="made">Created by Wrenier '+svg('heart',12,true)+' · Copyright © 2026. All rights reserved.</div>'}
const hideTaskTooltip=setupTaskTooltips();
const todayRegions=['.timer-notice','.head','.today-notice','.today-next','.today-energy','.today-capacity',
  '.today-progress','.today-plan-results','.today-routines .card-head','.habit-results'];
let previousToday;
function updateToday(html){
  const template=document.createElement('template');
  template.innerHTML=html;
  if(previousToday){
    for(const selector of todayRegions){
      const next=template.content.querySelector(selector);
      if(next.outerHTML===previousToday.querySelector(selector).outerHTML)continue;
      const current=page.querySelector(selector);
      // The slider has already committed this value and may still be snapping.
      if(selector==='.today-energy'&&current.querySelector('.energy-slider').dataset.energyValue===
        next.querySelector('.energy-slider').dataset.energyValue)continue;
      current.replaceWith(next.cloneNode(true));
    }
  }else page.replaceChildren(template.content.cloneNode(true));
  previousToday=template.content;
}
function renderPage(){
  const previousForm=page.querySelector('[data-form="add"]');
  if(previousForm)addDrafts.set(previousForm.dataset.target,[ $('addin').value,$('add-minutes').value,$('add-weight').value ]);
  hideTaskTooltip();
  const views={today:viewToday,backlog:viewBacklog,notes:viewNotes,review:viewReview,pipeline:viewPipeline,'energy-map':viewEnergyMap};
  const timer=S.active&&focusMinimized&&S.view!=='pipeline'?'<div class="notice glass"><strong>'+esc(S.active.title)+'</strong><button class="btn primary sm" type="button" data-act="resume-focus">Open timer <span id="minimized-timer"></span></button></div>':'';
  const content=views[S.view]();
  const account=accountId?'<div class="account-toolbar"><div id="account-sync-status" class="account-toolbar-status" data-state="'+esc(syncStatus)+'" role="status">'+syncMessage()+'</div><a class="btn line sm account-profile" href="#profile">'+svg('profile',16)+'<span>Profile</span></a></div>':'';
  if(S.view==='today')updateToday(account+'<div class="timer-notice">'+timer+'</div>'+content);
  else{
    previousToday=null;
    focusMusic.parkIfInside(page);
    page.innerHTML=account+timer+content;
  }
  selectAccordions.enhance(page);
  const add=page.querySelector('[data-form="add"]');
  const draft=add&&addDrafts.get(add.dataset.target);
  if(draft){
    [$('addin').value,$('add-minutes').value,$('add-weight').value]=draft;
    updateAddPreview();
  }
  if(S.view==='backlog')updateBacklogResults();
  if(S.view==='notes')setNoteMode(selectedNoteId?noteMode:'write');
  if(!ov.open)syncFocusMusic();
}

/* ---------- overlay ---------- */
var CIRC=2*Math.PI*96,BREAKS=['Stand up and stretch.','Drink some water.','Look at something far away for a minute.','Walk around the room.'];
function ring(label){return '<div class="ringwrap"><svg class="ring" viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="96" class="ring-bg"/><circle id="fring" cx="110" cy="110" r="96" class="ring-fg" stroke-dasharray="'+CIRC.toFixed(1)+'" transform="rotate(-90 110 110)"/></svg><div class="ringtxt"><span class="label">'+label+'</span><span id="ftime" class="bigtime" role="timer">00:00</span></div></div>'}
function outcomeHTML(a,timeUp){
  if(a.reasonStep)return '<h2>What got in the way?</h2><p class="muted">No judgment. Naming it makes it easier to fix.</p><div class="reasons">'+['Interrupted','Too hard','Lost interest','Too tired'].map(function(r){return '<button class="btn line" type="button" data-act="reason" data-r="'+r+'">'+r+'</button>'}).join('')+'</div><button class="linkbtn" type="button" data-act="unreason">Back</button>';
  return '<h2>'+(timeUp?'Time is up. How did it go?':'How did it go?')+'</h2><p class="muted">Be honest. This is how Peak learns your pace.</p><div class="opts">'+
    '<button class="opt" type="button" data-act="outcome" data-o="done">'+svg('check',22)+'<span><b>Task done</b><small>Mark it complete</small></span></button>'+
    '<button class="opt" type="button" data-act="outcome" data-o="progress">'+svg('clock',22)+'<span><b>Made progress</b><small>Keep it in today\'s plan</small></span></button>'+
    '<button class="opt" type="button" data-act="outcome" data-o="gave-up">'+svg('close',22)+'<span><b>I am stopping</b><small>Say why, no judgment</small></span></button></div>'+
    (timeUp?'<button class="linkbtn" type="button" data-act="add5">Keep going, 5 more minutes</button>':'<button class="linkbtn" type="button" data-act="unend">Back to focus</button>');
}
function noteEditor(id,value,rows,label='Task notes',maxLength){
  const formatButton=(format,label,glyph)=>'<button type="button" class="btn line sm note-format '+format+
    '" data-act="note-format" data-id="'+id+'" data-v="'+format+'" aria-label="'+label+'" title="'+label+'">'+glyph+'</button>';
  const groups=[
    [['bold','Bold','B'],['italic','Italic','I'],['underline','Underline','U']],
    [['text','Plain text','T'],['heading','Heading 1','H1'],['heading2','Heading 2','H2'],
      ['heading3','Heading 3','H3'],['heading4','Heading 4','H4']],
    [['bullet','Bulleted list',svg('bullet',17)],['numbered','Numbered list',svg('numbered',17)],
      ['checklist','To-do list',svg('checklist',17)],['toggle','Toggle list',svg('fold',17)]],
  ];
  return '<div class="note-editor"><div class="note-toolbar" role="group" aria-label="Note formatting">'+
    groups.map((group)=>'<div class="note-format-group">'+group.map(([format,name,glyph])=>formatButton(format,name,glyph)).join('')+'</div>').join('')+'</div>'+
    '<textarea id="'+id+'" name="note" aria-label="'+label+'" rows="'+rows+'"'+(maxLength?' maxlength="'+maxLength+'"':'')+' data-typing-sound>'+esc(value)+'</textarea>'+
    '<div class="note-preview" data-for-note="'+id+'">'+notePreview(value,esc,true)+'</div></div>';
}
function focusHTML(a){
  var inner;
  if(a.phase==='focus'&&!a.ending){
    const task=find(a.taskId);
    inner='<span class="chip mono">'+(a.paused?'Paused':'Focus')+'</span><h2 class="ftitle">'+esc(a.title)+'</h2>'+ring(a.paused?'Paused':'Remaining')+
      '<div class="frow"><button class="btn line" type="button" data-act="pause">'+svg(a.paused?'play':'pause',16,a.paused)+(a.paused?'Resume':'Pause')+'</button><button class="btn line" type="button" data-act="add5">'+svg('plus',16)+'5 min</button><button class="btn line" type="button" data-act="distract">'+svg('eye',16)+'Distracted'+(a.distractions?' ('+a.distractions+')':'')+'</button></div>'+
      '<form class="park" data-form="park" autocomplete="off">'+requiredField('parkin','Enter a thought to park.',
        '<input class="t-input" id="parkin" type="text" value="'+esc(parkedDraft)+'" placeholder="Stray thought? Park it here" aria-label="Park a stray thought" aria-describedby="parkin-error" data-typing-sound required>')+
      '<button class="btn line" type="submit">Park</button></form>'+
      (a.notes.length?'<p class="muted" style="font-size:12px">'+a.notes.length+' parked. They go to your backlog when you finish.</p>':'')+
      (task?'<div class="session-notes">'+accordion('session-notes','Task notes',noteEditor('focus-note',task.note||'',3))+'</div>':'')+
      '<button class="linkbtn" type="button" data-act="end">End session</button>';
  }else if(a.phase==='check'||(a.phase==='focus'&&a.ending)){
    inner=outcomeHTML(a,a.phase==='check');
  }else if(a.phase==='break'){
    inner='<span class="chip mono">Break</span><h2>'+BREAKS[a.startedAt%BREAKS.length]+'</h2>'+ring(a.paused?'Paused':'Break')+
      '<p class="muted">Logged '+fmt(a.loggedMin||0)+' on '+esc(a.title)+'.</p>'+
      '<div class="frow"><button class="btn line" type="button" data-act="pause">'+(a.paused?'Resume break':'Pause break')+'</button>'+
      '<button class="btn line" type="button" data-act="skip-break">Skip break</button></div>';
  }else{
    inner='<h2>Check in after focus</h2><p class="muted">How is your energy now?</p>'+energySlider(0,'recheck')+
      '<button class="linkbtn" type="button" data-act="finish-active">Done for now</button>';
  }
  return '<div class="sheet focus energy-card">'+inner+
    '<button class="linkbtn minimize-focus" type="button" data-act="minimize-focus">Minimize timer</button></div>';
}
function settingsHTML(){
  function chips(act,vals,cur,suf){return '<div class="seg" role="group">'+vals.map(function(n){return '<button type="button" data-act="'+act+'" data-n="'+n+'" aria-pressed="'+(cur===n)+'">'+n+suf+'</button>'}).join('')+'</div>'}
  var caps=[2,3,4,5,6,7,8,10].map(function(h){return '<option value="'+h*60+'"'+(S.settings.capacity===h*60?' selected':'')+'>'+h+' hours</option>'}).join('');
  return '<div class="sheet" role="dialog" aria-modal="true" aria-label="Settings"><div class="card-head"><h2>Settings</h2><button class="icon-btn" type="button" data-act="close" aria-label="Close">'+svg('close',20)+'</button></div>'+
    '<div class="formrow"><span>Appearance</span><button class="btn line sm" type="button" data-act="theme">'+themeIcons()+'<span data-theme-label>'+themes[theme]+'</span></button></div>'+
    '<div class="formrow"><span>Focus length</span>'+chips('setfocus',[15,25,50,90],S.settings.focus,'m')+'</div>'+
    '<div class="formrow"><span>Break length</span>'+chips('setbreak',[5,10,15],S.settings.brk,'m')+'</div>'+
    '<div class="formrow"><label for="capsel-trigger">Focus hours per day</label><select id="capsel" aria-label="Focus hours per day" data-accordion-select data-set="capacity">'+caps+'</select></div>'+
    '<div class="formrow"><span>Sound when time is up</span>'+settingsSwitch('sound','Sound when time is up',S.settings.sound)+'</div>'+
    '<div class="formrow"><span>Interface sound effects</span><div class="sound-settings">'+settingsSwitch('effects','Interface sound effects',S.settings.effects!==false)+
    '<button class="btn line sm" type="button" data-act="sound-preview">Preview sound</button></div></div>'+
    '<div class="formrow"><label for="sound-volume">Sound volume</label><div class="sound-settings">'+
      '<input type="range" id="sound-volume" min="0" max="100" value="'+(S.settings.volume??46)+'" aria-describedby="sound-volume-value">'+
      '<output id="sound-volume-value" for="sound-volume">'+(S.settings.volume??46)+'%</output></div></div>'+
    '<div class="formrow" data-muted-notice hidden><span>Quick mute is on</span><button class="btn line sm" type="button" data-act="restore-sounds">Restore sounds</button></div>'+
    '<div class="label" style="margin-top:6px">Your data</div>'+
    (accountId?'<p class="muted">Your personal progress syncs when you’re online. Sign out to return to this browser’s guest workspace.</p><div class="actions"><button class="btn line sm" type="button" data-act="account-signout">Sign out</button></div>':
      '<p class="muted">Guest data stays in this browser. Export a backup to move it to another device or into an account.</p>'+(mountSquad.configured?'<a class="btn line sm" href="#account">Sign in to sync</a>':''))+
    '<div class="frow"><button class="btn line" type="button" data-act="export">Export backup</button><button class="btn line" type="button" data-act="import">Restore backup</button><input id="backup-file" type="file" accept=".json,application/json" hidden></div>'+
    (S.sample?'<button class="btn line" type="button" data-act="clear-sample">Clear example data</button>':'')+
    '<button class="btn line" type="button" data-act="reset">'+(resetArm?'Click again to delete everything':'Delete all my data')+'</button></div>';
}
function settingsSwitch(action,label,on){
  return '<button class="t-toggle" type="button" role="switch" data-act="'+action+'" data-on="'+on+
    '" aria-checked="'+on+'" aria-label="'+label+'"><span class="t-toggle-thumb"></span></button>';
}
function updateSettingsSwitch(control,on){
  control.classList.add('is-init');
  control.dataset.on=String(on);
  control.setAttribute('aria-checked',String(on));
  save();
}
function shutdownHTML(){
  var k=dayKey(),open=openPlan(),dn=doneToday();
  return '<div class="sheet" role="dialog" aria-modal="true" aria-label="End of day"><div class="card-head"><h2>End of day</h2><button class="icon-btn" type="button" data-act="close" aria-label="Close">'+svg('close',20)+'</button></div>'+
    '<div class="sum"><div><b>'+dn.length+'</b><span>Tasks done</span></div><div><b>'+fmt(focusToday())+'</b><span>Focused</span></div><div><b>'+open.length+'</b><span>Unfinished</span></div></div>'+
    (open.length?'<div><div class="label" style="margin-bottom:6px">Unfinished</div><ul class="rows">'+open.map(function(t){return '<li class="row"><div class="rmain"><span class="ttl">'+esc(t.title)+'</span></div>'+weightIndicator(t.load)+'</li>'}).join('')+'</ul></div>':'')+
    '<div><label class="label" for="refl" style="display:block;margin-bottom:6px">What got in the way today?</label><textarea id="refl" data-typing-sound placeholder="One line is enough">'+esc(reflectionDrafts.get(k)??S.notes[k]??'')+'</textarea></div>'+
    (open.length?'<div class="frow"><button class="btn primary" type="button" data-act="shut-confirm" data-m="keep">Keep for tomorrow</button><button class="btn line" type="button" data-act="shut-confirm" data-m="backlog">Move to backlog</button></div>':'<div class="frow"><button class="btn primary" type="button" data-act="shut-confirm" data-m="keep">Close the day</button></div>')+'</div>';
}
function dialogHeading(title){
  return '<div class="card-head"><h2>'+title+'</h2><button class="icon-btn" type="button" data-act="close" aria-label="Close">'+svg('close',20)+'</button></div>';
}
function quickCaptures(){
  return (S.captures||[]).filter((note)=>!note.standalone&&(note.title?.trim()||note.text.trim()));
}
function captureButton(){
  const count=quickCaptures().length;
  return '<button class="btn line" type="button" data-act="capture" aria-haspopup="dialog">'+svg('note',16)+'Quick Capture'+
    (count?'<span class="capture-count">'+count+'</span>':'')+'</button>';
}
function captureHTML(){
  const draft=captureDraft;
  const entries=quickCaptures().map((capture)=>'<li class="capture-entry"><p>'+esc(capture.text.trim()?capture.text:capture.title)+'</p><div class="actions">'+
    '<button class="btn line sm" type="button" data-act="capture-task" data-id="'+esc(capture.id)+'" data-target="today">Add to Today</button>'+
    '<button class="btn line sm" type="button" data-act="capture-task" data-id="'+esc(capture.id)+'" data-target="backlog">Add to Backlog</button>'+
    '<button class="btn line sm" type="button" data-act="capture-delete" data-id="'+esc(capture.id)+'" aria-label="Discard captured note">Discard</button></div></li>').join('');
  return '<div class="sheet capture-sheet">'+dialogHeading('Quick Capture')+
    '<p class="muted">Save a thought as a note now. Turn it into a task when you’re ready.</p>'+
    '<form class="capture-form" data-form="capture"><label for="capture-text">New note</label>'+
    requiredField('capture-text','Enter a note to capture.',
      '<textarea class="t-input" id="capture-text" maxlength="4000" rows="3" required autofocus data-typing-sound aria-describedby="capture-text-error">'+esc(draft)+'</textarea>')+
    '<button class="btn primary" type="submit">Save note</button></form>'+
    '<section class="capture-list" aria-labelledby="capture-list-title"><div class="card-head"><h3 id="capture-list-title">Captured notes</h3><a class="linkbtn" href="#notes">Open Notes</a></div>'+
    (entries?'<ul class="rows">'+entries+'</ul>':'<p class="muted">No notes captured yet.</p>')+'</section></div>';
}
let selectedNoteId=null;
let notesQuery='';
let noteMode='read';
function noteTitle(note){
  return note.title?.trim()||note.text.trim().split('\n',1)[0].replace(/^(?:#{1,4}|[-*>]|\d+\.)\s+/,'').slice(0,120)||'Untitled';
}
function notesList(){
  const query=notesQuery.trim().toLowerCase();
  const notes=(S.captures||[]).filter((note)=>(noteTitle(note)+'\n'+note.text).toLowerCase().includes(query));
  return notes.length?notes.map((note)=>'<button type="button" class="navbtn notes-item" data-act="open-note" data-id="'+esc(note.id)+'"'+
    (note.id===selectedNoteId?' aria-current="true"':'')+'>'+svg('note',17)+'<span>'+esc(noteTitle(note))+'</span></button>').join(''):
    '<p class="muted">'+(query?'No matching notes.':'No notes yet.')+'</p>';
}
function syncNotesList(){
  const list=$('notes-list'),template=document.createElement('template');
  template.innerHTML=notesList();
  const wanted=[...template.content.children];
  const ids=new Set(wanted.map((item)=>item.dataset.id));
  for(const item of [...list.children])if(!ids.has(item.dataset.id)||!item.dataset.id)item.remove();
  wanted.forEach((next,index)=>{
    let current=[...list.children].find((item)=>item.dataset.id&&item.dataset.id===next.dataset.id);
    if(!current)current=next;
    else{
      const label=current.querySelector('span'),text=next.querySelector('span').textContent;
      if(label.textContent!==text)label.textContent=text;
      if(next.hasAttribute('aria-current'))current.setAttribute('aria-current','true');
      else current.removeAttribute('aria-current');
    }
    if(list.children[index]!==current)list.insertBefore(current,list.children[index]??null);
  });
}
function setNoteMode(mode){
  noteMode=mode;
  const reading=mode==='read',editor=$('workspace-note').closest('.note-editor');
  editor.querySelector('textarea').hidden=reading;
  editor.querySelector('.note-toolbar').hidden=reading;
  const preview=editor.querySelector('.note-preview');
  preview.hidden=!reading;
  if(reading)preview.innerHTML=notePreview($('workspace-note').value,esc,true)||'<p class="muted">This note is empty.</p>';
  $('note-title').readOnly=reading;
  $('note-title').hidden=reading;
  const title=page.querySelector('.note-reading-title');
  title.hidden=!reading;title.textContent=$('note-title').value.trim()||'Untitled note';
  if(!reading){$('note-title').style.height='auto';$('note-title').style.height=$('note-title').scrollHeight+'px';}
  if(!reading){const field=$('workspace-note');field.style.height='auto';field.style.height=Math.max(340,field.scrollHeight)+'px';}
  page.querySelectorAll('[data-act="note-mode"]').forEach((button)=>button.setAttribute('aria-pressed',String(button.dataset.v===mode)));
  page.querySelector('.notes-document').classList.toggle('is-reading',reading);
}
function viewNotes(){
  const notes=S.captures||[];
  if(selectedNoteId!==''&&!notes.some((note)=>note.id===selectedNoteId))selectedNoteId=notes[0]?.id??'';
  const note=notes.find((item)=>item.id===selectedNoteId);
  return '<div class="head"><div><h1>Notes</h1><p class="sub">Keep ideas and reference material in one place.</p></div>'+
    '<button type="button" class="btn primary" data-act="new-note">'+svg('plus',16)+'New note</button></div>'+
    '<div class="notes-layout"><section class="card glass notes-index" aria-label="Saved notes">'+
    '<div class="t-clear"><input type="search" id="notes-search" placeholder="Search notes" aria-label="Search notes" value="'+esc(notesQuery)+'">'+fieldClearButton('notes-search')+'</div>'+
    '<div id="notes-list">'+notesList()+'</div></section>'+
    '<section class="card glass notes-document" aria-label="Note editor">'+
    '<div class="note-document-head"><span id="note-status" class="muted note-status" role="status">'+(note?'Saved on this device':'New note')+'</span>'+
    '<div class="note-document-actions"><div class="seg" role="group" aria-label="Note view">'+
    '<button type="button" data-act="note-mode" data-v="write" aria-pressed="true">Write</button>'+
    '<button type="button" data-act="note-mode" data-v="read" aria-pressed="false">Read</button></div>'+
    '<button type="button" class="icon-btn" data-act="delete-note" aria-label="Delete note"'+(note?'':' hidden')+'>'+svg('trash',16)+'</button></div></div>'+
    '<div class="note-title-row"><textarea id="note-title" rows="1" aria-label="Note title" placeholder="Untitled note" maxlength="120" data-typing-sound>'+esc(note?.title??'')+'</textarea><h2 class="note-reading-title" tabindex="-1" hidden></h2></div>'+
    noteEditor('workspace-note',note?.text??'',12,'Note content',4000)+'</section></div>';
}
function saveWorkspaceNote(){
  const title=$('note-title').value;
  const text=$('workspace-note').value;
  const status=$('note-status');
  const notes=S.captures??=[];
  let note=notes.find((item)=>item.id===selectedNoteId);
  if(!note){
    if(!title.trim()&&!text.trim())return;
    selectedNoteId=uid();
    note={id:selectedNoteId,standalone:true};
    notes.unshift(note);
    page.querySelector('[data-act="delete-note"]').hidden=false;
  }
  Object.assign(note,{title,text});
  const saved=save();
  syncNotesList();
  const message=saved?'Saved on this device':'Could not save on this device.';
  if(status.textContent!==message)status.textContent=message;
}
function editTaskHTML(t){
  const draft=taskDrafts.get(t.id)??t;
  return '<form class="sheet" data-form="edit">'+dialogHeading('Edit task')+
    '<div><label for="edit-title">Task name</label>'+requiredField('edit-title','Enter a task name.',
      '<input class="t-input" id="edit-title" name="title" value="'+esc(draft.title)+'" aria-describedby="edit-title-error" data-typing-sound required>')+'</div>'+
    '<div class="formrow"><div><label for="edit-weight-trigger">Weight</label><select id="edit-weight" name="load" aria-label="Weight" data-accordion-select autofocus>'+loadOptions(draft.load)+'</select></div>'+
    '<label>Minutes <input type="number" name="minutes" min="1" max="1440" value="'+esc(draft.est)+'" required></label></div>'+
    '<div><label for="edit-note">Notes</label>'+noteEditor('edit-note',draft.note||'',3)+'</div>'+
    '<div class="actions"><button class="btn primary" type="submit">Save task</button><button class="btn line" type="button" data-act="close">Cancel</button></div></form>';
}
function weightTaskHTML(task){
  return '<div class="sheet weight-sheet">'+dialogHeading('Change task weight')+
    '<p class="muted weight-task-title">'+esc(task.title)+'</p><div class="weight-picker" role="group" aria-label="Task weight">'+
    WEIGHTS.map((load)=>{
      const selected=task.load===load;
      return '<button class="weight-option" type="button" data-act="set-task-weight" data-id="'+esc(task.id)+
        '" data-v="'+load+'" aria-pressed="'+selected+'"'+(selected?' autofocus':'')+'>'+
        weightMeter(load)+LOADS[load]+(selected?svg('check',16):'')+'</button>';
    }).join('')+'</div></div>';
}
let manualSession=null;
let timeTarget=null;
function timeField(id,label,value=''){
  return '<div class="time-field"><span id="'+id+'-label">'+label+'</span><input type="hidden" id="'+id+'" value="'+esc(value)+'">'+
    '<button class="btn line time-choice" type="button" id="'+id+'-picker" data-act="choose-time" data-id="'+id+
    '" aria-haspopup="dialog" aria-labelledby="'+id+'-label '+id+'-value">'+svg('clock',16)+
    '<span id="'+id+'-value">'+(value?esc(formatWheelTime(value)):'Choose time')+'</span></button></div>';
}
function setTimeField(id,value){
  $(id).value=value;
  $(id+'-value').textContent=value?formatWheelTime(value):'Choose time';
}
function finishTimePicker(value){
  const {id}=timeTarget;
  timeTarget=null;
  if(id==='slot-time'){
    if(value){setTimeField(id,value);updateSlotFeedback();}
    closeOverlay();$(id+'-picker').focus();return;
  }
  if(value)manualSession[id==='session-start'?'startTime':'endTime']=value;
  returnToManualSession(id);
}
function manualSessionHTML(){
  const {day,title,startTime,endTime}=manualSession;
  return '<div class="sheet">'+dialogHeading('Log past focus')+
    '<form class="manual-session-form" data-form="manual-focus"><label for="session-title">Session name</label>'+
    '<input id="session-title" type="text" maxlength="120" value="'+esc(title)+'" required data-typing-sound autofocus>'+
    '<button class="btn line date-choice" type="button" data-act="choose-session-date" aria-haspopup="dialog">'+svg('calendar',17)+esc(formatWheelDate(day))+'</button>'+
    '<div class="manual-time-fields">'+timeField('session-start','Start time',startTime)+timeField('session-end','End time',endTime)+'</div>'+
    '<p class="muted" id="session-time-hint">An earlier end time means the session ended the next day.</p><p id="session-error" role="alert"></p>'+
    '<div class="actions"><button class="btn primary" type="submit">Save session</button>'+
    '<button class="btn line" type="button" data-act="close">Cancel</button></div></form></div>';
}
function readManualSession(){
  manualSession.title=$('session-title').value;
  manualSession.startTime=$('session-start').value;
  manualSession.endTime=$('session-end').value;
}
function returnToManualSession(focusId){
  ovMode='manual-focus';renderOverlay();
  (focusId?$(focusId+'-picker'):ov.querySelector('[data-act="choose-session-date"]')).focus();
}
function pickerHTML(type){
  const time=type==='time',columns=time?['hour','minute','period']:['month','day','year'];
  return '<div class="sheet date-sheet">'+dialogHeading('Choose a '+type)+
    '<output class="wheel-date-summary" data-wheel-'+type+'></output><div class="date-wheels'+(time?' time-wheels':'')+'">'+
    columns.map((column,index)=>'<div><span class="label">'+column+'</span><div class="date-wheel" data-wheel="'+column+
      '" role="listbox" aria-label="'+column+'" tabindex="0"'+(index===0?' autofocus':'')+'></div></div>').join('')+
    '</div><div class="actions"><button class="btn primary" type="button" data-act="apply-'+type+'">Use '+type+'</button>'+
    '<button class="btn line" type="button" data-act="close">Cancel</button></div></div>';
}
function renderOverlay(){
  ov.querySelectorAll("video").forEach((video)=>video.pause());
  document.body.append(toastEl);
  let html='';
  if(ovMode==='signout'){
    html='<div class="sheet">'+dialogHeading('Sign out of Peak?')+
      '<p>You can sign back in to your account anytime. Your guest workspace will be available in this browser after you sign out.</p><div class="actions">'+
      '<button class="btn line" type="button" data-act="close" autofocus>Stay signed in</button><button class="btn primary" type="button" data-act="account-confirm-signout">Sign out</button></div></div>';
  }
  else if(ovMode==='document'){
    const [title,content]=documents[location.hash];
    html='<article class="sheet document-sheet'+(location.hash.startsWith('#changelog')?' changelog-sheet':'')+'">'+dialogHeading(title)+content+'</article>';
  }
  else if(!appwrap.hidden&&!authPending&&(!accountId||accountReady)){
    if(S.active&&!focusMinimized)html=focusHTML(S.active);
    else if(ovMode==='guide'){
      const guide=$('guide').cloneNode(true);
      guide.querySelector('h2').remove();
      guide.querySelectorAll('[id]').forEach((element)=>element.removeAttribute('id'));
      guide.querySelectorAll('details').forEach((element)=>element.setAttribute('name','peak-guide-modal'));
      html='<article class="sheet guide-sheet">'+dialogHeading('How to use Peak')+guide.innerHTML+'</article>';
    }
    else if(ovMode==='settings')html=settingsHTML();
    else if(ovMode==='restore')html='<div class="sheet">'+dialogHeading('Restore backup')+
      '<p>'+ (accountId?'This replaces your signed-in personal workspace on all devices. Your guest workspace stays in this browser.':'This replaces the guest tasks, history, and habits in this browser.')+
      '</p><div class="actions"><button class="btn primary" type="button" data-act="restore">Restore workspace</button><button class="btn line" type="button" data-act="cancel-restore">Cancel</button></div></div>';
    else if(ovMode==='shutdown')html=shutdownHTML();
    else if(ovMode==='capture')html=captureHTML();
    else if(ovMode==='delete-note')html='<div class="sheet">'+dialogHeading('Delete note?')+
      '<p>'+esc(noteTitle(S.captures.find((note)=>note.id===selectedNoteId)))+'</p><div class="actions">'+
      '<button type="button" class="btn line" data-act="close" autofocus>Keep note</button>'+
      '<button type="button" class="btn primary" data-act="confirm-delete-note">Delete note</button></div></div>';
    else if(ovMode==='date'||ovMode==='session-date')html=pickerHTML('date');
    else if(ovMode==='time')html=pickerHTML('time');
    else if(ovMode==='manual-focus')html=manualSessionHTML();
    else if(ovMode==='weight'&&find(editingId))html=weightTaskHTML(find(editingId));
    else if(ovMode==='edit'&&find(editingId))html=editTaskHTML(find(editingId));
  }
  if(!html){
    focusMusic.parkIfInside(ov);
    if(ov.open)ov.close();
    syncFocusMusic();
    return;
  }
  const previous=document.activeElement.dataset;
  ov.querySelector(':scope > .sheet')?.remove();
  ov.insertAdjacentHTML('afterbegin',html);
  const sheet=ov.firstElementChild;
  sheet.classList.add('t-modal');
  sheet.removeAttribute('role');
  sheet.removeAttribute('aria-modal');
  sheet.removeAttribute('aria-label');
  const heading=sheet.querySelector('h2');
  heading.id='dialog-title';
  heading.tabIndex=-1;
  selectAccordions.enhance(sheet);
  syncThemeControls(sheet);
  syncMuteControls(sheet);
  if(!ov.open)ov.showModal();
  else{
    const sameControl=[...ov.querySelectorAll('[data-act]')].find((button)=>
      button.dataset.act===previous.act&&button.dataset.n===previous.n&&button.dataset.v===previous.v);
    (sameControl||heading).focus();
  }
  ov.append(toastEl);
  if(ovMode==='date'||ovMode==='session-date')mountDateWheel(sheet,ovMode==='date'?(mapDay||dayKey()):manualSession.day,cue);
  if(ovMode==='time')mountTimeWheel(sheet,timeTarget.value,cue);
  syncFocusMusic();
}
function syncFocusMusic(){
  const withTimer=ov.open&&ovMode!=='document'&&S.active?.phase==='focus'&&!S.active.ending&&!focusMinimized;
  const slot=withTimer?ov:(!ov.open&&!appwrap.hidden?$('music-slot'):null);
  focusMusic.mount(slot,Boolean(withTimer));
}
function updateTimerDom(){
  var a=S.active;if(!a||appwrap.hidden){if(document.title!==appTitle)document.title=appTitle;return}
  var ms=(a.paused||a.phase==='check'||a.phase==='breakdone')?a.remainingMs:Math.max(0,a.endAt-Date.now());
  var t=$('ftime');if(t)t.textContent=clock(ms);
  const minimized=$('minimized-timer');
  if(minimized)minimized.textContent=a.phase==='check'||a.phase==='breakdone'?'· Check in':'· '+clock(ms);
  var r=$('fring');if(r){var f=a.totalMs?ms/a.totalMs:0;r.style.strokeDashoffset=(CIRC*(1-f)).toFixed(1)}
  const title=(a.phase==='break'?'Break ':'')+clock(ms)+' · '+appTitle;
  if(document.title!==title)document.title=title;
}

/* ---------- render + route ---------- */
function render(){
  if(appwrap.hidden)return;
  if(authPending||(accountId&&!accountReady)){
    previousToday=null;
    const unavailable=syncStatus==='unavailable';
    page.innerHTML='<section class="card glass"><h1>'+ (unavailable?'Couldn’t open your synced workspace':'Opening your workspace…')+
      '</h1>'+(unavailable?'<p>Your guest workspace is saved separately. Retry or sign out to open it.</p><div class="actions"><button class="btn primary" type="button" data-act="account-retry">Retry</button><button class="btn line" type="button" data-act="account-signout">Sign out</button></div>':'')+'</section>';
    renderOverlay();return;
  }
  rememberOverlayDraft();
  renderShell();renderPage();renderOverlay();updateTimerDom();
}
let previousRoute='';
let documentTrigger=null;
let documentScroll=null;
function dismissDocument(){
  ovMode=null;
  renderOverlay();
  documentTrigger?.focus({preventScroll:true});
  if(documentScroll)window.scrollTo({...documentScroll,behavior:'instant'});
  documentTrigger=null;
  documentScroll=null;
}
const guideSections=['#features','#guide','#why'];
const landingNav=document.querySelector('.pill-nav');
function markLandingNavigation(animate=true){
  const links=[...landingNav.querySelectorAll('a.link')];
  const active=links.find((link)=>link.hash===location.hash);
  for(const link of links){
    if(link===active)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
  slideNavigation(landingNav,active,animate);
}
window.addEventListener('resize',()=>{
  if(!appwrap.hidden)slideNavigation(side,side.querySelector('[aria-current="page"]'),false);
  else markLandingNavigation(false);
  if(!appwrap.hidden&&S.view==='notes'&&$('note-title')&&!$('note-title').hidden){
    for(const [id,min] of [['note-title',0],['workspace-note',340]]){
      const field=$(id);field.style.height='auto';field.style.height=Math.max(min,field.scrollHeight)+'px';
    }
  }
});
function pauseGuideVideo(){
  document.querySelectorAll('#guide video, #overlay video').forEach((video)=>video.pause());
}
document.addEventListener('play',(event)=>{
  if(!event.target.matches?.('#guide video, #overlay video'))return;
  for(const video of document.querySelectorAll('#guide video, #overlay video')){
    if(video!==event.target)video.pause();
  }
},true);
ov.addEventListener("close",pauseGuideVideo);
window.addEventListener('pagehide',pauseGuideVideo);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGuideVideo();});
function route(smoothSection=false){
  if(location.hash==="#privacy"||location.hash==="#terms"){
    location.replace(import.meta.env.BASE_URL+location.hash.slice(1)+".html");return;
  }
  hideTaskTooltip();
  rememberOverlayDraft();
  if(location.hash!=='#guide')pauseGuideVideo();
  if(Object.hasOwn(documents,location.hash)){
    ovMode='document';renderOverlay();return;
  }
  const fragment=location.hash;
  const route=fragment.split('?')[0];
  if(ovMode==='document'&&fragment===previousRoute&&lastView){
    dismissDocument();return;
  }
  documentTrigger=null;
  documentScroll=null;
  const changed=fragment!==previousRoute;
  const section=guideSections.includes(route)?$(route.slice(1)):null;
  const isApp=['#app','#overview','#queue','#overclock','#processes',...NAV.map(([id])=>'#'+id)].includes(route);
  const isSquad=route==='#squad'||route==='#profile'||route==='#account';
  if(route==='#queue'||route==='#backlog')S.view='backlog';
  if(['#overview','#overclock','#processes','#today'].includes(route))S.view='today';
  if(NAV.some(([id])=>route==='#'+id))S.view=route.slice(1);
  if(!NAV.some(([id])=>S.view===id))S.view='today';
  previousRoute=fragment;ovMode=null;
  landing.hidden=isApp||isSquad;appwrap.hidden=!isApp;squadApp.hidden=!isSquad;
  var v=isApp?'app':isSquad?'squad':'home';
  if(section){
    if(changed||smoothSection===true){
      section.focus({preventScroll:true});
      const smooth=smoothSection===true&&lastView==='home'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
      section.scrollIntoView({behavior:smooth?'smooth':'instant'});
    }
  }else if(v!==lastView||route==='#home'||((isApp||isSquad)&&changed)){
    window.scrollTo({top:0,behavior:'instant'});
  }
  lastView=v;
  if(!isSquad)mountSquad(null);
  if(isApp){
    render();page.focus({preventScroll:true});
    if(changed)revealNavigation(page);
  }else if(isSquad){
    renderOverlay();updateTimerDom();
    if(changed||!squadApp.querySelector('[data-squad-view]').hasChildNodes())mountSquad(squadApp,route.slice(1),fragment);
    if(changed){
      const view=squadApp.querySelector('main');
      view.focus({preventScroll:true});
      revealNavigation(view);
    }
  }else{
    renderOverlay();updateTimerDom();
    markLandingNavigation();
    if(changed||smoothSection===true)revealNavigation(section||$('hero-intro'));
  }
}
window.addEventListener('hashchange',route);
window.addEventListener('storage',(event)=>{
  if(event.key===MUTE_KEY){
    mutedAll=event.newValue==='true';syncMute();syncMuteControls();return;
  }
  if(accountId||authPending||event.key!==RESET_KEY||!event.newValue)return;
  try{S=parsePeakBackup(readLS(KEY));}catch{return}
  forgetWorkspaceDrafts();
  focusMusic.stop();
  focusMinimized=false;
  resetArm=false;
  pendingBackup=null;
  backlogQuery='';
  ovMode=null;
  route();
});

/* ---------- focus engine ---------- */
function startSession(taskId,min){
  if(S.active){cue('warning');toast('Finish the current timer before starting another.');return;}
  var t=find(taskId),ms=min*60000,now=Date.now();
  if(taskId&&!t)return;
  parkedDraft='';
  S.active={taskId:taskId||null,title:t?t.title:'Focus session',phase:'focus',totalMs:ms,remainingMs:ms,endAt:now+ms,startedAt:now,paused:false,distractions:0,notes:[],energy:energy(),ending:false,reasonStep:false,loggedMin:0};
  focusMinimized=false;expanded.add('session-notes');
  prepareAudio();
  cue('open');
  save();render();
}
function tick(){
  if(authPending||(accountId&&!accountReady))return;
  var a=S.active;if(!a)return;
  if(!a.paused&&(a.phase==='focus'||a.phase==='break')){
    a.remainingMs=Math.max(0,a.endAt-Date.now());
    if(a.remainingMs===0){
      if(a.phase==='focus'){a.phase='check';a.ending=false;beep();save();render();return}
      a.phase='breakdone';updateCooldown('completed');beep();save();render();return;
    }
  }
  if(!appwrap.hidden)updateTimerDom();
}
setInterval(tick,250);
function logSession(outcome,reason){
  const a=S.active,t=find(a.taskId);
  const remaining=a.paused||a.phase==='check'?a.remainingMs:Math.max(0,a.endAt-Date.now());
  const focused=Math.max(0,Math.round((a.totalMs-remaining)/60000));
  if(focused>=1||outcome==='done'||t?.note){
    a.recordId=uid();
    S.sessions.push({id:a.recordId,taskId:a.taskId,taskTitle:a.title,start:a.startedAt,end:Math.max(a.startedAt,Date.now()),planned:Math.round(a.totalMs/60000),dur:focused,distractions:a.distractions,
      result:outcome,reason:reason||null,energy:a.energy,note:t?.note||'',...(outcome==='gave-up'?{}:{cooldown:'offered'})});
  }
  if(t){t.actual=(t.actual||0)+focused;if(outcome==='done'){t.done=true;t.doneAt=Date.now()}}
  moveParkedNotes(S,uid);
  a.loggedMin=focused;return focused;
}
function updateCooldown(status){
  const session=S.sessions.find((item)=>item.id===S.active?.recordId);
  if(!session)return;
  if(status==='returned')session.returned=true;
  else session.cooldown=status;
}
function finishFocus(outcome,reason){
  var a=S.active;logSession(outcome,reason);
  focusMinimized=false;
  if(outcome==='gave-up'){a.phase='breakdone';a.remainingMs=0;toast('Logged. Next time, try just 10 minutes.')}
  else{a.phase='break';a.totalMs=S.settings.brk*60000;a.remainingMs=a.totalMs;a.endAt=Date.now()+a.totalMs;a.paused=false;a.ending=false;a.reasonStep=false;a.notes=[];if(outcome==='done')toast('Done. That counts.')}
  save();render();
}

/* ---------- actions ---------- */
function setView(v){
  const hash='#'+v;
  if(location.hash!==hash)history.pushState(null,'',hash);
  route();save();
}
function swapPlan(id,dir){
  const planned=new Set(openPlan());
  var idx=[];S.tasks.forEach(function(t,i){if(planned.has(t))idx.push(i)});
  var p=idx.findIndex(function(i){return S.tasks[i].id===id}),q=p+dir;if(p<0||q<0||q>=idx.length)return;
  var a=idx[p],b=idx[q],tmp=S.tasks[a];S.tasks[a]=S.tasks[b];S.tasks[b]=tmp;
}
setupTaskReorder((ids,from,to)=>{
  const visible=new Set(ids);
  const tasks=ids.map(find);
  if(tasks.some((task)=>!task))return;
  tasks.splice(to,0,tasks.splice(from,1)[0]);
  let index=0;
  S.tasks=S.tasks.map((task)=>visible.has(task.id)?tasks[index++]:task);
  save();render();cue('select');
},cue);
setupFocusCalendar(cue);
let pendingBackup=null;
function rememberOverlayDraft(){
  if(!ov.open)return;
  if($('parkin'))parkedDraft=$('parkin').value;
  if(ovMode==='edit'&&editingId){
    const form=ov.querySelector('[data-form="edit"]');
    if(form){
      const fields=new FormData(form);
      taskDrafts.set(editingId,{title:fields.get('title'),est:fields.get('minutes'),load:fields.get('load'),note:fields.get('note')});
    }
  }
  if(ovMode==='capture'&&$('capture-text'))captureDraft=$('capture-text').value;
  if(ovMode==='shutdown'&&$('refl'))reflectionDrafts.set(dayKey(),$('refl').value);
  if(ovMode==='manual-focus'&&$('session-title'))readManualSession();
}
function forgetWorkspaceDrafts(){
  previousToday=null;
  page.querySelector('[data-form="add"]')?.reset();
  if($('add-weight'))$('add-weight').value='';
  if($('parkin'))$('parkin').value='';
  taskDrafts.clear();reflectionDrafts.clear();clearedFields.clear();addDrafts.clear();
  captureDraft='';parkedDraft='';manualSession=null;notesQuery='';selectedNoteId=null;
}
function closeOverlay(){
  rememberOverlayDraft();
  if(ovMode==='document'){
    if(history.state?.peakDocument){history.back();return}
    history.replaceState(null,'',location.pathname+location.search+previousRoute);
    dismissDocument();return;
  }
  ovMode=null;resetArm=false;editingId=null;pendingBackup=null;renderOverlay();
  weightTrigger?.focus({preventScroll:true});weightTrigger=null;
  dateTrigger?.focus({preventScroll:true});dateTrigger=null;
}
function requestSignOut(){ovMode='signout';renderOverlay();cue('open');}
function setMapDay(value){
  if(!dateFromSlot(value+'T12:00'))return;
  mapDay=value;
  const task=$('slot-task')?.value,time=$('slot-time')?.value;
  renderPage();
  page.querySelector('[data-act="choose-date"]')?.focus({preventScroll:true});
  if(task){
    $('slot-task').value=task;selectAccordions.sync($('slot-task'));
    setTimeField('slot-time',time);updateSlotFeedback();
  }
}
function act(name,ds,control){
  var a=S.active,t=ds.id?find(ds.id):null;
  switch(name){
  case 'account-retry':loadAccount();return;
  case 'account-signout':
    requestSignOut();return;
  case 'account-confirm-signout':
    if(control.disabled)return;
    control.disabled=true;
    void mountSquad.signOut().then(()=>{if(ovMode==='signout')closeOverlay();cue('close');}).catch((error)=>{toast(error.message||'Couldn’t sign out. Try again.');cue('error');}).finally(()=>{control.disabled=false;});
    return;
  case 'sync-retry':void accountSync?.poll();return;
  case 'sync-cloud':case 'sync-local':accountSync?.resolve(name==='sync-local');return;
  case 'mute-all':case 'restore-sounds':
    mutedAll=name==='mute-all'&&!mutedAll;writeLS(MUTE_KEY,String(mutedAll));syncMute();syncMuteControls();
    if(name==='restore-sounds')ov.querySelector('[data-act="effects"]').focus();
    if(!mutedAll){prepareAudio();cue('tap');}
    return;
  case 'theme':
    theme=theme==='dark'?'light':'dark';writeLS('peak.theme',theme);applyTheme();cue('toggle');return;
  case 'accordion':{
    const open=!expanded.has(ds.id);
    setDisclosure(ds.id,open);cue(open?'open':'close');return;
  }
  case 'add-weight':
    $('add-weight').value=ds.v;updateAddPreview();setDisclosure('weight-options',false);
    $('weight-options').previousElementSibling.focus();cue('select');return;
  case 'clear-field':{
    const input=$(ds.id),text=input.value,offset=input.scrollLeft;
    if(text){clearedFields.set(ds.id,text);input.value='';}
    else{input.value=clearedFields.get(ds.id)??'';clearedFields.delete(ds.id);}
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
    if(text)dissolveInput(input,text,offset);
    cue(text?'close':'select');return;
  }
  case 'focus-add':$('addin').focus();cue('tap');return;
  case 'note-format':{
    const field=$(ds.id);
    if(formatSelection(field,ds.v)===false){cue('error');toast('This note has reached its character limit.');}
    else cue('tap');
    return;
  }
  case 'capture':ovMode='capture';renderOverlay();cue('open');return;
  case 'note-mode':
    setNoteMode(ds.v);if(ds.v==='write')$('workspace-note').focus();cue('select');return;
  case 'new-note':case 'open-note':
    selectedNoteId=name==='new-note'?'':ds.id;
    noteMode=name==='new-note'?'write':'read';
    if(name==='new-note')notesQuery='';
    renderPage();(noteMode==='read'?page.querySelector('.note-reading-title'):$('note-title')).focus();cue('select');return;
  case 'delete-note':ovMode='delete-note';renderOverlay();cue('open');return;
  case 'confirm-delete-note':
    S.captures=S.captures.filter((note)=>note.id!==selectedNoteId);
    selectedNoteId=null;closeOverlay();save();render();($('note-title').hidden?page.querySelector('.note-reading-title'):$('note-title')).focus();cue('close');toast('Note deleted');return;
  case 'capture-task':case 'capture-delete':{
    const note=S.captures?.find((capture)=>capture.id===ds.id);
    if(!note)return;
    if(name==='capture-task'){
      const firstLine=note.title?.trim()||note.text.trim().split('\n',1)[0].trim();
      const draft=taskDraft(firstLine);
      addTask({...draft,title:draft.title||firstLine,note:note.text},ds.target==='today');
      toast(ds.target==='today'?'Added to Today':'Added to Backlog');cue('success');
    }else{toast('Note discarded');cue('close');}
    S.captures=S.captures.filter((capture)=>capture.id!==ds.id);
    break;
  }
  case 'suggest-slot':suggestSchedule();return;
  case 'map-date':setMapDay(ds.v);cue('select');return;
  case 'choose-date':dateTrigger=control;ovMode='date';renderOverlay();cue('open');return;
  case 'log-focus':
    manualSession??={day:dayKey(),title:'',startTime:'',endTime:''};ovMode='manual-focus';renderOverlay();cue('open');return;
  case 'choose-session-date':
    readManualSession();ovMode='session-date';renderOverlay();cue('open');return;
  case 'choose-time':{
    if(ovMode==='manual-focus')readManualSession();
    timeTarget={id:ds.id,value:$(ds.id).value||(ds.id==='session-end'?'10:00':'09:00')};
    ovMode='time';renderOverlay();cue('open');return;
  }
  case 'apply-time':finishTimePicker(ov.querySelector('[data-wheel-time]').dataset.value);cue('select');return;
  case 'apply-date':{
    const date=ov.querySelector('[data-wheel-date]').dataset.value;
    if(ovMode==='session-date'){manualSession.day=date;returnToManualSession();cue('select');return;}
    closeOverlay();setMapDay(date);cue('select');return;
  }
  case 'more-history':
    historyLimit+=12;$('history-results').innerHTML=historyRows();
    ($('history-results').querySelector('[data-act="more-history"]')||$('history-days-trigger')).focus({preventScroll:true});
    cue('select');return;
  case 'unschedule':
    if(t){t.slot=null;t.planned=false;cue('close');toast('Moved to backlog');}
    break;
  case 'show-plan':showFullPlan=!showFullPlan;render();page.querySelector('[data-act="show-plan"]').focus();cue('toggle');return;
  case 'minimize-focus':
    rememberOverlayDraft();
    focusMinimized=true;render();
    page.querySelector('[data-act="resume-focus"]')?.focus();cue('close');return;
  case 'resume-focus':
    focusMinimized=false;ovMode=null;render();cue('open');return;
  case 'nav':
    setView(ds.v);cue('navigate');return;
  case 'settings':ovMode='settings';resetArm=false;renderOverlay();cue('open');return;
  case 'close':
    if(ovMode==='session-date')returnToManualSession();
    else if(ovMode==='time')finishTimePicker();
    else closeOverlay();
    cue('close');return;
  case 'edit-task':if(t){editingId=t.id;ovMode='edit';renderOverlay();cue('open')}return;
  case 'weight-task':
    if(t){editingId=t.id;weightTrigger=control;ovMode='weight';renderOverlay();cue('open');}
    return;
  case 'set-task-weight':{
    if(!t||editingId!==t.id||ovMode!=='weight'||!Object.hasOwn(LOADS,ds.v))return;
    const fromNext=Boolean(weightTrigger?.closest('.next'));
    t.load=ds.v;
    closeOverlay();save();render();
    const buttons=[...page.querySelectorAll('[data-act="weight-task"]')].filter(
      (button)=>button.dataset.id===t.id&&button.getClientRects().length);
    const matching=buttons.find((button)=>Boolean(button.closest('.next'))===fromNext);
    (matching||buttons[0]||$('addin')||page).focus({preventScroll:true});
    cue('success');toast('Weight set to '+LOADS[t.load]);return;
  }
  case 'export':downloadBackup(S);cue('success');toast('Backup exported');return;
  case 'import':cue('open');$('backup-file').click();return;
  case 'restore':
    if(!pendingBackup)return;
    if(accountId)pendingBackup.active=null;
    pendingBackup.view=S.view;
    S=pendingBackup;pendingBackup=null;ovMode=null;focusMinimized=false;focusMusic.stop();forgetWorkspaceDrafts();syncVolume();save();render();tick();cue('success');toast('Backup restored');return;
  case 'cancel-restore':
    pendingBackup=null;ovMode='settings';renderOverlay();cue('close');return;
  case 'energy':recordEnergy(+ds.n);break;
  case 'recheck':
    recordEnergy(+ds.n);updateCooldown('returned');S.active=null;focusMinimized=false;break;
  case 'len':{
    S.settings.focus=+ds.n;save();cue('select');
    for(const preset of page.querySelectorAll('[data-act="len"]'))preset.setAttribute('aria-pressed',String(preset===control));
    const label=page.querySelector('[data-next-duration]');
    const next=nextTask();
    if(label&&next)label.textContent='Start '+sessionLen(next.t)+' min focus';
    // A later Today render should compare against the already updated preset.
    const previousNext=previousToday?.querySelector('.today-next');
    if(previousNext)previousNext.innerHTML=page.querySelector('.today-next').innerHTML;
    return;
  }
  case 'setfocus':S.settings.focus=+ds.n;cue('select');break;
  case 'setbreak':S.settings.brk=+ds.n;cue('select');break;
  case 'sound':
    S.settings.sound=!S.settings.sound;prepareAudio();cue('toggle');
    updateSettingsSwitch(control,S.settings.sound);return;
  case 'effects':
    S.settings.effects=S.settings.effects===false;
    if(S.settings.effects){prepareAudio();cue('toggle');}
    syncMuteControls(ov);
    updateSettingsSwitch(control,S.settings.effects);return;
  case 'sound-preview':cue('success');return;
  case 'start-task':if(t)startSession(t.id,sessionLen(t));return;
  case 'start10':startSession(t?t.id:null,10);return;
  case 'toggle':
    if(t&&a?.taskId===t.id&&!t.done&&(a.phase==='focus'||a.phase==='check')){cue('success');finishFocus('done');return;}
    if(t){t.done=!t.done;t.doneAt=t.done?Date.now():null;cue(t.done?'success':'toggle');if(t.done)toast('Done. Nice.')}
    break;
  case 'up':case 'down':swapPlan(ds.id,name==='up'?-1:1);cue('select');break;
  case 'later':if(t){t.planned=false;t.slot=null;cue('close');toast('Moved to backlog')}break;
  case 'plan':if(t){t.planned=true;t.slot=null;cue('success');var n=openPlan().length;toast(n>5?n+' tasks planned. Most days fit 3 to 5.':'Added to today')}break;
  case 'del':
    if(t){
      S.tasks=S.tasks.filter((task)=>task.id!==t.id);
      cue('close');toast(a?.taskId===t.id?'Task deleted and timer stopped.':'Task deleted.');
    }
    break;
  case 'filter':
    S.filter=ds.f;save();updateBacklogResults();cue('select');return;
  case 'clear-backlog-filters':
    if($('backlog-search').value){
      act('clear-field',{id:'backlog-search'});
    }else cue('close');
    S.filter='all';save();updateBacklogResults();$('backlog-search').focus();return;
  case 'habit':var h=S.habits.find(function(x){return x.id===ds.id}),k=dayKey();if(h){if(h.days[k])delete h.days[k];else h.days[k]=true;cue(h.days[k]?'success':'toggle')}break;
  case 'habit-del':S.habits=S.habits.filter(function(x){return x.id!==ds.id});cue('close');break;
  case 'clear-sample':
    S.tasks=S.tasks.filter(function(x){return !x.sample});S.sessions=S.sessions.filter(function(x){return !x.sample});S.habits=S.habits.filter(function(x){return !x.sample});S.sample=false;cue('close');toast('Examples cleared');break;
  case 'reset':{
    if(!resetArm){resetArm=true;renderOverlay();cue('warning');return}
    const {sound,effects,volume}=S.settings;
    S=blank();Object.assign(S.settings,{sound,effects,volume});resetArm=false;ovMode=null;focusMinimized=false;backlogQuery='';focusMusic.stop();
    forgetWorkspaceDrafts();
    if(save()){
      if(!accountId)writeLS(RESET_KEY,uid());
      cue('close');
      toast(accountId?'Account workspace cleared. Syncing your change.':'All guest data deleted');
    }else{cue('error');toast('Peak could not save this change in browser storage.');}
    render();return;
  }
  case 'shutdown':ovMode='shutdown';renderOverlay();cue('open');return;
  case 'shut-confirm':
    var k2=dayKey(),ta=$('refl');if(ta&&ta.value.trim())S.notes[k2]=ta.value.trim();
    if(ds.m==='backlog')openPlan().forEach(function(x){x.planned=false;x.slot=null});
    S.closed[k2]=true;ovMode=null;cue('success');toast('Day closed');break;
  case 'reopen':delete S.closed[dayKey()];cue('open');break;
  /* focus */
  case 'pause':if(a){if(a.paused){a.paused=false;a.endAt=Date.now()+a.remainingMs}else{a.remainingMs=Math.max(0,a.endAt-Date.now());a.paused=true}cue('toggle')}break;
  case 'add5':if(a){a.totalMs+=300000;if(a.phase==='check'){a.phase='focus';a.paused=false;a.remainingMs=300000;a.endAt=Date.now()+300000;a.ending=false}else if(a.paused){a.remainingMs+=300000}else{a.endAt+=300000;a.remainingMs=a.endAt-Date.now()}cue('select')}break;
  case 'distract':if(a){a.distractions++;cue('tap');toast('Noted. Back to the task.')}break;
  case 'end':if(a){if(!a.paused){a.remainingMs=Math.max(0,a.endAt-Date.now());a.paused=true}a.ending=true;cue('open')}break;
  case 'unend':if(a){a.ending=false;if(a.paused){a.paused=false;a.endAt=Date.now()+a.remainingMs}cue('close')}break;
  case 'outcome':if(a){if(ds.o==='gave-up'){a.reasonStep=true;cue('open');break}cue('success');finishFocus(ds.o);return}break;
  case 'unreason':if(a){a.reasonStep=false;cue('close')}break;
  case 'reason':if(a){cue('select');finishFocus('gave-up',ds.r);return}break;
  case 'skip-break':
    if(a){updateCooldown('skipped');a.phase='breakdone';a.remainingMs=0;a.paused=false;cue('close');}
    break;
  case 'finish-active':S.active=null;focusMinimized=false;cue('close');break;
  default:return;
  }
  save();render();
  if(['len','toggle','habit','up','down'].includes(name)){
    const replacement=[...page.querySelectorAll('[data-act="'+name+'"]')].find((button)=>
      button.dataset.id===ds.id&&button.dataset.n===ds.n&&!button.disabled);
    const alternative=name==='up'||name==='down'?[...page.querySelectorAll('.task-row [data-act="toggle"]')].find(
      (button)=>button.dataset.id===ds.id):null;
    (replacement||alternative)?.focus({preventScroll:true});
    if((name==='toggle'||name==='habit')&&replacement?.getAttribute('aria-checked')==='true')replacement.dataset.justChecked='';
  }
}
document.addEventListener('pointerdown',()=>{root.dataset.pointerFocus='';},true);
document.addEventListener('keydown',(event)=>{
  if(event.key==='Tab'||event.key.startsWith('Arrow')||event.key==='Home'||event.key==='End')delete root.dataset.pointerFocus;
},true);
document.addEventListener('click',function(e){
  if(e.target===ov&&ov.open){
    if(ovMode)act('close',{});
    else if(S.active)act('minimize-focus',{});
    return;
  }
  const link=e.target.closest('a[href^="#"]');
  const plainClick=!e.defaultPrevented&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey;
  if(plainClick&&link&&Object.hasOwn(documents,link.hash)){
    e.preventDefault();
    documentTrigger=link;
    documentScroll={left:window.scrollX,top:window.scrollY};
    history.pushState({peakDocument:true},'',link.hash);
    route();cue('open');return;
  }
  if(plainClick&&link&&guideSections.includes(link.hash)){
    e.preventDefault();
    if(link.hash==='#guide'&&!appwrap.hidden){ ovMode='guide'; renderOverlay(); cue('open'); return; }
    if(location.hash!==link.hash)history.pushState(null,'',link.hash);
    route(true);cue('navigate');return;
  }
  const home=e.target.closest('a.brand[href="#home"]');
  if(home&&plainClick){
    e.preventDefault();
    if(location.hash==='#home')window.scrollTo({top:0,behavior:'instant'});
    else location.hash='#home';
    cue('navigate');return;
  }
  const summary=e.target.closest('summary');
  if(summary){cue(summary.parentElement.open?'close':'open');return;}
  const anchor=e.target.closest('a[href]');
  if(anchor&&plainClick){cue('navigate');return;}
  var el=e.target.closest('[data-act]');if(!el)return;
  act(el.dataset.act,el.dataset,el);
});
document.addEventListener('invalid',(event)=>{
  if(event.target.validity.valueMissing&&event.target.closest('.t-input-wrap')){
    // Cancel the browser's validation bubble before focusing the field.
    event.preventDefault();
    showEmptyField(event.target);
  }
  if(event.target.closest('form[data-form]')&&!invalidCuePending){
    invalidCuePending=true;
    queueMicrotask(()=>{invalidCuePending=false;});
    cue('error');
  }
},true);
let invalidCuePending=false;
ov.addEventListener('cancel',(event)=>{
  event.preventDefault();
  if(ovMode)act('close',{});
  else if(S.active)act('minimize-focus',{});
});
function scheduleDraft(){
  return { task:find($('slot-task').value), day:$('map-day').value, time:$('slot-time').value };
}
function updateSlotFeedback(){
  const {task,day,time}=scheduleDraft();
  $('slot-feedback').textContent=lowEnergySlot(task,day+'T'+time,hourlyEnergy(S.energyLog||[]))?
    'This is usually a low-energy hour for you. Try another time for this Heavy task.':'';
}
function suggestSchedule(){
  const {task,day}=scheduleDraft();
  if(!task||!day){cue('error');return;}
  const slot=suggestedSlot(task,day,hourlyEnergy(S.energyLog||[]),S.tasks.filter((t)=>t.id!==task.id));
  if(!slot){
    $('slot-feedback').textContent='No open match in your recorded energy hours for this day. Choose a time or check in at more hours.';
    cue('warning');return;
  }
  setTimeField('slot-time',slot.slice(11));
  $('slot-feedback').textContent='Suggested from your check-ins and open time.';
  cue('select');
}
document.addEventListener('submit',function(e){
  var f=e.target.closest('form[data-form]');if(!f)return;e.preventDefault();
  var kind=f.dataset.form;
  if(kind==='manual-focus'){
    readManualSession();
    const title=manualSession.title.trim();
    const activeStart=['focus','check'].includes(S.active?.phase)?S.active.startedAt:null;
    const {start,end,dur,error}=manualFocusRange(manualSession,S.sessions,Date.now(),activeStart);
    if(!title||error){$('session-error').textContent=title?error:'Enter a session name.';cue('error');return;}
    S.sessions.push({id:uid(),taskId:null,taskTitle:title,start,end,dur,planned:dur,distractions:0,result:'progress',source:'manual'});
    if(!save()){S.sessions.pop();$('session-error').textContent='Could not save this session. Try again.';cue('error');return;}
    historyDays=0;historySource='all';historyLimit=12;
    closeOverlay();manualSession=null;renderPage();
    page.querySelector('[data-act="log-focus"]').focus({preventScroll:true});
    cue('success');toast('Focus session saved');return;
  }
  if(kind==='capture'){
    const input=$('capture-text');
    const value=input.value.trim();
    if(!value){showEmptyField(input);cue('error');return;}
    if(value.length>4000)return;
    (S.captures??=[]).unshift({id:uid(),text:value});
    captureDraft='';input.value='';save();render();$('capture-text').focus();cue('success');toast('Note captured');return;
  }
  if(kind==='schedule'){
    const {task,day,time}=scheduleDraft();
    const slot=day+'T'+time;
    if(!task||task.id===S.active?.taskId||!dateFromSlot(slot)){
      $('slot-feedback').textContent='Choose a valid time and a task outside the active focus session.';
      cue('error');return;
    }
    task.slot=slot;task.planned=true;save();render();cue('success');toast('Task scheduled');return;
  }
  const inp=f.querySelector('input');
  const v=inp.value.trim();
  if(!v){showEmptyField(inp);cue('error');return;}
  if(kind==='edit'){
    const task=find(editingId);
    const fields=new FormData(f);
    const load=fields.get('load');
    if(!task||!Object.hasOwn(LOADS,load))return;
    Object.assign(task,{title:v,est:Number(fields.get('minutes')),load,note:fields.get('note').trim()});
    if(S.active?.taskId===task.id)S.active.title=task.title;
    closeOverlay();taskDrafts.delete(task.id);save();render();
    const buttons=[...page.querySelectorAll('[data-act="edit-task"]')];
    (buttons.find((button)=>button.dataset.id===task.id)||$('addin')||page).focus({preventScroll:true});
    cue('success');toast('Task updated');
  }else if(kind==='add'){
    const p=readTaskDraft();if(!p.title){cue('error');return;}
    var planned=f.dataset.target==='today';
    addTask(p,planned);
    var n=openPlan().length;if(planned&&n>5)toast(n+' tasks planned. Most days fit 3 to 5.');
    const original=inp.value,offset=inp.scrollLeft;
    $('add-weight').value='';f.reset();save();render();
    const nextInput=$('addin');
    nextInput.focus();
    dissolveInput(nextInput,original,offset);
    cue('success');
  }else if(kind==='habit'){
    S.habits.push({id:uid(),name:v,days:{}});f.reset();save();render();cue('success');
  }else if(kind==='park'&&S.active){
    S.active.notes.push(v);parkedDraft='';inp.value='';save();renderOverlay();updateTimerDom();var pi=$('parkin');if(pi)pi.focus();cue('success');toast('Parked');
  }
});
function updateAddPreview(){
  const pv=$('addprev');
  const v=$('addin').value.trim();
  syncClearButton($('addin'));
  const weight=$('add-weight').value;
  const draft=readTaskDraft();
  $('add-minutes').placeholder=String(draft.est);
  $('weight-label').textContent=weight?LOADS[weight]:'Auto · '+LOADS[draft.load];
  for(const choice of $('weight-options').querySelectorAll('.weight-option')){
    choice.setAttribute('aria-pressed',String(choice.dataset.v===weight));
  }
  if(!v&&!$('add-minutes').value&&!weight){pv.innerHTML='Try <b>Write intro 45m</b>. Auto uses the estimate unless you choose a weight.';return}
  pv.textContent=[draft.title,draft.est+' min',LOADS[draft.load]].filter(Boolean).join(' · ');
}
document.addEventListener('input',(event)=>{
  const field=event.target;
  resetFieldEffects(field);
  if(field.value&&field.closest('.t-clear'))clearedFields.delete(field.id);
  syncClearButton(field);
  if(field.id==='sound-volume'){
    S.settings.volume=+field.value;
    $('sound-volume-value').textContent=field.value+'%';
    syncVolume();save();return;
  }
  if(field.id==='backlog-search'){backlogQuery=field.value;updateBacklogResults();return;}
  if(field.id==='notes-search'){notesQuery=field.value;syncNotesList();return;}
  if(field.id==='addin'||field.id==='add-minutes')updateAddPreview();
  if(field.id==='edit-note'||field.id==='focus-note'||field.id==='workspace-note'){
    const preview=field.closest('.note-editor').querySelector('.note-preview');
    if(field.id!=='workspace-note'||noteMode==='read')preview.innerHTML=notePreview(field.value,esc,true);
    if(field.id==='focus-note'){
      const task=find(S.active?.taskId);
      if(task){task.note=field.value;save();}
    }
  }
  if(field.id==='workspace-note'||field.id==='note-title')saveWorkspaceNote();
  if(field.id==='note-title'){field.style.height='auto';field.style.height=field.scrollHeight+'px';}
  if(field.id==='workspace-note'&&noteMode==='write'){field.style.height='auto';field.style.height=Math.max(340,field.scrollHeight)+'px';}
});
document.addEventListener('change',async function(e){
  var el=e.target;if(el.dataset&&el.dataset.set==='capacity'){S.settings.capacity=+el.value;save();render()}
  if(el.id==='history-days'||el.id==='history-source'){
    historyDays=+$('history-days').value;
    historySource=$('history-source').value;
    historyLimit=12;$('history-results').innerHTML=historyRows();
  }
  if(el.id==='slot-task'||el.id==='slot-time'){
    updateSlotFeedback();if(e.isTrusted)cue('select');
  }
  if(el.matches('[data-note-line]')){
    const field=$(el.closest('.note-preview').dataset.forNote);
    const lines=field.value.split('\n');
    lines[+el.dataset.noteLine]=lines[+el.dataset.noteLine].replace(/^- \[[ xX]\]/,el.checked?'- [x]':'- [ ]');
    field.value=lines.join('\n');
    field.dispatchEvent(new Event('input',{bubbles:true}));
    const replacement=field.closest('.note-editor').querySelector('[data-note-line="'+el.dataset.noteLine+'"]');
    if(replacement?.checked)replacement.dataset.justChecked='';
    replacement?.focus();
    cue('toggle');
  }
  if(el.id==='backup-file'&&el.files.length){
    try{
      const raw=await el.files[0].text();
      if(!el.isConnected)return;
      pendingBackup=JSON.parse(raw)?.v===2?parsePeakBackup(raw):migrateWorkspace(parseBackup(raw),blank());
      ovMode='restore';renderOverlay();cue('ready');
    }catch{
      if(el.isConnected){el.value='';cue('error');toast('This file is not a supported Peak backup.');}
    }
  }
});
document.addEventListener('keydown',function(e){
  if(appwrap.hidden||authPending||(accountId&&!accountReady)||e.metaKey||e.ctrlKey||e.altKey)return;
  var tag=(e.target.tagName||'').toLowerCase();
  if(tag==='input'||tag==='textarea'||tag==='select'||e.target.closest('.t-select')||S.active||ovMode)return;
  if(e.key==='n'||e.key==='N'){e.preventDefault();if(S.view!=='today'&&S.view!=='backlog')setView('today');$('addin')?.focus();cue('tap')}
  if(e.key==='f'||e.key==='F'){var nx=nextTask();if(nx)startSession(nx.t.id,sessionLen(nx.t))}
});

$('workspace-footer').innerHTML=workspaceFooter();
hydrate(document);
for(const badge of document.querySelectorAll('[data-release]'))badge.textContent=releaseLabel;
hydrateBranding();
applyTheme();
syncMute();syncMuteControls();
renderPreview();
setupFloatingCards();
if(S.active?.taskId&&!find(S.active.taskId))save();
route();
mountSquad.start();
if(S.active&&!appwrap.hidden)tick();
delete root.dataset.peakLoading;
