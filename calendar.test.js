const {scheduled,calendarFile,localDay}=require('./calendar')
const test=require('node:test'),assert=require('node:assert/strict')
const at=new Date('2026-12-21T09:00')
const tasks=['08:30','10:00','10:01',''].map(time=>({date:localDay(at),time,title:'Lab, report'}))
test('reminders include exact window, omit expired and completed',()=>{
 assert.equal(scheduled(tasks,{hours:1},at).length,1)
 assert.equal(scheduled(tasks.map(t=>({...t,done:true})),{hours:24},at).length,0)
})
test('summary uses local day and catches up',()=>{
 assert.equal(scheduled(tasks,{daily:'09:01'},at).length,0)
 assert.match(scheduled(tasks,{daily:'09:00'},at)[0].text,/1 overdue · 3 remaining today/)
})
test('export escapes text and includes alarms only for open tasks',()=>{
 const file=calendarFile([...tasks,{...tasks[0],done:true}],24,at)
 assert.equal(file.match(/TRIGGER:-PT24H/g).length,4)
 assert.ok(file.includes('Lab\\, report'))
})
test('long Unicode calendar titles fold within 75 octets',()=>{
 const file=calendarFile([{...tasks[0],title:'📚'.repeat(40)}],1,at)
 assert.ok(file.split('\r\n').every(line=>Buffer.byteLength(line)<=75))
})
