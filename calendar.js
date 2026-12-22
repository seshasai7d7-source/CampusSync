function localDay(d){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
function dueAt(task){
 return new Date(task.date+'T'+(task.time||'23:59'))
}
function scheduled(tasks,opts,at){
 const today=localDay(at)
 const open=tasks.filter(t=>t.date&&!t.done).sort((a,b)=>dueAt(a)-dueAt(b))
 const events=[]
 if(opts.daily&&at>=new Date(today+'T'+opts.daily)){
  const late=open.filter(t=>dueAt(t)<at).length
  const due=open.filter(t=>t.date===today&&dueAt(t)>=at)
  events.push({key:'digest',text:'Daily summary · '+late+' overdue · '+due.length+' remaining today · '+open.length+' open'+due.map(t=>'\n'+(t.time||'Today')+' · '+t.title).join('')})
 }
 if(opts.hours){
  for(const t of open){
   const left=dueAt(t)-at
   if(left>=0&&left<=opts.hours*3600000)
    events.push({key:JSON.stringify([t.title,t.date,t.time,opts.hours]),text:t.title+' · Due '+t.date+' '+(t.time||'by end of day')})
  }
 }
 return events
}
function calendarFile(tasks,hours,now=new Date()){
 const stamp=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z')
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CampusSync//Planner//EN']
 for(const t of tasks.filter(t=>t.date&&!t.done)){
  const title=t.title.replace(/\\/g,'\\\\').replace(/[\r\n]+/g,'\\n').replace(/[,;]/g,'\\$&')
  lines.push('BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@campussync','DTSTAMP:'+stamp(now),'DTSTART:'+stamp(dueAt(t)),'SUMMARY:'+title)
  if(hours)lines.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:CampusSync deadline','TRIGGER:-PT'+hours+'H','END:VALARM')
  lines.push('END:VEVENT')
 }
 const encoder=new TextEncoder()
 function fold(line){
  let result='',size=0
  for(const char of line){
   const width=encoder.encode(char).length
   if(size+width>75){result+='\r\n ';size=1}
   result+=char
   size+=width
  }
  return result
 }
 return [...lines,'END:VCALENDAR',''].map(fold).join('\r\n')
}
if(typeof module!=='undefined')module.exports={scheduled,calendarFile,localDay}
let selectedDay=localDay(new Date())
function pickDay(value){selectedDay=value;drawCalendar()}
function moveMonth(offset){
 const d=new Date(selectedDay+'T12:00')
 pickDay(localDay(new Date(d.getFullYear(),d.getMonth()+offset,1)))
}
function drawCalendar(){
 const d=new Date(selectedDay+'T12:00'),y=d.getFullYear(),m=d.getMonth()
 $('month').textContent=d.toLocaleDateString('en-GB',{month:'long',year:'numeric'})
 $('chosen').textContent=fmt(d)
 const today=localDay(new Date())
 const sessions=data.study?studyPlan(data.tasks,data.study).days:[]
 let html=['Mo','Tu','We','Th','Fr','Sa','Su'].map(x=>'<small>'+x+'</small>').join('')
 html+='<div></div>'.repeat((new Date(y,m,1).getDay()+6)%7)
 for(let i=1;i<=new Date(y,m+1,0).getDate();i++){
  const day=localDay(new Date(y,m,i)),n=data.tasks.filter(t=>t.date===day&&!t.done).length
  const study=sessions.some(d=>d.date===day&&d.blocks.length)
  html+='<button data-day="'+day+'" onclick="pickDay(this.dataset.day)" class="'+(today===day?'current':'')+'" aria-pressed="'+(day===selectedDay)+'" aria-label="'+i+' '+d.toLocaleDateString('en-GB',{month:'long',year:'numeric'})+', '+n+' open'+(study?', study planned':'')+'">'+i+'<span>'+(study?'◆':'')+'●'.repeat(Math.min(3,n))+'</span></button>'
 }
 $('days').innerHTML=html
 $('agenda').innerHTML=data.tasks.map((t,i)=>({...t,i})).filter(t=>t.date===selectedDay).sort((a,b)=>dueAt(a)-dueAt(b)).map(t=>'<button onclick="details('+t.i+')">'+(t.done?'✓ Completed':t.time||'End of day')+' · '+esc(t.title)+'</button>').join('')||'<p>No deadlines on this date.</p>'
 if(data.study){
  const studyDay=sessions.find(d=>d.date===selectedDay)
  if(studyDay?.blocks.length){
   if(!$('agenda').querySelector('button'))$('agenda').textContent=''
   $('agenda').innerHTML+=studyDay.blocks.map(b=>'<button onclick="details('+b.i+')">Study · '+b.minutes+' min · '+esc(b.title)+' · '+b.activity+'</button>').join('')
  }
 }
 const opts=data.reminders||{}
 $('plan').textContent=(opts.hours?opts.hours+'h before deadlines':'Deadline alerts off')+' · '+(opts.daily?'Daily at '+opts.daily:'Daily summary off')
}
function downloadCalendar(){
 const url=URL.createObjectURL(new Blob([calendarFile(data.tasks,data.reminders?.hours)],{type:'text/calendar'}))
 const a=document.createElement('a')
 a.href=url;a.download='CampusSync.ics';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function settings(){
 const prefs=data.reminders||{}
 modal('Reminders','<p>Applies to all open tasks in this workspace. Times use this device’s clock. Untimed deadlines use 23:59.</p>'+
 '<label>Remind me<select id=lead>'+[0,1,6,24,48].map(h=>'<option value="'+h+'" '+(prefs.hours===h?'selected':'')+'>'+(h?h+' hours before':'Off')+'</option>').join('')+'</select></label>'+
 '<label>Daily summary time (empty turns it off)<input id=daily type=time value="'+(prefs.daily||'')+'"></label>'+
 '<p><input id=desktop type=checkbox '+(prefs.desktop?'checked':'')+'> <label style="display:inline" for=desktop>Also show desktop notifications</label></p>'+
 '<p>Keep this workspace open for automatic checks. Sleeping tabs can delay alerts. Reopening checks today’s summary and upcoming reminders. Desktop previews hide task titles.</p>'+
 '<button class=primary>Save reminders</button>',async()=>{
  const prefs={hours:Number($('lead').value),daily:$('daily').value,desktop:$('desktop').checked}
  if(prefs.desktop){
   try{prefs.desktop=typeof Notification!=='undefined'&&await Notification.requestPermission()==='granted'}
   catch{prefs.desktop=false}
   if(!prefs.desktop)alert('Desktop notifications unavailable. In-app reminders will still work.')
  }
  data.reminders=prefs
  save()
 })
}
const alertMemory=new Map()
function refreshPlanner(){
 const storage=account&&!demoMode?{getItem:k=>alertMemory.get(k),setItem:(k,v)=>alertMemory.set(k,v)}:localStorage
 if(!$('calendar').hidden)drawCalendar()
 const now=new Date(),day=localDay(now)
 $('today').textContent=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
 const key=workspace()+'Alerts'
 const state=JSON.parse(storage.getItem(key)||'{}')
 const opts=data.reminders||{}
 const saved=localPlanner()||data
 const events=[...scheduled(saved.tasks,saved.reminders||{},now),...ruleEvents(saved,now)]
 const active=events.map(e=>e.key==='digest'?day+'-digest':e.key)
 const fresh=active.filter(id=>!state.sent?.includes(id))
 const hidden=(state.hidden||[]).filter(id=>active.includes(id))
 const visible=events.filter((_,i)=>!hidden.includes(active[i]))
 const box=$('alerts')
 box.hidden=!visible.length
 box.textContent=visible.map(e=>e.text).join('\n')
 const dismiss=document.createElement('button')
 dismiss.textContent='Dismiss'
 dismiss.onclick=()=>{
  storage.setItem(key,JSON.stringify({sent:active,hidden:active}))
  box.hidden=true
 }
 box.prepend(dismiss)
 const next=JSON.stringify({sent:active,hidden})
 if((events.length||state.sent?.length)&&storage.getItem(key)!==next)storage.setItem(key,next)
 if(fresh.length&&saved.reminders?.desktop&&typeof Notification!=='undefined'&&Notification.permission==='granted'){
  try{
   const n=new Notification('CampusSync'+(demoMode?' · Demo':''),{body:fresh.includes(day+'-digest')?'Your daily summary is ready.':'You have planner updates.',tag:'campus-'+key})
   n.onclick=()=>{window.focus();view(saved.automation?8:3)}
  }catch{box.append(' · Desktop alerts unavailable.')}
 }
}
if(typeof window!=='undefined'){
 setInterval(()=>{
  refreshPlanner()
  if(!$('analyticsPanel').hidden)drawAnalytics()
  if(!$('focusQueue').hidden)renderFocus()
 },30000)
 window.addEventListener('focus',refreshPlanner)
 window.addEventListener('storage',event=>{
  if(event.key===(workspace()+'Alerts'))refreshPlanner()
 })
}
