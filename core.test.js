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
