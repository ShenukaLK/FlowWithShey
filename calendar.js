import {esc} from './view.js'

export function eventTimes(x){
 const start=Date.parse(x.date+'T'+x.time+':00+05:30')
 const stamp=n=>new Date(n).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 return {start:stamp(start),end:stamp(start+x.minutes*60000),now:stamp(Date.now())}
}
export const joinLink=(r,x)=>r.status==='Confirmed'&&r.mode==='Online'&&x.mode!=='In person'?x.zoom||'':''
const locationFor=(r,x)=>r.mode==='Online'?'Zoom':x.place||'In person'
function escapeText(v){
 return String(v).replaceAll('\\','\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,c=>'\\'+c)
}
function fold(line){
 let bytes=0,result=''
 for(const ch of line){
  const size=Buffer.byteLength(ch)
  if(bytes+size>75){result+='\r\n ';bytes=1}
  result+=ch;bytes+=size
 }
 return result
}
export function calendar(r,x){
 if(r.status!=='Confirmed')throw Error('Confirmation required')
 const {start,end,now}=eventTimes(x),zoom=joinLink(r,x)
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Flow with Shey//Bookings//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',
  'UID:'+r.id+'@flowwithshey','DTSTAMP:'+now,'DTSTART:'+start,'DTEND:'+end,
  'SUMMARY:'+escapeText(x.title+' · Flow with Shey'),
  'LOCATION:'+escapeText(zoom||locationFor(r,x)),
  'DESCRIPTION:'+escapeText(['Instructor · '+x.teacher,zoom].filter(Boolean).join('\n')),
  ...(zoom?['URL:'+zoom]:[]),'STATUS:CONFIRMED','END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
}
export function bookingPage(r,x,chat='',app=false){
 const confirmed=r.status==='Confirmed',zoom=joinLink(r,x)
 const {start,end}=eventTimes(x)
 const google='https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:x.title+' · Flow with Shey',dates:start+'/'+end,location:locationFor(r,x),details:['Instructor · '+x.teacher,zoom].filter(Boolean).join('\n')})
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>My class | Flow with Shey</title><link rel="stylesheet" href="/style.css"></head><body><main class="ticket"><a class="brand" href="${app?'/practice/':'/'}">Flow <i>with</i> Shey</a><section><small>${confirmed?'Booking confirmed':'Awaiting confirmation'}</small><h1>${esc(x.title)}</h1><p>${new Date(x.date).toLocaleDateString('en-GB',{dateStyle:'full',timeZone:'UTC'})}<br>${esc(x.time)} Sri Lanka time · ${x.endDate?'until '+esc(x.endDate)+' '+esc(x.endTime):x.minutes+' min'}<br>${esc(locationFor(r,x))}</p>
 ${confirmed?`${zoom?`<a class="btn" href="${esc(zoom)}" rel="noreferrer">Join on Zoom ↗</a>`:r.mode==='Online'?'<p>Shey will share the meeting link here.</p>':''}
 <h3>Save to your calendar</h3><a href="${esc(google)}" target="_blank" rel="noreferrer">Google Calendar ↗</a><a href="/booking/${r.ticket}.ics">Apple Calendar or Outlook (.ics) ↓</a>`:'<p>Save this private page and refresh it after Shey confirms your place.</p><a class="btn" href="">Check status</a>'}
 ${chat?`<a href="${esc(chat)}" rel="noreferrer" target="_blank">Share booking with Shey on WhatsApp ↗</a>`: ''}
 <p>Please keep this page private. Your booking reference is ${r.id.slice(0,8)}.</p>${app?'<a href="/practice/">← Browse classes</a><a href="/practice/#mine">My bookings</a>':''}</section></main></body></html>`
}
