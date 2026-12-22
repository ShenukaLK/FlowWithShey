export const labels={schedule:'Schedule',services:'Services',pricing:'Pricing',instructor:'Meet Shey',workshops:'Workshops',contact:'Contact'}
export const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
export const shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10)
export const visible=(x,p)=>x.status!=='Hidden'&&p[x.type==='Workshop'?'workshops':'schedule']
export const passed=x=>Date.parse(x.date+'T'+x.time+':00+05:30')<=Date.now()
export const available=x=>!passed(x)&&x.status==='Open'&&x.booked<x.capacity
export const money=n=>'LKR '+n.toLocaleString('en-US')
const day=(d,opt)=>new Date(d).toLocaleDateString('en-GB',{timeZone:'UTC',...opt})
const time=x=>((Number(x.time.slice(0,2))+11)%12+1)+x.time.slice(2)+(parseInt(x.time)<12?' am':' pm')
export const summary=x=>[x.title,x.date,time(x)+' SLST',x.minutes+' min',x.mode,x.place,x.teacher,money(x.price)].filter(Boolean).join(' · ')
const defaultLogo=`<a class="brand" href="/"><svg viewBox="0 0 52 40" width="43" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="26" cy="6" r="4" fill="#be734e" stroke="none"/><path d="M26 35Q11 24 26 13Q41 24 26 35ZM26 35Q6 33 6 12Q21 14 26 35Q31 14 46 12Q46 33 26 35ZM26 35Q11 41 1 25L10 26M26 35Q41 41 51 25L42 26"/></svg>Flow <i>with</i> Shey</a>`
export const monday=()=>shift(today(),-((new Date(today()).getUTCDay()+6)%7))
export const earliest=()=>shift(monday(),-28)
export function render(d,key,start=monday(),selected='',filter='All'){
 const {settings:s,pages:p,slots}=d
 const logo=s.brandImage?`<a href="/" class="brand"><picture><source media="(max-width:760px)" srcset="/logo-compact?v=${s.brandImage}"><img src="/logo-wide?v=${s.brandImage}" alt="Flow with Shey"></picture></a>`:defaultLogo
 const links=Object.keys(labels).filter(k=>p[k]).map(k=>`<a class="${k===key?'active':''}" href="/${k}">${labels[k]}</a>`).join('')
 const book=p.schedule?`<a class="btn" href="${!key||key==='schedule'?'#classes':'/schedule'}">Book a class <span>↗︎</span></a>`:''
 const head=`<header><div class="wrap bar">${logo}<nav>${links}</nav>${book}<button aria-label="Menu" id="menu" aria-expanded="false">☰</button></div></header>`
 const foot=`<footer><div class="wrap bar">${logo}<small>© ${today().slice(0,4)} Flow with Shey</small>${p.contact?'<a href="/contact">Get in touch ↗︎</a>':''}</div></footer>`
 const hero=`<div class="hero"><div><small>Yoga in Colombo &nbsp; / &nbsp; Online</small><h1>${esc(s.headline)}</h1><p>${esc(s.intro)}</p><div class="actions">${book}${p.instructor?'<a class="under" href="/instructor">Meet Shey</a>':''}</div></div><img src="/hero.webp" width="1536" height="1024" alt="A seated yoga stretch on a sunlit verandah in Colombo"></div>`
 function row(x){
 const left=x.capacity-x.booked,open=available(x)
 const status=x.status==='No class'?'No class':passed(x)?'Closed':!open?'Fully booked':left+' '+(left===1?'space':'spaces')+' left'
 return `<article><div class="clock">${time(x)}<sub>${x.minutes} min</sub></div><div><h3>${esc(x.title)}</h3><sub>${esc([x.teacher,x.mode,x.place].filter(Boolean).join(' · '))}</sub><details><summary>Class details</summary><p>${esc(x.description)}</p></details></div><div><b>${money(x.price)}</b><sub class="${left<4||!open?'warm':''}">${status}</sub></div><button data-book="${esc(x.id)}" ${open?'':status==='Closed'?'class="cutoff" aria-label="Booking closed · contact Shey"':'disabled'}>${open?'Tap to book ↗︎':status}</button></article>`
 }
 const dates=Array.from({length:7},(_,i)=>shift(start,i))
 const options=['All','Class','Private',...(p.workshops?['Workshop']:[])]
 const list=slots.filter(x=>(filter==='All'||filter===x.type)&&(selected?selected===x.date:dates.includes(x.date)))
 const groups=xs=>[...new Set(xs.map(x=>x.date))].map(date=>`<h4>${day(date,{weekday:'long',day:'numeric',month:'long'})}</h4>`+xs.filter(x=>x.date===date).map(row).join('')).join('')
 const bands=['Morning','Daytime','Evening']
 const band=x=>parseInt(x.time)<10?0:parseInt(x.time)<17?1:2
 function tile(x){
  const open=available(x),left=x.capacity-x.booked
  const ends=(Number(x.time.slice(0,2))*60+Number(x.time.slice(3))+x.minutes)%1440
  const end=time({time:String(Math.floor(ends/60)).padStart(2,'0')+':'+String(ends%60).padStart(2,'0')})
  const info=[x.mode==='Both'?'Online or in person':x.mode,x.place].filter(Boolean).join(' · ')
  const status=x.status==='No class'?'No class':passed(x)?'Closed':'Fully booked'
  return `<div class="tile"><b>${esc(x.title)}</b>${info?'<em>'+esc(info)+'</em>':''}<div>${time(x)} – ${end}</div><span>${esc(x.teacher)}</span>${open&&left<=2?'<div class="warm">'+left+' left</div>':''}<button data-book="${esc(x.id)}" ${open?'':status==='Closed'?'class="cutoff" aria-label="Booking closed · contact Shey"':'disabled'}>${open?'Tap to book →':status}</button></div>`
 }
 const subset=selected?[selected]:dates
 const grid=`<div class="calendar ${selected?'single':''}"><table aria-label="Weekly yoga timetable"><thead><tr><td></td>${subset.map(date=>`<th scope="col" class="${date===today()?'now':''}"><button data-day="${date}">${day(date,{weekday:'short'})}<span>${day(date,{day:'numeric',month:'short'})}</span></button></th>`).join('')}</tr></thead><tbody>${bands.map((name,i)=>`<tr><th scope="row">${name}</th>${subset.map(date=>`<td>${list.filter(x=>x.date===date&&band(x)===i).map(tile).join('')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
 const timetable=`<section class="wrap schedule" id="classes"><div class="between"><div><small>Practise with Shey</small><${key?'h1':'h2'}>Class schedule</${key?'h1':'h2'}></div><div class="controls"><button aria-label="Previous week" data-move="-7" ${start<=earliest()?'disabled':''}>‹</button>${day(start,{day:'numeric',month:'short'})} – ${day(dates[6],{day:'numeric',month:'short',year:'numeric'})}<button aria-label="Next week" data-move="7">›</button></div></div><p>${esc(s.schedule)}</p><div class="days">${dates.map(date=>`<button data-day="${date}" aria-pressed="${date===selected}">${date===today()?'Today':day(date,{weekday:'short'})}<strong>${Number(date.slice(-2))}</strong></button>`).join('')}</div><div class="filters"><button data-day="" aria-pressed="${!selected}">Full week</button><button data-today="1">Today</button>${options.slice(1).map(k=>`<button data-type="${k}" aria-pressed="${filter===k}">${k==='Class'?'Group':k}</button>`).join('')}</div>${grid}<div class="mobileList">${groups(list)}</div>${list.length?'':'<p>No classes scheduled for this selection.</p>'}</section>`
 let body=''
 if(!key)body=hero+(p.schedule?timetable:'')
 else if(key==='schedule')body=timetable
 else{
 let extra=book
 if(key==='workshops')extra=groups(slots.filter(x=>x.type==='Workshop'&&x.date>=today()))||'<p>New workshop dates coming soon.</p>'
 if(key==='contact')extra=`<p>${esc(s.location)}</p><div class="actions">${s.whatsapp?`<a class="btn" href="https://wa.me/${esc(s.whatsapp)}">WhatsApp ↗︎</a>`:''}${s.email?`<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`:''}${s.instagram?`<a href="${esc(s.instagram)}">Instagram ↗︎</a>`:''}${!s.whatsapp&&!s.email&&!s.instagram?'Contact details coming soon.':''}</div>`
 if(key==='pricing'||key==='services')extra=[...new Map(slots.filter(x=>x.date>=today()&&x.status!=='No class').map(x=>[x.title+x.price,x])).values()].map(x=>`<div class="price"><h3>${esc(x.title)}</h3>${key==='pricing'?money(x.price):'<p>'+esc(x.description)+'</p>'}</div>`).join('')+book
 body=`<section class="wrap inner"><small>Flow with Shey</small><h1>${labels[key]}</h1><p class="copy">${esc(s[key])}</p>${extra}</section>`
 }
 return head+body+foot
}
