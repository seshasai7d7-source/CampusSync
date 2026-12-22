const fs=require('node:fs')
fs.mkdirSync('dist',{recursive:true})
for(const file of ['index.html','analytics.js','portfolio.js','learn.js','placement.js','app.js','calendar.js','core.js','inbox.js','readers.js','sw.js','vault.js','sync.js','validate.js'])
 fs.copyFileSync(file,'dist/'+file)
