const test=require('node:test'),assert=require('node:assert/strict'),{extract,revise}=require('./core')
test('date and time',()=>assert.deepEqual(extract('Due 18th December 2026 at 5 PM'),{date:'2026-12-18',time:'17:00'}))
test('invalid and conflicting dates require input',()=>{
 for(const s of ['31 February','12 Jan to 14 Jan','tomorrow'])assert.equal(extract(s).date,'')
})
test('revisions retain sources',()=>{
 let t=null
 for(const source of ['a','b','c'])t=revise(t,{source})
 assert.deepEqual(t.history.map(v=>v.source),['b','a'])
})
const {suggest}=require('./core')
test('suggests subject, exam and 24 hour time',()=>{
 assert.deepEqual(suggest('NOTICE\nSubject: Algorithms exam\nDue 18/12/2026 at 17:30'),{title:'Algorithms exam',type:'Exam',date:'2026-12-18',time:'17:30'})
})
test('ambiguous date and competing times stay blank',()=>{
 const {date,time}=suggest('Project due 05/06/2027 at 9 AM or 11 AM')
 assert.equal(date,'')
 assert.equal(time,'')
})
const {analyze,priority,conflicts}=require('./core')
test('multiple dates keep their times and audience',()=>{
 const items=analyze('Eligible: 3rd year CSE students\nProject due 19 December 2026 at 4 PM; Exam on 20 December 2026 at 10 AM')
 assert.deepEqual(items.map(i=>[i.date,i.time]),[['2026-12-19','16:00'],['2026-12-20','10:00']])
 assert.ok(items.every(i=>i.audience.includes('CSE')))
})
test('extension supersedes old date',()=>{
 const items=analyze('Registration extended from 18 December 2026 to 21 December 2026')
 assert.deepEqual(items.map(x=>x.date),['2026-12-21'])
})
test('priority handles urgency, defaults and optional activities',()=>{
 assert.equal(priority('optional workshop',''),'Low')
 assert.equal(priority('mandatory exam',''),'High')
 assert.equal(priority('unknown',''),'Normal')
 assert.equal(priority('optional workshop','2026-12-19','12:00',new Date('2026-12-18T12:00')),'High')
})
test('conflict types distinguish duplicates, revisions and overlap',()=>{
 const task={title:'Exam',date:'2026-12-18',time:'12:00'}
 assert.deepEqual(conflicts(task,[task,{...task,date:'2026-12-19'},{...task,title:'Lab'},{...task,title:'Test',time:''}]).map(x=>x.reason),['Duplicate','Changed deadline','Same time','Same day'])
})
test('trailing eligibility applies to the notice',()=>{
 assert.equal(analyze('Project due 22 December 2026\nEligibility: CGPA above 7')[0].audience,'Eligibility: CGPA above 7')
})
