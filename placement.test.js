const test=require('node:test'),assert=require('node:assert/strict')
const {placementDraft}=require('./placement')
const checked=require('./validate')
const options={role:'Frontend developer',level:'Intermediate',hours:4,target:'2027-01-14'}
const draft=(tasks=[],config=options)=>placementDraft(config,tasks,'2027-01-01')
test('roadmap adapts to role and level and is idempotent',()=>{
 const items=draft()
 assert.ok(items.some(t=>t.topic==='Trees'))
 assert.ok(items.some(t=>t.title.includes('responsive')))
 assert.equal(draft(items).length,0)
 assert.ok(items.every(t=>t.date&&t.date<=options.target))
})
test('weekly capacity accounts for existing work and partial weeks',()=>{
 const items=draft([{area:'Placement',minutes:240,date:'2027-01-03'}])
 assert.ok(items.every(t=>t.week!==1))
 assert.ok(items.some(t=>!t.date))
 assert.ok(items.filter(t=>t.week===2).reduce((n,t)=>n+t.minutes,0)<=240)
 assert.ok(draft([],{...options,target:'2027-01-01',hours:1}).every(t=>!t.date))
})
test('old snapshots still work and invalid placement records fail',()=>{
 checked({tasks:[],classes:[]})
 assert.throws(()=>checked({tasks:[],classes:[],placement:{checks:[9]}}))
})
test('company prompts use only the supplied requirements and local templates',()=>{
 const prompts=require('./placement').companyPrompts('SQL, dashboard walkthrough')
 assert.ok(prompts.some(x=>x.includes('join')))
 assert.ok(prompts.some(x=>x.includes('metric')))
 assert.ok(!prompts.some(x=>x.includes('API endpoint')))
})
