import {emailSetup,testEmail} from './email.js'
import {initialContent,changeContent} from './content.js'
import {studioPush} from './push.js'
import {calendar,bookingPage} from './calendar.js'
import {channels,prepare,send as deliver,validEmail,phoneOf} from './notify.js'
import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,mkdirSync} from 'node:fs'
import {randomUUID,createHash} from 'node:crypto'
import {bookingText,photoFields,isEvent,passed,earliest,today,shift,render,labels,visible,available,esc,summary} from './view.js'
const {DATA_DIR='data',ADMIN_PASSWORD='',SITE_URL='',PORT=3000}=process.env
mkdirSync(DATA_DIR,{recursive:true})
const db=new DatabaseSync(DATA_DIR+'/flow.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS site(id INTEGER PRIMARY KEY, value TEXT)')
const push=studioPush(db,SITE_URL||(process.env.RAILWAY_PUBLIC_DOMAIN?'https://'+process.env.RAILWAY_PUBLIC_DOMAIN:'https://flowwithshey-production.up.railway.app'))
const studioFiles={'/studio/':['index.html','text/html'],'/studio/app.js':['app.js','text/javascript'],'/studio/app.css':['app.css','text/css'],'/studio/sw.js':['sw.js','text/javascript'],'/studio/app.webmanifest':['app.webmanifest','application/manifest+json']}
for(const size of [180,192,512])studioFiles['/studio/icon'+size+'.png']=['icon'+size+'.png','image/png']
function seed(){
 const slots=[]
 for(const c of JSON.parse(readFileSync('seed.json'))){
  const offset=(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(c.day)-new Date(today()).getUTCDay()+7)%7
  for(let w=0;w<4;w++){
   const type=c.id==='private-1on1'?'Private':'Class'
   slots.push({id:randomUUID(),type,date:shift(today(),offset+w*7),time:[c.startHour24,c.startMinute].map(x=>String(x).padStart(2,'0')).join(':'),minutes:c.durationMinutes,title:c.title,teacher:c.instructor,place:c.delivery||'Colombo',price:c.price,capacity:c.totalSpots,booked:w?0:c.bookedSpots,status:!w&&c.status==='fully_booked'?'Fully booked':'Open',description:c.description})
  }
 }
 return {version:1,slots,requests:[],settings:{whatsapp:'',email:'',instagram:'',location:'Colombo, Sri Lanka',headline:'Find your flow.',intro:'Join me in Colombo or online for yoga, breathwork and a little time to yourself.',services:'Vinyasa & Ashtanga\nBuild strength and explore a steady rhythm, one breath at a time. I’ll offer variations as we go.\n\nYin & Restorative\nSettle into longer holds with blankets, blocks and plenty of time to get comfortable.\n\nPrivate yoga\nPractise one to one with me, in person or on Zoom. We’ll choose the pace and poses together.',pricing:'Online group class · LKR 2,000\nPrivate online session · LKR 5,000\nFour online group classes · LKR 7,500\n\nStudio prices are listed by class below.',instructor:'Hi, I’m Shey. I’ve been practising yoga for over 20 years and teaching for a decade. My first love is Ashtanga, and I’m just as happy getting you settled on a bolster for a long, quiet rest.\n\nI’ve taught over 7,500 hours of yoga. If you’re new, tell me when you arrive. We’ll find a way into the practice that works for you.',workshops:'Join me for longer practices and weekend workshops in Colombo.',contact:'New to yoga or unsure which class to try? Tell me a little about what you’re looking for.',schedule:'All times are in Sri Lanka time (GMT+5:30).'},pages:Object.fromEntries(Object.keys(labels).map(k=>[k,true]))}
}
let state=JSON.parse(db.prepare('SELECT value FROM site WHERE id=1').get()?.value||'null')||seed()
const clients=new Set(),sessions=new Map(),rates=new Map()
function commit(next){
 next.version++
 db.prepare('INSERT OR REPLACE INTO site VALUES(1,?)').run(JSON.stringify(next))
 state=next
 for(const r of clients)r.write('data: '+state.version+'\n\n')
}
db.exec('CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY, bytes BLOB NOT NULL)')
state.photos??={}
state.content??=initialContent(state.settings)
for(const key of Object.keys(state.content))delete state.settings[key]
function savePhoto(src){
 if(!src)return ''
 check(typeof src==='string'&&src.length<2600000&&/^data:image\/webp;base64,[a-zA-Z0-9+/=]+$/.test(src),'Choose a smaller image.')
 const bytes=Buffer.from(src.split(',')[1],'base64')
 check(bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP','Please upload a valid photo.')
 const id=randomUUID()
 db.prepare('INSERT INTO photos VALUES(?,?)').run(id,bytes)
 return id
}
function photoRefs(d){
 return new Set([...Object.values(d.photos).map(v=>v.id),...d.slots.map(x=>x.photo),...Object.values(d.content).flatMap(page=>page.items.map(item=>item.photo))].filter(Boolean))
}
state.sharedZoom??=''
state.instant??=true
for(const r of state.requests)r.ticket??=randomUUID()
function meeting(x){
 return x&&x.mode!=='In person'&&state.sharedZoom?{...x,zoom:state.sharedZoom}:x
}
state.settings={facebook:'',whatsappUrl:'',showFormat:true,showLocation:true,showNote:true,showEmail:true,...state.settings}
for(const x of state.slots){
 if(!x.mode&&x.place.includes('Zoom')){x.mode='Both';x.place='Colombo'}
 x.mode??='In person'
 x.zoom??=''
}
for(const r of state.requests)for(const k in r.delivery)if(r.delivery[k]==='Sending')r.delivery[k]='Check provider'
state.lastEdit=state.version+1;commit(state)
function enqueue(r){
 r.revision=randomUUID()
 prepare(r,state.settings)
}
let busy=false
async function dispatch(){
 if(busy)return
 const r=state.requests.find(r=>Object.values(r.delivery||{}).includes('Queued'))
 if(!r)return
 const key=Object.keys(r.delivery).find(k=>r.delivery[k]==='Queued')
 busy=true
 try{
 r.delivery[key]='Sending';commit(state)
 let outcome='Accepted'
 try{await deliver(r,meeting(state.slots.find(x=>x.id===r.slot)),state.settings,key)}catch{outcome='Check provider'}
 const now=state.requests.find(y=>y.id===r.id&&y.revision===r.revision)
 if(now){now.delivery[key]=outcome;commit(state)}
 }finally{busy=false}
}
setInterval(dispatch,650).unref()
function publishSlot(x){
 const {zoom,...safe}=x
 safe.instant=Boolean(state.instant&&state.sharedZoom&&x.mode!=='In person'&&(x.mode==='Online'||state.settings.showFormat))
 if(!state.settings.showLocation||x.mode==='Online')safe.place=''
 if(!state.settings.showFormat)safe.mode=''
 return safe
}
function adminData(){return {...state,channels,emailSetup}}

setInterval(()=>{for(const r of clients)r.write(': pulse\n\n')
 for(const m of [sessions,rates])for(const [k,v] of m)if(v.until<Date.now())m.delete(k)
},20000).unref()
const check=(ok,msg='Check the fields and try again.',code=400)=>{if(!ok)throw Object.assign(Error(msg),{code})}
const validPhone=n=>/^[1-9]\d{7,14}$/.test(n)&&n!=='94770000000'
function publicData(){
 const {settings,pages,version,slots}=state
 const s={...settings}
 s.automated=channels.whatsapp
 s.accepting=!!(s.whatsapp||s.email)
 s.brandImage=state.brandImage||''
 s.socialChat=s.whatsappUrl||(s.whatsapp?'https://wa.me/'+s.whatsapp:'')
 if(!pages.contact)delete s.whatsapp
 for(const k in pages)if(!pages[k])delete s[k]
 if(!pages.contact)for(const k of ['email','location'])delete s[k]
 const photos=Object.fromEntries(Object.entries(state.photos).filter(([k])=>pages[photoFields[k][0]]!==false))
 const content={}
 for(const [key,page] of Object.entries(state.content)){
  if(!pages[key])continue
  const items=page.items.filter(item=>item.published)
  content[key]={...page,items}
  s[key]=[page.intro,...items.map(x=>[x.title,x.price,x.body].filter(Boolean).join(' '))].filter(Boolean).join('\n')
 }
 return {content,settings:s,photos,pages,version,slots:slots.filter(x=>visible(x,pages)&&x.date>=earliest()).map(publishSlot).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))}
}
const files={'/client.js':'text/javascript','/install.js':'text/javascript','/wheel.webp':'image/webp','/balance.webp':'image/webp','/headstand.webp':'image/webp','/retreat.webp':'image/webp','/practice.webp':'image/webp','/hero.webp':'image/webp','/style.css':'text/css','/app.js':'text/javascript','/view.js':'text/javascript','/admin.js':'text/javascript'}
http.createServer(async(req,res)=>{
 const send=(data,type='application/json',status=200)=>{res.writeHead(status,{'Content-Type':type+(type==='image/webp'?'':'; charset=utf-8')});res.end(type==='application/json'?JSON.stringify(data):data)}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 try{
 const path=req.url.split('?')[0],key=path.slice(1),prod=process.env.NODE_ENV==='production'
 const base=(SITE_URL||(process.env.RAILWAY_PUBLIC_DOMAIN?'https://'+process.env.RAILWAY_PUBLIC_DOMAIN:'')).replace(/\/$/,'')
 const device=req.headers.cookie?.match(/(?:^|; *)practiceID=([a-f0-9-]{36})(?:;|$)/)?.[1]
 const deviceKey=id=>createHash('sha256').update(id).digest('hex')
 const remember=id=>res.setHeader('Set-Cookie','practiceID='+id+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(id?7776000:0)+(prod?'; Secure':''))
 if(path==='/practice/mine'){
  const mine=device?state.requests.filter(r=>r.device===deviceKey(device)&&Date.parse(r.created)>Date.now()-7776000000):[]
  const profile=mine[0]
  return send({profile:profile?{name:profile.name,phone:'+'+profile.phone,email:profile.email}:null,bookings:mine.flatMap(r=>{
   const x=state.slots.find(v=>v.id===r.slot)
   if(!x||r.status==='Cancelled'||(x.endDate||x.date)<today())return []
   return [{slot:x.id,status:r.status,title:x.title,date:x.date,time:x.time,mode:r.mode,ticket:'/practice/booking/'+r.ticket}]
  }).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))})
 }
 if(path.startsWith('/booking/')||path.startsWith('/practice/booking/')){
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  const match=/^\/(?:practice\/)?booking\/([a-f0-9-]{36})(\.ics)?$/.exec(path)
  const r=match&&state.requests.find(v=>v.ticket===match[1])
  const x=r&&meeting(state.slots.find(v=>v.id===r.slot))
  if(!x||r.status==='Cancelled'||(match[2]&&r.status!=='Confirmed'))return send('This booking is unavailable.','text/plain',404)
  if(match[2]){
   res.setHeader('Content-Disposition','attachment; filename="Flow-with-Shey.ics"')
   return send(calendar(r,x),'text/calendar')
  }
  const chat=!channels.whatsapp&&state.settings.whatsapp?'https://wa.me/'+state.settings.whatsapp+'?text='+encodeURIComponent(bookingText({...r,note:''},publishSlot({...x,mode:r.mode}),{studio:true})):''
  return send(bookingPage(r,x,chat,path.startsWith('/practice/')),'text/html')
 }
 const token=req.headers.cookie?.match(/(?:^|; *)flow=([\w-]+)/)?.[1]
 const auth=sessions.get(token)?.until>Date.now()
 if(req.method==='POST'){
  check(req.headers['content-type']==='application/json'&&req.headers['x-flow']==='1','Unsupported request',403)
  let raw='';req.setEncoding('utf8')
  for await(const chunk of req){raw+=chunk;check(raw.length<3000000)}
  const b=JSON.parse(raw)
  if(path==='/login'||path==='/book'){
   const ip=path+(req.headers['x-forwarded-for']?.split(',').at(-1)||req.socket.remoteAddress)
   let rate=rates.get(ip)||{n:0,until:Date.now()+600000};rates.set(ip,rate)
   check(++rate.n<=15,'Please try again in ten minutes.',429)
  }
  if(path==='/login'){
   check(ADMIN_PASSWORD.length>=14&&b.password===ADMIN_PASSWORD,ADMIN_PASSWORD.length<14?'Set ADMIN_PASSWORD to at least 14 characters in Railway and deploy the change.':'That password didn’t match. Please try again.',401)
   const duration=b.remember===true?604800:28800
   const id=randomUUID(); sessions.set(id,{until:Date.now()+duration*1000})
   res.setHeader('Set-Cookie','flow='+id+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+duration+(prod?'; Secure':''))
   return send(true)
  }
  if(path==='/practice/forget'){remember('');return send(true)}
  if(path==='/book'){
   const x=state.slots.find(x=>x.id===b.id)
   if(x&&visible(x,state.pages)&&passed(x))return send({closed:true,phone:state.settings.whatsapp},'application/json',409)
   check(x&&visible(x,state.pages)&&available(x)&&b.snapshot===summary(publishSlot(x)),'This session has changed. Please select it again.',409)
   const prefs=state.settings
   check(prefs.whatsapp||prefs.email,'Booking is not open yet.')
   check(!prefs.showEmail||validEmail(b.email),'Enter a valid email address.')
   const mode=x.mode==='Both'?(prefs.showFormat?b.mode:'In person'):x.mode
   check(['Online','In person'].includes(mode),'Choose how you will attend.')
   check(typeof b.name==='string'&&b.name.trim()&&b.name.length<=80&&/^\+?[\d ()-]{7,25}$/.test(b.phone)&&b.phone.replace(/\D/g,'').length>=7&&typeof b.note==='string'&&b.note.length<=400)
   const phone=phoneOf(b.phone);check(validPhone(phone),'Enter your phone number with country code.')
   const old=state.requests.find(r=>r.slot===x.id&&r.phone===phone&&r.status!=='Cancelled')
   check(!old,'You already requested this session. Please contact Shey.')
   const id=randomUUID(),details=summary({...x,mode,place:mode==='Online'?'Zoom':x.place})
   const r={id,ticket:randomUUID(),slot:x.id,details,name:b.name.trim(),phone,mode,email:prefs.showEmail?b.email:'',consent:b.consent===true,note:prefs.showNote?b.note:'',status:'Pending',created:new Date().toISOString()}
   if(b.rememberBooking===true){
    const client=device||randomUUID()
    r.device=deviceKey(client)
    remember(client)
   }
   const immediate=mode==='Online'&&publishSlot(x).instant
   if(immediate)r.status='Confirmed'
   enqueue(r)
   const next={...state,requests:[r,...state.requests]}
   if(immediate){
    next.slots=state.slots.map(v=>v.id===x.id?{...v,booked:v.booked+1}:v)
    next.lastEdit=state.version+1
   }
   commit(next)
   void push.notify(r.status).catch(()=>{})
   const message=bookingText(r,publishSlot({...x,mode}),{studio:true})
   return send({ticket:'/booking/'+r.ticket,confirmed:immediate,ref:id.slice(0,8),link:!channels.whatsapp&&prefs.whatsapp?'https://wa.me/'+prefs.whatsapp+'?text='+encodeURIComponent(message):''})
  }
  check(auth,'Please sign in again.',401)
  if(path==='/email-test'){
   check(channels.email&&validEmail(state.settings.email),'Complete the email setup first.')
   check(!rates.has('test-email')||rates.get('test-email').until<=Date.now(),'Please wait a minute before testing again.',429)
   rates.set('test-email',{until:Date.now()+60000})
   await testEmail(state.settings.email)
   return send({accepted:true})
  }
  if(path==='/logout'){sessions.delete(token);if(b.endpoint)push.remove(b.endpoint);return send(true)}
  if(path==='/studio/push'){
   if(b.action==='subscribe')push.subscribe(b.subscription)
   else if(b.action==='remove')push.remove(b.endpoint)
   else if(b.action==='test'){
    check(typeof b.endpoint==='string'&&b.endpoint&&push.has(b.endpoint),'Enable notifications first.')
    check(await push.notify('Test',b.endpoint),'Could not deliver the test. Disable alerts and enable them again.')
   }else check(b.action==='status')
   return send({key:push.publicKey,enabled:!!b.endpoint&&push.has(b.endpoint)})
  }
  check(path==='/save'&&b.version>=(state.lastEdit||state.version)&&b.version<=state.version,'New activity. Reload before saving to avoid overwriting changes.',409)
  const next=structuredClone(state)
  if(b.action==='content'){
   changeContent(next,b,check,savePhoto)
  }else if(b.action==='photo'){
   check(Object.hasOwn(photoFields,b.key)&&typeof b.alt==='string'&&b.alt.length<=250)
   if(b.remove)delete next.photos[b.key]
   else{
    const image=savePhoto(b.src)||next.photos[b.key]?.id
    check(image,'Choose a photo first.')
    next.photos[b.key]={id:image,alt:b.alt}
   }
  }else if(b.action==='meeting'){
   check(typeof b.zoom==='string'&&b.zoom.length<1500&&(!b.zoom||/^https:\/\/([a-z0-9-]+\.)*zoom\.(us|com)\/(j|my|s)\/[^\s]+$/i.test(b.zoom)),'Paste the complete Zoom meeting URL, including the passcode if provided.')
   next.sharedZoom=b.zoom
   next.instant=b.instant===true
  }else if(b.action==='logo'){
   const images=b.images
   for(const k of ['wide','compact'])check(typeof images[k]==='string'&&images[k].length<700000&&(!images[k]||/^data:image\/webp;base64,[a-zA-Z0-9+/=]+$/.test(images[k])),'Please use a smaller logo.')
   next.images={wide:images.wide,compact:images.compact}
   next.brandImage=images.wide||images.compact?randomUUID():''
  }else if(b.action==='settings'){
   check(!b.settings.email||validEmail(b.settings.email),'Please enter a valid studio email.')
   for(const k in state.settings)check(typeof state.settings[k]==='boolean'?typeof b.settings[k]==='boolean':typeof b.settings[k]==='string'&&b.settings[k].length<=5000)
   check(!b.settings.whatsapp||validPhone(b.settings.whatsapp),'Use country code and digits only.')
   for(const [key,name,hosts] of [
    ['instagram','Instagram',['instagram.com']],
    ['facebook','Facebook',['facebook.com','fb.com','fb.me']],
    ['whatsappUrl','WhatsApp',['wa.me','whatsapp.com']]
   ]){
    const value=b.settings[key].trim()
    if(value){
     const link=URL.parse(value)
     check(link&&link.protocol==='https:'&&!link.username&&!link.password&&!link.port&&hosts.some(h=>link.hostname===h||link.hostname.endsWith('.'+h))&&link.pathname.length>1,'Enter a full HTTPS '+name+' link.')
    }
    b.settings[key]=value
   }
   for(const k in labels)check(typeof b.pages[k]==='boolean')
   next.settings=Object.fromEntries(Object.keys(state.settings).map(k=>[k,b.settings[k]]))
   next.pages=b.pages
  }else if(b.action==='request'){
   const r=next.requests.find(r=>r.id===b.id);check(r)
   const x=next.slots.find(x=>x.id===r.slot)
   if(b.status==='Retry'){
    check(x&&r.delivery)
    const old=r.delivery
    prepare(r,next.settings)
    for(const k in old)if(['Accepted','Sending','Queued'].includes(old[k]))r.delivery[k]=old[k]
   }else if(b.status==='Confirmed'){
    check(r.status==='Pending'&&x?.status==='Open'&&x.booked<x.capacity,'No available spaces.')
    x.booked++
   }else if(b.status==='Cancelled'){
    if(r.status==='Confirmed')x.booked--
   }else if(b.status==='Delete'){
    check(r.status!=='Confirmed');next.requests=next.requests.filter(q=>q!==r)
   }else check(false)
   if(['Confirmed','Cancelled'].includes(b.status)){
    if(!r.mode&&x)r.mode=x.mode==='Online'?'Online':'In person'
    r.status=b.status
    if(x)enqueue(r)
   }
  }else{
   const i=next.slots.findIndex(x=>x.id===b.id)
   const active=next.requests.filter(r=>r.slot===b.id&&r.status!=='Cancelled')
   if(b.action==='delete'){
    check(i>=0&&!active.length&&!next.slots[i].booked,'Cancel active requests and clear any manually booked places before deleting this session.');next.slots.splice(i,1)
   }else{
    check(b.action==='slot')
    const x=b.slot
    check(['Online','In person','Both'].includes(x.mode),'Choose the session format.')
    check(typeof x.zoom==='string'&&x.zoom.length<1500&&(!x.zoom||/^https:\/\/([a-z0-9-]+\.)*zoom\.(us|com)\/[^\s]+$/i.test(x.zoom)),'Use a valid Zoom HTTPS meeting link.')
    if(x.mode==='In person')x.zoom=''
    check(['Class','Private','Workshop','Retreat'].includes(x.type)&&['Open','Fully booked','No class','Hidden'].includes(x.status))
    check(/^\d{4}-\d\d-\d\d$/.test(x.date)&&shift(x.date,0)===x.date&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))
    check(['title','place','teacher','description'].every(k=>typeof x[k]==='string'&&x[k].length<5000)&&x.title.trim())
    check([x.price,x.minutes,x.capacity,x.booked].every(n=>Number.isSafeInteger(n)&&n>=0)&&x.minutes&&x.capacity&&x.booked<=x.capacity&&x.booked>=active.filter(r=>r.status==='Confirmed').length,'Check capacity and confirmed places.')
    if(isEvent(x)){
     for(const k of ['alt','includes','bring'])check(typeof x[k]==='string'&&x[k].length<=5000)
     if(x.endDate){
      check(/^\d{4}-\d\d-\d\d$/.test(x.endDate)&&shift(x.endDate,0)===x.endDate&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x.endTime),'Choose a valid event end date and time.')
      x.minutes=(Date.parse(x.endDate+'T'+x.endTime+':00+05:30')-Date.parse(x.date+'T'+x.time+':00+05:30'))/60000
      check(x.minutes>0&&x.minutes<=525600,'The event must finish after it starts and within one year.')
     }
     const source=next.slots.find(v=>v.id===(i<0?b.copyFrom:b.id))
     x.photo=b.remove?'':savePhoto(b.src)||source?.photo||''
    }else{
     for(const k of ['photo','alt','bring','includes','endDate','endTime'])delete x[k]
    }
    x.id=i<0?randomUUID():b.id
    if(i<0)next.slots.push(x);else next.slots[i]=x
   }
  }
  const before=photoRefs(state),after=photoRefs(next)
  next.lastEdit=state.version+1;commit(next)
  for(const old of before)if(!after.has(old))db.prepare('DELETE FROM photos WHERE id=?').run(old)
  return send(adminData())
 }
 if(path.startsWith('/photo/')){
  const id=path.slice(7)
  if(!photoRefs(auth?state:publicData()).has(id))return send('Unavailable','text/plain',404)
  const row=db.prepare('SELECT bytes FROM photos WHERE id=?').get(id)
  if(!row)return send('Unavailable','text/plain',404)
  res.setHeader('Cache-Control','private,max-age=0,must-revalidate')
  return send(Buffer.from(row.bytes),'image/webp')
 }
 if(Object.hasOwn(files,path)){res.setHeader('Cache-Control','public,max-age=0,must-revalidate');return send(readFileSync('.'+path),files[path])}
 if(path==='/logo-wide'||path==='/logo-compact'){
  const img=state.images?.[path.slice(6)]||state.images?.wide||state.images?.compact
  if(!img)return send('No image','text/plain',404)
  res.setHeader('Cache-Control','public,max-age=3600')
  return send(Buffer.from(img.split(',')[1],'base64'),'image/webp')
 }
 if(path==='/login-photo/admin'||path==='/login-photo/studio'){
  const image=state.photos[path.split('/').pop()]
  res.writeHead(302,{Location:image?'/photo/'+image.id:path.endsWith('admin')?'/hero.webp':'/balance.webp'});return res.end()
 }
 if(path==='/practice'){res.writeHead(302,{Location:'/practice/'});return res.end()}
 if(['/practice/app.webmanifest','/practice/sw.js','/practice/icon180.png','/practice/icon192.png','/practice/icon512.png'].includes(path)){
  return send(readFileSync('.'+path),path.endsWith('png')?'image/png':path.endsWith('js')?'text/javascript':'application/manifest+json')
 }
 if(path==='/studio'){res.writeHead(302,{Location:'/studio/'});return res.end()}
 if(Object.hasOwn(studioFiles,path)){
  const [file,type]=studioFiles[path]
  res.setHeader('X-Robots-Tag','noindex, nofollow')
  return send(readFileSync('studio/'+file),type)
 }
 if(path==='/health')return send(true)
 if(path==='/closed-contact')return send({phone:state.settings.whatsapp})
 if(path==='/data')return send(publicData())
 if(path==='/manage')return auth?send(adminData()):send(null)
 if(path==='/live'){
  res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
  res.write('data: '+state.version+'\n\n');clients.add(res);res.on('close',()=>clients.delete(res));return
 }
 if(path==='/robots.txt')return send('User-agent: *\nDisallow: /admin\n'+(base?'Sitemap: '+base+'/sitemap.xml':''),'text/plain')
 if(path==='/sitemap.xml')return send('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+(base?['',...Object.keys(labels).filter(k=>state.pages[k])].map(k=>'<url><loc>'+esc(base+'/'+k)+'</loc></url>').join(''):'')+'</urlset>','application/xml')
 const admin=key==='admin',client=path==='/practice/'
 if(key&&!admin&&!client&&!(Object.hasOwn(labels,key)&&state.pages[key]))return send('Page unavailable','text/plain',404)
 const data=publicData(),title=client?'Book a class · Flow with Shey':key?(admin?'Studio admin':esc(data.content[key]?.title||labels[key])+' | Flow with Shey · Yoga in Colombo'):'Flow with Shey | Yoga Classes in Colombo & Online'
 const desc=esc((data.content[key]?.seo||data.settings[key]||data.settings.intro).slice(0,160))
 const schema=JSON.stringify({'@context':'https://schema.org','@type':'WebSite',name:'Flow with Shey',url:base||undefined,description:data.settings.intro}).replaceAll('<','\\u003c')
 send(`<!doctype html><html lang="en"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="description" content="${desc}"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">${admin?'':'<link rel="manifest" href="/practice/app.webmanifest"><link rel="apple-touch-icon" href="/practice/icon180.png"><meta name="theme-color" content="#faf9f4"><script src="/install.js" defer></script>'}${admin||client||!base?'<meta name="robots" content="noindex">':'<link rel="canonical" href="'+esc(base+path)+'"><meta property="og:image" content="'+esc(base)+'/balance.webp">'}<script type="application/ld+json">${schema}</script><link rel="stylesheet" href="/style.css"><body><main>${admin?'':client?'Opening Flow with Shey…':render(data,key)}</main><dialog></dialog><script type="module" src="/${admin?'admin':'app'}.js"></script></body></html>`,'text/html')
 }catch(e){if(!res.headersSent)send({error:typeof e.code==='number'?e.message:'Unable to process request.'},'application/json',typeof e.code==='number'?e.code:400)}
}).listen(PORT)
