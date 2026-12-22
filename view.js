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
 const networks=[
  ['Instagram',s.instagram,'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.8" r=".6"/>'],
  ['Facebook',s.facebook,'<circle cx="12" cy="12" r="10"/><path d="M13 22V10Q13 7 16 7H17M9 12H16" stroke-width="2.5"/>'],
  ['WhatsApp',s.socialChat,'<path d="M4 17a9.5 9.5 0 1 1 3 3l-5 2z"/><path d="M8 7q-2 4 3 8t6 0l-3-2-1 1q-3-1-3-4l1-1-1-2z" fill="currentColor" stroke-width=".8"/>']
 ].filter(([,url])=>url)
 const social=networks.length?`<div class="socials">${networks.map(([name,url,icon])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" fill="none">${icon}</svg>${name}</a>`).join('')}</div>`:''
 const foot=`<footer><div class="wrap bar">${logo}${social}${p.contact?'<a href="/contact">Get in touch →</a>':''}</div><div class="wrap credit">© ${today().slice(0,4)} Flow with Shey</div></footer>`
 const hero=`<div class="hero"><div><small>Yoga in Colombo &nbsp; / &nbsp; Online</small><h1>${esc(s.headline)}</h1><p>${esc(s.intro)}</p><div class="actions">${book}${p.instructor?'<a class="under" href="/instructor">Meet Shey</a>':''}</div></div><img src="/hero.webp" width="1536" height="1024" alt="A seated yoga stretch on a sunlit verandah in Colombo"></div>`
 const dates=Array.from({length:7},(_,i)=>shift(start,i))
 const options=['Class','Private',...(p.workshops?['Workshop']:[])]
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
   <div class="when"><svg aria-hidden="true" width="32" height="32" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${motifs[part]}</svg><div><b>${time(x)} – ${finish}</b><span>${names[part]} · ${x.minutes} min</span></div></div>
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
 let body=''
 if(!key)body=hero+(p.schedule?timetable:'')
 else if(key==='schedule')body=timetable
 else{
 let extra=book
 if(key==='workshops')extra=groups(slots.filter(x=>x.type==='Workshop'&&x.date>=today()))||'<p>New workshop dates coming soon.</p>'
 if(key==='contact')extra=`<p>${esc(s.location)}</p>${s.email?`<a class="under" href="mailto:${esc(s.email)}">${esc(s.email)}</a>`:''}${social||(!s.email?'Contact details coming soon.':'')}`
 if(key==='pricing'||key==='services')extra=[...new Map(slots.filter(x=>x.date>=today()&&x.status!=='No class').map(x=>[x.title+x.price,x])).values()].map(x=>`<div class="price"><h3>${esc(x.title)}</h3>${key==='pricing'?money(x.price):'<p>'+esc(x.description)+'</p>'}</div>`).join('')+book
 body=`<section class="wrap inner"><small>Flow with Shey</small><h1>${labels[key]}</h1><p class="copy">${esc(s[key])}</p>${extra}</section>`
 }
 return head+body+foot
}
