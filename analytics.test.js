const test=require('node:test'),assert=require('node:assert/strict')
const {weekly,logMetric,setCompletion,reportText,ruleEvents,focusQueue,insights}=require('./analytics')
const checked=require('./validate')
const now=new Date(2027,0,1,12)
const rules={weekly:true,focus:true,reviews:true,attendance:true,hours:24,queue:true,budget:60}
test('Monday week boundaries, previous Sunday and days with mixed activity',()=>{
 const p={tasks:[],classes:[]}
 logMetric(p,{study:40},'2026-12-27')
 logMetric(p,{study:20},'2026-12-28')
 logMetric(p,{practice:15,attempts:1,answers:2,correct:1},'2026-12-28')
 const w=weekly(p,now)
 assert.equal(w.start,'2026-12-28')
 assert.equal(w.end,'2027-01-03')
 assert.equal(w.totals.minutes,35)
 assert.equal(w.active,1)
 assert.equal(weekly(p,now,-1).totals.study,40)
 assert.match(reportText(w),/1 \/ 2/)
 checked(p)
})
test('reopening removes the original credit and old records are not backdated',()=>{
 const p={tasks:[],classes:[]},t={done:true}
 setCompletion(p,t,false)
 assert.equal(p.activity,undefined)
 setCompletion(p,t,true,'2026-12-31')
 setCompletion(p,t,true,'2026-12-31')
 assert.equal(weekly(p,now).totals.completed,1)
 setCompletion(p,t,false,'2027-01-09')
 assert.equal(weekly(p,now).totals.completed,0)
})
test('opt-in rules use dated reviews, attendance thresholds and the last full week',()=>{
 const p={tasks:[{date:'2027-01-01',title:'Private'}],classes:[['Class',0,0],['Class',2,5]],lessons:[{cards:[{due:''},{due:'2026-12-29'}]}]}
 logMetric(p,{cards:1},'2026-12-26')
 assert.deepEqual(ruleEvents(p,now),[])
 p.automation=rules
 assert.equal(ruleEvents(p,now).length,4)
 assert.equal(insights(p,now).dueCards.length,1)
 assert.equal(insights(p,now).behind.length,1)
 assert.doesNotMatch(reportText(weekly(p,now)),/Private|Class/)
})
test('focus block respects time and excludes completed or unestimated work',()=>{
 const p={automation:rules,tasks:[{minutes:20},{minutes:45,date:'2027-01-01'},{minutes:60,studied:45,priority:'High'},{minutes:1,done:true},{minutes:0}]}
 const before=JSON.stringify(p)
 assert.deepEqual(focusQueue(p,now).map(t=>t.i),[1,2])
 assert.equal(JSON.stringify(p),before)
})
