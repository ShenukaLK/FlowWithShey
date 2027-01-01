import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomUUID} from 'node:crypto'
import {bookingText,summary,available,today,shift} from './view.js'

test('student privacy, pending requests, last place, cancellation and page controls',async t=>{
 const dir=mkdtempSync(tmpdir()+'/shey-'),password=randomUUID(),port=33819
 const child=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:port,DATA_DIR:dir,ADMIN_PASSWORD:password,NODE_ENV:'test'}})
 t.after(()=>{child.kill();rmSync(dir,{recursive:true,force:true})})
 const url='http://127.0.0.1:'+port
 for(let i=0;i<50;i++){
  try{await fetch(url+'/health');break}catch{await new Promise(r=>setTimeout(r,50))}
 }
 let cookie=''
 const send=(path,b)=>fetch(url+path,{method:'POST',headers:{cookie,'X-Flow':'1','content-type':'application/json'},body:JSON.stringify(b)})
 assert.equal((await send('/save',{})).status,401)
 assert.equal((await send('/email-test',{})).status,401)
 assert.equal((await send('/studio/push',{action:'status'})).status,401)
 cookie=(await send('/login',{password})).headers.get('set-cookie').split(';')[0]
 const get=async()=>await (await fetch(url+'/manage',{headers:{cookie}})).json()
 let d=await get()
 const save=async b=>{const r=await send('/save',{version:d.version,...b});assert.equal(r.status,200);d=await r.json()}
 assert.equal(d.content.services.items[0].title,'Vinyasa & Ashtanga')
 assert.equal(d.content.instructor.items.length,2)
 assert.equal(d.content.pricing.items[0].price,'LKR 2,000')
 const fields={title:'Test package',body:'Unpublished details',alt:'',price:'LKR 6,000',target:'Contact',button:'Ask Shey',published:false}
 const change=(op,id,fields)=>save({action:'content',page:'pricing',op,id,fields})
 await change('create',null,fields)
 const packageId=d.content.pricing.items.at(-1).id
 const publicPage=async()=>await (await fetch(url+'/pricing')).text()
 assert.ok(!(await publicPage()).includes(fields.body))
 assert.ok(!(await (await fetch(url+'/data')).text()).includes(fields.body))
 await change('edit',packageId,{...fields,published:true,title:'Custom <offer>'})
 assert.ok((await publicPage()).includes('Custom &lt;offer&gt;'))
 await change('up',packageId)
 assert.equal(d.content.pricing.items.at(-2).id,packageId)
 await change('copy',packageId)
 const draft=d.content.pricing.items.at(-2)
 assert.equal(draft.published,false)
 await change('remove',packageId)
 assert.ok(!(await publicPage()).includes('Custom &lt;offer&gt;'))
 await change('remove',draft.id)
 assert.equal(d.content.pricing.items.length,3)
 d.settings.whatsapp='12025550123'
 d.settings.instagram='https://instagram.com/yoga-test'
 d.settings.facebook='https://www.facebook.com/yoga-test'
 d.settings.whatsappUrl='https://wa.me/12025550198'
 await save({action:'settings',settings:d.settings,pages:d.pages})
 const contact=await (await fetch(url+'/contact')).text()
 for(const link of [d.settings.instagram,d.settings.facebook,d.settings.whatsappUrl]){
  assert.equal(contact.split('href="'+link+'"').length-1,2)
 }
 assert.equal((await send('/save',{action:'settings',settings:{...d.settings,facebook:'https://example.org/test'},pages:d.pages,version:d.version})).status,400)
 d.settings.whatsappUrl=''
 d.pages.contact=false
 await save({action:'settings',settings:d.settings,pages:d.pages})
 assert.equal((await fetch(url+'/contact')).status,404)
 const x=d.slots.find(x=>available(x)&&x.capacity===1)
 const events=async()=>await (await fetch(url+'/workshops')).text()
 await save({action:'slot',slot:{...x,type:'Retreat',title:'Retreat test',mode:'In person',zoom:'',date:shift(today(),7),time:'10:00',endDate:shift(today(),9),endTime:'15:00',status:'Hidden',alt:'',includes:'Lunch',bring:'Mat'}})
 const retreat=d.slots.find(s=>s.title==='Retreat test')
 assert.equal(retreat.minutes,3180)
 assert.ok(!(await events()).includes(retreat.title))
 assert.ok(!(await (await fetch(url+'/data')).text()).includes(retreat.title))
 await save({action:'slot',id:retreat.id,slot:{...retreat,status:'Open'}})
 assert.ok((await events()).includes(retreat.title))
 const homepage=await (await fetch(url)).text()
 assert.ok(homepage.includes('href="https://wa.me/'+d.settings.whatsapp+'"'))
 assert.ok(homepage.includes('href="'+d.settings.facebook+'"'))
 const yesterday=shift(today(),-1)
 await save({action:'slot',slot:{...x,date:yesterday,title:'Past class'}})
 const old=(await (await fetch(url+'/data')).json()).slots.find(s=>s.title==='Past class')
 assert.equal(old.date,yesterday)
 assert.equal(available(old),false)
 const closed=await send('/book',{id:old.id,snapshot:summary(old)})
 assert.equal(closed.status,409)
 assert.deepEqual(await closed.json(),{closed:true,phone:d.settings.whatsapp})
 assert.equal((await get()).requests.length,0)
 d.settings.whatsapp='12025550144'
 await save({action:'settings',settings:d.settings,pages:d.pages})
 assert.equal((await (await fetch(url+'/closed-contact')).json()).phone,d.settings.whatsapp)
 const book=phone=>send('/book',{email:'test@example.org',mode:'In person',name:'Test',id:x.id,snapshot:summary(x),phone,note:''})
 assert.equal((await book('12025550124')).status,200)
 assert.equal((await book('12025550124')).status,400)
 assert.equal((await book('12025550125')).status,200)
 assert.ok(!(await (await fetch(url+'/data')).text()).includes('12025550125'))
 d=await get()
 const results=await Promise.all(d.requests.map(r=>send('/save',{action:'request',id:r.id,status:'Confirmed',version:d.version})))
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409])
 assert.equal((await book('12025550126')).status,409)
 d=await get()
 await save({action:'request',id:d.requests.find(r=>r.status==='Confirmed').id,status:'Cancelled'})
 assert.equal((await book('12025550126')).status,200)
 const shared='https://us04web.zoom.us/j/123456?pwd=ExampleOnly.1'
 await save({action:'meeting',instant:true,zoom:shared})
 const target=d.slots.find(s=>s.mode==='Both'&&s.capacity>1&&available(s))
 assert.ok(target)
 let clientCookie
 const saved=async(cookie='')=>(await fetch(url+'/practice/mine',{headers:{cookie}})).json()
 const submit=async mode=>{
  const result=await send('/book',{id:target.id,snapshot:summary(target),name:'Test',email:'student@example.org',phone:mode==='Online'?'12025550130':'12025550131',note:'',mode,rememberBooking:mode==='Online'})
  assert.equal(result.status,200)
  if(mode==='Online')clientCookie=result.headers.get('set-cookie').split(';')[0]
  else assert.equal(result.headers.get('set-cookie'),null)
  return result.json()
 }
 const online=await submit('Online')
 assert.equal(online.confirmed,true)
 assert.deepEqual(await saved(),{bookings:[],profile:null})
 const own=await saved(clientCookie)
 assert.equal(own.bookings.length,1)
 assert.equal(own.bookings[0].ticket,'/practice'+online.ticket)
 assert.equal(own.profile.name,'Test')
 assert.ok((await (await fetch(url+own.bookings[0].ticket)).text()).includes(shared))
 assert.equal((await (await fetch(url+'/practice/app.webmanifest')).json()).scope,'/practice/')
 assert.match((await send('/practice/forget',{})).headers.get('set-cookie'),/Max-Age=0/)
 assert.ok((await (await fetch(url+online.ticket)).text()).includes(shared))
 const cal=await fetch(url+online.ticket+'.ics')
 assert.match(cal.headers.get('content-type'),/text\/calendar/)
 const event=(await cal.text()).replaceAll('\r\n ','')
 assert.ok(event.includes(shared))
 const start=new Date(target.date+'T'+target.time+':00+05:30')
 assert.ok(event.includes('DTSTART:'+start.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'))
 const pub=await (await fetch(url+'/data')).text()
 assert.ok(!pub.includes(shared)&&!pub.includes(online.ticket))
 const physical=await submit('In person')
 assert.equal(physical.confirmed,false)
 assert.equal((await fetch(url+physical.ticket+'.ics')).status,404)
 d=await get()
 assert.equal((await send('/save',{version:d.version,action:'delete',id:target.id})).status,400)
 const row=mode=>d.requests.find(r=>r.slot===target.id&&r.mode===mode)
 await save({action:'request',id:row('In person').id,status:'Confirmed'})
 assert.ok(!(await (await fetch(url+physical.ticket+'.ics')).text()).includes('zoom.us'))
 await save({action:'request',id:row('Online').id,status:'Cancelled'})
 assert.equal((await saved(clientCookie)).bookings.length,0)
 assert.equal((await fetch(url+online.ticket)).status,404)
 assert.equal((await fetch(url+online.ticket+'.ics')).status,404)
})

test('provider messages include date, format and a private link only after online confirmation',async t=>{
 const config={RESEND_API_KEY:'local-test',EMAIL_FROM:'test@example.org',TWILIO_ACCOUNT_SID:'local',TWILIO_AUTH_TOKEN:'test',TWILIO_WHATSAPP_FROM:'12025550199',TWILIO_CONTENT_SID:'sample'}
 for(const [k,v] of Object.entries(config))process.env[k]=v
 const {prepare,send}=await import('./notify.js?test')
 const emails=[]
 const out=[]
 t.mock.method(globalThis,'fetch',async(url,opt)=>{
  if(url.includes('resend.com'))emails.push(JSON.parse(opt.body))
  out.push(url.includes('twilio')?opt.body.get('ContentVariables'):JSON.parse(opt.body).text)
  return {ok:true}
 })
 const x={date:'2027-01-14',time:'09:15',minutes:60,title:'Flow',price:2000,teacher:'Shey',place:'Colombo',zoom:'https://zoom.us/j/123'}
 const prefs={whatsapp:'12025550198',email:'studio@example.org'}
 for(const status of ['Pending','Confirmed','Cancelled'])for(const mode of ['Online','In person']){
  const r={id:'sample12',name:'Student',email:'student@example.org',phone:'12025550197',consent:true,status,mode}
  prepare(r,prefs)
  assert.equal(Object.keys(r.delivery).length,4)
  for(const k in r.delivery){
   assert.equal(r.delivery[k],'Queued')
   await send(r,x,prefs,k)
   if(k.endsWith('email')){
    const email=emails.at(-1)
    assert.equal(email.to[0],k.startsWith('Student')?r.email:prefs.email)
    assert.equal(email.reply_to,k.startsWith('Student')?prefs.email:undefined)
    assert.equal(!!email.attachments,status==='Confirmed')
    assert.equal(email.html.includes(x.zoom),status==='Confirmed'&&mode==='Online')
    assert.ok(email.html.includes(x.title))
   }
   const msg=out.at(-1)
   for(const detail of [mode,x.title,x.date,x.time])assert.ok(msg.includes(detail))
   assert.equal(msg.includes(x.zoom),status==='Confirmed'&&mode==='Online')
   assert.equal(msg.includes('Colombo'),mode==='In person')
  }
 }
 assert.equal(out.length,24)
})

test('WhatsApp draft includes private details only for the appropriate booking',()=>{
 const x={title:'Yin',date:'2027-02-10',time:'18:30',price:2000,place:'Studio',mode:'Both',minutes:60}
 const r={name:'Ann Smith',mode:'Online',status:'Confirmed',id:'sample12',phone:'12025550199'}
 const links={zoom:'https://zoom.us/j/123',url:'https://example.org/booking/test'}
 const draft=bookingText(r,x,links)
 for(const v of ['Hi Ann,','6:30 pm','*Yin*',links.zoom,links.url])assert.ok(draft.includes(v))
 assert.ok(!draft.includes('Studio'))
 const pending=bookingText({...r,status:'Pending'},x,links)
 assert.doesNotMatch(pending,/zoom.us|booking\/test/)
 for(const mode of ['Both','In person']){
  const physical=bookingText({...r,mode:'In person'},{...x,mode},links)
  assert.ok(physical.includes('In person · Studio'))
  assert.equal(physical.split(links.zoom).length,2)
  assert.ok(physical.includes(links.url))
 }
 assert.doesNotMatch(bookingText(r,x,{url:links.url}),/Join on Zoom|undefined/)
 assert.doesNotMatch(bookingText(r,x,{...links,studio:true}),/zoom.us|booking\/test/)
})

test('push registration persists, limits delivery to registered devices and clears expired subscriptions',async t=>{
 const {studioPush}=await import('./push.js')
 const {DatabaseSync}=await import('node:sqlite')
 const webpush=(await import('web-push')).default
 const db=new DatabaseSync(':memory:')
 t.after(()=>db.close())
 const push=studioPush(db,'https://example.org')
 const endpoint='https://web.push.apple.com/test'
 const subscription={endpoint,keys:{p256dh:push.publicKey,auth:Buffer.alloc(16).toString('base64url')}}
 assert.throws(()=>push.subscribe({...subscription,endpoint:'https://example.org/push'}))
 push.subscribe(subscription)
 const again=studioPush(db,'https://example.org')
 assert.equal(again.publicKey,push.publicKey)
 assert.ok(again.has(endpoint))
 const sent=[]
 t.mock.method(webpush,'sendNotification',async (device,payload,options)=>{
  webpush.generateRequestDetails(device,payload,options)
  sent.push(payload)
  if(JSON.parse(payload).type==='Confirmed')throw Object.assign(Error(),{statusCode:410})
 })
 assert.ok(await again.notify('Pending'))
 assert.equal(await again.notify('Confirmed'),false)
 assert.deepEqual(sent,['{"type":"Pending"}','{"type":"Confirmed"}'])
 assert.equal(push.has(endpoint),false)
})
