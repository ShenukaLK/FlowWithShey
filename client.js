import {esc,available,passed,today,shift,money,isEvent} from './view.js'
const dateLabel=(v,opts={weekday:'short',day:'numeric',month:'short'})=>new Date(v).toLocaleDateString('en-GB',{...opts,timeZone:'UTC'})
const when=x=>new Date(x.date+'T'+x.time+':00+05:30').toLocaleTimeString('en-US',{timeZone:'Asia/Colombo',hour:'numeric',minute:'2-digit'})
const empty=text=>`<p class="quiet">${text}</p>`
export function clientView(d,mine,start,selected,filter){
 const tab=location.hash==='#mine'?'mine':location.hash==='#events'&&d.pages.workshops?'events':'browse'
 const bookings=mine.bookings
 const picture=d.photos.client||d.photos.home
 const settings=d.settings
 const events=d.slots.filter(x=>isEvent(x)&&!passed(x)&&x.status!=='No class')
 const upcoming=d.slots.filter(x=>!passed(x)&&x.status!=='No class')
 const slots=upcoming.filter(x=>filter==='All'||(filter==='Private'?x.type==='Private':x.mode==='Both'||x.mode===filter))
 const dates=Array.from({length:7},(_,i)=>shift(start,i))
 const list=slots.filter(x=>selected?x.date===selected:dates.includes(x.date))
 const next=slots.find(x=>x.date>dates[6]&&available(x))
 const card=x=>{
  const saved=bookings.find(o=>o.slot===x.id)
  const left=x.capacity-x.booked
  const mode=x.mode==='Both'?'Online or in person':x.mode
  const picture=isEvent(x)&&x.photo?`<img src="/photo/${esc(x.photo)}" alt="${esc(x.alt)}" loading="lazy">`:''
  return `<article>${picture}<small>${dateLabel(x.date)} · ${when(x)}${x.endDate?' – '+dateLabel(x.endDate):' · '+x.minutes+' min'}</small><h3>${esc(x.title)}</h3><p>${esc([mode,x.place,x.teacher].filter(Boolean).join(' · '))}</p>
   ${x.description||x.includes||x.bring?`<details><summary>Session details</summary><p>${esc([x.description,x.includes,x.bring].filter(Boolean).join('\n'))}</p></details>`:''}
   <div class="between"><div><b>${money(x.price)}</b>${available(x)?`<span>${left} ${left===1?'space':'spaces'} left</span>`:''}</div>
   ${saved?`<a class="btn" href="${saved.ticket}">View booking</a>`:available(x)?`<button data-book="${esc(x.id)}">Book now →</button>`:'<button disabled>Fully booked</button>'}</div></article>`
 }
 const mineView=`<h1>My <i>bookings</i></h1><p>Upcoming sessions saved on this device.</p>${bookings.map(x=>`<article><small>${x.status} · ${esc(x.mode)}</small><h3>${esc(x.title)}</h3><p>${dateLabel(x.date)} · ${when(x)} Sri Lanka time</p><a class="btn" href="${x.ticket}">${x.status==='Confirmed'?'Class & calendar':'Check request'} →</a></article>`).join('')||empty('No saved bookings here yet. Choose “Remember me” when you book on your own phone.')}<a class="under" href="#browse">Find a class →</a>${mine.profile?'<button class="forget" data-forget="1">Forget this device</button>':''}`
 const heading=`<div class="clientCover"><img src="${picture?'/photo/'+esc(picture.id):'/practice.webp'}" alt="${esc(picture?.alt)}"><h1>Find your <i>flow.</i></h1></div>`
 const browse=`${heading}<div class="between weekline"><button aria-label="Previous week" data-move="-7" ${start<=today()?'disabled':''}>‹</button><b>${dateLabel(start,{day:'numeric',month:'short'})} – ${dateLabel(dates[6],{day:'numeric',month:'short'})}</b><button aria-label="Next week" data-move="7">›</button></div>
 <div class="days">${dates.map(date=>`<button data-day="${date}" aria-pressed="${date===selected}">${date===today()?'Today':dateLabel(date,{weekday:'short'})}<strong>${+date.slice(-2)}</strong>${slots.some(x=>x.date===date&&available(x))?'•':'–'}</button>`).join('')}</div>
 <div class="pick">${['All',...(settings.showFormat?['Online','In person']:[]),'Private'].map(f=>`<button data-type="${f}" aria-pressed="${f===filter}">${f}</button>`).join('')}</div>
 <div class="between"><small>${selected?dateLabel(selected):'This week'} · Sri Lanka time</small>${selected?'<button data-day="" class="forget">All days</button>':''}</div>
 ${list.map(card).join('')||empty('No upcoming sessions for this selection.')}${!list.some(available)&&next?`<button data-next="${next.date}">Next available · ${dateLabel(next.date)} →</button>`:''}`
 return `<div class="client"><div class="between clientTop"><a class="brand" href="#browse"><img src="/practice/icon192.png" alt="">Flow <i>with</i> Shey</a><a class="under" href="#install">Install</a></div>
 ${tab==='mine'?mineView:tab==='events'?'<h1>Workshops <i>and retreats</i></h1><p>Sri Lanka time</p>'+(events.map(card).join('')||empty('New dates coming soon.')):browse}
 <div class="clientEnd"><a href="/">Visit website ↗</a>${settings.socialChat?`<a href="${esc(settings.socialChat)}">WhatsApp Shey ↗</a>`:''}</div>
 <div class="clientBar">${[['browse','Classes'],...(d.pages.workshops?[['events','Events']]:[]),['mine','My bookings']].map(([id,label])=>`<a href="#${id}" ${id===tab?'aria-current="page"':''}>${label}</a>`).join('')}</div></div>`
}
