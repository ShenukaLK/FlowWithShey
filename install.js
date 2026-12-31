(()=>{
 const app=location.pathname==='/practice/'
 if(app&&'serviceWorker' in navigator)navigator.serviceWorker.register('/practice/sw.js').catch(()=>{})
 const installed=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches
 if(installed())return
 let promptEvent,notice
 const hide=()=>{
  notice?.remove()
  try{localStorage.setItem('flow-install-after',Date.now()+14*86400000)}catch{}
 }
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e
  if(sheet.open){
   const button=document.createElement('button')
   button.textContent='Install app'
   button.onclick=()=>{sheet.close();install()}
   sheet.querySelector('h2').after(button)
  }})
 window.addEventListener('appinstalled',()=>{hide();sheet.close();document.body.classList.add('hasApp')})
 const sheet=document.createElement('dialog')
 sheet.className='addSheet'
 document.body.append(sheet)
 async function install(){
  hide()
  if(promptEvent){
   const event=promptEvent;promptEvent=null
   try{await event.prompt();await event.userChoice;return}catch{}
  }
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
  const safari='<p><b>iPhone or iPad</b><br>In Safari, tap Share, then Add to Home Screen. Keep Open as Web App on if shown, then tap Add.</p>'
  const chrome='<p><b>Android</b><br>In Chrome, open the ⋮ menu and choose Add to Home screen or Install app.</p>'
  sheet.innerHTML=`<button class="close" aria-label="Close">×</button><img src="/practice/icon192.png" alt=""><h2>Add Flow <i>with</i> Shey</h2>${apple?safari+chrome:chrome+safari}<p>On a computer, use the install icon in your browser if available.</p><button class="done">Continue to classes</button>`
  sheet.querySelectorAll('button').forEach(b=>b.onclick=()=>sheet.close())
  sheet.showModal()
 }
 if(app){
  if(location.hash==='#install'){history.replaceState(null,'','/practice/');install()}
  document.addEventListener('click',e=>{if(e.target.closest('a[href="#install"]')){e.preventDefault();install()}})
  return
 }
 setTimeout(()=>{
  try{if(+localStorage.getItem('flow-install-after')>Date.now())return}catch{}
  if(document.hidden||document.querySelector('dialog[open]')||installed())return
  notice=document.createElement('aside')
  notice.className='installPop'
  notice.setAttribute('aria-label','Install Flow with Shey')
  notice.innerHTML='<img src="/practice/icon192.png" alt=""><div><strong>Book your next session with Shey</strong><p>Add Flow with Shey to your home screen for easy booking.</p><a class="btn" href="/practice/#install">Install app</a> <button>Not now</button></div>'
  notice.querySelector('button').onclick=hide
  notice.querySelector('a').onclick=e=>{if(promptEvent){e.preventDefault();install()}else hide()}
  document.body.append(notice)
  document.addEventListener('click',e=>{if(e.target.closest('[data-book]'))notice.remove()})
 },5500)
})()
