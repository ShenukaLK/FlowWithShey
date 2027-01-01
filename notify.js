import {bookingEmail,sendEmail} from './email.js'
import {calendar,joinLink} from './calendar.js'
const env=process.env
const {RESEND_API_KEY,EMAIL_FROM,TWILIO_ACCOUNT_SID:sid,TWILIO_AUTH_TOKEN:token,TWILIO_WHATSAPP_FROM:from,TWILIO_CONTENT_SID:template}=env
export const channels={email:!!(RESEND_API_KEY&&EMAIL_FROM),whatsapp:!!(sid&&token&&from&&template)}
export const validEmail=s=>typeof s==='string'&&s.length<255&&/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(s)
export const phoneOf=s=>String(s||'').replace(/\D/g,'').replace(/^00/,'').replace(/^0(?=\d{9}$)/,'94')
export function prepare(r,settings){
 r.delivery={}
 for(const role of ['Studio','Student']){
  if(role==='Student'&&!r.email&&!r.consent)continue
  for(const kind of ['email','whatsapp']){
   const to=role==='Studio'?settings[kind]:kind==='email'?r.email:r.consent&&r.phone
   r.delivery[role+' '+kind]=!to?'Off':channels[kind]?'Queued':'Setup needed'
  }
 }
}
export async function send(r,x,settings,key){
 const studio=key.startsWith('Studio'),email=key.endsWith('email')
 const to=studio?settings[email?'email':'whatsapp']:email?r.email:r.phone
 const zoom=joinLink(r,x)
 const origin=(env.SITE_URL||(env.RAILWAY_PUBLIC_DOMAIN?'https://'+env.RAILWAY_PUBLIC_DOMAIN:'')).replace(/\/$/,'')
 const url=origin&&r.ticket&&r.status==='Confirmed'?origin+'/booking/'+r.ticket:''
 const fields=[r.status==='Pending'?'Request received · awaiting confirmation':r.status,x.title,x.date,x.time+' Sri Lanka time '+(x.endDate?'until '+x.endDate+' '+x.endTime:'('+x.minutes+' min)'),r.mode||'As arranged',r.mode==='Online'?(zoom||(r.status==='Cancelled'?'Online':'Online · link to follow')):x.place||'By arrangement',r.name,r.id.slice(0,8),studio?'+'+r.phone:url?'Save to calendar '+url:'Flow with Shey']
 const [status,title,date,time,mode,place,name,ref,contact]=fields
 const body=[studio?'Flow with Shey':'Hi '+name.trim().split(/\s+/)[0]+',',!studio&&r.status==='Confirmed'?'Your place is confirmed. I look forward to practising with you!':status,'',title,date+' · '+time,mode,place,url?'Booking and calendar · '+url:'','Instructor · '+x.teacher,'LKR '+x.price,'','Student · '+name,'Reference · '+ref,studio?[contact,r.email,r.note].join('\n'):'\nShey · Flow with Shey'].join('\n')
 const options={method:'POST',signal:AbortSignal.timeout(12000)}
 let result
 if(email){
  if(!validEmail(to))throw Error('No recipient')
  return sendEmail({
   to:[to],subject:'Flow with Shey · '+status+' · '+ref,
   reply_to:!studio&&validEmail(settings.email)?settings.email:undefined,
   html:bookingEmail({r,x,studio,zoom,url,time,mode,place,ref}),text:body,
   attachments:r.status==='Confirmed'?[{filename:'Flow-with-Shey.ics',content:Buffer.from(calendar(r,x)).toString('base64')}]:undefined
  },r.id+'-'+r.status+'-'+key.split(' ')[0]+'-'+r.revision)
 }else{
  if(!phoneOf(to))throw Error('No recipient')
  const vars=Object.fromEntries(fields.map((v,i)=>[i+1,String(v).replace(/\s+/g,' ').trim()]))
  result=await fetch('https://api.twilio.com/2010-04-01/Accounts/'+sid+'/Messages.json',{...options,headers:{Authorization:'Basic '+Buffer.from(sid+':'+token).toString('base64')},body:new URLSearchParams({From:'whatsapp:+'+phoneOf(from),To:'whatsapp:+'+phoneOf(to),ContentSid:template,ContentVariables:JSON.stringify(vars)})})
 }
 if(!result.ok)throw Error('Provider rejected')
}
