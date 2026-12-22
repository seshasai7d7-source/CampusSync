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
  if(t.lecturePage!==undefined&&(!Number.isInteger(t.lecturePage)||t.lecturePage<1||t.lecturePage>60))throw 400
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
 if(p.activity!==undefined){
  if(!p.activity||typeof p.activity!=='object'||Array.isArray(p.activity))throw 400
  for(const [date,counts] of Object.entries(p.activity)){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!counts||typeof counts!=='object'||Array.isArray(counts))throw 400
   if(Object.values(counts).some(n=>!Number.isSafeInteger(n)||n<0))throw 400
  }
 }
 if(p.automation!==undefined){
  const rules=p.automation
  if(typeof rules?.queue!=='boolean'||!Number.isInteger(rules.budget)||rules.budget<5||rules.budget>480)throw 400
  if(!rules||![6,12,24,48,72].includes(rules.hours)||['weekly','focus','reviews','attendance'].some(k=>typeof rules[k]!=='boolean'))throw 400
 }
 if(p.portfolio!==undefined){
  const pf=p.portfolio
  if(!pf||!pf.bio||typeof pf.bio!=='object'||Array.isArray(pf.bio)||!Array.isArray(pf.projects))throw 400
  if(Object.values(pf.bio).some(s=>typeof s!=='string'||s.length>2000))throw 400
  for(const project of pf.projects){
   if(typeof project?.selected!=='boolean'||!['title','contribution','skills','repo','demo','outcome','problem'].every(k=>typeof project[k]==='string'&&project[k].length<=2000))throw 400
  }
 }
 if(p.lessons!==undefined){
  if(!Array.isArray(p.lessons))throw 400
  for(const doc of p.lessons){
   if(typeof doc?.title!=='string'||typeof doc.id!=='string'||!Array.isArray(doc.pages)||!doc.pages.length||doc.pages.length>60||doc.pages.some(s=>typeof s!=='string')||!Array.isArray(doc.cards))throw 400
   for(const card of doc.cards){
    if(typeof card?.question!=='string'||typeof card.answer!=='string'||typeof card.due!=='string'||!Number.isInteger(card.page)||card.page<1||card.page>doc.pages.length||!Number.isInteger(card.level)||card.level<0||card.level>5)throw 400
   }
  }
 }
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
