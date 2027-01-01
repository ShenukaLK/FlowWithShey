import {esc} from './view.js'
import {randomUUID} from 'node:crypto'

const {RESEND_API_KEY,EMAIL_FROM}=process.env
export const emailSetup={key:!!RESEND_API_KEY,sender:EMAIL_FROM||''}
export function emailLayout(title,content){
 return `<!doctype html><html lang="en"><body style="background:#f7f4eb;margin:0;padding:24px 12px;font:16px/1.6 Arial,sans-serif;color:#213f34"><div style="max-width:540px;margin:auto;background:#fff;border-radius:20px;overflow:hidden"><div style="background:#213f34;color:#fff6e2;padding:26px;font:27px Georgia,serif">Flow <i>with</i> Shey</div><div style="padding:26px"><h1 style="font:30px Georgia,serif;margin:0 0 20px">${esc(title)}</h1>${content}</div></div></body></html>`
}
export function bookingEmail({r,x,studio,zoom,url,time,mode,place,ref}){
 const confirmed=r.status==='Confirmed',pending=r.status==='Pending'
 const title=pending?'Request received':confirmed?'Booking confirmed':'Booking cancelled'
 const greeting=studio?'Hi Shey,':'Hi '+r.name.trim().split(/\s+/)[0]+','
 const note=studio?'Here’s an update for '+r.name+'.':pending?'Thank you for your request. I’ll be in touch to confirm your place.':confirmed?'Your place is confirmed. I’m looking forward to practising with you!':'Your booking has been cancelled. I hope to see you on the mat another time.'
 const button=(href,label)=>`<p><a href="${esc(href)}" style="display:inline-block;border-radius:28px;padding:12px 20px;background:#304b39;color:white;text-decoration:none">${label} →</a></p>`
 const date=new Date(x.date).toLocaleDateString('en-GB',{dateStyle:'full',timeZone:'UTC'})
 return emailLayout(title,`<p>${esc(greeting)}</p><p>${esc(note)}</p><div style="background:#f4f1e8;padding:18px;border-radius:12px"><strong>${esc(x.title)}</strong><br>${esc(date)}<br>${esc(time)}<br>${esc(mode)}${r.mode==='Online'?'':' · '+esc(place)}<br>Teacher · ${esc(x.teacher)}<br>LKR ${Number(x.price).toLocaleString('en-US')}</div>
 ${confirmed&&zoom?button(zoom,'Join on Zoom'):''}
 ${confirmed&&r.mode==='Online'&&!zoom?'<p>The meeting link will follow.</p>':''}
 ${confirmed&&url?button(url,'Booking &amp; calendar'):''}
 ${studio?`<p>${esc(r.name)}<br>+${esc(r.phone)}<br>${esc(r.email)}<br>${esc(r.note)}</p>`:'<p>Warmly,<br>Shey</p>'}
 <small>Booking reference · ${esc(ref)}</small>`)
}
export async function sendEmail(payload,id){
 const response=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':id},body:JSON.stringify({from:EMAIL_FROM,...payload})})
 if(!response.ok){
  const reason=response.status===429?'Sending limit reached. Check your Resend limits.':response.status===403?'Check the sending domain and API key permissions.':response.status===401?'Check RESEND_API_KEY in Railway.':'Check the sender and Resend logs.'
  throw Object.assign(Error(reason),{code:502})
 }
}
export async function testEmail(to){
 const text='Your studio email test reached this inbox. No booking was created and no clients were contacted.'
 return sendEmail({to:[to],subject:'Flow with Shey · Email setup test',text,html:emailLayout('Hello, Shey',`<p>${text}</p>`)},'studio-test-'+randomUUID())
}
