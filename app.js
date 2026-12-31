import {passed,earliest,monday,today,shift,render,esc,summary,available} from './view.js'
const main=document.querySelector('main'),dialog=document.querySelector('dialog'),key=location.pathname.slice(1)
let data,start=monday(),selected='',filter='All'
function paint(){
 main.innerHTML=render(data,key,start,selected,filter)
}
async function refresh(){
 const next=await (await fetch('/data')).json()
 if(data&&next.version<data.version)return
 data=next
 if(key&&!data.pages[key])return location.replace('/')
 if(start<earliest()){start=monday();selected=''}
 paint()
}
await refresh()
const live=new EventSource('/live')
live.onmessage=e=>{if(+e.data>data.version)refresh()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
setInterval(()=>{if(!dialog.open&&!document.hidden)refresh()},120000)
function closed(x,phone){
 const number=/^[1-9][0-9]{7,14}$/.test(phone)?phone:""
 const formatted=number.startsWith('94')&&number.length===11?'0'+number.slice(2,4)+' '+number.slice(4,7)+' '+number.slice(7):'+'+number
 const message=encodeURIComponent('Hi Shey, online booking has closed for '+x.title+' on '+x.date+' at '+x.time+'. Could you help me find another session?')
 dialog.innerHTML=`<div class="closed"><h2>Online booking has closed</h2><p>The booking cut-off for ${esc(x.title)} on ${esc(x.date)} at ${esc(x.time)} (Sri Lanka time) has passed. ${number?'Please call or WhatsApp Shey for help finding another session.':'Please choose another date on the calendar.'}</p>${number?`<a href="tel:+${number}" class="btn">Call ${formatted}</a><a class="chat" href="https://wa.me/${number}?text=${message}" target="_blank" rel="noopener">WhatsApp Shey ↗︎</a>`:''}<button type="button">Close</button></div>`
 dialog.querySelector('button').onclick=()=>dialog.close()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
main.onclick=async e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.id==='menu'){b.setAttribute('aria-expanded',document.querySelector('nav').classList.toggle('show'));return}
 const {move,day,type,book}=b.dataset
 if(b.dataset.today){start=monday();selected=today();filter='All'}
 if(move){start=shift(start,+move);selected=''}
 if(day!==undefined){selected=selected===day?'':day;if(!day)filter='All'}
 if(type)filter=filter===type?'All':type
 if(!book)return paint()
 const x=data.slots.find(x=>x.id===book)
 if(x&&passed(x)){
  const info=await fetch('/closed-contact').then(r=>r.json()).catch(()=>({phone:data.settings.whatsapp}))
  return closed(x,info.phone)
 }
 if(!x||!available(x))return refresh()
 const snapshot=summary(x)
 dialog.innerHTML=`<button class="close" aria-label="Close">×</button><small>Request a place</small><h2>${esc(x.title)}</h2><p>${esc(snapshot.split(' · ').slice(1).join(' · '))}</p><p>${esc(x.description)}</p>`+(data.settings.accepting?`<form><label>Your name<input required autocomplete="name" maxlength="80" name="name"></label>${data.settings.showEmail?'<label>Email<input type="email" required autocomplete="email" name="email" maxlength="254"></label>':''}${x.mode==='Both'?'<label>How will you join?<select required name="mode"><option value="">Choose a format</option><option>Online</option><option>In person</option></select></label>':''}<label>WhatsApp number<input type="tel" autocomplete="tel" required minlength="7" maxlength="25" name="phone" placeholder="+94"></label>${data.settings.showNote?'<label>Message (optional)<textarea name="note" maxlength="400"></textarea></label>':''}${data.settings.automated?'<label><input type="checkbox" name="consent"> Send me booking updates on WhatsApp.</label>':''}<p>We’ll save your details for this request. ${x.instant?'Online bookings are confirmed immediately. In-person requests need confirmation.':'Your place is reserved once Shey confirms it.'}</p><output></output><button>${x.instant?'Book my place':'Request my place'} →</button></form>`:'<p>Online bookings aren’t open yet. Please check back soon.</p>')
 dialog.querySelector('.close').onclick=()=>dialog.close()
 dialog.showModal()
 const form=dialog.querySelector('form')
 if(!form)return
 form.onsubmit=async e=>{
 e.preventDefault()
 const button=form.querySelector('button');button.disabled=true
 try{
 const r=await fetch('/book',{method:'POST',headers:{'Content-Type':'application/json','X-Flow':'1'},body:JSON.stringify({note:'',...Object.fromEntries(new FormData(form)),consent:!!form.elements.consent?.checked,id:x.id,snapshot})})
 const result=await r.json()
 if(result.closed)return closed(x,result.phone)
 if(!r.ok)throw Error(result.error)
 if(result.confirmed){location.assign(result.ticket);return}
 form.innerHTML=`<p>Thank you. Your request is saved under ${esc(result.ref)}. Please wait for Shey to confirm your place.</p><a class="btn" href="${esc(result.ticket)}">My booking & calendar →</a>${result.link?`<p>Tap Send in WhatsApp to share the details with Shey.</p><a class="btn" href="${esc(result.link)}">Open WhatsApp ↗︎</a>`:''}`
 if(result.link)location.assign(result.link)
 }catch(err){form.querySelector('output').textContent=err.message;button.disabled=false}
 }
}
