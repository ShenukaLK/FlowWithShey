import {randomUUID} from 'node:crypto'

// Convert each original text field exactly once. An empty list is a valid saved page.
export function initialContent(s){
 const page=(title,label,intro='',section='',subtitle='')=>({title,label,intro,section,subtitle,seo:'',showList:true,items:[]})
 const entry=(title,body,target='None',price='')=>({id:randomUUID(),title,body,price,target,button:'',photo:'',alt:'',published:true})
 const services=page('Practise with me','Services · In studio and online','','Class guide','Find your practice')
 for(const text of s.services.trim().split(/\n\s*\n/).filter(Boolean)){
  const [name,...more]=text.trim().split('\n')
  services.items.push(entry(name,more.join('\n'),/private|corporate/i.test(name)?'Contact':'Schedule'))
 }
 const pricing=page('Class pricing','Flow with Shey · Colombo','','Scheduled classes','By the session')
 const notes=[]
 for(const line of s.pricing.split('\n').map(t=>t.trim()).filter(Boolean)){
  const m=line.match(/^(.+?)\s*(?:·|–|:|\||-)?\s*((?:LKR|Rs\.?)\s*[\d,.]+)(.*)$/i)
  if(m)pricing.items.push(entry(m[1].trim(),m[3].trim(),/pack|four|pass/i.test(m[1])?'Contact':'Schedule',m[2]))
  else notes.push(line)
 }
 pricing.intro=notes.join('\n')
 const instructor=page('About Shey','Yoga teacher · Colombo, Sri Lanka')
 instructor.items=s.instructor.split(/\n\s*\n/).filter(Boolean).map(text=>entry('',text))
 return {services,pricing,instructor,schedule:page('Class schedule','Practise with Shey',s.schedule)}
}
export function changeContent(next,b,check,savePhoto){
 check(Object.hasOwn(next.content,b.page),'Choose a valid page.')
 const page=next.content[b.page],list=page.items
 const read=(name,max=5000)=>{
  const text=b.fields[name]
  check(typeof text==='string'&&text.length<=max,'Check the length of '+name+'.')
  return text.trim()
 }
 if(b.op==='header'){
  for(const k of ['title','label','intro','section','subtitle','seo'])page[k]=read(k,k==='intro'?5000:250)
  check(page.title&&typeof b.fields.showList==='boolean'&&typeof b.fields.visible==='boolean','Enter a page heading.')
  page.showList=b.fields.showList
  next.pages[b.page]=b.fields.visible
  return
 }
 const i=list.findIndex(v=>v.id===b.id)
 if(b.op!=='create')check(i>=0,'This item has changed. Reload and try again.')
 if(b.op==='remove'){list.splice(i,1);return}
 if(b.op==='toggle'){list[i].published=!list[i].published;return}
 if(b.op==='up'||b.op==='down'){
  const dest=i+(b.op==='up'?-1:1)
  check(dest>=0&&dest<list.length)
  list.splice(dest,0,list.splice(i,1)[0]);return
 }
 if(b.op==='copy'){
  list.splice(i+1,0,{...list[i],id:randomUUID(),published:false})
  return
 }
 check(['create','edit'].includes(b.op))
 const item={id:b.op==='create'?randomUUID():list[i].id,title:read('title'),body:read('body'),target:read('target',30),price:read('price',250),button:read('button',100),alt:read('alt',250),published:b.fields.published}
 check(['None','Schedule','Contact','Services','Pricing','Workshops and Retreats','About Shey'].includes(item.target)&&typeof item.published==='boolean')
 if(['pricing','services'].includes(b.page))check(item.title,'Please enter a name.')
 if(b.page==='pricing')check(item.price,'Enter a price or a fee description.')
 const old=b.op==='edit'?list[i].photo:''
 item.photo=b.remove?'':savePhoto(b.src)||old
 check(item.title||item.body||item.photo,'Add a heading, text or photo.')
 if(b.op==='create')list.push(item)
 else list[i]=item
}
