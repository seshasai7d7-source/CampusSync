const tracks={
 'Software developer':['Explain OS scheduling and SQL joins','Build and test a small API','Design a URL shortener'],
 'Frontend developer':['Explain event bubbling and accessibility','Build a responsive search interface','Measure and improve rendering time'],
 'Data analyst':['Write joins and window functions','Clean a dataset and chart findings','Present a business recommendation']
}
const resumeChecks=['Verify contact details and links','Tailor skills to the role','Add evidence for each project','Describe outcomes accurately','Proofread and export a readable PDF']
const mockQuestions={
 Technical:['Talk through an algorithm and its complexity.','How would you isolate a slow request?','Explain a trade-off in your latest project.'],
 Behavioural:['Describe a disagreement and how you resolved it.','When did feedback change your approach?','Tell me about a missed goal and what you learned.'],
 'Project review':['What problem did you choose and why?','Show one important implementation decision.','What would you change with another week?']
}
function placementDraft(config,tasks,start){
 const {role,target,hours,level}=config
 const day=86400000
 const span=Math.floor((Date.parse(target)-Date.parse(start))/day)+1
 if(!Number.isFinite(span)||span<1||span>366||!(hours>=1&&hours<=60)||!Object.hasOwn(tracks,role))throw Error('Choose a target within the next 366 days and 1–60 hours per week.')
 const weeks=Array.from({length:Math.ceil(span/7)},(_,i)=>{
  const days=Math.min(7,span-i*7)
  const date=new Date(Date.parse(start)+(i*7+days-1)*day).toISOString().slice(0,10)
  return {date,free:Math.floor(hours*60*days/7)}
 })
 for(const t of tasks){
  if(t.area!=='Placement'||t.done||!t.date)continue
  const w=weeks[Math.floor((Date.parse(t.date)-Date.parse(start))/day/7)]
  if(w&&t.date<=target)w.free=Math.max(0,w.free-(t.minutes||0))
 }
 const topics=level==='Foundation'?['Arrays','Hash maps','Two pointers']:['Trees','Graphs','Dynamic programming']
 const items=[
  ...topics.map(topic=>['dsa','Solve a problem on '+topic,45,topic]),
  ['core',tracks[role][0],60],['project',tracks[role][1],120],['core',tracks[role][2],60],
  ['resume','Review résumé for '+role,30],['mock','Practice a technical interview for '+role,45]
 ]
 return items.flatMap(([kind,title,minutes,topic])=>{
  const key=kind+'-'+title
  if(tasks.some(t=>t.placementKey===key))return []
  const week=weeks.findIndex(w=>w.free>=minutes)
  if(week>=0)weeks[week].free-=minutes
  return [{kind,title,minutes,topic,placementKey:key,date:weeks[week]?.date||'',week:week+1}]
 }).sort((a,b)=>(a.week||99)-(b.week||99))
}
if(typeof module!=='undefined')module.exports={placementDraft}
function placementTask(t){
 const {week,...fields}=t
 return revise(null,{manual:true,area:'Placement',type:'Practice',priority:'Normal',time:'',date:'',source:'',...fields})
}
function hubTasks(){
 return data.tasks.map((t,i)=>({...t,i})).filter(t=>t.area==='Placement')
}
function hubMetric(title,value,detail){
 return '<div><small>'+title+'</small><b>'+value+'</b><small>'+detail+'</small></div>'
}
function placementRow(t){
 const actions={dsa:'Log attempt',mock:'Practice',company:'Prep notes'}
 const attempts=t.attempts||[]
 const label=[t.topic||t.format,t.date||'Unscheduled',t.time,t.minutes?t.minutes+' min':'',attempts.length?attempts.length+' attempts · '+attempts.at(-1).result:''].filter(Boolean).join(' · ')
 return '<div class="line row"><input aria-label="Complete '+esc(t.title)+'" type=checkbox '+(t.done?'checked':'')+' onchange="setCompletion(data,data.tasks['+t.i+'],this.checked);save()"><button class="task '+(t.done?'done':'')+'" onclick="details('+t.i+')">'+esc(t.title)+'<small>'+esc(label)+'</small></button>'+(Object.hasOwn(actions,t.kind)?'<button onclick="practice('+t.i+')">'+actions[t.kind]+'</button>':'')+'</div>'
}
function drawHub(){
 const all=hubTasks()
 const done=all.filter(t=>t.done).length
 const dsa=all.filter(t=>t.kind==='dsa'),attempts=dsa.flatMap(t=>t.attempts||[])
 const mocks=all.filter(t=>t.kind==='mock'),companies=all.filter(t=>t.kind==='company')
 const p=data.placement||{},checks=p.checks||[]
 const ready=resumeChecks.filter((_,i)=>checks.includes(i)).length
 const list=(tasks,empty)=>tasks.map(placementRow).join('')||'<p>'+empty+'</p>'
 $('hubStats').innerHTML=hubMetric('Placement tasks',done+' / '+all.length,'Completed')+
 hubMetric('DSA practice',attempts.length,'Attempts · '+dsa.filter(t=>!t.done&&t.attempts?.length).length+' to revisit')+
 hubMetric('Mock interviews',mocks.filter(t=>t.done).length+' / '+mocks.length,'Completed')+
 hubMetric('Résumé',ready+' / '+resumeChecks.length,'Checks passed')
 $('roadHeading').textContent=p.role||'Your placement roadmap'
 $('roadNote').textContent=p.role?p.level+' · '+p.hours+' h/week · Target '+p.target:'Choose a role, starting level and weekly time budget to preview a roadmap.'
 $('roadProgress').max=all.length||1
 $('roadProgress').value=done
 $('milestones').innerHTML=list(all.filter(t=>!['dsa','mock','company'].includes(t.kind)),'Core topics and projects will appear here.')
 $('problems').innerHTML=list(dsa,'Add a problem to track attempts and revision topics.')
 $('companies').innerHTML=list(companies,'Use a job posting to plan the skills and interview rounds to prepare for.')
 $('interviews').innerHTML=list(mocks,'Schedule an interview or practice with guided prompts.')
 $('readiness').innerHTML=resumeChecks.map((label,i)=>'<label class="resumeItem"><input type=checkbox '+(checks.includes(i)?'checked':'')+' onchange="resumeToggle('+i+',this.checked)">'+label+'</label>').join('')
}
function resumeToggle(i,on){
 const p=data.placement??={}
 const checks=new Set(p.checks||[])
 if(on)checks.add(i);else checks.delete(i)
 p.checks=[...checks]
 save()
}
function roadmap(){
 const current=data.placement||{}
 const options=(values,v)=>values.map(x=>'<option '+(x===v?'selected':'')+'>'+x+'</option>').join('')
 const now=new Date(),start=localDay(now)
 now.setDate(now.getDate()+27)
 modal('Plan your preparation','<label>Target role<select id=role>'+options(Object.keys(tracks),current.role)+'</select></label><label>DSA level<select id=level>'+options(['Foundation','Intermediate'],current.level)+'</select></label><label>Target date<input id=goal required type=date min="'+start+'" value="'+(current.target>=start?esc(current.target):localDay(now))+'"></label><label>Available hours per week<input type=number id=hours required min=1 max=60 value="'+(current.hours||4)+'"></label><small>Each week starts on the same weekday as today. Existing dated placement work uses part of the budget.</small><p id=planError></p><button class=primary>Preview plan</button>',()=>{
  const config={role:$('role').value,level:$('level').value,target:$('goal').value,hours:Number($('hours').value)}
  let items
  try{items=placementDraft(config,data.tasks,start)}catch(e){$('planError').textContent=e.message;return}
  const overflow=items.filter(t=>!t.date).reduce((n,t)=>n+t.minutes,0)
  modal('Confirm roadmap','<p>'+items.length+' new tasks · Existing milestones stay unchanged.</p>'+
   (overflow?'<article>'+overflow+' min unscheduled. These tasks do not fit the remaining weekly slots.</article>':'')+
   items.map((t,i)=>'<label class=resumeItem><input type=checkbox checked id=pick'+i+'><span>'+esc(t.title)+'<small>'+(t.week?'Week '+t.week+' · Due '+t.date:'Unscheduled')+' · '+t.minutes+' min</small></span></label>').join('')+
   '<p><button class=primary>Confirm selected tasks and dates</button> <button type=button onclick="roadmap()">Back</button></p>',()=>{
    data.placement={...data.placement,...config}
    for(const [i,t] of items.entries())if($('pick'+i).checked)data.tasks.push(placementTask(t))
    save()
   })
 })
}
function addPlacement(kind){
 const label={dsa:'Problem name',company:'Company and role',mock:'Interview title'}[kind]
 const extra=kind==='mock'?'<label>Interview format<select id=format>'+Object.keys(mockQuestions).map(x=>'<option>'+x+'</option>').join('')+'</select></label>':
  kind==='dsa'?'<label>Topic<input required id=topic maxlength=100 placeholder="e.g. Binary search"></label>':
  '<label>Required skills and rounds<textarea required id=brief maxlength=3000 placeholder="Paste relevant requirements from the job description"></textarea></label>'
 modal(label,'<label>'+label+'<input id=entryTitle required maxlength=120></label>'+extra+
  '<label>Source link (optional)<input type=url id=entryLink pattern="https?://.+" placeholder="https://…"></label>'+
  '<div class=editFields><label>Date (optional)<input type=date id=entryDate></label><label>Time (optional)<input type=time id=entryTime></label></div>'+
  '<label>Estimated minutes<input type=number min=1 max=10080 required id=entryMinutes value=45></label><button class=primary>Save task</button>',()=>{
   const title=$('entryTitle').value.trim(),date=$('entryDate').value,time=$('entryTime').value
   if(!title||(!date&&time))return alert('Enter a title and include a date for a timed task.')
   const item={kind,title,date,time,link:$('entryLink').value,minutes:Number($('entryMinutes').value)}
   if(kind==='mock')item.format=$('format').value
   if(kind==='dsa')item.topic=$('topic').value.trim()
   if(kind==='company')item.source=$('brief').value
   const clashes=conflicts(item,data.tasks).map(c=>c.reason+' · '+c.title)
   if((date||clashes.length)&&!confirm([...clashes,'Confirm '+title+' '+date+' '+time+'?'].join('\n')))return
   data.tasks.push(placementTask(item));save()
  })
}
function practice(i){
 const t=data.tasks[i],company=t.kind==='company',mock=t.kind==='mock'
 const prompts=mock?mockQuestions[t.format||'Technical']:company?companyPrompts(t.source):[]
 const outcomes=mock?['Repeat','Completed']:company?['Preparing','Ready']:['Revisit','Solved with help','Solved independently']
 modal(mock?'Mock interview':company?'Company preparation':'DSA practice',
 '<h3>'+esc(t.title)+'</h3>'+(company?'<article>'+esc(t.source)+'</article>':'')+
 (prompts.length?'<ol>'+prompts.map(q=>'<li>'+q+'</li>').join('')+'</ol>':'<small>'+esc(t.topic)+'</small>')+
 (t.attempts||[]).map(a=>'<article>'+esc(a.date+' · '+a.result+' · '+a.minutes+' min\n'+a.notes)+'</article>').join('')+
 '<label>Outcome<select id=outcome>'+outcomes.map(x=>'<option>'+x+'</option>').join('')+'</select></label>'+
 '<label>Minutes spent<input type=number min=1 max=1440 required id=spent value=30></label><label>Notes and next steps<textarea maxlength=2000 id=feedback></textarea></label>'+
 '<p>Only “'+outcomes.at(-1)+'” marks the task complete. Other outcomes keep it open for review.</p><button class=primary>Log session</button>',()=>{
  const result=$('outcome').value
  t.attempts=[...(t.attempts||[]),{date:localDay(new Date()),result,minutes:Number($('spent').value),notes:$('feedback').value}]
  logMetric(data,{practice:Number($('spent').value),attempts:1})
  setCompletion(data,t,result===outcomes.at(-1))
  save()
 })
}

function companyPrompts(brief){
 const prompts=[
  [/\b(sql|database|postgresql|mysql)\b/i,'Write a join and explain how you would check for duplicate rows.'],
  [/\b(react|frontend|javascript|typescript|css)\b/i,'Walk through a UI interaction, including keyboard access and error states.'],
  [/\b(api|backend|node|spring|rest)\b/i,'Design an API endpoint and explain validation, failure handling and tests.'],
  [/\b(dsa|algorithms|coding)\b/i,'Solve a timed coding problem and explain its time and space costs.'],
  [/\b(data|analytics|dashboard|excel)\b/i,'Explain one metric, how you checked it and the decision it informed.'],
  [/\b(hr|behavioural|behavioral)\b/i,'Prepare a short story about a setback and the result of your response.']
 ].filter(([pattern])=>pattern.test(brief)).map(([,prompt])=>prompt)
 return [...prompts,...brief.split(/[,;\n]/).map(x=>x.trim()).filter(Boolean).slice(0,4).map(x=>'Prepare an example for “'+x.slice(0,90)+'”.'),'Write a question about this role for the interviewer.']
}
if(typeof module!=='undefined')module.exports.companyPrompts=companyPrompts
