import {bookingText,photoFields,isEvent,passed,money,labels,esc,today,shift,summary} from './view.js'
const m=document.querySelector('main'),dlg=document.querySelector('dialog')
m.className='wrap admin'
let data=await (await fetch('/manage')).json(),tab='Overview',date='',past=false
const tabs=['Overview','Schedule','Requests','Booking emails','Services','Pricing','About Shey','Workshops and Retreats','Zoom & calendar','Page photos','Website settings','Logos','Tutorial']
async function post(path,body){
 const res=await fetch('/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Flow':'1'},body:JSON.stringify({...body,version:data?.version})})
 const r=await res.json()
 if(!res.ok)throw Error(r.error)
 return r
}
async function save(body){
 try{data=await post('save',body);dlg.close();draw();document.querySelector('output').textContent='Saved · Changes are live'}
 catch(e){alert(e.message)}
}
function field(k,v,label,type='text'){
 return '<label>'+label+(type==='area'?'<textarea rows="5" name="'+k+'">'+esc(v)+'</textarea>':Array.isArray(type)?'<select name="'+k+'">'+type.map(o=>'<option '+(v===o?'selected':'')+'>'+o+'</option>').join('')+'</select>':`<input type="${type}" name="${k}" value="${esc(v)}" ${['number','date','time','password'].includes(type)?'required':''}>`)+'</label>'
}
const switches={showFormat:'Online / in-person format and choice',showLocation:'Location on calendar and form',showEmail:'Student email address',showNote:'Optional message'}
function emailPanel(){
 const {settings:s,channels,emailSetup}=data
 const row=(ready,title,help)=>`<div class="item"><small>${ready?'✓ Set':'Action needed'}</small><h3>${title}</h3><p>${help}</p></div>`
 return `<p>Clients receive a request acknowledgement or an instant confirmation. Confirmed bookings include a calendar invitation. Online confirmations also include the Zoom link when set.</p>
 <div class="pageHead"><h3>Test your studio inbox</h3><p>${esc(s.email)||'Add your studio email in Website settings.'}</p>
 <button data-a="emailTest" ${channels.email&&s.email?'':'disabled'}>Send test email</button>
 <p id="testResult" role="status">This sends one email to the studio only. Check your inbox and spam folder.</p></div>
 <h3>Resend setup</h3>
 <p>1. <a class="under" href="https://resend.com/domains" target="_blank" rel="noopener">Verify flowwithshey.com in Resend ↗</a>. Add the exact sending records to Spaceship Advanced DNS. Leave the Railway records in place.</p>
 <p>2. Create a sending-only <a class="under" href="https://resend.com/api-keys" target="_blank" rel="noopener">API key ↗</a>. Save it in Railway → FlowWithShey → Variables. Deploy after adding both variables below.</p>
 ${row(emailSetup.key,'RESEND_API_KEY','Use the private sending key from Resend.')}
 ${row(emailSetup.sender,'EMAIL_FROM',esc(emailSetup.sender)||'Flow with Shey &lt;bookings@flowwithshey.com&gt;')}
 ${row(s.email,'Studio inbox',esc(s.email)||'Set a working email address for replies and test messages.')}
 ${row(s.showEmail,'Client email field','Enable Email in the booking form to collect client addresses.')}
 <button data-a="Website settings" class="light">Website settings →</button>
 <p>“Set” means a value is present. Send a test to verify delivery. In Requests, “Accepted” means the provider accepted the email. Check <a class="under" href="https://resend.com/emails" target="_blank" rel="noopener">Resend ↗</a> for delivery results.</p>`
}
function settings(){
 const s=data.settings
 const names={whatsapp:'Studio WhatsApp · country code and digits only',email:'Studio email',instagram:'Instagram link',facebook:'Facebook link',whatsappUrl:'WhatsApp link (optional)',location:'Contact page location',headline:'Home heading',intro:'Home introduction',...labels}
 const fields=keys=>keys.map(k=>field(k,s[k],names[k],k in labels||k==='intro'?'area':k==='email'?'email':['instagram','facebook','whatsappUrl'].includes(k)?'url':'text')).join('')
 const ticks=(opts,vals,prefix='')=>Object.keys(opts).map(k=>`<label><input type="checkbox" name="${prefix+k}" ${vals[k]?'checked':''}> ${opts[k]}</label>`).join('')
 return `<form id="settings"><h3>Contact & notifications</h3><p>Automatic email · ${data.channels.email?'Configured':'Setup needed'} &nbsp; / &nbsp; WhatsApp · ${data.channels.whatsapp?'Configured':'Manual link only'}</p><p>Use Tutorial for setup. Clear both studio contacts to pause booking.</p>${fields(['whatsapp','email','location'])}
 <h3>Social links</h3><p>Paste full https:// links for your footer and Contact page. WhatsApp uses the studio number unless you add a custom link here. Booking messages always use the studio number.</p>${fields(['instagram','facebook','whatsappUrl'])}
 <h3>Booking form</h3>${ticks(switches,s)}<p>With format hidden, mixed classes default to in person. Hiding email stops student emails. Location visibility affects the site and form only.</p>
 <h3>Visible pages</h3><div class="actions">${ticks(labels,data.pages,'show-')}</div>
 <h3>Home</h3>${fields(['headline','intro'])}
 <p>Open Services, Pricing, About Shey or Schedule in the dashboard to manage each page.</p>
 ${fields(['workshops','contact'])}
 <div class="savebar"><button>Save website</button></div></form>`
}
function branding(){
 return `<form id="logos"><p>Upload a transparent PNG, JPEG or WebP. A single file works across all screens. Add a compact version for smaller screens.</p>${['wide','compact'].map((k,i)=>`<div class="item"><h3>${i?'Phone':'Desktop & tablet'}</h3><p>${i?'A compact mark or short wordmark':'A landscape logo with minimal margins'}</p>${data.images?.[k]?'<img class="preview" alt="Current logo" src="/logo-'+k+'?v='+data.brandImage+'">':''}<input aria-label="${k} logo" type="file" accept="image/png,image/jpeg,image/webp" name="${k}"><label><input type="checkbox" name="remove${k}"> Remove this version</label></div>`).join('')}<button>Save logos</button></form>`
}
async function imageFile(file,limit){
 if(file.size>10000000)throw Error('Please choose an image under 10 MB.')
 const bitmap=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const ratio=Math.min(1,limit/bitmap.width,(limit===1800?1800:360)/bitmap.height)
 canvas.width=Math.max(1,Math.round(bitmap.width*ratio))
 canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
 bitmap.close()
 return canvas.toDataURL('image/webp',limit===1800?.83:.94)
}
function uploadField(id,alt=''){
 return `<div class="upload"><img class="preview" alt="Selected photo" ${id?'src="/photo/'+esc(id)+'"':'hidden'}><label>Choose photo<input type="file" name="picture" accept="image/png,image/jpeg,image/webp"></label>
 <label>Photo description<input name="alt" maxlength="250" value="${esc(alt)}"></label>
 ${id?'<label><input type="checkbox" name="remove"> Remove photo</label>':''}</div>`
}
function photoPanel(){
 return `<p>Choose a photo and save it before moving to the next one. Use a portrait for About Shey and landscape photos for banners. Files are resized before upload.</p>${Object.entries(photoFields).map(([key,[page,label]])=>{
 const item=data.photos[key]
 return `<form class="photoForm" data-key="${key}"><h3>${label}</h3>${uploadField(item?.id,item?.alt)}<button>Save photo</button> ${(!page||!(page in labels)||data.pages[page])?`<a href="/${page}" target="_blank">View page ↗</a>`:''}</form>`
 }).join('')}`
}
async function photoInput(form){
 const file=form.elements.picture.files[0]
 const remove=!!form.elements.remove?.checked
 return {remove,src:file&&!remove?await imageFile(file,1800):''}
}
document.addEventListener('change',async e=>{
 if(e.target.name!=='picture')return
 const form=e.target.form
 try{
  const file=e.target.files[0]
  if(!file)return
  const preview=form.querySelector('.preview')
  preview.src=await imageFile(file,500)
  preview.hidden=false
  if(form.elements.remove)form.elements.remove.checked=false
 }catch{alert('Please select a PNG, JPEG or WebP photo under 10 MB.');e.target.value=''}
})
function eventPanel(){
 const events=data.slots.filter(isEvent).sort((a,b)=>a.date.localeCompare(b.date))
 return `<p>${data.pages.workshops?'Published events appear on the website and in the weekly calendar.':'This page is switched off. Enable it under Website settings.'} Choose Hidden to keep a draft. Choose Open to publish.</p><div class="actions"><button data-a="workshop">+ Workshop</button><button data-a="retreat">+ Retreat</button>${data.pages.workshops?'<a href="/workshops" target="_blank">View page ↗</a>':''}</div>
 ${events.map(x=>`<div class="item">${x.photo?`<img class="preview" src="/photo/${x.photo}" alt="">`:''}<small>${x.type} · ${x.status==='Hidden'?'Draft':passed(x)?'Past':x.status}</small><h3>${esc(x.title)}</h3><p>${x.date} ${x.time} ${x.endDate?' – '+esc(x.endDate):''} · ${money(x.price)} · ${x.booked}/${x.capacity} booked</p><button data-a="edit" data-id="${x.id}">Edit</button> <button class="light" data-a="copy" data-id="${x.id}">Duplicate</button> <button class="light" data-a="guests" data-id="${x.id}">Roster</button> <button class="light" data-a="delSession" data-id="${x.id}">Delete</button></div>`).join('')||'<p>No events yet. Choose Workshop or Retreat to start a draft.</p>'}`
}

function tutorial(){
 const help=[
 ['Using your dashboard','Switch between Today, Next 7 days and All upcoming. Select a date or session type to narrow the cards. View roster opens named requests and the count of manually booked places. Tap All pending to review outstanding requests across every date. The booking value is an estimate at listed rates.'],
 ['Closed bookings','At the Colombo start time the booking button changes to Closed. Students can tap it to call or WhatsApp the number saved in Website settings, even when the Contact page is hidden. The calendar includes the last four weeks of saved sessions.'],
 ['Your first visit','Open Website settings. Add the WhatsApp number with country code, and an email for the studio. Save, then open View site to check your changes. Keep your Railway password private. Sign out after using a shared device.'],
 ['Publish a workshop or retreat','Choose Workshops and Retreats. Pick an event type. Add the cover, title, date, price, teacher, venue, capacity and description. Include what is provided and what to bring. For a multi-day event add the final date and time. Keep status Hidden while drafting. Select Open and save to publish. Existing bookings are shared with Schedule.'],
 ['Manage pages','Choose Services, Pricing, About Shey or Schedule. Edit page changes the heading, introduction, search description and visibility. Open Page photos to replace or remove images. Add an entry, edit its text, button or photo, then save. Duplicate makes a hidden draft. Use Up and Down to reorder. Hide keeps a draft. Delete permanently removes the entry.'],
 ['Pricing and services','Edit the price displayed for a package in Pricing. Edit the amount charged for a specific class under Schedule. The automatic lists on Pricing and Services follow upcoming classes. Switch them off with Edit page.'],
 ['Update photos and page text','Page photos includes every website page, both apps and the admin login. Set individual event covers in Workshops and Retreats. Add a short description and save each photo separately. Use the individual page tabs to edit text. For pricing put one offer on each line, for example Private session · LKR 5,000. For services start each section with the name, write its description on the next line and leave a blank line between sections.'],
 ['Schedule a class or workshop','Choose Schedule → Add session. Select Class, Private or Workshop. Enter the title, instructor, date, start time in Colombo, duration in minutes, LKR price and a short description. A private appointment normally has capacity 1. Save session to publish.'],
 ['Social links','Open Website settings → Social links. Paste your Instagram and Facebook profile links. For WhatsApp, leave the link empty to use your studio number or paste a link such as https://wa.me/ followed by the country code and number. Save website. The footer still shows these links if you hide the Contact page.'],
 ['Read the calendar','The week starts on Monday. Classes before 10 am appear under Morning, from 10 am under Daytime and from 5 pm under Evening. Tap a day to isolate it. Full week clears the filters. The dots below each date show which parts of the day have classes. Scroll through the cards for prices, availability and booking.'],
 ['Zoom & calendar','Paste your meeting URL once in Zoom & calendar. Select instant confirmation for automatic access to online classes. Previously pending bookings still need approval. Clients can save the event from their private page or open the email attachment. After a change, ask them to download the updated event.'],
 ['Online, in person or both','Select a format in the session editor. Add the studio address for physical attendance and paste the full HTTPS Zoom meeting URL for online students. Both lets students choose. Hidden format defaults mixed sessions to in person. Zoom links are private and sent with confirmed online bookings only.'],
 ['Capacity and cancellations','Total booked includes confirmed website places and manual reservations. Set capacity to the maximum. Open automatically closes when full. Fully booked closes manually. No class leaves a notice. Hidden removes the session. Cancel active requests before deleting a session.'],
 ['Repeat or edit a session','Filter by date. Edit changes that one date. Duplicate suggests the following week with zero bookings. Check its date and Zoom link before saving. Sessions do not repeat automatically. Tell booked students personally about any changes.'],
 ['Personal replies','In Requests choose Personalise WhatsApp. Confirm the place first. The shared Zoom link and private calendar link appear in every confirmed reply, including in-person bookings. Edit the greeting or add a personal note, open WhatsApp and tap Send. This sends a separate message from any automatic notifications.'],
 ['Handle a booking','Requests shows contact information and attendance choices. Pending does not reserve a place. Confirm adds one place and queues confirmation messages. Cancel releases a confirmed place. Delete removes a cancelled record. Check provider activity before retrying a failed message. Accepted means the provider accepted it, not that it was delivered.'],
 ['Change your pages','In Website settings, tick the pages to display. Hiding Schedule or Workshops hides their sessions too. Open each page tab to edit its text. Edit the actual fee under Schedule and update any separate pricing copy. Save website before switching tabs.'],
 ['Choose form fields','In Website settings → Booking form, untick format, location, email or message to hide it. Name and phone identify the request. Without student email only the studio can receive email. Location can still appear in private notifications.'],
 ['Change your logo','Open Logos, choose an image and save. Use a wide wordmark on desktop and a compact version on phones. The site resizes and compresses uploads. Remove both versions to restore the default lotus.'],
 ['Set up email','Verify a sending domain in Resend. In Railway service Variables set RESEND_API_KEY and EMAIL_FROM to the API key and verified sender address. Deploy changes. Add the receiving email in Website settings. Never paste API keys into this dashboard.'],
 ['Set up WhatsApp','Use a Twilio WhatsApp Business sender and approved template. Configure TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM and TWILIO_CONTENT_SID in Railway. See README for the template. Use a different receiving number for the studio. Students must opt in for WhatsApp updates. Without Twilio, students can send the prefilled WhatsApp message themselves.'],
 ['Test and protect your data','Use your own contact details to book a test session. Check Requests and both inboxes before going live. Cancel and delete the test. Keep the Railway volume mounted at /data and enable backups. Change ADMIN_PASSWORD in Railway to reset access.']
 ]
 return help.map(([q,a],i)=>`<details ${!i?'open':''}><summary>${i+1}. ${q}</summary><p>${a}</p></details>`).join('')
}
let scope='week',kind='All',focusDate='',limit=6,roster='',inbox='All'
const labelDate=(d,opts)=>new Date(d).toLocaleDateString('en-GB',{timeZone:'UTC',...opts})
function overview(){
 const now=today()
 const week=Array.from({length:7},(_,i)=>shift(now,i))
 const upcoming=data.slots.filter(x=>!passed(x)&&!['No class','Hidden'].includes(x.status)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))
 const pending=data.requests.filter(r=>r.status==='Pending')
 const period=upcoming.filter(x=>scope==='all'||(scope==='week'?week.includes(x.date):now===x.date))
 const total=k=>period.reduce((n,x)=>n+x[k],0)
 const booked=total('booked'),capacity=total('capacity')
 const value=period.reduce((n,x)=>n+x.booked*x.price,0)
 const shown=period.filter(x=>(!focusDate||focusDate===x.date)&&(kind==='All'||x.type===kind))
 const trouble=data.requests.filter(r=>Object.values(r.delivery||{}).includes('Check provider')).length
 const options=(items,active,action)=>items.map(([v,label])=>`<button data-a="${action}" data-id="${v}" aria-pressed="${active===v}">${label}</button>`).join('')
 const dayButtons=week.map(d=>{
  const n=upcoming.filter(x=>x.date===d).length
  return `<button data-a="day" data-id="${d}" aria-pressed="${d===focusDate}">${labelDate(d,{weekday:'short'})}<strong>${d.slice(8)}</strong><span>${n||'–'}</span></button>`
 }).join('')
 function card(x){
  const people=data.requests.filter(r=>r.slot===x.id&&r.status!=='Cancelled')
  const waiting=people.filter(r=>r.status==='Pending').length
  const full=x.status==='Fully booked'||x.booked===x.capacity
  const when=x.date===now?'Today':x.date===shift(now,1)?'Tomorrow':labelDate(x.date,{weekday:'short',day:'numeric',month:'short'})
  return `<div class="appt"><div class="between"><small>${when} · ${x.time}</small><span class="kind">${x.type}</span></div>
  <h3>${esc(x.title)}</h3>
  <div>${x.minutes} min · ${esc(x.teacher)} · ${money(x.price)}</div>
  <div>${esc([x.mode==='Both'?'Online & in person':x.mode,x.mode==='Online'?'':x.place].filter(Boolean).join(' · '))}</div>
  <div class="fill"><div class="between"><b>${x.booked} / ${x.capacity} booked</b><span>${full?'Fully booked':(x.capacity-x.booked)+' open'}</span></div><progress max="${x.capacity}" value="${x.booked}" aria-label="Booked places"></progress></div>
  <div class="cardtools"><button data-a="guests" data-id="${x.id}">${waiting?waiting+' pending':'View roster'}</button><button class="light" data-a="edit" data-id="${x.id}">Edit</button><button class="light" data-a="delSession" data-id="${x.id}">Delete</button>${x.mode!=='In person'&&(data.sharedZoom||x.zoom)?`<a target="_blank" rel="noopener" href="${esc(data.sharedZoom||x.zoom)}">Zoom ↗︎</a>`:''}</div></div>`
 }
 return `<div class="between"><p>${labelDate(now,{weekday:'long',day:'numeric',month:'long'})} · Colombo</p><button data-a="new">+ Add session</button></div>
 <div class="seg">${options([['today','Today'],['week','Next 7 days'],['all','All upcoming']],scope,'period')}</div>
 <div class="stats">
 <button data-a="agenda">Sessions<strong>${period.length}</strong>See appointments ↓</button>
 <button data-a="agenda">Places booked<strong>${booked} / ${capacity}</strong>${capacity?Math.round(booked*100/capacity)+'% filled':'No sessions'}</button>
 <button data-a="pending">All pending<strong>${pending.length}</strong>Review requests →</button>
 <div>Booking value · LKR<strong>${value.toLocaleString('en-GB')}</strong>Before discounts</div></div>
 ${trouble?`<button class="light" data-a="issues">${trouble} bookings need a delivery check →</button>`:''}
 <div id="agenda"><div class="between"><h3>Upcoming appointments</h3>${focusDate?'<button class="light" data-a="clearDay">Clear date</button>':''}</div>
 ${scope==='week'?`<div class="strip">${dayButtons}</div><p class="hint">Sessions per day · Select a date to filter</p>`:''}
 <div class="seg">${options([['All','All'],['Class','Group'],['Private','Private'],['Workshop','Workshops'],['Retreat','Retreats']],kind,'category')}</div>
 <div class="cards">${shown.slice(0,limit).map(card).join('')||'<p>No appointments for this selection.</p>'}</div>
 ${shown.length>limit?`<button class="light" data-a="more">Show more · ${shown.length-limit} left</button>`:''}</div>
 <p class="hint">Booking value uses booked places at the listed price. Payments are not tracked. Counts include manual bookings and exclude pending requests.</p>`
}
function draw(){
 if(!data){m.innerHTML=`<div class="signin"><div><form id="login"><small>Flow with Shey &nbsp; / &nbsp; Studio</small><h1>Hi Shey,</h1><h2>How are you feeling today?</h2><p>Take a breath, then let’s look at your day.</p><label>Password<input name="password" type="password" autocomplete="current-password" required></label><output role="alert"></output><button>Sign in →</button><a href="/">Back to website</a></form></div><img src="/login-photo/admin" alt=""></div>`;return}
 const panels={'Booking emails':emailPanel,Services:pagePanel,Pricing:pagePanel,'About Shey':pagePanel,'Workshops and Retreats':eventPanel,'Page photos':photoPanel,'Zoom & calendar':meeting,Overview:overview,Schedule:schedule,Requests:requests,'Website settings':settings,Logos:branding,Tutorial:tutorial}
 m.innerHTML=`<div class="between studio"><h3>Flow <i>with</i> Shey</h3><a href="/studio/">Mobile app ↗</a><a href="/" target="_blank">View site ↗︎</a><button class="light" data-a="out">Sign out</button></div><div class="workspace"><aside>${tabs.map(t=>`<button class="${t===tab?'':'light'}" data-a="${t}">${t}${t==='Requests'?' ('+data.requests.filter(r=>r.status==='Pending').length+')':''}</button>`).join('')}</aside><div class="panel"><small>Studio dashboard</small><h2>${tab==='Overview'?'Hi Shey':tab}</h2><output role="status"></output>${!data.settings.whatsapp&&!data.settings.email?'<p class="warm">Bookings paused. Add a contact in Website settings.</p>':''}${panels[tab]()}</div></div>`
}
function meeting(){
 return `<form id="meeting"><h3>One meeting for all online classes</h3><p>Paste the full Zoom invitation link, including the passcode. This link takes priority over individual links for online attendance on existing and new sessions. Every confirmed personalised WhatsApp reply includes this link, even for in-person clients. It stays off the public timetable.</p>
 ${field('zoom',data.sharedZoom,'Shared Zoom meeting link','url')}
 <label><input type="checkbox" name="instant" ${data.instant?'checked':''}> Confirm online places immediately</label>
 <p>With a shared link saved, anyone who books online can receive the meeting link immediately and take a place without payment or manual approval. Untick to review each request first. In-person requests still need approval.</p>
 <button>Save Zoom settings</button>
 <h3>Calendar invitations</h3><p>Every confirmed client gets a private booking page with Google Calendar and an Apple Calendar / Outlook download. Confirmation emails include a calendar file. Email is ${data.channels.email&&data.settings.showEmail?'configured':'off or needs setup'}. WhatsApp automation is ${data.channels.whatsapp?'configured for opted-in clients':'not configured'}.</p></form>`
}
const editors={Services:'services',Pricing:'pricing','About Shey':'instructor',Schedule:'schedule'}
const nouns={services:'service',pricing:'offer',instructor:'section',schedule:'notice'}
const checkbox=(key,value,label)=>`<label><input type="checkbox" name="${key}" ${value?'checked':''}> ${label}</label>`
function pagePanel(){
 const key=editors[tab],page=data.content[key],noun=nouns[key]
 const control=(op,title,id='',disabled=false)=>`<button class="light" data-a="content" data-op="${op}" data-id="${id}" ${disabled?'disabled':''}>${title}</button>`
 const photoKey=key==='instructor'?'portrait':key
 const extras=key==='instructor'?['gallery1','gallery2','gallery3']:[]
 return `<section class="pageEdit">
 <div class="pageHead"><small>${data.pages[key]?'Published':'Page hidden'}</small><h3>${esc(page.title)}</h3><p>${esc(page.intro)}</p><div class="toolsRow">${control('header','Edit page')}${data.pages[key]?`<a class="under" href="/${key}" target="_blank">View page ↗</a>`:''}</div></div>
 <details><summary>Page photos</summary>${[photoKey,...extras].map(id=>`<form class="photoForm" data-key="${id}"><h3>${photoFields[id][1]}</h3>${uploadField(data.photos[id]?.id,data.photos[id]?.alt)}<button>Save photo</button></form>`).join('')}</details>
 ${['pricing','services'].includes(key)?`<p>${key==='pricing'?'Offers are displayed separately from class fees.':'The class guide uses upcoming sessions.'} Edit session prices and descriptions in <button class="linkTab" data-a="Schedule">Schedule</button>. Use Edit page to ${page.showList?'hide':'show'} the automatic list.</p>`:''}
 <div class="toolsRow"><button data-a="content" data-op="create">+ Add ${noun}</button>${key==='schedule'?'<button data-a="new">+ Add session</button>':''}</div>
 ${page.items.map((item,i)=>`<div class="entryRow">
 ${item.photo?`<img src="/photo/${item.photo}" alt="">`:''}<small>${i+1} · ${item.published?'Visible':'Draft'}</small><h3>${esc(item.title||item.body.slice(0,50)||'Photo')}${item.price?' · '+esc(item.price):''}</h3>
 ${item.title?`<p>${esc(item.body.slice(0,180))}</p>`:''}
 <div class="toolsRow">${control('edit','Edit',item.id)}${control('copy','Duplicate',item.id)}${control('toggle',item.published?'Hide':'Publish',item.id)}${control('up','↑ Up',item.id,!i)}${control('down','↓ Down',item.id,i===page.items.length-1)}${control('remove','Delete',item.id)}</div></div>`).join('')}
 ${!page.items.length&&key!=='schedule'?`<p>Add your first ${noun} above.</p>`:''}
 ${['pricing','services'].includes(key)?`<h3>Scheduled ${key==='pricing'?'class fees':'services'}</h3><p>These entries come from Schedule. All dates and statuses are shown here, including past and hidden sessions. Editing a session updates its actual fee or description; the public list only includes eligible upcoming sessions.</p>${data.slots.filter(x=>!isEvent(x)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(x=>`<div class="entryRow"><small>${esc(x.date)} · ${esc(x.time)} · ${esc(x.status)}</small><h3>${esc(x.title)} · ${money(x.price)}</h3><p>${esc(x.description)}</p><button data-a="edit" data-id="${esc(x.id)}">Edit session</button> <button class="light" data-a="delSession" data-id="${esc(x.id)}">Delete</button></div>`).join('')||'<p>No scheduled classes.</p>'}`:''}</section>`
}
function contentAction(op,id){
 const key=editors[tab],page=data.content[key],noun=nouns[key]
 const item=page.items.find(v=>v.id===id)||{published:true,target:['services','pricing'].includes(key)?'Schedule':'None'}
 const payload={action:'content',page:key,op,id}
 if(op==='remove'&&!confirm('Delete this '+noun+'? This cannot be undone.'))return
 if(!['create','edit','header'].includes(op))return save(payload)
 const header=op==='header'
 const body=header?`${field('title',page.title,'Page heading') }${field('label',page.label,'Small heading above title')}${field('intro',page.intro,'Introduction','area')}${field('seo',page.seo,'Search description (optional)','area')}
 ${['pricing','services'].includes(key)?`${checkbox('showList',page.showList,'Show automatic list from Schedule')}${field('section',page.section,'List label')}${field('subtitle',page.subtitle,'List heading')}`:''}
 ${checkbox('visible',data.pages[key],'Show this page on the website')}`:
 `${field('title',item.title,['pricing','services'].includes(key)?'Name':'Heading (optional)')}
 ${key==='pricing'?field('price',item.price,'Price including currency, e.g. LKR 2,000'):''}
 ${field('body',item.body,key==='instructor'?'Biography or section text':'Description','area')}
 ${field('target',item.target,'Button destination',['None','Schedule','Contact','Services','Pricing','Workshops and Retreats','About Shey'])}
 ${field('button',item.button,'Button text (optional)')}
 ${uploadField(item.photo,item.alt)}
 ${checkbox('published',item.published,'Show on page · untick to save as a draft')}`
 dlg.innerHTML=`<button class="close" aria-label="Close">×</button><small>${tab}</small><h2>${header?'Edit page':(op==='create'?'Add ':'Edit ')+noun}</h2><form>${body}<button>Save ${header?'page':noun}</button></form>`
 dlg.querySelector('.close').onclick=()=>dlg.close()
 const f=dlg.querySelector('form')
 f.elements.title.required=header||['pricing','services'].includes(key)
 if(f.elements.price)f.elements.price.required=true
 f.onsubmit=async e=>{
  e.preventDefault()
  const fields=Object.fromEntries(new FormData(f))
  delete fields.picture
  if(header){
   fields.visible=!!fields.visible
   fields.showList=!!fields.showList
   fields.section??='';fields.subtitle??=''
  }else{
   fields.price??=''
   fields.published=!!fields.published
   try{Object.assign(payload,await photoInput(f))}catch{return alert('Please choose a smaller image.')}
  }
  e.submitter?.setAttribute('disabled','')
  try{await save({...payload,fields})}finally{e.submitter?.removeAttribute('disabled')}
 }
 dlg.showModal();dlg.scrollTop=0
}
function schedule(){
 return pagePanel()+`<h3>Sessions</h3><div class="actions"><button class="light" data-a="Zoom &amp; calendar">Shared Zoom link</button><input aria-label="Filter date" type="date" id="date" value="${date}"><button class="light" data-a="all">All dates</button><button class="light" data-a="past">${past?'All sessions':'Past sessions'}</button></div><p>Times in Colombo. Duplicate a session to add it to another date. Contact booked students directly about changes.</p>`+data.slots.filter(x=>date?x.date===date:past?x.date<today():true).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(x=>`<div class="item"><b>${x.date} · ${x.time} · ${esc(x.title)}</b><p>${x.type} · ${esc(x.mode)} · ${esc(x.place)} · ${x.booked}/${x.capacity} booked · ${x.status==='Open'&&x.booked===x.capacity?'Fully booked':x.status}</p><button data-a="edit" data-id="${x.id}">Edit</button> <button class="light" data-a="copy" data-id="${x.id}">Duplicate</button> <button class="light" data-a="delSession" data-id="${x.id}">Delete</button></div>`).join('')
}
function requests(){
 const session=data.slots.find(x=>x.id===roster)
 const rows=data.requests.filter(r=>(!roster||r.slot===roster)&&(inbox==='All'||(inbox==='Delivery'?Object.values(r.delivery||{}).includes('Check provider'):r.status===inbox)))
 const manual=session?Math.max(0,session.booked-data.requests.filter(r=>r.slot===roster&&r.status==='Confirmed').length):0
 return (session?`<div class="roster"><h3>${esc(session.title)}</h3>${session.date} · ${session.time}<p>${session.booked} / ${session.capacity} booked · ${manual} manually added without names</p><button data-a="Overview">← Back to overview</button> <button class="light" data-a="Requests">All requests</button></div>`:'')+
 `<div class="seg">${['All','Pending','Confirmed','Cancelled','Delivery'].map(v=>`<button data-a="inbox" data-id="${v}" aria-pressed="${v===inbox}">${v}</button>`).join('')}</div>`+
 (rows.map(r=>{
 const x=data.slots.find(x=>x.id===r.slot)
 return `<div class="item"><small>${r.status} · ${r.id.slice(0,8)}</small><h3>${esc(r.name)}</h3>${r.status!=='Cancelled'?`<a class="under" target="_blank" href="/booking/${r.ticket}">Private booking page ↗</a><br>`:''}<a href="tel:+${esc(r.phone)}">+${esc(r.phone)}</a> · ${x&&r.status!=='Cancelled'?`<button type="button" data-a="reply" data-id="${r.id}">Personalise WhatsApp</button>`:''}<p>${esc(r.email)}<br>${esc(r.details)}<br>${esc(r.note)}</p>${x&&summary({...x,mode:r.mode,place:r.mode==='Online'?'Zoom':x.place})!==r.details?'<p>Changed to '+esc(summary(x))+'</p>':''}${Object.entries(r.delivery||{}).map(([key,v])=>'<sub>'+esc(key)+' · '+esc(v)+'</sub>').join('')}${x&&Object.values(r.delivery||{}).some(v=>v==='Check provider'||v==='Setup needed')?`<button class="light" data-a="Retry" data-id="${r.id}">Retry notifications</button>`:''} ${(r.status==='Pending'?['Confirmed','Cancelled']:r.status==='Confirmed'?['Cancelled']:['Delete']).map(a=>`<button data-id="${r.id}" data-a="${a}">${{Confirmed:'Confirm place',Cancelled:'Cancel request',Delete:'Delete data'}[a]}</button> `).join('')}</div>`
 }).join('')||'<p>No matching booking requests.</p>')
}
function edit(id,copy,type='Class'){
 const copyFrom=copy?id:''
 const x={...(data.slots.find(y=>y.id===id)||{type,date:date||today(),time:'08:00',minutes:60,teacher:'Shey',place:'Colombo',price:2500,capacity:12,booked:0,status:type==='Class'?'Open':'Hidden'})}
 if(copy){if(x.endDate)x.endDate=shift(x.endDate,7);x.zoom='';x.date=shift(x.date,7);x.booked=0;x.status=isEvent(x)?'Hidden':'Open';id=''}
 const fields={type:['Session',['Class','Private','Workshop','Retreat']],title:['Title'],date:['Date','date'],time:['Time','time'],minutes:['Duration in minutes','number'],mode:['Attendance',['In person','Online','Both']],zoom:['Zoom meeting link','url'],place:['Studio location'],teacher:['Instructor'],price:['LKR','number'],capacity:['Capacity','number'],booked:['Total booked, including confirmed requests','number'],status:['Status',['Open','Fully booked','No class','Hidden']],description:['Description','area']}
 dlg.innerHTML=`<button class="close" aria-label="Close">×</button><h2>${id?'Edit':'Add'} session</h2><form>${Object.entries(fields).map(([k,args])=>field(k,x[k],...args)+(k==='time'?`<div class="eventOnly"><h3>Event cover</h3>${uploadField(x.photo,x.alt)}<label>Final date (optional)<input name="endDate" type="date" value="${esc(x.endDate)}"></label><label>Final time<input type="time" name="endTime" value="${esc(x.endTime)}"></label><p>Set both to calculate the total duration automatically.</p></div>`:'')).join('')}<div class="eventOnly">${field('includes',x.includes,'What’s included','area')}${field('bring',x.bring,'Before you come','area')}<p>Hidden saves a draft. Open publishes the event.</p></div><button>Save session</button> ${id?'<button type="button" class="light">Delete</button>':''}</form>`
 dlg.querySelector('.close').onclick=()=>dlg.close()
 if(id)dlg.querySelector('.light').onclick=()=>{if(confirm('Delete this session?'))save({action:'delete',id})}
 dlg.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 const slot={zoom:'',...Object.fromEntries(new FormData(e.target))}
 delete slot.picture;delete slot.remove
 let upload={}
 if(isEvent(slot)){
  try{upload=await photoInput(e.target)}catch{return alert('Please choose a smaller image.')}
  if(!slot.endDate)slot.endTime=''
  else if(!slot.endTime)return alert('Choose a final time.')
 }
 if(data.sharedZoom)slot.zoom=x.zoom||''
 for(const k of ['price','minutes','capacity','booked'])slot[k]=+slot[k]
 if(tab==='Schedule'){date=slot.date;past=false}save({action:'slot',id,slot,copyFrom,...upload})
 }
 const f=dlg.querySelector('form')
 const updateEvent=()=>{
  const event=isEvent({type:f.elements.type.value})
  f.querySelectorAll('.eventOnly').forEach(el=>el.hidden=!event)
  f.elements.minutes.closest('label').hidden=event&&!!f.elements.endDate.value
  if(event&&f.elements.endDate.value&&!f.elements.minutes.value)f.elements.minutes.value=60
 }
 f.elements.endDate.onchange=f.elements.type.onchange=updateEvent;updateEvent()
 const zoom=f.elements.zoom
 const hint=document.createElement('p')
 zoom.after(hint)
 const toggle=()=>{
  const physical=f.elements.mode.value==='In person'
  zoom.readOnly=physical||!!data.sharedZoom
  zoom.value=data.sharedZoom||x.zoom||''
  hint.textContent=physical?'Choose Online or Both to include Zoom.':data.sharedZoom?'Using the shared link. Edit it under Zoom & calendar.':'For one link across every class, open Zoom & calendar.'
  f.elements.place.closest('label').hidden=f.elements.mode.value==='Online'
 }
 f.elements.mode.onchange=toggle;toggle()
 dlg.showModal();dlg.scrollTop=0
}
m.onsubmit=async e=>{
 e.preventDefault()
 const settings=Object.fromEntries(new FormData(e.target))
 if(!data){try{await post('login',settings);location.reload()}catch(err){m.querySelector('output').textContent=err.message}return}
 if(e.target.classList.contains('photoForm')){
  try{return save({action:'photo',key:e.target.dataset.key,alt:settings.alt,...await photoInput(e.target)})}catch{return alert('Please try a smaller image.')}
 }
 if(e.target.id==='meeting')return save({action:'meeting',zoom:settings.zoom.trim(),instant:!!settings.instant})
 if(e.target.id==='logos'){
  const images={...data.images}
  try{
   for(const k of ['wide','compact'])images[k]=settings['remove'+k]?'':settings[k].size?await imageFile(settings[k],k==='wide'?900:480):images[k]||''
   await save({action:'logo',images})
  }catch(err){alert(err.message)}
  return
 }
 for(const k in switches)settings[k]=!!settings[k]
 const pages={}
 for(const k in labels){pages[k]=!!settings['show-'+k];delete settings['show-'+k]}
 save({action:'settings',settings,pages})
}
m.onchange=e=>{if(e.target.id==='date'){date=e.target.value;draw()}}
m.onclick=async e=>{
 const {a,id}=e.target.closest("[data-a]")?.dataset||{}
 if(!a)return
 if(a==='emailTest'){
  const output=m.querySelector('#testResult')
  const button=e.target.closest('button')
  button.disabled=true
  output.textContent='Sending test…'
  try{await post('email-test',{});output.textContent='Resend accepted the test. Check your studio inbox and spam folder.'}
  catch(err){output.textContent=err.message}
  finally{button.disabled=false}
  return
 }
 if(a==='content')return contentAction(e.target.closest('[data-op]').dataset.op,id)
 if(a==='delSession'){
  if(confirm('Delete this session from Schedule, Services and Pricing (where listed)? This cannot be undone. Sessions with active bookings cannot be deleted.'))save({action:'delete',id})
  return
 }
 if(a==='reply'){
  const r=data.requests.find(v=>v.id===id),x=data.slots.find(v=>v.id===r.slot)
  const url=r.ticket?location.origin+'/booking/'+r.ticket:''
  const draft=bookingText(r,x,{zoom:data.sharedZoom||x.zoom,url})
  dlg.innerHTML=`<button class="close" aria-label="Close">×</button><small>${r.status} · +${esc(r.phone)}</small><h2>Message ${esc(r.name)}</h2><label>Personalise your WhatsApp message<textarea rows="13" class="replyText"></textarea></label><p>${r.consent?'':'Check that the client agrees to WhatsApp updates. '}${r.status==='Pending'?'Confirm the place first to include joining details. ':!(data.sharedZoom||x.zoom)?'Add a Zoom link in Zoom & calendar. ':''}Review the message and tap Send in WhatsApp.</p><div class="actions"><a class="btn" target="_blank" rel="noreferrer">Open WhatsApp ↗</a><button class="light">Copy message</button></div>`
  const box=dlg.querySelector('textarea'),open=dlg.querySelector('a')
  box.value=draft
  box.oninput=()=>open.href='https://wa.me/'+r.phone+'?text='+encodeURIComponent(box.value)
  box.oninput()
  dlg.querySelector('.close').onclick=()=>dlg.close()
  dlg.querySelector('.light').onclick=async e=>{
   try{await navigator.clipboard.writeText(box.value);e.target.textContent='Copied'}catch{box.select();e.target.textContent='Select Copy'}
  }
  dlg.showModal();dlg.scrollTop=0;return
 }
 if(a==='out'){await post('logout',{});location.reload();return}
 if(a==='retreat'||a==='workshop')return edit('',false,a==='retreat'?'Retreat':'Workshop')
 if(['new','edit','copy'].includes(a))return edit(id,a==='copy')
 if(a==='agenda'){document.getElementById('agenda').scrollIntoView();return}
 if(['pending','guests','issues'].includes(a)){
  roster=a==='guests'?id:''
  inbox=a==='pending'?'Pending':a==='issues'?'Delivery':'All'
  tab='Requests';draw();window.scrollTo(0,0);return
 }
 if(a==='inbox'){inbox=id;draw();return}
 if(['category','period','day','clearDay','more'].includes(a)){
  if(a==='period'){scope=id;focusDate='';kind='All'}
  if(a==='category')kind=id
  if(a==='day'||a==='clearDay')focusDate=id&&id!==focusDate?id:''
  limit=a==='more'?limit+6:6
  draw();return
 }
 if(tabs.includes(a)){roster='';inbox='All';const next=await (await fetch('/manage')).json();if(!next)return location.reload();data=next;tab=a;window.scrollTo(0,0)}
 else if(a==='all'){date='';past=false}
 else if(a==='past'){past=!past;date=''}
 else {if(confirm(a+' · Update this request?'))save({id,action:'request',status:a});return}
 draw()
}
draw()
if(data)new EventSource('/live').onmessage=async e=>{
 if(+e.data<=data.version)return
 if(dlg.open||['Website settings','Logos','Zoom & calendar','Page photos','Booking emails',...Object.keys(editors)].includes(tab)){m.querySelector('output').textContent='New activity. Open Requests after saving.';return}
 const latest=await (await fetch('/manage')).json()
 if(!latest)return location.reload()
 if(!dlg.open&&!['Website settings','Logos','Zoom & calendar','Page photos','Booking emails',...Object.keys(editors)].includes(tab)&&latest.version>data.version){data=latest;draw()}
}
setInterval(()=>{if(data&&tab==='Overview'&&!dlg.open&&!document.hidden)draw()},60000)
