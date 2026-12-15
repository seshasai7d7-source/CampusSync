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
