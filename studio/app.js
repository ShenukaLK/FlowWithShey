import {esc,today,passed,bookingText} from '/view.js'
const main=document.querySelector('main'),dlg=document.querySelector('dialog'),out=document.querySelector('output')
const tabs={today:['Today','M3 10L12 3l9 7v11h-6v-7H9v7H3Z'],requests:['Requests','M3 5h18v13H9l-6 4ZM7 10h10M7 14h6'],bookings:['Bookings','M3 5h18v16H3ZM3 10h18M7 3v4M17 3v4M8 15l3 3 5-5'],more:['More','M4 6h16M4 12h16M4 18h16']}
let data,feed,live=false,timer,generation=0,alertOn=false,key,sub,reg
const route=()=>Object.hasOwn(tabs,location.hash.slice(1))?location.hash.slice(1):'today'
const install=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone?'':`<details class="install"><summary>Install Shey Studio on your phone</summary><p>iPhone · Open this page in Safari. Tap Share, then Add to Home Screen. Keep Open as Web App on if shown.</p><p>Android · In Chrome, tap ⋮ and choose Add to Home screen or Install app.</p><p>Open the lotus icon, sign in and choose More to enable alerts.</p></details>`
function toast(msg){out.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>out.textContent='',5500)}
async function post(path,b){
 const res=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Flow':'1'},body:JSON.stringify(b)})
 const result=await res.json()
 if(!res.ok){if(res.status===401&&data)login();throw Error(result.error)}
 return result
}
function login(){
 generation++;data=null;feed?.close();feed=null;live=false;dlg.close();dlg.innerHTML='';out.textContent=''
 main.innerHTML=`<div class="login"><div class="brand"><img class="mark" src="icon192.png" alt=""> Flow <i>with</i> Shey</div><img src="/login-photo/studio" alt=""><small>Private studio</small><h1>Hi <i>Shey,</i></h1><p>How are you feeling today?</p><form><input hidden name="username" value="Shey" autocomplete="username"><label>Studio password<input type="password" name="password" required autocomplete="current-password"></label><label class="remember"><input type="checkbox" name="remember">Stay signed in for up to 7 days on this phone</label><button>Sign in to my studio →</button><p role="alert"></p></form>${install()}</div>`
 main.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const f=e.target;f.querySelector('button').disabled=true
  try{await post('login',{password:f.elements.password.value,remember:f.elements.remember.checked});await sync()}
  catch(err){f.querySelector('p').textContent=err.message}
  finally{f.querySelector('button').disabled=false}
 }
}
const stamp=x=>new Date(x.date+'T'+x.time+':00+05:30').toLocaleString('en-GB',{timeZone:'Asia/Colombo',weekday:'short',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true})
const button=(action,text,cls='')=>`<button class="${cls}" data-action="${action}">${text}</button>`
function card({r,x}){
 const pending=r.status==='Pending',closed=passed(x)||x.status!=='Open'||x.booked>=x.capacity
 return `<article data-id="${r.id}"><small>${stamp(x)} · ${esc(r.mode)}</small><h3>${esc(r.name)}</h3><p>${esc(x.title)}${r.mode!=='Online'&&x.place?' · '+esc(x.place):''}</p>
 <details><summary>Contact &amp; notes</summary><p><a href="tel:+${esc(r.phone)}">+${esc(r.phone)}</a><br>${esc(r.email)}<br>${esc(r.note||'No note')}</p></details>
 ${pending&&closed?'<p>Check availability in Schedule before confirming.</p>':''}
 <div class="tools">${pending?(closed?'':button('Confirmed','Confirm place')):button('remind','Send reminder')}${button('reply','WhatsApp','soft')}${button('Cancelled',pending?'Decline':'Cancel','danger')}</div></article>`
}
function draw(){
 if(!data)return
 const tab=route(),slots=new Map(data.slots.map(x=>[x.id,x]))
 const rows=data.requests.map(r=>({r,x:slots.get(r.slot)})).filter(o=>o.x)
 const pending=rows.filter(o=>o.r.status==='Pending')
 const next=rows.filter(({r,x})=>r.status==='Confirmed'&&!passed(x)).sort((a,b)=>(a.x.date+a.x.time).localeCompare(b.x.date+b.x.time))
 const day=today(),now=next.filter(o=>o.x.date===day)
 const sessions=data.slots.filter(x=>x.date===day&&['Open','Fully booked'].includes(x.status)&&!passed(x)).sort((a,b)=>a.time.localeCompare(b.time))
 const list=(items,empty)=>items.map(card).join('')||`<p class="muted">${empty}</p>`
 const date=new Date().toLocaleString('en-GB',{timeZone:'Asia/Colombo',weekday:'long',month:'long',day:'numeric'})
 const panel=tab==='today'?`<div class="banner"><small>${date} · Colombo</small><h1>Hi <i>Shey,</i></h1><div class="row"><a href="#requests"><b>${pending.length}</b>Pending</a><a href="#bookings"><b>${now.length}</b>Today’s guests</a><a href="#bookings"><b>${next.length}</b>Upcoming</a></div></div>
 ${pending.length?`<h2>New requests</h2>${card(pending[0])}<a href="#requests">Review all requests →</a>`:''}
 <h2>Today’s classes</h2>${sessions.map(x=>`<article><small>${stamp(x)}</small><h3>${esc(x.title)}</h3><p>${esc(x.mode)} · ${x.booked} of ${x.capacity} places booked</p></article>`).join('')||'<p>No more classes today.</p>'}
 <h2>Next guests</h2>${list(next.slice(0,3),'No upcoming confirmed guests.')}<a href="#bookings">All bookings →</a>`:
 tab==='requests'?`<small>Waiting for you</small><h1>Requests</h1>${list(pending,'You’re all caught up.') }`:
 tab==='bookings'?`<small>Confirmed · Sri Lanka time</small><h1>Bookings</h1><p>Upcoming guests in class order. Send reminders individually via WhatsApp.</p>${list(next,'No upcoming confirmed guests.')}`:
 `<h1>My studio</h1><article><small>On this device</small><h2>Booking alerts</h2><p>Get a notification for new requests and instant bookings. No client details appear on the lock screen.</p><div class="tools" id="alerts">Checking availability…</div></article>${install()}<article class="stack"><a href="/admin">Full admin dashboard ↗</a><a href="/">View website ↗</a>${button('out','Sign out','danger')}</article>`
 main.innerHTML=`<header><div class="brand"><img src="icon192.png" alt="">Flow <i>with</i> Shey</div><span id="status"></span></header>${panel}<nav>${Object.entries(tabs).map(([id,[label,path]])=>`<a href="#${id}" ${id===tab?'aria-current="page"':''}><svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" viewBox="0 0 24 24"><path d="${path}"/></svg>${label}${id==='requests'&&pending.length?'<b>'+pending.length+'</b>':''}</a>`).join('')}</nav>`
 statusLabel()
 if(tab==='more')checkAlerts()
}
function statusLabel(){
 const el=document.querySelector('#status')
 if(el){el.textContent=live?'Live':navigator.onLine?'Connecting…':'Offline';el.className=live?'on':''}
}
async function sync(){
 const n=generation
 try{
  const res=await fetch('/manage',{cache:'no-store'})
  const d=await res.json()
  if(n!==generation)return
  if(!d)return login()
  if(data&&d.version<data.version)return
  if(data&&d.requests[0]&&!data.requests.some(r=>r.id===d.requests[0].id))toast('New booking activity · '+d.requests[0].status)
  if(data&&dlg.open&&d.version!==data.version){
   const id=dlg.dataset.id,r=d.requests.find(r=>r.id===id),old=data.requests.find(r=>r.id===id)
   if(!r||r.status!==old?.status||d.sharedZoom!==data.sharedZoom||JSON.stringify(d.slots.find(x=>x.id===r.slot))!==JSON.stringify(data.slots.find(x=>x.id===r.slot))){
    dlg.close();toast('Booking changed. Please reopen the message.')
   }
  }
  const changed=!data||data.version!==d.version
  data=d
  if(changed)draw()
  if(!feed){
   feed=new EventSource('/live')
   feed.onerror=()=>{live=false;statusLabel()}
   feed.onmessage=e=>{live=true;statusLabel();if(data&&+e.data>data.version)sync()}
  }
 }catch{live=false;statusLabel();if(!data)login();toast('Please check your connection and try again.')}
}
function message(r,x,reminder){
 let draft=bookingText(r,x,{zoom:data.sharedZoom||x.zoom,url:location.origin+'/booking/'+r.ticket})
 if(reminder)draft=draft.replace('your place is confirmed!','a little reminder about our upcoming practice. I’m looking forward to seeing you!')
 dlg.dataset.id=r.id
 dlg.innerHTML=`<button class="close soft" aria-label="Close">×</button><small>${reminder?'Class reminder':'Personal message'}</small><h2>${esc(r.name)}</h2><p>+${esc(r.phone)}</p><label>Edit your message<textarea></textarea></label><p>${r.consent?'':'Check that your client agrees to WhatsApp updates. '}Tap Send in WhatsApp to finish.</p><a class="btn" target="_blank" rel="noreferrer">Open WhatsApp ↗</a>`
 const box=dlg.querySelector('textarea')
 box.value=draft
 box.oninput=()=>dlg.querySelector('a').href='https://wa.me/'+r.phone+'?text='+encodeURIComponent(box.value)
 box.oninput()
 dlg.querySelector('button').onclick=()=>dlg.close()
 dlg.showModal();dlg.scrollTop=0
}
main.onclick=async e=>{
 const btn=e.target.closest('[data-action]')
 if(!btn||!data)return
 const a=btn.dataset.action,id=btn.closest('[data-id]')?.dataset.id
 btn.disabled=true
 try{
  if(a==='out'){
   const current=await reg?.pushManager?.getSubscription().catch(()=>null)
   await post('logout',{endpoint:current?.endpoint})
   login();await current?.unsubscribe();return
  }
  if(!id)return await manageAlerts(a)
  const r=data.requests.find(y=>y.id===id),x=data.slots.find(v=>v.id===r.slot)
  if(a==='reply'||a==='remind')return message(r,x,a==='remind')
  if(!confirm((a==='Confirmed'?'Confirm':'Cancel')+' '+r.name+' · '+x.title+'?'))return
  await post('save',{action:'request',id,status:a,version:data.version})
  await sync();toast(a==='Confirmed'?'Place confirmed':'Booking cancelled')
 }catch(err){toast(err.message);await sync()}
 finally{btn.disabled=false}
}
const sw='serviceWorker' in navigator?navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(v=>reg=v).catch(()=>null):Promise.resolve(null)
async function checkAlerts(){
 const el=document.querySelector('#alerts')
 try{
  await sw
  if(!reg?.pushManager||!('Notification' in window)){el.textContent='Install on your Home Screen and open the app on a supported phone to enable alerts.';return}
  if(Notification.permission==='denied'){el.textContent='Allow notifications in your device settings, then reopen the app.';return}
  sub=await reg.pushManager.getSubscription()
  const info=await post('studio/push',{action:'status',endpoint:sub?.endpoint})
  key=info.key;alertOn=info.enabled
  el.innerHTML=alertOn?button('test','Test alert')+button('remove','Disable alerts','soft'):button('enable','Enable alerts')
 }catch{el.textContent='Reconnect to check alert settings.'}
}
async function manageAlerts(a){
 if(a==='enable'){
  if(await Notification.requestPermission()!=='granted')return checkAlerts()
  const bytes=Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  if(sub){await sub.unsubscribe();sub=null}
  sub=await reg.pushManager.subscribe({applicationServerKey:bytes,userVisibleOnly:true})
  await post('studio/push',{action:'subscribe',subscription:sub})
  toast('Alerts enabled. Try a test alert.')
 }else{
  await post('studio/push',{action:a,endpoint:sub.endpoint})
  if(a==='remove')await sub.unsubscribe()
  toast(a==='test'?'Test sent to your push service':'Alerts disabled')
 }
 await checkAlerts()
}
window.onhashchange=()=>{dlg.close();draw();window.scrollTo(0,0);if(data)sync()}
navigator.serviceWorker?.addEventListener('message',e=>{location.hash=e.data;sync()})
window.ononline=()=>sync()
window.onoffline=()=>{live=false;statusLabel()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&data)sync()})
window.onpageshow=e=>{if(e.persisted)location.reload()}
setInterval(()=>{if(data&&!document.hidden){sync();if(!dlg.open&&['today','bookings'].includes(route())&&!main.querySelector('details[open]'))draw()}},60000)
sync()
