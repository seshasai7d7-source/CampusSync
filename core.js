function extract(s,year=new Date().getFullYear()){
 const dates=[...s.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})(?:,?\s+(\d{4}))?\b/gi)].map(([,d,m,y])=>{
 const i='january february march april may june july august september october november december'.split(' ').findIndex(x=>[x,x.slice(0,3)].includes(m.toLowerCase()))
 if(i<0||!+d||new Date(y||year,i,+d).getMonth()!=i)return ''
 return [y||year,String(i+1).padStart(2,'0'),d.padStart(2,'0')].join('-')
 }).filter(Boolean)
 for(const [,d,m,y] of s.matchAll(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{4})\b/g)){
  if(+d>12&&+m>0&&+m<=12&&new Date(+y,+m-1,+d).getDate()===+d)
   dates.push(y+'-'+m.padStart(2,'0')+'-'+d)
  else dates.push('')
 }
 const times=[...s.matchAll(/\b(?:(?:1[0-2]|0?[1-9])(?::[0-5]\d)?\s*(?:am|pm)|(?:[01]?\d|2[0-3]):[0-5]\d)\b/gi)]
 const clock=times.length===1?times[0][0]:''
 const t=clock.match(/\b(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i)
 return {date:dates.length===1?dates[0]:'',time:t?String(+t[1]%12+12*(t[3].toLowerCase()==='pm')).padStart(2,'0')+':'+(t[2]||'00'):clock.padStart(clock?5:0,'0')}
}
function revise(old,item){
 return {...item,done:false,history:old?[old,...old.history].map(({history,...entry})=>entry):[]}
}
if(typeof module!='undefined')module.exports={extract,revise}

function suggest(source){
 const lines=source.split(/\n/).map(x=>x.trim()).filter(Boolean)
 const subject=lines.find(x=>/^(subject|sub)\s*[:–-]/i.test(x))
 const line=subject||lines.find(x=>! /^(notice|circular|announcement|dear students)[,:!]?$|^date\s*:/i.test(x))||source
 const title=line.replace(/^(subject|sub)\s*[:–-]\s*/i,'').split(/\s+(?:due|deadline|by|on|closes|scheduled)\b/i)[0].slice(0,80)
 const type=/\b(registration|fees?|register|admission)\b/i.test(title)?'Admin':
  /\b(exam(?:ination)?s?|midterm|quiz|test|assessment)\b/i.test(source)?'Exam':
  /\b(project|capstone)\b/i.test(source)?'Project':'Assignment'
 return {...extract(source),title,type}
}
if(typeof module!='undefined')module.exports.suggest=suggest

// Bernoulli naive Bayes trained on synthetic examples, no student records.
const examples={
 High:['mandatory final exam','urgent last chance','compulsory registration','must submit today','final warning overdue fees','required midterm examination','critical deadline no extension'],
 Normal:['assignment due','submit lab report','project proposal','registration closes','course work submission','presentation schedule','homework deadline'],
 Low:['optional workshop','voluntary seminar','recommended reading','optional practice quiz','social event','extra credit','club meetup']
}
const tokens=s=>new Set(s.toLowerCase().match(/[a-z]+/g)||[])
const training=Object.entries(examples).map(([label,rows])=>[label,rows.map(tokens)])
const vocabulary=new Set(training.flatMap(([,docs])=>docs.flatMap(d=>[...d])))
function priority(text,date,time,now=new Date()){
 const hours=(new Date(date+'T'+(time||'23:59'))-now)/3600000
 if(hours<=48)return 'High'
 const words=tokens(text)
 if(![...words].some(w=>vocabulary.has(w)))return 'Normal'
 let best=-Infinity,result='Normal'
 for(const [label,rows] of training){
  let score=0
  for(const word of vocabulary){
   const p=(1+rows.filter(d=>d.has(word)).length)/(rows.length+2)
   score+=Math.log(words.has(word)?p:1-p)
  }
  if(score>best){best=score;result=label}
 }
 return result
}
function analyze(source,now=new Date()){
 const parts=source.split(/\n+|;|[.!?]\s+|,?\s+and\s+(?=[^,.\n]*\b(?:due|by|closes|on)\b)/i).map(x=>x.trim()).filter(Boolean)
 const audience=/\b(?:eligible|eligibility|students?|batch|sem(?:ester)?|year|branch|section|cgpa|gpa|backlogs?|[1-6](?:st|nd|rd|th)[ -]year|final[ -]year|cse|ece|eee|btech)\b/i
 const dates=/\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b(?:,?\s+\d{4})?|\d{1,2}[/-]\d{1,2}[/-]\d{4})\b/gi
 const qualifiers=parts.filter(part=>audience.test(part)&&!part.match(dates))
 const globalScope=qualifiers.length===1?qualifiers[0]:''
 let scope='',previous='',items=[]
 for(const part of parts){
  const hits=[...part.matchAll(dates)]
  if(!hits.length){
   if(audience.test(part))scope=scope&&audience.test(previous)?scope+' · '+part:part
   previous=part
   continue
  }
  if(/^date\s*:|^issued\b/i.test(part)&&parts.length>1)continue
  const revised=/\b(?:extended|postponed|rescheduled|changed|moved)\b/i.test(part)&&hits.length===2&&/\bto\b/i.test(part.slice(hits[0].index,hits[1].index))
  const segments=part.split(/,\s+(?=[a-z][^,]*\b(?:due|by|closes|on)\b)/i)
  for(const [index,hit] of hits.entries()){
   if(revised&&!index)continue
   const segment=segments.length===hits.length?segments[index]:part
   const context=/^(?:due|deadline|by|on|\d)/i.test(segment)&&previous?previous+'\n'+segment:segment
   const item=suggest(context)
   item.date=extract(hit[0],now.getFullYear()).date
   if(hits.length>1&&segments.length!==hits.length)item.time=''
   item.title=item.title.replace(/\s+(?:extended|postponed|rescheduled|moved|changed)\b.*/i,'').replace(/[:–-]\s*$/,'')||'Deadline'
   items.push({...item,evidence:context,audience:[scope||globalScope,audience.test(segment)?segment:''].filter(Boolean).join(' · '),priority:priority(context,item.date,item.time,now)})
  }
  previous=''
 }
 if(!items.length){
  const item=suggest(source)
  items.push({...item,evidence:source,audience:scope,priority:priority(source,item.date,item.time,now)})
 }
 return items
}
function conflicts(item,tasks){
 const key=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 return tasks.flatMap((t,i)=>{
  const same=key(item.title)===key(t.title),day=item.date&&item.date===t.date
  const reason=same?(day&&item.time===t.time?'Duplicate':'Changed deadline'):
   day&&!t.done?(item.time&&item.time===t.time?'Same time':'Same day'):''
  return reason?[{i,reason,title:t.title,date:t.date,time:t.time}]:[]
 })
}
if(typeof module!='undefined')Object.assign(module.exports,{analyze,priority,conflicts})
const branches=['CSE','ECE','EEE','IT','ME','CE','AI','AIML','DS']
function relevance(text='',profile={}){
 const s=text.toUpperCase().replace(/COMPUTER SCIENCE(?: AND ENGINEERING)?/g,'CSE')
  .replace(/INFORMATION TECHNOLOGY/g,'IT').replace(/MECHANICAL(?: ENGINEERING)?|MECH\b/g,'ME')
  .replace(/CIVIL(?: ENGINEERING)?/g,'CE').replace(/ELECTRONICS AND COMMUNICATION(?: ENGINEERING)?/g,'ECE')
  .replace(/\b(FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH)\b/g,w=>String(1+'FIRST SECOND THIRD FOURTH FIFTH SIXTH'.split(' ').indexOf(w)))
 const result=(status,reason)=>({status,reason})
 if(!s.trim())return result('Review','No eligibility stated')
 if(/\b(EXCEPT|EXCLUDING|NOT|BACKLOGS?|FINAL YEAR|SECTION|BATCH|BETWEEN|ONLY IF)\b|\d\s*[-–]\s*\d|(?:YEAR|SEMESTER)\s+\d+\s+OR\s+(?:SEM|CGPA)/.test(s))
  return result('Review','Check additional or alternative conditions')
 const checks=[]
 function check(field,allowed,label){
  if(allowed.length)checks.push({field,label:label+' '+allowed.join('/'),pass:allowed.includes(String(profile[field]))})
 }
 const codes=[...new Set(s.match(/\b(?:CSE|ECE|EEE|IT|ME|CE|AI|AIML|DS)\b/g)||[])]
 check('branch',codes,'Branch')
 for(const [field,word,label] of [['year','YEARS?','Year'],['semester','SEM(?:ESTER)?S?','Semester']]){
  const list='\\d{1,2}(?:ST|ND|RD|TH)?(?:\\s*(?:,|/|&|AND|OR)\\s*\\d{1,2}(?:ST|ND|RD|TH)?)*'
  const hits=s.match(new RegExp('\\b(?:'+list+'[ -]+'+word+'|'+word+'\\s*[:=-]?\\s*'+list+')\\b','g'))||[]
  check(field,hits.flatMap(h=>h.match(/\d+/g)),label)
 }
 const g=s.match(/(MINIMUM|MIN\.?|AT LEAST|MAXIMUM)?\s*CGPA\s*(?:OF\s*)?[:=]?\s*(>=|<=|≥|≤|>|<|ABOVE|BELOW|AT LEAST|MINIMUM|MORE THAN|LESS THAN)?\s*(\d+(?:\.\d+)?)(\+|\s+(?:AND|OR) ABOVE)?/)
 if(g){
  const op=g[2]||g[1]||(g[4]?'>=':'')
  const n=Number(g[3]),v=Number(profile.cgpa)
  if(!op||n>10)return result('Review','Check CGPA requirement')
  const sign=['BELOW','LESS THAN','<'].includes(op)?'<':['≤','<=','MAXIMUM'].includes(op)?'<=':['ABOVE','MORE THAN','>'].includes(op)?'>':'>='
  checks.push({field:'cgpa',label:'CGPA '+sign+' '+n,pass:sign==='<'?v<n:sign==='<='?v<=n:sign==='>'?v>n:v>=n})
 }
 if((/\bOR\b/.test(s.replace(/OR ABOVE/g,'').replace(/\b(CSE|ECE|EEE|IT|ME|CE|AI|AIML|DS) OR (CSE|ECE|EEE|IT|ME|CE|AI|AIML|DS)\b/g,''))&&checks.length>1)||
    (/\b(?:CGPA|GPA)\b/.test(s)&&!g)||(/\bSEM(?:ESTER)?S?\b/.test(s)&&!checks.some(c=>c.field==='semester'))||
    (/\bYEARS?\b/.test(s)&&!checks.some(c=>c.field==='year')))
  return result('Review','Check mixed or unclear requirements')
 if(!checks.length)return /^ALL STUDENTS$/i.test(text.trim())?result('Match','All students'):result('Review','Check audience wording')
 const reason=checks.map(c=>c.label).join(' · ')
 const missing=checks.filter(c=>!String(profile[c.field]??'').trim())
 if(missing.length)return result('Review',reason+' · Profile incomplete')
 const failed=checks.filter(c=>!c.pass)
 return result(failed.length?'Outside':'Match',reason)
}
if(typeof module!=='undefined')module.exports.relevance=relevance
function taskArea(task){return task.area||'Academic'}
function inPeriod(task,period,now=new Date()){
 if(period==='All dates')return true
 if(period==='Unscheduled')return !task.date
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 if(period==='Today')return task.date===iso(now)
 const start=new Date(now),end=new Date(now)
 start.setDate(now.getDate()-(now.getDay()+6)%7)
 end.setFullYear(start.getFullYear(),start.getMonth(),start.getDate()+6)
 return !!task.date&&task.date>=iso(start)&&task.date<=iso(end)
}
if(typeof module!=='undefined')Object.assign(module.exports,{inPeriod,taskArea})

function attendanceAdvice(attended,total,target=75){
 if(!total)return 'No classes yet'
 const gap=target*total-attended*100
 if(gap<=0)return 'Target met'
 if(target===100)return '100% is no longer reachable'
 return 'Attend the next '+Math.ceil(gap/(100-target))+' in a row'
}
function remainingMinutes(task){
 return Math.max(0,(task.minutes||0)-(task.studied||0))
}
function studyPlan(tasks,settings={},now=new Date()){
 const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 const days=Array.from({length:7},(_,index)=>{
  const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()+index,12)
  const date=iso(day)
  const limit=settings.limits?.[day.getDay()]??60
  const logged=date===settings.loggedDay?settings.loggedMinutes||0:0
  return {date,limit,logged,free:Math.max(0,limit-logged),blocks:[]}
 })
 const available=days.reduce((n,d)=>n+d.free,0)
 const queue=tasks.map((t,i)=>({...t,i})).filter(t=>!t.done&&(['Academic','Study'].includes(taskArea(t))||t.type==='Exam'))
 const missing=queue.filter(t=>!t.minutes)
 const rank=t=>t.priority==='High'?0:t.priority==='Low'?2:1
 const cutoff=t=>!t.date?'9999-12-31':t.date+(t.type==='Exam'||t.time?'':'Z')
 queue.sort((a,b)=>cutoff(a).localeCompare(cutoff(b))||rank(a)-rank(b))
 const gaps=[]
 let required=0,planned=0
 for(const task of queue){
  let left=remainingMinutes(task)
  if(!left)continue
  required+=left
  const options=days.filter(d=>d.free&&d.date<cutoff(task))
  const allocations=new Map()
  while(left&&options.some(d=>d.free)){
   const day=options.filter(d=>d.free).sort((a,b)=>(b.free/b.limit)-(a.free/a.limit))[0]
   const amount=Math.min(30,left,day.free)
   allocations.set(day,(allocations.get(day)||0)+amount)
   day.free-=amount
   left-=amount
   planned+=amount
  }
  let offset=task.studied||0
  for(const day of options){
   let amount=allocations.get(day)||0
   while(amount){
    const exam=task.type==='Exam'
    const stage=offset<Math.ceil(task.minutes*.3)?0:offset<Math.ceil(task.minutes*.8)?1:2
    const stop=exam?Math.ceil(task.minutes*[.3,.8,1][stage]):task.minutes
    const minutes=Math.min(amount,stop-offset,50)
    day.blocks.push({i:task.i,title:task.title,minutes,activity:exam?['Review concepts','Practice questions','Final recall'][stage]:'Focus'})
    amount-=minutes;offset+=minutes
   }
  }
  if(left)gaps.push({i:task.i,title:task.title,minutes:left,date:task.date})
 }
 return {days,available,required,planned,missing,gaps}
}
if(typeof module!=='undefined')Object.assign(module.exports,{studyPlan,attendanceAdvice})
