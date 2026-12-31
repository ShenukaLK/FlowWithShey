self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 if(event.request.mode==='navigate'&&new URL(event.request.url).pathname==='/studio/'){
  event.respondWith(fetch(event.request).catch(()=>new Response('<meta name="viewport" content="width=device-width"><title>Shey Studio</title><h1>Shey Studio</h1><p>You’re offline. Reconnect to see current bookings.</p><a href="/studio/">Try again</a>',{headers:{'Content-Type':'text/html;charset=utf-8'}})))
 }
})
self.addEventListener('push',event=>{
 const type=event.data?.json()?.type
 const body=type==='Test'?'Your studio alerts are ready.':type==='Confirmed'?'A new booking has been confirmed.':'A new booking request is waiting.'
 event.waitUntil(self.registration.showNotification('Flow with Shey',{body,icon:'/studio/icon192.png',data:type==='Confirmed'?'bookings':type==='Test'?'more':'requests'}))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil((async()=>{
  const dest=new URL('/studio/#'+event.notification.data,self.location.origin).href
  const pages=await clients.matchAll({type:'window'})
  const page=pages.find(p=>p.url.startsWith(self.registration.scope))
  if(!page)return clients.openWindow(dest)
  await page.focus()
  page.postMessage(event.notification.data)
 })())
})
