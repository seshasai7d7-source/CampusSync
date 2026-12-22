const test=require('node:test'),assert=require('node:assert/strict')
const {exportPage,githubPath,skillCounts,safeLink}=require('./portfolio')
test('exports include only the recruiter fields and selected evidence',()=>{
 const pf={bio:{name:'Example',cgpa:'PRIVATE',experience:'Internship'},tasks:['PRIVATE'],projects:[
 {title:'Shown',contribution:'Built UI',skills:'JS',selected:true,source:'PRIVATE',problem:'<b>Text</b>',repo:'javascript:alert(1)'},
 {title:'PRIVATE',skills:'PRIVATE',selected:false}]}
 for(const resume of [true,false]){
  const html=exportPage(pf,resume)
  assert.doesNotMatch(html,/PRIVATE|javascript:|<b>Text/)
  assert.match(html,/Built UI/)
  assert.match(html,/&lt;b&gt;Text/)
 }
})
test('track one use per project independent of skill capitalization',()=>{
 assert.deepEqual(skillCounts([{skills:'SQL, sql'},{skills:'Sql'}]),[{label:'SQL',count:2}])
})
test('repository references and external links use expected origins',()=>{
 assert.equal(githubPath('https://github.com/abc/demo.git'),'abc/demo')
 assert.throws(()=>githubPath('https://example.org/abc/demo'))
 assert.equal(safeLink('file:///notes'),'')
})
