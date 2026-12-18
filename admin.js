import {labels,esc,today,shift,summary} from './view.js'
const m=document.querySelector('main'),dlg=document.querySelector('dialog')
m.className='wrap admin'
let data=await (await fetch('/manage')).json(),tab='Schedule',date='',past=false
const tabs=['Schedule','Requests','Website settings']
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
function settings(){
 const names={whatsapp:'WhatsApp · country code and digits only, blank to pause booking',email:'Email',instagram:'Instagram URL',location:'Location',headline:'Home heading',intro:'Home introduction',...labels}
 return `<form id="settings"><h3>Visible pages</h3><p>Hiding Schedule or Workshops also hides those sessions across the site. The home page always stays available.</p><div class="actions">${Object.keys(labels).map(k=>`<label><input type="checkbox" name="show-${k}" ${data.pages[k]?'checked':''}> ${labels[k]}</label>`).join('')}</div><h3>Contact and page content</h3>${Object.entries(data.settings).map(([k,v])=>field(k,v,names[k],k in labels||k==='intro'?'area':k==='email'?'email':k==='instagram'?'url':'text')).join('')}<button>Save website</button></form>`
}
function schedule(){
 return `<div class="actions"><button data-a="new">+ Add session</button><input aria-label="Filter date" type="date" id="date" value="${date}"><button class="light" data-a="all">All dates</button><button class="light" data-a="past">${past?'Upcoming':'Past sessions'}</button></div><p>Times in Colombo. Duplicate a session to add it to another date. Contact booked students directly about changes.</p>`+data.slots.filter(x=>date?x.date===date:past?x.date<today():x.date>=today()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(x=>`<div class="item"><b>${x.date} · ${x.time} · ${esc(x.title)}</b><p>${x.type} · ${esc(x.place)} · ${x.booked}/${x.capacity} booked · ${x.status==='Open'&&x.booked===x.capacity?'Fully booked':x.status}</p><button data-a="edit" data-id="${x.id}">Edit</button> <button class="light" data-a="copy" data-id="${x.id}">Duplicate</button></div>`).join('')
}
function requests(){
 return data.requests.map(r=>{
 const x=data.slots.find(x=>x.id===r.slot)
 return `<div class="item"><small>${r.status} · ${r.id.slice(0,8)}</small><h3>${esc(r.name)} · ${esc(r.phone)}</h3><p>${esc(r.details)}<br>${esc(r.note)}</p>${x&&summary(x)!==r.details?'<p>Changed to '+esc(summary(x))+'</p>':''}${(r.status==='Pending'?['Confirmed','Cancelled']:r.status==='Confirmed'?['Cancelled']:['Delete']).map(a=>`<button data-id="${r.id}" data-a="${a}">${{Confirmed:'Confirm place',Cancelled:'Cancel request',Delete:'Delete data'}[a]}</button> `).join('')}</div>`
 }).join('')||'<p>No booking requests yet.</p>'
}
function draw(){
 if(!data){m.innerHTML='<form id="login"><small>Flow with Shey</small><h2>Studio sign in</h2>'+field('password','','Password','password')+'<button>Sign in</button></form>';return}
 m.innerHTML=`<div class="between"><h2>Flow with Shey</h2><a href="/" target="_blank">View site ↗</a><button data-a="out">Sign out</button></div><div class="actions">${tabs.map(t=>`<button class="${t===tab?'':'light'}" data-a="${t}">${t}${t==='Requests'?' ('+data.requests.filter(r=>r.status==='Pending').length+')':''}</button>`).join('')}</div><output></output>${!data.settings.whatsapp?'<p>Bookings paused. Add your WhatsApp number in Website settings.</p>':''}${tab===tabs[0]?schedule():tab===tabs[1]?requests():settings()}`
}
function edit(id,copy){
 const x={...(data.slots.find(y=>y.id===id)||{type:'Class',date:date||today(),time:'08:00',minutes:60,teacher:'Shey',place:'Colombo',price:2500,capacity:12,booked:0,status:'Open'})}
 if(copy){x.date=shift(x.date,7);x.booked=0;x.status='Open';id=''}
 const fields={type:['Session',['Class','Private','Workshop']],title:['Title'],date:['Date','date'],time:['Time','time'],minutes:['Duration in minutes','number'],place:['Location or online format'],teacher:['Instructor'],price:['LKR','number'],capacity:['Capacity','number'],booked:['Total booked, including confirmed requests','number'],status:['Status',['Open','Fully booked','No class','Hidden']],description:['Description','area']}
 dlg.innerHTML=`<button class="close" aria-label="Close">×</button><h2>${id?'Edit':'Add'} session</h2><form>${Object.entries(fields).map(([k,args])=>field(k,x[k],...args)).join('')}<button>Save session</button> ${id?'<button type="button" class="light">Delete</button>':''}</form>`
 dlg.querySelector('.close').onclick=()=>dlg.close()
 if(id)dlg.querySelector('.light').onclick=()=>{if(confirm('Delete this session?'))save({action:'delete',id})}
 dlg.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const slot=Object.fromEntries(new FormData(e.target))
 for(const k of ['price','minutes','capacity','booked'])slot[k]=+slot[k]
 date='';save({action:'slot',id,slot})
 }
 dlg.showModal();dlg.scrollTop=0
}
m.onsubmit=async e=>{
 e.preventDefault()
 const settings=Object.fromEntries(new FormData(e.target))
 if(!data){try{await post('login',settings);location.reload()}catch(err){alert(err.message)}return}
 const pages={}
 for(const k in labels){pages[k]=!!settings['show-'+k];delete settings['show-'+k]}
 save({action:'settings',settings,pages})
}
m.onchange=e=>{if(e.target.id==='date'){date=e.target.value;draw()}}
m.onclick=async e=>{
 const {a,id}=e.target.dataset
 if(!a)return
 if(a==='out'){await post('logout',{});location.reload();return}
 if(['new','edit','copy'].includes(a))return edit(id,a==='copy')
 if(tabs.includes(a)){const next=await (await fetch('/manage')).json();if(!next)return location.reload();data=next;tab=a}
 else if(a==='all'){date='';past=false}
 else if(a==='past'){past=!past;date=''}
 else {if(confirm(a+' · Update this request?'))save({id,action:'request',status:a});return}
 draw()
}
draw()
if(data)new EventSource('/live').onmessage=async e=>{
 if(+e.data<=data.version)return
 if(dlg.open||tab===tabs[2]){m.querySelector('output').textContent='New activity. Open Requests after saving.';return}
 const latest=await (await fetch('/manage')).json()
 if(!latest)return location.reload()
 if(!dlg.open&&tab!==tabs[2]&&latest.version>data.version){data=latest;draw()}
}
