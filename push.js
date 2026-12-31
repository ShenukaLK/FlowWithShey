import push from 'web-push'

export function studioPush(db,subject){
 db.exec('CREATE TABLE IF NOT EXISTS vapid(id INTEGER PRIMARY KEY, data TEXT); CREATE TABLE IF NOT EXISTS devices(endpoint TEXT PRIMARY KEY, data TEXT)')
 if(!db.prepare('SELECT id FROM vapid WHERE id=1').get())db.prepare('INSERT INTO vapid VALUES (1,?)').run(JSON.stringify(push.generateVAPIDKeys()))
 const keys=JSON.parse(db.prepare('SELECT data FROM vapid WHERE id=1').get().data)
 const remove=endpoint=>db.prepare('DELETE FROM devices WHERE endpoint=?').run(endpoint)
 const has=endpoint=>!!db.prepare('SELECT 1 FROM devices WHERE endpoint=?').get(endpoint)
 function subscribe(sub){
  const url=new URL(sub.endpoint)
  const host=url.hostname
  if(url.protocol!=='https:'||url.port||url.username||url.password||url.href!==sub.endpoint||url.href.length>4096||
    !(['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com'].includes(host)||host.endsWith('.push.apple.com')||host.endsWith('.notify.windows.com'))||
    !/^[\w-]{87}$/.test(sub.keys.p256dh)||!/^[\w-]{22}$/.test(sub.keys.auth))throw Error()
  const data={endpoint:url.href,keys:{auth:sub.keys.auth,p256dh:sub.keys.p256dh}}
  db.prepare('INSERT OR REPLACE INTO devices VALUES (?,?)').run(url.href,JSON.stringify(data))
 }
 async function notify(type,endpoint){
  const rows=endpoint?db.prepare('SELECT data FROM devices WHERE endpoint=?').all(endpoint):db.prepare('SELECT data FROM devices').all()
  const results=await Promise.all(rows.map(async row=>{
   const device=JSON.parse(row.data)
   try{
    await push.sendNotification(device,JSON.stringify({type}),{vapidDetails:{subject,...keys},TTL:1800,timeout:9000,urgency:'high'})
    return true
   }catch(e){if([404,410].includes(e.statusCode))remove(device.endpoint);return false}
  }))
  return results.some(Boolean)
 }
 return {publicKey:keys.publicKey,subscribe,notify,remove,has}
}
