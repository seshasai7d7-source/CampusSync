const trackerFields=['completed','study','practice','attempts','cards','answers','correct']
function activityDay(date){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
function offsetDate(date,n){
 return new Date(date.getFullYear(),date.getMonth(),date.getDate()+n,12)
}
function logMetric(planner,changes,day=activityDay(new Date())){
 const log=planner.activity??={}
 const entry=log[day]??={}
 for(const key of trackerFields)if(changes[key])entry[key]=Math.max(0,(entry[key]||0)+changes[key])
}
function setCompletion(planner,task,done,day=activityDay(new Date())){
 if(!!task.done===done)return
 if(done){
  task.completedOn=day
  logMetric(planner,{completed:1},day)
 }else{
  if(task.completedOn)logMetric(planner,{completed:-1},task.completedOn)
  delete task.completedOn
 }
 task.done=done
}
function weekly(planner,now=new Date(),offset=0){
 const monday=offsetDate(now,offset*7-(now.getDay()+6)%7)
 const days=Array.from({length:7},(_,i)=>{
  const date=activityDay(offsetDate(monday,i))
  const entry=planner.activity?.[date]||{}
  const values=Object.fromEntries(trackerFields.map(k=>[k,entry[k]||0]))
  return {date,...values,minutes:values.practice+values.study}
 })
 const totals=Object.fromEntries([...trackerFields,'minutes'].map(k=>[k,days.reduce((n,d)=>n+d[k],0)]))
 const active=days.filter(d=>d.minutes||d.completed||d.cards||d.answers)
 const best=days.reduce((a,b)=>a.minutes>=b.minutes?a:b)
 return {days,totals,active:active.length,best:best.minutes?best:null,start:days[0].date,end:days[6].date}
}
function reportText(w){
 const t=w.totals
 return ['CampusSync · Weekly report',w.start+' to '+w.end,'','Active days: '+w.active+' / 7','Completed tasks: '+t.completed,
  'Study minutes: '+t.study,'Placement minutes: '+t.practice,'Placement attempts: '+t.attempts,
  'Flashcard ratings: '+t.cards,'Quiz answers correct: '+t.correct+' / '+t.answers,
  w.best?'Most logged time: '+w.best.date+' ('+w.best.minutes+' min)':'No timed sessions logged.',
  '','Only recorded activity is included. Earlier work is not estimated.'].join('\n')
}
function insights(planner,now=new Date()){
 const open=[],behind=[],dueCards=[]
 const today=activityDay(now)
 planner.tasks.forEach((t,i)=>{
  if(!t.done&&t.date)open.push({i,due:new Date(t.date+'T'+(t.time||'23:59')),title:t.title})
 })
 open.sort((a,b)=>a.due-b.due)
 planner.classes.forEach(([name,a,b,target=75],i)=>{
  if(b&&100*a<b*target)behind.push({name,i,target,percent:Math.floor(a/b*100)})
 })
 for(const [index,lesson] of (planner.lessons||[]).entries())lesson.cards.forEach((c,i)=>{
  if(c.due&&c.due<=today)dueCards.push({index,i,date:c.due})
 })
 dueCards.sort((a,b)=>a.date.localeCompare(b.date))
 const urgent=open.filter(t=>t.due-now<=(planner.automation?.hours||24)*3600000)
 const placement=planner.tasks.filter(t=>t.area==='Placement')
 const retry=placement.find(t=>!t.done&&t.kind==='dsa'&&t.attempts?.length)
 const projects=planner.portfolio?.projects||[]
 const ready=planner.tasks.find(t=>t.done&&(t.type==='Project'||t.area==='Portfolio')&&!projects.some(p=>p.title===t.title))
 return {urgent,behind,dueCards,placement,retry,projects,ready}
}
function ruleEvents(planner,now=new Date()){
 const opts=planner.automation
 if(!opts)return []
 const events=[],day=activityDay(now)
 if(opts.weekly){
  const w=weekly(planner,now,-1)
  if(w.active)events.push({key:'week-'+w.start,text:'Last week · '+w.totals.completed+' tasks completed · '+w.totals.minutes+' min logged · Open Analytics for the report.'})
 }
 const s=insights(planner,now)
 if(opts.focus&&s.urgent.length)events.push({key:'focus-'+day,text:'Deadline watch · '+s.urgent.length+' overdue or due within '+opts.hours+' hours.'})
 if(opts.reviews&&s.dueCards.length)events.push({key:'revision-'+day,text:'Study Assistant · '+s.dueCards.length+' cards ready to revisit.'})
 if(opts.attendance&&s.behind.length)events.push({key:'attendance-'+day,text:'Attendance · '+s.behind.length+' courses below target.'})
 return events
}
if(typeof module!=='undefined')module.exports={weekly,logMetric,setCompletion,reportText,insights,ruleEvents}
let reportOffset=0
function shiftReport(change){
 reportOffset=Math.min(0,reportOffset+change)
 drawAnalytics()
}
function downloadReport(){
 const w=weekly(data,new Date(),reportOffset)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([reportText(w)],{type:'text/plain;charset=utf-8'}))
 a.download='CampusSync-week-'+w.start+'.txt'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function rulesDialog(){
 const opts=data.automation||{}
 const rules=[['queue','Build a focus block on Overview'],['weekly','Weekly recap on Monday or next visit'],['focus','Overdue and upcoming deadlines'],['reviews','Flashcards due for review'],['attendance','Courses below attendance target']]
 modal('Automation settings','<p>Enable in-app alerts for this workspace. Checks run while the app is open and on return. Dismissed daily alerts reset tomorrow.</p>'+
 rules.map(([key,label])=>'<label class=resumeItem><input type=checkbox id="auto_'+key+'" '+(opts[key]?'checked':'')+'>'+label+'</label>').join('')+
 '<label>Focus block in minutes<input id=budgetFocus type=number required min=5 max=480 value="'+(opts.budget||60)+'"></label><label>Deadline window<select id=watchHours>'+[6,12,24,48,72].map(h=>'<option value="'+h+'" '+((opts.hours||24)===h?'selected':'')+'>'+h+' hours</option>').join('')+'</select></label><p>Desktop alerts follow your calendar permission. No tasks or dates are changed.</p><button class=primary>Save automations</button>',()=>{
  data.automation={hours:Number($('watchHours').value),budget:Number($('budgetFocus').value)}
  for(const [k] of rules)data.automation[k]=$('auto_'+k).checked
  save()
 })
}
function drawAnalytics(){
 const now=new Date(),w=weekly(data,now,reportOffset),t=w.totals,s=insights(data,now)
 $('rangeLabel').textContent=fmt(new Date(w.start+'T12:00'))+' – '+fmt(new Date(w.end+'T12:00'))
 $('laterWeek').disabled=reportOffset===0
 $('weeklyNumbers').innerHTML=[['Tasks finished',t.completed],['Logged time',durationLabel(t.minutes)],['Active days',w.active+' / 7'],['Quiz accuracy',t.answers?Math.round(100*t.correct/t.answers)+'%':'—']].map(([label,value])=>'<div><small>'+label+'</small><b>'+value+'</b></div>').join('')
 const max=Math.max(...w.days.map(d=>d.minutes),1)
 $('activityBars').innerHTML=w.days.map((d,i)=>'<div><small>'+d.minutes+'m</small><div class=barTrack title="'+d.study+' study minutes · '+d.practice+' placement minutes"><div style="height:'+100*d.practice/max+'%"></div><div style="height:'+100*d.study/max+'%"></div></div><small>'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]+'</small></div>').join('')
 $('weekDetail').textContent='Study '+durationLabel(t.study)+' · Placement '+durationLabel(t.practice)+' · '+t.attempts+' practice '+(t.attempts===1?'attempt':'attempts')+' · '+t.cards+' card ratings · '+(t.answers?t.correct+'/'+t.answers+' quiz answers correct':'No quiz answers yet')
 $('peak').textContent=w.best?'Most time logged on '+fmt(new Date(w.best.date+'T12:00'))+' · '+durationLabel(w.best.minutes):'Log a study session or placement attempt to populate the chart.'
 const tips=[]
 function tip(title,why,action,run){tips.push({title,why,action,run})}
 if(s.urgent.length){
  const item=s.urgent[0]
  tip(item.title,(item.due<now?'Overdue':'Due soon')+' · '+fmt(item.due)+' · '+data.tasks[item.i].time,'Review task',()=>details(item.i))
 }
 const plan=studyPlan(data.tasks,data.study,now)
 if(data.study&&plan.gaps.length)tip('Rebalance your study week',durationLabel(plan.required-plan.planned)+' does not fit before the cutoffs or within seven days.','Review plan',()=>view(4))
 if(s.behind.length){
  const c=s.behind[0]
  tip(c.name+' attendance',c.percent+'% against a '+c.target+'% target. '+attendanceAdvice(...data.classes[c.i].slice(1))+'.','Update course',()=>course(c.i))
 }
 if(s.dueCards.length){
  const c=s.dueCards[0]
  tip('Review '+s.dueCards.length+' flashcards','Oldest review due '+c.date+' · '+data.lessons[c.index].title,'Start review',()=>{view(6);chooseLesson(c.index);cardIndex=c.i;tabLesson(2)})
 }
 const weak=(data.lessons||[]).findIndex(doc=>{
  const [score,total]=String(doc.lastScore||'').split('/').map(Number)
  return total>0&&score/total<.7
 })
 if(weak>=0)tip('Revisit '+data.lessons[weak].title,'Last quiz: '+data.lessons[weak].lastScore+' correct. Try the cards before another quiz.','Open cards',()=>{view(6);chooseLesson(weak);tabLesson(2)})
 if(s.retry)tip('Retry '+s.retry.title,'Your last attempt still needs practice.','Log attempt',()=>practice(s.retry.i))
 if(s.ready)tip('Showcase '+s.ready.title,'Completed work without a matching project title.','Draft project',()=>editPortfolio(undefined,{title:s.ready.title}))
 if(plan.missing.length)tip('Estimate your workload',plan.missing.length+' open study items have no estimate.','Add estimate',()=>editTask(plan.missing[0].i))
 $('suggestions').innerHTML=tips.map((item,i)=>'<div class=row><b>'+esc(item.title)+'</b><p>'+esc(item.why)+'</p><button data-tip="'+i+'">'+item.action+' →</button></div>').join('')||'<p>No urgent recommendations. Add tasks or log practice to get started.</p>'
 $('suggestions').querySelectorAll('button').forEach(b=>b.onclick=tips[Number(b.dataset.tip)].run)
 const open=data.tasks.filter(t=>!t.done)
 $('snapshotMetrics').innerHTML=[
  ['Tasks',open.length+' open · '+durationLabel(open.reduce((n,t)=>n+remainingMinutes(t),0))+' estimated',1],
  ['Attendance',s.behind.length+' below target · '+data.classes.length+' courses',2],
  ['Study plan',data.study?durationLabel(plan.planned)+' scheduled over seven days':'Set study hours',4],
  ['Placement',s.placement.filter(t=>t.done).length+' / '+s.placement.length+' completed',5],
  ['Study Assistant',(data.lessons||[]).length+' lectures · '+s.dueCards.length+' cards due',6],
  ['Portfolio',s.projects.filter(p=>p.selected).length+' / '+s.projects.length+' selected for export',7]
 ].map(([label,info,i])=>'<button onclick="view('+i+')">'+label+'<small>'+info+'</small></button>').join('')
 const prior=weekly(data,now,reportOffset-1)
 const comparableDays=reportOffset===0?(now.getDay()||7):7
 const baseline=prior.days.slice(0,comparableDays).reduce((sum,d)=>sum+d.minutes,0)
 const delta=t.minutes-baseline
 $('weekTrend').textContent=baseline?(!delta?'The same logged time as':durationLabel(Math.abs(delta))+(delta>0?' more':' less')+' than')+' the same days last week.':'No logged time for the same days last week.'
 const enabled=['weekly','focus','reviews','attendance','queue'].filter(k=>data.automation?.[k]).length
 $('autoSettings').textContent='Automations · '+enabled+' on'
}
function focusQueue(planner,now=new Date()){
 const options=planner.automation
 if(!options?.queue)return []
 let left=options.budget
 const cutoff=now.getTime()+options.hours*3600000
 const priority=t=>t.priority==='High'?0:t.priority==='Low'?2:1
 const result=[]
 const list=planner.tasks.map((t,i)=>({i,title:t.title,minutes:(t.minutes||0)-(t.studied||0),
  when:t.date?new Date(t.date+'T'+(t.time||'23:59')).getTime():Infinity,priority:priority(t)}))
  .filter(t=>!planner.tasks[t.i].done&&t.minutes>0)
 list.sort((a,b)=>Number(b.when<=cutoff)-Number(a.when<=cutoff)||a.priority-b.priority||a.when-b.when||a.minutes-b.minutes)
 for(const t of list){
  if(t.minutes>left)continue
  result.push(t);left-=t.minutes
  if(result.length===3)break
 }
 return result
}
if(typeof module!=='undefined')module.exports.focusQueue=focusQueue
function renderFocus(){
 const panel=$('focusQueue')
 panel.hidden=!data.automation?.queue||$('workload').hidden||document.querySelector('.grid').hidden
 if(panel.hidden){panel.replaceChildren();return}
 const list=focusQueue(data)
 panel.innerHTML='<div class=line><h2>Next focus block</h2><button onclick="rulesDialog()">'+data.automation.budget+' min budget</button></div><p>Up to three open tasks that fit, prioritizing deadlines and high priority.</p>'+
 (list.length?list.map(t=>'<button onclick="details('+t.i+')">'+esc(t.title)+' · '+t.minutes+' min</button>').join(' '):'<small>No estimated tasks fit. Add estimates or increase the budget.</small>')
}
