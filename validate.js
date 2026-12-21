function checked(p){
 if(p===null)return {tasks:[],classes:[]}
 if(!p||!Array.isArray(p.tasks)||!Array.isArray(p.classes))throw 400
 for(const t of p.tasks){
  if(typeof t.title!=='string'||!Array.isArray(t.history)||!['Assignment','Project','Exam','Admin','Practice','Reading','Other'].includes(t.type))throw 400
  for(const v of [t,...t.history]){
   if(v.area!==undefined&&!['Academic','Placement','Portfolio','Study','Personal'].includes(v.area))throw 400
   if(v.minutes!==undefined&&(!Number.isInteger(v.minutes)||v.minutes<0||v.minutes>10080))throw 400
   if(v.link&&(typeof v.link!=='string'||!/^https?:\/\//i.test(v.link)))throw 400
   if(v.date===''&&v.time!=='')throw 400
   if(v.date!==''&&!/^\d{4}-\d\d-\d\d$/.test(v.date)||! /^(?:\d\d:\d\d)?$/.test(v.time)||typeof v.source!=='string')throw 400
  }
  if(typeof t.audience!=='undefined'&&typeof t.audience!=='string')throw 400
 }
 for(const [name,a,b] of p.classes)if(typeof name!=='string'||!Number.isInteger(a)||!Number.isInteger(b))throw 400
 if(p.profile&&Object.values(p.profile).some(v=>typeof v!=='string'))throw 400
 if(p.reminders&&! /^(?:\d\d:\d\d)?$/.test(p.reminders.daily))throw 400
 return p
}
if(typeof module!=='undefined')module.exports=checked
