const $=id=>document.getElementById(id), esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const now=new Date(),fmt=d=>d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
$('today').textContent=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
function sample(){
 return {tasks:['Database lab report','Algorithms midterm','Project proposal','Course registration'].map((title,i)=>{
 let d=new Date();d.setDate(d.getDate()+[1,3,5,8][i])
 return revise(null,{title,date:d.toLocaleDateString('sv-SE'),time:'17:00',type:['Assignment','Exam','Project','Admin'][i],source:title+' deadline is '+fmt(d)+' at 5 PM.'})
 }),classes:[['Algorithms',18,20],['Databases',14,18],['Computer Networks',16,19]]}
}
let demoMode=localStorage.csMode!=='personal',data
function toggle(){demoMode=!demoMode;localStorage.csMode=demoMode?'demo':'personal';load()}
function load(){data=JSON.parse(localStorage[demoMode?'csDemo':'csPersonal']||'null')||(demoMode?sample():{tasks:[],classes:[]});render()}
function save(){localStorage[demoMode?'csDemo':'csPersonal']=JSON.stringify(data);$('box').close();render()}
function render(){
 $('demo').textContent=demoMode?'Exit demo':'Try demo'
 $('statusText').textContent=(demoMode?'Demo workspace · Sample records · Exit demo to start your planner':'Personal planner')+' · Saved only in this browser'
 let open=data.tasks.filter(t=>!t.done)
 $('count').textContent=open.length
 $('summary').textContent=data.tasks.length-open.length
 const total=data.classes.reduce((n,c)=>n+c[2],0)
 $('average').textContent=total?Math.round(data.classes.reduce((n,c)=>n+c[1],0)*100/total)+'%':'—'
 $('list').innerHTML=data.tasks.map((t,i)=>({...t,i})).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).filter(t=>[!t.done,t.done,true][$('filter').selectedIndex]).map(t=>{
 let d=new Date(t.date+'T'+(t.time||'23:59')),late=!t.done&&d<new Date()
 return '<div class="line row"><input type=checkbox aria-label="Completed" '+(t.done?'checked':'')+' onchange="data.tasks['+t.i+'].done=this.checked;save()"><button class="task '+(t.done?'done':'')+'" onclick="details('+t.i+')">'+esc(t.title)+'<small>'+(late?'Overdue · ':'')+fmt(d)+' '+t.time+(t.history.length?' · Revised':'')+'</small></button><em class="'+(late?'hot':t.type)+'">'+t.type+'</em></div>'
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
 modal('Notice history',[t,...t.history].map(v=>'<article>'+esc(v.title)+' · '+v.date+' '+v.time+'\n'+esc(v.source)+'</article>').join('')+'<button class=primary>Revise task</button> <button type=button id=remove>Delete</button>',()=>notice(i))
 $('remove').onclick=()=>{if(confirm('Delete task and history?')){data.tasks.splice(i,1);save()}}
}
function notice(i){
 const old=data.tasks[i]
 modal('Smart Inbox','<p>Import one announcement. Files stay on this device.</p><label id=drop><input type=file id=upload accept="image/png,image/jpeg,image/webp,application/pdf"><b>Choose a file or drop it here</b><small>Screenshot or PDF · 12 MB · 10 pages</small></label><small id=info role=status>English OCR · Only confirmed text is saved.</small><label>Announcement<textarea required id=source placeholder="Paste a screenshot or type your notice here…"></textarea></label><button class=primary id=review>Review deadline →</button>',()=>{
 let source=$('source').value.trim()
 if(!source)return
 let {date,time,title,type}=suggest(source)
 title=old?.title||title
 let match=i??data.tasks.findIndex(t=>t.title.toLowerCase()===title.toLowerCase())
 modal('Check against the source','<article>'+esc(source)+'</article><small>'+(date?'Verify the date and time.':'No single clear date. Choose one manually.')+' Missing years default to this year. Enter unclear dates manually.</small><label>Save as<select id=target><option value="-1">New task</option>'+data.tasks.map((t,j)=>'<option value="'+j+'" '+(match===j?'selected':'')+'>Replace '+esc(t.title)+' · '+t.date+' '+t.time+'</option>').join('')+'</select></label><label>Task<input required id=title value="'+esc(title)+'"></label><label>Category<select id=type>'+['Assignment','Exam','Project','Admin'].map(x=>'<option '+((old?.type||type)===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label><div class=line><label>Date<input required type=date id=date value="'+date+'"></label><label>Time (optional)<input type=time id=time value="'+time+'"></label></div><button class=primary>Confirm deadline</button>',()=>{
 let j=+$('target').value,item={source}
 for(let k of ['title','date','time','type'])item[k]=$(k).value.trim()
 if(j>=0&&!confirm('Replace '+data.tasks[j].date+' with '+item.date+' and reopen this task?'))return
 data.tasks[j<0?data.tasks.length:j]=revise(data.tasks[j],item)
 $('filter').selectedIndex=0;save()
 })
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
 document.querySelector('.grid').classList.toggle('single',index!==0)
 document.querySelector('.grid>section').hidden=index===2
 document.querySelector('aside').hidden=index===1
 $('heading').textContent=['Academic overview','My deadlines','My attendance'][index]
}
view(0)
