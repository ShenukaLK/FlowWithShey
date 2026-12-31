self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 if(event.request.mode==='navigate'&&new URL(event.request.url).pathname.startsWith('/practice/')){
  event.respondWith(fetch(event.request).catch(()=>new Response('<meta name="viewport" content="width=device-width"><title>Flow with Shey</title><h1>Flow with Shey</h1><p>Reconnect to check current availability and book a class.</p><a href="/practice/">Try again</a>',{headers:{'Content-Type':'text/html;charset=utf-8'}})))
 }
})
