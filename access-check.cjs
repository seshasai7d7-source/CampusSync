const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const page=await b.newPage({offline:true,viewport:{width:1360,height:920}})
 const url=require('node:url').pathToFileURL('index.html').href
 const results=[]
 for(let i=0;i<5;i++){
  await page.goto(url)
  results.push(await page.evaluate(()=>performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd))
 }
 console.log('Local DOM ready (ms)',results,'median',results.sort((a,b)=>a-b)[2])
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
 const findings={}
 for(let i=0;i<11;i++){
  if(i<9)await page.locator('.links button').nth(i).click()
  else await page.click(i===9?'#newTask':'nav .primary')
  const issues=await page.evaluate(async()=> (await axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes.map(n=>n.target.join(' '))]))
  for(const [name,nodes] of issues)findings[name]=[...new Set([...(findings[name]||[]),...nodes])]
  if(i>=9)await page.keyboard.press('Escape')
 }
 console.log('Accessibility violations',JSON.stringify(findings))
 assert.deepEqual(findings,{})
 }finally{await b.close()}
})()
