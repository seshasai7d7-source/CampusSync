let studyIndex=0
const $=id=>document.getElementById(id), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
let period='All dates'
const now=new Date(),fmt=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
$('today').textContent=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
function sample(){
 return {tasks:['Database lab report','Algorithms midterm','Project proposal','Course registration','Practice interview questions','Review database notes'].map((title,i)=>{
 let d=new Date();d.setDate(d.getDate()+[1,3,5,8,0,0][i])
 return revise(null,{title,date:i===5?'':d.toLocaleDateString('sv-SE'),time:i===5?'':'17:00',type:['Assignment','Exam','Project','Admin','Practice','Reading'][i],area:['Academic','Academic','Portfolio','Academic','Placement','Study'][i],minutes:[45,90,30,15,30,20][i],source:i===5?'':title+' deadline is '+fmt(d)+' at 5 PM.'})
 }),classes:[['Algorithms',18,20],['Databases',14,18],['Computer Networks',16,19]]}
}
let demoMode=!!account||localStorage.csMode!=='personal',data
function toggle(){lessonIndex=lessonTab=cardIndex=0;quiz=null;resetFilters();if(account&&!vaultKey)return accounts();demoMode=!demoMode;localStorage.csMode=demoMode?'demo':'personal';load()}
function load(){data=localPlanner()||(demoMode?sample():{tasks:[],classes:[]});$('scope').value=data.profile?'Relevant':'All';render()}
function save(){persist();$('box').close();render()}
function render(){
 document.querySelectorAll('#periods button').forEach(el=>{
  el.classList.toggle('picked',el.textContent===period)
  el.setAttribute('aria-pressed',String(el.textContent===period))
 })
 document.querySelectorAll('.areas button').forEach(el=>el.classList.toggle('picked',el.textContent===$('area').value))

 refreshPlanner()
 renderFocus()
 if(!$('placementHub').hidden)drawHub()
 if(!$('learn').hidden)drawLesson()
 if(!$('builder').hidden)drawPortfolio()
 if(!$('analyticsPanel').hidden)drawAnalytics()
 if(!$('studyPanel').hidden)drawStudy()
 $('demo').textContent=demoMode?'Exit demo':'Try demo'
 $('statusText').textContent=(demoMode?'Demo workspace · Sample records · Exit demo to start your planner':account?'Account planner':'Personal planner')+(!demoMode&&account?' · Offline copy on this device':' · Saved only in this browser')
 let open=data.tasks.filter(t=>!t.done)
 drawAllocation(open)
 $('count').textContent=open.length
 $('summary').textContent=data.tasks.length-open.length
 const total=data.classes.reduce((n,c)=>n+c[2],0)
 $('average').textContent=total?Math.round(data.classes.reduce((n,c)=>n+c[1],0)*100/total)+'%':'—'
 const profile=data.profile||{}
 $('profile').textContent=[profile.branch,profile.year&&'Year '+profile.year,profile.semester&&'Sem '+profile.semester].filter(Boolean).join(' · ')||'Student profile'
 const scope=$('scope').value
 const candidates=data.tasks.map((t,i)=>({...t,i,fit:t.manual&&!t.audience?{status:'Match',reason:''}:relevance(t.audience,profile)})).sort((a,b)=>((a.date||'z')+a.time).localeCompare((b.date||'z')+b.time)).filter(t=>t.title.toLowerCase().includes($('query').value.trim().toLowerCase())&&inPeriod(t,period)&&(!$('area').value||taskArea(t)===$('area').value)&&[!t.done,t.done,true][$('filter').selectedIndex])
 const visible=candidates.filter(t=>scope==='All'||scope===t.fit.status||(scope==='Relevant'&&t.fit.status!=='Outside'))
 $('profile').setAttribute('aria-label','Edit student profile')
 $('coverage').textContent=visible.length+' of '+candidates.length+' shown · '+visible.reduce((n,t)=>n+remainingMinutes(t),0)+' min estimated'
 $('list').innerHTML=visible.map(t=>{
 const late=t.date&&!t.done&&dueAt(t)<new Date()
 const area=taskArea(t)
 const meta=[t.type,t.date?(late?'Overdue · ':'')+fmt(dueAt(t))+' '+t.time:'Unscheduled',t.minutes?remainingMinutes(t)+' min'+(t.studied?' left':''):'',t.priority==='High'?'High priority':''].filter(Boolean)
 return `<div class="line row"><input type=checkbox aria-label="Completed: ${esc(t.title)}" ${t.done?'checked':''} onchange="setCompletion(data,data.tasks[${t.i}],this.checked);save()"><button class="task ${t.done?'done':''}" onclick="details(${t.i})">${esc(t.title)}<small>${esc(meta.join(' · '))}</small>${t.fit.reason&&(t.audience||scope!=='All')?'<small class="'+t.fit.status+'">'+t.fit.status+' · '+esc(t.fit.reason)+'</small>':''}</button><em class="${esc(area)}">${esc(area)}</em></div>`
 }).join('')||'<p>No tasks here. Add a notice or change the filter.</p>'
 $('courses').innerHTML=data.classes.map(([name,a,b,target=75],i)=>'<div class=row><div class=line><b>'+esc(name)+'</b>'+ (b?Math.round(a/b*100)+'%':'—')+'</div><progress aria-label="'+esc(name)+' attendance" max="'+(b||1)+'" value="'+a+'"></progress><div class=line><small>'+a+' / '+b+'</small><button onclick="course('+i+')">Update</button></div><small class=advice>'+target+'% target · '+attendanceAdvice(a,b,target)+'</small></div>').join('')||'<p>Add a course to track classes attended.</p>'
}
function modal(title,html,fn){
 $('box').innerHTML='<div class=line><h2 id=dialogTitle>'+title+'</h2><button aria-label="Close" onclick="$(\'box\').close()">×</button></div><form>'+html+'</form>'
 $('box').querySelector('form').onsubmit=e=>{e.preventDefault();fn()}
 $('box').showModal()
}
function details(i){
 let t=data.tasks[i]
 modal('Task details',(t.link&&/^https?:\/\//i.test(t.link)?'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(t.link)+'">Open source ↗</a></p>':'')+[t,...t.history].map(v=>'<article>'+esc(v.title)+' · '+esc(taskArea(v))+' · '+(v.date||'Unscheduled')+' '+v.time+'\n'+esc([v.priority,v.audience,v.source].filter(Boolean).join('\n'))+'</article>').join('')+'<button class=primary>Edit task</button> <button type=button id=revise>Revise notice</button> <button type=button id=remove>Delete</button>',()=>editTask(i))
 if(t.reviewId){
  const docIndex=data.lessons?.findIndex(doc=>doc.id===t.lectureId)??-1
  if(docIndex>=0&&data.lessons[docIndex].pages[t.lecturePage-1]!==undefined){
   const button=document.createElement('button')
   button.type='button'
   button.textContent='Open lecture page'
   button.onclick=()=>{$('box').close();view(6);chooseLesson(docIndex);sourcePage(t.lecturePage)}
   $('revise').replaceWith(button)
  }else $('revise').hidden=true
 }else $('revise').onclick=()=>notice(i)
 $('remove').onclick=()=>{if(confirm('Delete task and history?')){data.tasks.splice(i,1);save()}}
}
function notice(i){
 const old=data.tasks[i]
 modal('Smart Inbox','<p>Find deadlines in a circular. Files stay on this device.</p><label id=drop><input type=file id=upload accept="image/png,image/jpeg,image/webp,application/pdf"><b>Choose a file or drop it here</b><small>Screenshot or PDF · 12 MB · 10 pages</small></label><small id=info role=status>English OCR · Only confirmed text is saved.</small><label>Announcement<textarea required id=source placeholder="Paste a screenshot or type your notice here…"></textarea></label><button class=primary id=review>Review deadlines →</button>',()=>{
 let source=$('source').value.trim()
 if(!source)return
 reviewQueue(source,analyze(source),0,old?i:undefined)
 })
 inbox()
}
function course(i){
 let [name,a,b,target=75]=data.classes[i]||['',0,0]
 modal('Course attendance','<label>Course<input required id=name value="'+esc(name)+'"></label><label>Attended<input required type=number min=0 id=a value="'+a+'"></label><label>Total classes<input required type=number min=0 id=b value="'+b+'"></label><label>Attendance target (%)<input type=number required min=1 max=100 id=targetPct value="'+target+'"></label><button class=primary>Save attendance</button>',()=>{
 if(+$('a').value>+$('b').value)return alert('Attended cannot exceed total classes.')
 data.classes[i??data.classes.length]=[$('name').value,+$('a').value,+$('b').value,+$('targetPct').value];save()
 })
}
load()

function view(index){
 document.querySelectorAll('.links button').forEach((el,i)=>{
  el.classList.toggle('active',i===index)
  if(i===index)el.setAttribute('aria-current','page')
  else el.removeAttribute('aria-current')
 })
 $('workload').hidden=index!==0
 $('calendar').hidden=index!==3
 $('analyticsPanel').hidden=index!==8
 if(index===8)drawAnalytics()
 $('builder').hidden=index!==7
 if(index===7)drawPortfolio()
 else $('recruiterPreview').replaceChildren()
 $('learn').hidden=index!==6
 if(index===6)drawLesson()
 $('placementHub').hidden=index!==5
 if(index===5)drawHub()
 $('studyPanel').hidden=index!==4
 if(index===4)drawStudy()
 document.querySelector('.grid').hidden=index>=3
 if(index===3)drawCalendar()
 document.querySelector('.grid').classList.toggle('single',index!==0)
 document.querySelector('.grid>section').hidden=index===2
 document.querySelector('aside').hidden=index===1
 renderFocus()
 $('heading').textContent=['Your overview','My tasks','My attendance','Academic calendar','Study plan','Placement Hub','Study Assistant','Portfolio builder','Analytics'][index]
}
view(0)
function reviewQueue(source,items,index,revision){
 if(index>=items.length){$('box').close();return}
 const draft=items[index],old=data.tasks[revision]
 const options=(values,selected)=>values.map(v=>'<option '+(selected===v?'selected':'')+'>'+v+'</option>').join('')
 const next=()=>reviewQueue(source,items,index+1)
 modal('Review '+(index+1)+' of '+items.length,`
  <article>${esc(draft.evidence)}</article>
  <details><summary>Full announcement</summary><article>${esc(source)}</article></details>
  <small>Verify each suggestion. Missing years default to this year. Skip unrelated dates.</small>
  <label>Task<input required id=title value="${esc(old?.title||draft.title)}"></label>
  <label>Eligibility · source wording<textarea id=audience rows=2 placeholder="Unspecified">${esc(draft.audience)}</textarea></label><small id=fit></small>
  <div class=line><label>Category<select id=type>${options(['Assignment','Exam','Project','Admin'],old?.type||draft.type)}</select></label>
  <label>Priority<select id=priority>${options(['High','Normal','Low'],draft.priority)}</select></label></div>
  <div class=line><label>Date<input required type=date id=date value="${draft.date}"></label>
  <label>Time (optional)<input type=time id=time value="${draft.time}"></label></div>
  <div role=status id=warnings></div>
  <label>Save as<select id=target><option value="-1">New task</option>${data.tasks.map((t,j)=>'<option value="'+j+'" '+(revision===j?'selected':'')+'>Replace '+esc(t.title)+' · '+t.date+' '+t.time+'</option>').join('')}</select></label>
  <button class=primary>Confirm deadline</button> <button type=button id=skip>Skip</button>`,()=>{
   const item=read(),j=Number($('target').value)
   if(!item.title)return $('title').focus()
   if(j>=0&&!confirm('Replace '+data.tasks[j].title+' ('+data.tasks[j].date+') and reopen it?'))return
   if(j<0&&conflicts(item,data.tasks).some(c=>['Duplicate','Changed deadline'].includes(c.reason))&&!confirm('A matching task exists. Keep both?'))return
   const before=data.tasks.slice()
   if(j>=0&&data.tasks[j].done)setCompletion(data,data.tasks[j],false)
   data.tasks[j<0?data.tasks.length:j]=revise(data.tasks[j],{...data.tasks[j],...item,manual:false})
   resetFilters(true)
   try{save()}catch(e){data.tasks=before;alert('Could not save. Check browser storage.');return}
   next()
  })
 function read(){
  const item={source}
  for(const key of ['title','date','time','type','priority','audience'])item[key]=$(key).value.trim()
  return item
 }
 function warn(){
  const item=read()
  const fit=relevance(item.audience,data.profile)
  $('fit').textContent=fit.status+' · '+fit.reason
  const notices=conflicts(item,data.tasks).map(c=>c.reason+' · '+c.title+' · '+c.date+' '+c.time)
  for(const c of conflicts(item,items.slice(index+1)))notices.push('Later suggestion · '+c.reason+' · '+c.title+' '+c.date)
  $('warnings').textContent=notices.join('\n')
 }
 $('skip').onclick=next
 $('box').querySelector('form').oninput=warn
 $('box').scrollTop=0
 warn()
}
function editProfile(){
 const p=data.profile||{}
 const choices=(key,values)=>'<select id="p'+key+'"><option value="">Unspecified</option>'+values.map(x=>'<option '+(String(x)===p[key]?'selected':'')+'>'+x+'</option>').join('')+'</select>'
 modal('Student profile','<p>Optional · Stored in this browser for the '+(demoMode?'demo':'personal')+' workspace. Matches are suggestions. Check the original notice.</p>'+
 '<label>Branch'+choices('branch',branches)+'</label>'+
 '<div class=line><label>Year'+choices('year',[1,2,3,4,5,6])+'</label><label>Semester'+choices('semester',Array.from({length:12},(_,i)=>i+1))+'</label></div>'+
 '<label>CGPA out of 10<input type=number step=0.01 min=0 max=10 id=pcgpa value="'+esc(p.cgpa||'')+'"></label>'+
 '<button class=primary>Save profile</button> <button type=button id=clearProfile>Clear profile</button>',()=>{
 data.profile=Object.fromEntries(['branch','year','semester','cgpa'].map(k=>[k,$('p'+k).value]))
 $('scope').value='Relevant'
 save()
 })
 $('clearProfile').onclick=()=>{delete data.profile;$('scope').value='All';save()}
}
function periodFilter(el){period=el.textContent;render()}
function resetFilters(keepScope=false){
 period='All dates'
 $('query').value=''
 $('filter').selectedIndex=0
 $('area').value=''
 if(!keepScope)$('scope').value='All'
 render()
}
function showArea(name){
 view(1);resetFilters();$('area').value=name;render()
}
function editTask(i,exam=false){
 const old=data.tasks[i]
 const t=old||{area:exam?'Academic':$('area').value||'Academic',type:exam?'Exam':'Assignment',priority:'Normal',source:'',manual:true}
 const select=(id,label,values,value)=>'<label>'+label+'<select id="'+id+'">'+values.map(x=>'<option '+(value===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
 modal(old?'Edit task':'New task',`
 <label>Task title<input required id=taskTitle maxlength=180 value="${esc(t.title||'')}" placeholder="What needs doing?"></label>
 <div class=editFields>
 ${select('taskArea','Area',['Academic','Placement','Study','Portfolio','Personal'],taskArea(t))}
 ${select('taskType','Category',['Assignment','Exam','Admin','Project','Practice','Reading','Other'],t.type)}
 ${select('taskPriority','Priority',['Normal','High','Low'],t.priority)}
 <label>Total ${t.type==='Exam'?'prep ':''}minutes<input type=number min=1 max=10080 id=minutes value="${t.minutes||''}"></label>
 <label>Due date (optional)<input type=date id=taskDate value="${t.date||''}"></label>
 <label>Time (optional)<input type=time id=taskTime value="${t.time||''}"></label></div>
 <label>Source link (optional)<input type=url pattern="https?://.+" id=taskLink value="${esc(t.link||'')}" placeholder="https://…"></label>
 <small>Leave the date empty to keep this task unscheduled.</small>
 <p><button class=primary>Save task</button></p>`,()=>{
  const item={...t,title:$('taskTitle').value.trim(),area:$('taskArea').value,type:$('taskType').value,priority:$('taskPriority').value,minutes:Number($('minutes').value),date:$('taskDate').value,time:$('taskTime').value,link:$('taskLink').value.trim()}
  if(item.studied>item.minutes)return alert('The estimate must cover the '+item.studied+' minutes already studied.')
  if(!item.title)return $('taskTitle').focus()
  if(item.time&&!item.date)return alert('Choose a date or clear the time.')
  if(item.date&&(!old||old.date!==item.date||old.time!==item.time)&&!confirm('Confirm deadline '+item.date+' '+item.time+'?'))return
  const task=revise(old,item)
  task.done=!!old?.done
  data.tasks[i??data.tasks.length]=task
  save()
  if(!old&&!exam){view(1);resetFilters();$('area').value=item.area;render()}
 })
}
function drawAllocation(open){
 const areas=['Academic','Placement','Study','Portfolio','Personal']
 const colors=['#8060ee','#ec9259','#30b39a','#569aea','#eb7b9a']
 const total=open.reduce((sum,t)=>sum+remainingMinutes(t),0)
 if(!total){$('allocation').innerHTML='<p>Add time estimates to see your workload by area.</p>';return}
 let angle=0
 const stops=[],labels=[]
 areas.forEach((area,i)=>{
  const minutes=open.filter(t=>taskArea(t)===area).reduce((sum,t)=>sum+remainingMinutes(t),0)
  if(!minutes)return
  const next=angle+minutes*360/total
  stops.push(colors[i]+' '+angle+'deg '+next+'deg')
  angle=next
  labels.push('<p><i style="background:'+colors[i]+'"></i>'+area+'<b>'+minutes+'m</b></p>')
 })
 $('allocation').innerHTML='<div class=ring style="background:conic-gradient('+stops.join(',')+')"><span>'+Math.floor(total/60)+'h '+total%60+'m<small>estimated</small></span></div><div>'+labels.join('')+'</div>'
}
function availability(){
 const limits=data.study?.limits||Array(7).fill(60)
 const names=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']
 modal('Study hours','<p>Available minutes per weekday. Use 0 for days off. Saving enables study suggestions on your calendar.</p><div class=editFields>'+[1,2,3,4,5,6,0].map(i=>'<label>'+names[i]+'<input required type=number min=0 max=1440 id="budget'+i+'" value="'+limits[i]+'"></label>').join('')+'</div><button class=primary>Save availability</button>',()=>{
  data.study={...data.study,limits:names.map((_,i)=>Number($('budget'+i).value))}
  save()
 })
}
function durationLabel(m){
 return m>=60?Math.floor(m/60)+'h'+(m%60?' '+m%60+'m':''):m+'m'
}
function logStudy(i,minutes){
 const t=data.tasks[i],today=localDay(new Date())
 if(!data.study)return availability()
 if(!confirm('Record '+minutes+' minutes studied today for '+t.title+'? The deadline stays unchanged.'))return
 logMetric(data,{study:minutes},today)
 t.studied=(t.studied||0)+minutes
 const s=data.study
 s.loggedMinutes=(s.loggedDay===today?s.loggedMinutes:0)+minutes
 s.loggedDay=today
 save()
}
function drawStudy(){
 const plan=studyPlan(data.tasks,data.study)
 const day=plan.days[studyIndex]
 $('studyNote').textContent=(data.study?'Live plan. ':'Preview with 60 minutes a day. Set study hours to activate. ')+'Academic and Study tasks plus all exams. Finish before exams and timed deadlines. Exam estimates are prep time. Undated work uses spare time.'
 $('studyStats').innerHTML=[['Work left',plan.required],['Time available',plan.available],['Scheduled',plan.planned]].map(([label,n])=>'<div><small>'+label+'</small><b>'+durationLabel(n)+'</b></div>').join('')
 const shortage=plan.required-plan.planned
 $('shortfall').innerHTML=(shortage?'<b>'+durationLabel(shortage)+' could not fit this week or before the deadline</b>'+plan.gaps.map(g=>'<div>'+esc(g.title)+' · '+durationLabel(g.minutes)+(g.date?' · Due '+g.date:'')+'</div>').join(''):'')+(plan.missing.length?'<p>Missing estimates · Select a task to enter total minutes.</p>'+plan.missing.map(t=>'<button onclick="editTask('+t.i+')">'+esc(t.title)+'</button>').join(' '):'')
 $('weekStrip').innerHTML=plan.days.map((d,i)=>{
  const date=new Date(d.date+'T12:00')
  return '<button aria-pressed="'+(i===studyIndex)+'" onclick="studyIndex='+i+';drawStudy()">'+date.toLocaleDateString('en-GB',{weekday:'short'})+'<br>'+date.getDate()+'<span>'+durationLabel(d.blocks.reduce((n,b)=>n+b.minutes,0))+'</span></button>'
 }).join('')
 $('studyDay').innerHTML='<div class=line><h2>'+(studyIndex?'':'Today · ')+fmt(new Date(day.date+'T12:00'))+'</h2><small>'+durationLabel(day.free)+' free'+(day.logged?' · '+durationLabel(day.logged)+' logged':'')+'</small></div>'+(day.blocks.map(b=>'<div class="row line"><div><b>'+esc(b.title)+'</b><small>'+b.activity+' · '+b.minutes+' min</small></div>'+(studyIndex===0&&data.study?'<button onclick="logStudy('+b.i+','+b.minutes+')">Log study</button>':'<button onclick="editTask('+b.i+')">Edit task</button>')+'</div>').join('')||'<p>No sessions scheduled for this day.</p>')
 const exams=data.tasks.map((t,i)=>({...t,i})).filter(t=>t.type==='Exam'&&!t.done)
 $('prep').innerHTML='<div class=line><h2>Exam preparation</h2><button onclick="editTask(undefined,true)">＋ Exam</button></div>'+exams.map(t=>'<div class=row><div class=line><b>'+esc(t.title)+'</b><button onclick="editTask('+t.i+')">Edit prep</button></div><small>'+(t.date||'No exam date')+' · '+(t.minutes?(t.studied||0)+' of '+t.minutes+' min studied':'Add a prep estimate')+'</small><progress aria-label="'+esc(t.title)+' preparation" max="'+(t.minutes||1)+'" value="'+(t.studied||0)+'"></progress></div>').join('')+'<p>Prep moves from concept review to practice and final recall. Mark the exam complete separately after it takes place.</p>'
}
