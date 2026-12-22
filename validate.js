function checked(p){
 if(p===null)return {tasks:[],classes:[]}
 if(!p||!Array.isArray(p.tasks)||!Array.isArray(p.classes))throw 400
 for(const t of p.tasks){
  if(typeof t.title!=='string'||!Array.isArray(t.history)||!['Assignment','Project','Exam','Admin','Practice','Reading','Other'].includes(t.type))throw 400
  for(const v of [t,...t.history]){
   if(v.area!==undefined&&!['Academic','Placement','Portfolio','Study','Personal'].includes(v.area))throw 400
   if(v.studied!==undefined&&(!Number.isInteger(v.studied)||v.studied<0||v.studied>10080))throw 400
   if(v.minutes!==undefined&&(!Number.isInteger(v.minutes)||v.minutes<0||v.minutes>10080))throw 400
   if(v.link&&(typeof v.link!=='string'||!/^https?:\/\//i.test(v.link)))throw 400
   if(v.date===''&&v.time!=='')throw 400
   if(v.date!==''&&!/^\d{4}-\d\d-\d\d$/.test(v.date)||! /^(?:\d\d:\d\d)?$/.test(v.time)||typeof v.source!=='string')throw 400
  }
  if(t.kind!==undefined&&!['dsa','mock','company','core','project','resume'].includes(t.kind))throw 400
  if(t.format!==undefined&&!['Technical','Behavioural','Project review'].includes(t.format))throw 400
  if(t.topic!==undefined&&typeof t.topic!=='string')throw 400
  if(t.attempts!==undefined){
   if(!Array.isArray(t.attempts))throw 400
   for(const a of t.attempts){
    if(!a||typeof a.date!=='string'||typeof a.notes!=='string'||typeof a.result!=='string'||!Number.isInteger(a.minutes)||a.minutes<1||a.minutes>1440)throw 400
   }
  }
  if(typeof t.audience!=='undefined'&&typeof t.audience!=='string')throw 400
 }
 for(const [name,a,b,target=75] of p.classes)if(!Number.isInteger(target)||target<1||target>100||typeof name!=='string'||!Number.isInteger(a)||!Number.isInteger(b))throw 400
 if(p.placement!==undefined){
  const plan=p.placement
  if(!plan||typeof plan!=='object'||Array.isArray(plan))throw 400
  if(plan.checks!==undefined&&(!Array.isArray(plan.checks)||plan.checks.some(i=>!Number.isInteger(i)||i<0||i>4)))throw 400
  if(plan.hours!==undefined&&(!Number.isInteger(plan.hours)||plan.hours<1||plan.hours>60))throw 400
  if(plan.role!==undefined&&(typeof plan.role!=='string'||typeof plan.level!=='string'||typeof plan.target!=='string'))throw 400
 }
 if(p.study!==undefined){
  const s=p.study
  if(!s||!Array.isArray(s.limits)||s.limits.length!==7||s.limits.some(n=>!Number.isInteger(n)||n<0||n>1440))throw 400
  if(s.loggedMinutes!==undefined&&(!Number.isInteger(s.loggedMinutes)||s.loggedMinutes<0))throw 400
  if(s.loggedDay!==undefined&&!/^\d{4}-\d{2}-\d{2}$/.test(s.loggedDay))throw 400
 }
 if(p.profile&&Object.values(p.profile).some(v=>typeof v!=='string'))throw 400
 if(p.reminders&&! /^(?:\d\d:\d\d)?$/.test(p.reminders.daily))throw 400
 return p
}
if(typeof module!=='undefined')module.exports=checked
