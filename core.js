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
 const audience=/\b(?:eligible|eligibility|students?|batch|semester|section|cgpa|gpa|backlogs?|[1-6](?:st|nd|rd|th)[ -]year|final[ -]year|cse|ece|eee|btech)\b/i
 const dates=/\b(?:\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b(?:,?\s+\d{4})?|\d{1,2}[/-]\d{1,2}[/-]\d{4})\b/gi
 const qualifiers=parts.filter(part=>audience.test(part)&&!part.match(dates))
 const globalScope=qualifiers.length===1?qualifiers[0]:''
 let scope='',previous='',items=[]
 for(const part of parts){
  const hits=[...part.matchAll(dates)]
  if(!hits.length){
   if(audience.test(part))scope=previous===scope&&scope?scope+' · '+part:part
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
   items.push({...item,evidence:context,audience:audience.test(segment)?segment:(scope||globalScope),priority:priority(context,item.date,item.time,now)})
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
