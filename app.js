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
function toggle(){resetFilters();if(account&&!vaultKey)return accounts();demoMode=!demoMode;localStorage.csMode=demoMode?'demo':'personal';load()}
function load(){data=localPlanner()||(demoMode?sample():{tasks:[],classes:[]});$('scope').value=data.profile?'Relevant':'All';render()}
function save(){persist();$('box').close();render()}
function render(){
 document.querySelectorAll('#periods button').forEach(el=>el.classList.toggle('picked',el.textContent===period))
 document.querySelectorAll('.areas button').forEach(el=>el.classList.toggle('picked',el.textContent===$('area').value))

 refreshPlanner()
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
 $('coverage').textContent=visible.length+' of '+candidates.length+' shown · '+visible.reduce((n,t)=>n+(t.minutes||0),0)+' min estimated'
 $('list').innerHTML=visible.map(t=>{
 const late=t.date&&!t.done&&dueAt(t)<new Date()
 const area=taskArea(t)
 const meta=[t.type,t.date?(late?'Overdue · ':'')+fmt(dueAt(t))+' '+t.time:'Unscheduled',t.minutes?t.minutes+' min':'',t.priority==='High'?'High priority':''].filter(Boolean)
 return `<div class="line row"><input type=checkbox aria-label="Completed" ${t.done?'checked':''} onchange="data.tasks[${t.i}].done=this.checked;save()"><button class="task ${t.done?'done':''}" onclick="details(${t.i})">${esc(t.title)}<small>${esc(meta.join(' · '))}</small>${t.fit.reason&&(t.audience||scope!=='All')?'<small class="'+t.fit.status+'">'+t.fit.status+' · '+esc(t.fit.reason)+'</small>':''}</button><em class="${esc(area)}">${esc(area)}</em></div>`
 }).join('')||'<p>No tasks here. Add a notice or change the filter.</p>'
 $('courses').innerHTML=data.classes.map(([name,a,b],i)=>'<div class=row><div class=line><b>'+esc(name)+'</b>'+ (b?Math.round(a/b*100)+'%':'—')+'</div><progress max="'+(b||1)+'" value="'+a+'"></progress><div class=line><small>'+a+' / '+b+'</small><button onclick="course('+i+')">Update</button></div></div>').join('')||'<p>Add a course to track classes attended.</p>'
}
function modal(title,html,fn){
 $('box').innerHTML='<div class=line><h2>'+title+'</h2><button aria-label="Close" onclick="$(\'box\').close()">×</button></div><form>'+html+'</form>'
 $('box').querySelector('form').onsubmit=e=>{e.preventDefault();fn()}
 $('box').showModal()
}
function details(i){
 let t=data.tasks[i]
 modal('Task details',(t.link&&/^https?:\/\//i.test(t.link)?'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(t.link)+'">Open source ↗</a></p>':'')+[t,...t.history].map(v=>'<article>'+esc(v.title)+' · '+esc(taskArea(v))+' · '+(v.date||'Unscheduled')+' '+v.time+'\n'+esc([v.priority,v.audience,v.source].filter(Boolean).join('\n'))+'</article>').join('')+'<button class=primary>Edit task</button> <button type=button id=revise>Revise notice</button> <button type=button id=remove>Delete</button>',()=>editTask(i))
 $('revise').onclick=()=>notice(i)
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
 let [name,a,b]=data.classes[i]||['',0,0]
 modal('Course attendance','<label>Course<input required id=name value="'+esc(name)+'"></label><label>Attended<input required type=number min=0 id=a value="'+a+'"></label><label>Total classes<input required type=number min=0 id=b value="'+b+'"></label><button class=primary>Save attendance</button>',()=>{
 if(+$('a').value>+$('b').value)return alert('Attended cannot exceed total classes.')
 data.classes[i??data.classes.length]=[$('name').value,+$('a').value,+$('b').value];save()
 })
}
load()

function view(index){
 document.querySelectorAll('.links button').forEach((el,i)=>el.classList.toggle('active',i===index))
 $('workload').hidden=index!==0
 $('calendar').hidden=index!==3
 document.querySelector('.grid').hidden=index===3
 if(index===3)drawCalendar()
 document.querySelector('.grid').classList.toggle('single',index!==0)
 document.querySelector('.grid>section').hidden=index===2
 document.querySelector('aside').hidden=index===1
 $('heading').textContent=['Your overview','My tasks','My attendance','Academic calendar'][index]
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
function editTask(i){
 const old=data.tasks[i]
 const t=old||{area:$('area').value||'Academic',type:'Assignment',priority:'Normal',source:'',manual:true}
 const select=(id,label,values,value)=>'<label>'+label+'<select id="'+id+'">'+values.map(x=>'<option '+(value===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
 modal(old?'Edit task':'New task',`
 <label>Task title<input required id=taskTitle maxlength=180 value="${esc(t.title||'')}" placeholder="What needs doing?"></label>
 <div class=editFields>
 ${select('taskArea','Area',['Academic','Placement','Study','Portfolio','Personal'],taskArea(t))}
 ${select('taskType','Category',['Assignment','Exam','Admin','Project','Practice','Reading','Other'],t.type)}
 ${select('taskPriority','Priority',['Normal','High','Low'],t.priority)}
 <label>Estimated minutes<input type=number min=1 max=10080 id=minutes value="${t.minutes||''}"></label>
 <label>Due date (optional)<input type=date id=taskDate value="${t.date||''}"></label>
 <label>Time (optional)<input type=time id=taskTime value="${t.time||''}"></label></div>
 <label>Source link (optional)<input type=url pattern="https?://.+" id=taskLink value="${esc(t.link||'')}" placeholder="https://…"></label>
 <small>Leave the date empty to keep this task unscheduled.</small>
 <p><button class=primary>Save task</button></p>`,()=>{
  const item={...t,title:$('taskTitle').value.trim(),area:$('taskArea').value,type:$('taskType').value,priority:$('taskPriority').value,minutes:Number($('minutes').value),date:$('taskDate').value,time:$('taskTime').value,link:$('taskLink').value.trim()}
  if(!item.title)return $('taskTitle').focus()
  if(item.time&&!item.date)return alert('Choose a date or clear the time.')
  if(item.date&&(!old||old.date!==item.date||old.time!==item.time)&&!confirm('Confirm deadline '+item.date+' '+item.time+'?'))return
  const task=revise(old,item)
  task.done=!!old?.done
  data.tasks[i??data.tasks.length]=task
  save()
  if(!old){view(1);resetFilters();$('area').value=item.area;render()}
 })
}
function drawAllocation(open){
 const areas=['Academic','Placement','Study','Portfolio','Personal']
 const colors=['#8060ee','#ec9259','#30b39a','#569aea','#eb7b9a']
 const total=open.reduce((sum,t)=>sum+(t.minutes||0),0)
 if(!total){$('allocation').innerHTML='<p>Add time estimates to see your workload by area.</p>';return}
 let angle=0
 const stops=[],labels=[]
 areas.forEach((area,i)=>{
  const minutes=open.filter(t=>taskArea(t)===area).reduce((sum,t)=>sum+(t.minutes||0),0)
  if(!minutes)return
  const next=angle+minutes*360/total
  stops.push(colors[i]+' '+angle+'deg '+next+'deg')
  angle=next
  labels.push('<p><i style="background:'+colors[i]+'"></i>'+area+'<b>'+minutes+'m</b></p>')
 })
 $('allocation').innerHTML='<div class=ring style="background:conic-gradient('+stops.join(',')+')"><span>'+Math.floor(total/60)+'h '+total%60+'m<small>estimated</small></span></div><div>'+labels.join('')+'</div>'
}
