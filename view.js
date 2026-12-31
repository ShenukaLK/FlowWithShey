export const labels={schedule:'Schedule',services:'Services',pricing:'Pricing',instructor:'About Shey',workshops:'Workshops and Retreats',contact:'Contact'}
export const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
export const shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
export const isEvent=x=>['Workshop','Retreat'].includes(x.type)
export const photoFields={home:['','Home · main photo'],schedule:['schedule','Schedule · banner'],client:['practice/','Client app · cover'],studio:['studio/','Shey Studio · login'],admin:['admin','Admin · login'],contact:['contact','Contact · photo'],portrait:['instructor','About Shey · portrait'],gallery1:['instructor','Gallery · first photo'],gallery2:['instructor','Gallery · second photo'],gallery3:['instructor','Gallery · third photo'],events:['workshops','Workshops and Retreats · banner'],pricing:['pricing','Pricing · banner'],services:['services','Services · banner']}
export const visible=(x,p)=>x.status!=='Hidden'&&p[isEvent(x)?'workshops':'schedule']
export const passed=x=>Date.parse(x.date+'T'+x.time+':00+05:30')<=Date.now()
export const available=x=>!passed(x)&&x.status==='Open'&&x.booked<x.capacity
export const money=n=>'LKR '+n.toLocaleString('en-US')
const day=(d,opt)=>new Date(d).toLocaleDateString('en-GB',{timeZone:'UTC',...opt})
const time=x=>((Number(x.time.slice(0,2))+11)%12+1)+x.time.slice(2)+(parseInt(x.time)<12?' am':' pm')
export function bookingText(r,x,{studio=false,zoom='',url=''}={}){
 const confirmed=r.status==='Confirmed',online=r.mode==='Online'
 const greeting=studio?'Hi Shey, '+(confirmed?'I’ve booked my place.':'I’d love to join this class.'):'Hi '+r.name.trim().split(/\s+/)[0]+', '+(confirmed?'your place is confirmed!':'thank you for your request. I’ll confirm availability shortly.')
 const date=day(x.date,{weekday:'short',day:'numeric',month:'long',year:'numeric'})
 const when=x.endDate?'until '+x.endDate+' at '+time({time:x.endTime}):'('+x.minutes+' min)'
 const lines=[greeting,'','*'+x.title+'*',date,time(x)+' '+when+' · Sri Lanka time', [x.mode&&r.mode,!online&&x.place].filter(Boolean).join(' · '),money(x.price)].filter((v,i)=>i===1||v)
 if(studio)lines.push('',r.name,'+'+r.phone,...(r.note?['',r.note]:[]))
 else if(confirmed){
  if(zoom)lines.push('','*Join on Zoom*',zoom)
  if(url)lines.push('','*Save to your calendar*',url)
  lines.push('','See you on the mat!','Shey')
 }
 lines.push('','Booking reference · '+r.id.slice(0,8))
 return lines.join('\n')
}
export const summary=x=>[x.title,x.date,time(x)+' SLST',(x.endDate?'until '+x.endDate+' '+x.endTime:x.minutes+' min'),x.mode,x.place,x.teacher,money(x.price)].filter(Boolean).join(' · ')
const defaultLogo=`<a class="brand" href="/"><svg viewBox="0 0 52 40" width="43" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="26" cy="6" r="4" fill="#be734e" stroke="none"/><path d="M26 35Q11 24 26 13Q41 24 26 35ZM26 35Q6 33 6 12Q21 14 26 35Q31 14 46 12Q46 33 26 35ZM26 35Q11 41 1 25L10 26M26 35Q41 41 51 25L42 26"/></svg>Flow <i>with</i> Shey</a>`
export const monday=()=>shift(today(),-((new Date(today()).getUTCDay()+6)%7))
export const earliest=()=>shift(monday(),-28)
export function render(d,key,start=monday(),selected='',filter='All'){
 const {settings:s,pages:p,slots}=d
 const logo=s.brandImage?`<a href="/" class="brand"><picture><source media="(max-width:760px)" srcset="/logo-compact?v=${s.brandImage}"><img src="/logo-wide?v=${s.brandImage}" alt="Flow with Shey"></picture></a>`:defaultLogo
 const links=Object.keys(labels).filter(k=>p[k]).map(k=>`<a class="${k===key?'active':''}" href="/${k}">${labels[k]}</a>`).join('')
 const book=p.schedule?`<a class="btn" href="${!key||key==='schedule'?'#classes':'/schedule'}">Book a class <span>↗︎</span></a>`:''
 const head=`<header><div class="wrap bar">${logo}<nav>${links}</nav>${book}<button aria-label="Menu" id="menu" aria-expanded="false">☰</button></div></header>`
 const networks=[
  ['Instagram',s.instagram,'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.8" r=".6"/>'],
  ['Facebook',s.facebook,'<circle cx="12" cy="12" r="10"/><path d="M13 22V10Q13 7 16 7H17M9 12H16" stroke-width="2.5"/>'],
  ['WhatsApp',s.socialChat,'<path d="M4 17a9.5 9.5 0 1 1 3 3l-5 2z"/><path d="M8 7q-2 4 3 8t6 0l-3-2-1 1q-3-1-3-4l1-1-1-2z" fill="currentColor" stroke-width=".8"/>']
 ].filter(([,url])=>url)
 const social=networks.length?`<div class="socials">${networks.map(([name,url,icon])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none">${icon}</svg>${name}</a>`).join('')}</div>`:''
 const install=`<div class="invite wrap"><img width="58" height="58" src="/practice/icon192.png" alt=""><div><small>Flow with Shey app</small><h3>Book your next session with Shey</h3><p>Add the app to your home screen for quick access to classes and bookings.</p></div><div><a class="btn" href="/practice/#install">Install app</a> <a class="under" href="/practice/">Open app ↗</a></div></div>`
 const foot=install+`<footer><div class="wrap bar">${logo}${social}${p.contact?'<a href="/contact">Get in touch →</a>':''}</div><div class="wrap credit">© ${today().slice(0,4)} Flow with Shey</div></footer>`
 const hero=`<div class="hero"><div><small>Yoga in Colombo &nbsp; / &nbsp; Online</small><h1>${esc(s.headline)}</h1><p>${esc(s.intro)}</p><div class="actions">${book}${p.instructor?'<a class="under" href="/instructor">About Shey</a>':''}</div></div><img src="${d.photos?.home?'/photo/'+esc(d.photos?.home.id):'/balance.webp'}" width="828" height="871" alt="${esc(d.photos?.home?.alt??'Shey practising an arm balance on the verandah')}"></div>`
 const dates=Array.from({length:7},(_,i)=>shift(start,i))
 const options=['Class','Private',...(p.workshops?['Workshop','Retreat']:[])]
 const week=slots.filter(x=>dates.includes(x.date)&&(filter==='All'||filter===x.type))
 const list=week.filter(x=>!selected||selected===x.date)
 const period=x=>parseInt(x.time)<10?0:parseInt(x.time)<17?1:2
 const names=['Morning','Daytime','Evening']
 const motifs=[
  '<path d="M2 24h32M6 28h24M12 32h12M9 24a9 9 0 1 1 18 0M18 11V4M8 14l-4-4M28 14l4-4"/>',
  '<circle cx="18" cy="18" r="8"/><path d="M18 2v5m0 22v5M2 18h5m22 0h5M6 6l4 4m16 16 4 4M6 30l4-4m16-16 4-4"/>',
  '<path d="M17 4A14 14 0 1 0 32 21 12 12 0 0 1 17 4ZM26 3q0 6-5 6 5 0 5 6 0-6 5-6-5 0-5-6Z"/>'
 ]
 function card(x){
  const left=x.capacity-x.booked,open=available(x),part=period(x)
  const status=x.status==='No class'?'No class':passed(x)?'Closed':!open?'Fully booked':left+' '+(left===1?'space':'spaces')+' left'
  const info=[x.teacher,x.mode==='Both'?'Online or in person':x.mode,x.place].filter(Boolean).join(' · ')
  const end=(parseInt(x.time)*60+Number(x.time.slice(3))+x.minutes)%1440
  const finish=time({time:String(Math.floor(end/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0')})
  return `<div class="practice tone${part}">
   <div class="when"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${motifs[part]}</svg><div><b>${time(x)} – ${finish}</b><span>${names[part]} · ${x.endDate?'ends '+esc(x.endDate):x.minutes+' min'}</span></div></div>
   <h3>${esc(x.title)}</h3><div class="venue">${esc(info)}</div>
   ${x.description?`<details><summary>Class details</summary><p>${esc(x.description)}</p></details>`:''}
   <div class="reserve"><div><b>${money(x.price)}</b>${open?`<span>${status}</span>`:''}</div><button data-book="${esc(x.id)}" ${open?'':status==='Closed'?'class="cutoff" aria-label="Booking closed · contact Shey"':'disabled'}>${open?'Tap to book →':status}</button></div>
  </div>`
 }
 const groups=xs=>[...new Set(xs.map(x=>x.date))].map(date=>`<div class="practiceDay"><h3>${day(date,{weekday:'long'})}<i>${day(date,{day:'numeric',month:'long'})}</i>${date===today()?'<small>Today</small>':''}</h3><div class="practices">${xs.filter(x=>x.date===date).map(card).join('')}</div></div>`).join('')
 const strip=dates.map(date=>{
  const entries=week.filter(x=>x.date===date)
  return `<button data-day="${date}" aria-label="${day(date,{weekday:'long',day:'numeric',month:'long'})}, ${entries.length} sessions" aria-pressed="${selected===date}" ${date===today()?'aria-current="date"':''}>${date===today()?'Today':day(date,{weekday:'short'})}<strong>${Number(date.slice(-2))}</strong><span>${names.map((n,i)=>entries.some(x=>period(x)===i)?`<i class="tone${i}"></i>`:'').join('')}</span></button>`
 }).join('')
 const tag=key?'h1':'h2'
 const timetable=`<section class="wrap schedule" id="classes"><div class="between"><div><small>Practise with Shey</small><${tag}>Class <i>schedule</i></${tag}></div>
 <div class="controls"><button aria-label="Previous week" data-move="-7" ${start<=earliest()?'disabled':''}>‹</button>${day(start,{day:'numeric',month:'short'})} – ${day(dates[6],{day:'numeric',month:'short',year:'numeric'})}<button aria-label="Next week" data-move="7">›</button></div></div>
 <p>${esc(s.schedule)}</p><div class="ribbon">${strip}</div>
 <div class="filters"><button data-day="" aria-pressed="${!selected&&filter==='All'}">Full week</button><button data-today="1" aria-pressed="${selected===today()}">Today</button>${options.map(k=>`<button data-type="${k}" aria-pressed="${filter===k}">${k==='Class'?'Group':k}</button>`).join('')}</div>
 ${groups(list)||'<p>No classes scheduled for this selection.</p>'}</section>`
 const image=(id,fallback,alt,cls='')=>`<img class="${cls}" src="${id?'/photo/'+esc(id):fallback}" alt="${esc(alt)}" loading="lazy">`
 const photo=(k,fallback='',alt='')=>image(d.photos?.[k]?.id,fallback,d.photos?.[k]?.alt||alt)
 const link=(page,text)=>p[page]?`<a class="btn" href="/${page}">${text} →</a>`:''
 const enquire=link('contact','Get in touch')||(s.socialChat?`<a class="btn" href="${esc(s.socialChat)}">WhatsApp Shey →</a>`:'')
 const schedule=link('schedule','Find a class')||enquire
 const regular=slots.filter(x=>!isEvent(x)&&!passed(x)&&x.status!=='No class')
 const catalogue=[...new Map(regular.map(x=>[x.title+x.price,x])).values()]
 const eventList=slots.filter(x=>isEvent(x)&&!passed(x)&&x.status!=='No class')
 function eventStory(x){
  const full=!available(x)
  const dateLabel=day(x.date,{day:'numeric',month:'long',year:'numeric'})
  const when=x.endDate?dateLabel+' – '+day(x.endDate,{day:'numeric',month:'long',year:'numeric'}):dateLabel
  return `<article class="story" id="event-${esc(x.id)}">
  ${image(x.photo,x.type==='Retreat'?'/retreat.webp':'/practice.webp',x.alt||'')}
  <div><small>${x.type} &nbsp; / &nbsp; ${esc(x.teacher)}</small><h2>${esc(x.title)}</h2>
  <b>${when}</b><p>${time(x)}${x.endDate?' to '+esc(x.endTime):' · '+x.minutes+' min'} · Sri Lanka time<br>${esc([x.mode,x.place].filter(Boolean).join(' · '))}</p>
  <p>${esc(x.description)}</p>
  ${x.includes?`<details><summary>What’s included</summary><p>${esc(x.includes)}</p></details>`:''}
  ${x.bring?`<details><summary>Before you come</summary><p>${esc(x.bring)}</p></details>`:''}
  <div class="storyBuy"><div><b>${x.price?money(x.price):'Free'}</b><sub>${full?'Fully booked':(x.capacity-x.booked)+' available'}</sub></div>
  ${full?enquire:`<button data-book="${esc(x.id)}">Reserve a place →</button>`}</div></div></article>`
 }
 function events(){
  return `<div class="journal"><div class="escape">${photo('events','/retreat.webp','Sunrise over the hills from a yoga pavilion')}
  <div><small>Flow with Shey &nbsp; / &nbsp; Sri Lanka</small><h1>Workshops<br><i>and Retreats</i></h1><p>${esc(s.workshops)}</p>
  ${eventList.length?'<a class="btn" href="#upcoming">Explore dates ↓</a>':''}</div></div>
  <section class="wrap collection" id="upcoming">${eventList.length?`<small>Upcoming dates &nbsp; / &nbsp; ${eventList.length}</small>${eventList.map(eventStory).join('')}`:`<div class="quiet"><small>Upcoming dates</small><h2>Be the first to know.</h2><p>There are no upcoming dates just yet. Get in touch to hear about the next workshop or retreat.</p>${enquire||schedule}</div>`}</section></div>`
 }
 function pricing(){
  const lines=s.pricing.split(/\n/).map(v=>v.trim()).filter(Boolean)
  const rates=[],notes=[]
  for(const line of lines){
   const match=line.match(/^(.+?)\s*(?:·|–|:|\||-)?\s*((?:LKR|Rs\.?)\s*[\d,.]+)(.*)$/i)
   if(match)rates.push(match.slice(1))
   else notes.push(line)
  }
  return `<section class="wrap journal fees"><div class="mast"><div><small>Flow with Shey &nbsp; / &nbsp; Colombo</small><h1>Class <i>pricing</i></h1><p>${esc(notes.join('\n'))}</p></div>${photo('pricing','/practice.webp','Yoga props in morning light')}</div>
  <div class="offers">${rates.map(([name,price,note],i)=>`<div><small>${String(i+1).padStart(2,'0')} &nbsp; / &nbsp; ${esc(name.trim())}</small><h2>${esc(price)}</h2>${note?`<p>${esc(note)}</p>`:''}${/pack|four|pass/i.test(name)?enquire||schedule:schedule}</div>`).join('')}</div>
  ${catalogue.length?`<div class="menuRates"><small>Scheduled classes</small><h2>By the <i>session</i></h2>${catalogue.map(x=>`<div><span>${esc(x.title)}</span><b>${money(x.price)}</b></div>`).join('')}${schedule}</div>`:''}</section>`
 }
 function services(){
  const entries=s.services.trim().split(/\n\s*\n/).filter(Boolean)
  return `<section class="wrap journal"><div class="mast"><div><small>Services &nbsp; / &nbsp; in studio and online</small><h1>Practise <i>with me</i></h1>${schedule}</div>${photo('services','/balance.webp','Shey practising an arm balance')}</div>
  <div class="paths">${entries.map((entry,i)=>{
    const [name,...body]=entry.trim().split('\n')
    return `<div><small>${String(i+1).padStart(2,'0')}</small><h2>${esc(name)}</h2><p>${esc(body.join('\n'))}</p>${/private|corporate/i.test(name)?enquire||schedule:schedule}</div>`
  }).join('')}</div>
  ${catalogue.length?`<div class="menuRates"><small>Class guide</small><h2>Find your <i>practice</i></h2>${catalogue.map(x=>`<details><summary>${esc(x.title)}</summary><p>${esc(x.description)}</p><p>${x.minutes} minutes · ${money(x.price)}</p>${schedule}</details>`).join('')}</div>`:''}</section>`
 }
 function about(){
  const [lead,...more]=s.instructor.split(/\n\s*\n/)
  const gallery=['gallery1','gallery2','gallery3'].filter(k=>d.photos?.[k])
  return `<section class="wrap journal about"><div class="portrait">${photo('portrait','/wheel.webp','Shey practising one-legged wheel pose')}<div><small>Yoga teacher &nbsp; / &nbsp; Colombo, Sri Lanka</small><h1>About <i>Shey</i></h1><p>${esc(lead)}</p>${more.map(t=>`<p>${esc(t)}</p>`).join('')}<div class="actions">${schedule}${link('services','Explore services')}</div></div></div>
  ${gallery.length?`<div class="gallery">${gallery.map(k=>photo(k)).join('')}</div>`:''}</section>`
 }

 let body=''
 if(!key)body=hero+(p.schedule?timetable:'')
 else if(key==='schedule')body=(d.photos?.schedule?`<div class="wrap scheduleCover">${photo('schedule')}</div>`:'')+timetable
 else if(key==='workshops')body=events()
 else if(key==='pricing')body=pricing()
 else if(key==='services')body=services()
 else if(key==='instructor')body=about()
 else if(key==='contact'){
  const row=(href,label,value)=>href?`<a class="reach" href="${esc(href)}"><span><small>${label}</small>${esc(value)}</span><b>↗</b></a>`:''
  body=`<section class="wrap journal hello"><div><small>Contact &nbsp; / &nbsp; Flow with Shey</small><h1>Get in <i>touch</i></h1>
  <p>${esc(s.contact)}</p>
  ${row(s.socialChat,'WhatsApp','Message Shey')}
  ${row(s.email&&'mailto:'+s.email,'Email',s.email)}
  ${row(s.whatsapp&&'tel:+'+s.whatsapp,'Call','+'+s.whatsapp)}
  ${s.location?`<p class="address">${esc(s.location)}</p>`:''}
  <div class="actions">${p.schedule?schedule:''}${networks.filter(([n])=>n!=='WhatsApp').map(([n,u])=>`<a class="under" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${n} ↗</a>`).join('')}</div></div>
  ${photo('contact','/headstand.webp','Shey practising a supported headstand in the courtyard')}</section>`
 }
 return head+body+foot
}
