const {spawnSync}=require('node:child_process')
const checks=['access-check','tasks-check','analytics-check','study-check','calendar-check','profile','review','pilot-check','placement-check','learn-check','portfolio-check','smoke','sync-check','recovery-check']
const failures=[]
for(const check of checks){
 console.log('Running',check)
 const result=spawnSync(process.execPath,[check+'.cjs'],{stdio:'inherit',timeout:180000,env:{...process.env,PREVIEW:'',LIVE_REPO:''}})
 if(result.status!==0)failures.push(check)
}
console.log(checks.length-failures.length,'of',checks.length,'browser checks passed',failures)
process.exitCode=failures.length?1:0
