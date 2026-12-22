const test=require('node:test'),assert=require('node:assert/strict')
const {studyOutline,retrieve,makeCards,reviewDate}=require('./learn')
const checked=require('./validate')
const pages=['A stack is a structure with last in first out ordering.','', 'A queue is a structure with first in first out ordering.']
test('summary, questions and answers retain page numbers despite empty pages',()=>{
 assert.deepEqual(studyOutline(pages).map(r=>r.page),[1,3])
 assert.equal(retrieve(pages,'What is a queue?')[0].page,3)
 assert.deepEqual(retrieve(pages,'Explain quantum mechanics'),[])
 assert.deepEqual(retrieve(pages,'What is the?'),[])
 assert.ok(makeCards(pages).every(c=>pages[c.page-1].includes(c.question.replace('_____',c.answer))))
})
test('correct recall increases the interval and misses reset it across year end',()=>{
 const today=new Date(2026,11,31)
 assert.deepEqual(reviewDate({level:1},true,today),{level:2,due:'2027-01-04'})
 assert.deepEqual(reviewDate({level:3},false,today),{level:0,due:'2027-01-01'})
})
test('lesson snapshots reject invalid citations',()=>{
 const doc={id:'example',title:'Example',pages,cards:makeCards(pages)}
 const p={tasks:[],classes:[],lessons:[doc]}
 checked(p)
 doc.cards[0].page=4
 assert.throws(()=>checked(p))
})
