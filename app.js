import {today,shift,render,esc,summary,available} from './view.js'
const main=document.querySelector('main'),dialog=document.querySelector('dialog'),key=location.pathname.slice(1)
let data,start=today(),selected='',filter='All'
function paint(){
 main.innerHTML=render(data,key,start,selected,filter)
}
async function refresh(){
 const next=await (await fetch('/data')).json()
 if(data&&next.version<data.version)return
 data=next
 if(key&&!data.pages[key])return location.replace('/')
 if(start<today()){start=today();selected=''}
 paint()
}
await refresh()
const live=new EventSource('/live')
live.onmessage=e=>{if(+e.data>data.version)refresh()}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
setInterval(()=>{if(!dialog.open&&!document.hidden)refresh()},120000)
main.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.id==='menu'){b.setAttribute('aria-expanded',document.querySelector('nav').classList.toggle('show'));return}
 const {move,day,type,book}=b.dataset
 if(move){start=shift(start,+move);selected=''}
 if(day!==undefined){selected=selected===day?'':day;if(!day)filter='All'}
 if(type)filter=filter===type?'All':type
 if(!book)return paint()
 const x=data.slots.find(x=>x.id===book)
 if(!x||!available(x))return refresh()
 const snapshot=summary(x)
 dialog.innerHTML=`<button class="close" aria-label="Close">×</button><small>Request a place</small><h2>${esc(x.title)}</h2><p>${esc(snapshot.split(' · ').slice(1).join(' · '))}</p>`+(data.settings.whatsapp?`<form><label>Your name<input required autocomplete="name" maxlength="80" name="name"></label><label>WhatsApp number<input type="tel" autocomplete="tel" required minlength="7" maxlength="25" name="phone" placeholder="+94"></label><label>Message (optional)<textarea name="note" maxlength="400"></textarea></label><p>We’ll save your details for this booking. Tap Send in WhatsApp, then wait for Shey to confirm your place.</p><output></output><button>Continue to WhatsApp ↗︎</button></form>`:'<p>Online bookings aren’t open yet. Please check back soon.</p>')
 dialog.querySelector('.close').onclick=()=>dialog.close()
 dialog.showModal()
 const form=dialog.querySelector('form')
 if(!form)return
 form.onsubmit=async e=>{
 e.preventDefault()
 const button=form.querySelector('button');button.disabled=true
 try{
 const r=await fetch('/book',{method:'POST',headers:{'Content-Type':'application/json','X-Flow':'1'},body:JSON.stringify({...Object.fromEntries(new FormData(form)),id:x.id,snapshot})})
 const result=await r.json()
 if(!r.ok)throw Error(result.error)
 form.innerHTML=`<p>Request saved. Send the message in WhatsApp to finish.</p><a class="btn" href="${esc(result.link)}">Open WhatsApp ↗︎</a>`
 location.assign(result.link)
 }catch(err){form.querySelector('output').textContent=err.message;button.disabled=false}
 }
}
