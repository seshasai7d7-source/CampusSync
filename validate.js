function checked(p){
 if(p===null)return {tasks:[],classes:[]}
 if(!p||!Array.isArray(p.tasks)||!Array.isArray(p.classes))throw 400
 for(const t of p.tasks){
  if(typeof t.title!=='string'||!Array.isArray(t.history)||!['Assignment','Project','Exam','Admin'].includes(t.type))throw 400
  for(const v of [t,...t.history]){
   if(!/^\d{4}-\d\d-\d\d$/.test(v.date)||! /^(?:\d\d:\d\d)?$/.test(v.time)||typeof v.source!=='string')throw 400
  }
  if(typeof t.audience!=='undefined'&&typeof t.audience!=='string')throw 400
 }
 for(const [name,a,b] of p.classes)if(typeof name!=='string'||!Number.isInteger(a)||!Number.isInteger(b))throw 400
 if(p.profile&&Object.values(p.profile).some(v=>typeof v!=='string'))throw 400
 if(p.reminders&&! /^(?:\d\d:\d\d)?$/.test(p.reminders.daily))throw 400
 return p
}
if(typeof module!=='undefined')module.exports=checked
