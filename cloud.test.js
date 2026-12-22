const test=require('node:test'),assert=require('node:assert/strict')
const {handler}=require('./api/[action].js')
test('cloud adapter persists across handler instances and rejects stale writes',async()=>{
 const rows=new Map()
 const store={
  async get(path,opts){
   assert.equal(opts.access,'private')
   assert.equal(opts.useCache,false)
   assert.equal(opts.headers['Accept-Encoding'],'identity')
   const record=rows.get(path)
   return record?{stream:new Response(record.data).body,blob:{etag:record.etag,url:path}}:null
  },
  async del(path,opts){assert.equal(rows.get(path).etag,opts.ifMatch);rows.delete(path)},
  async put(path,data,opts){
   assert.equal(opts.access,'private')
   const old=rows.get(path)
   if(old&&(!opts.allowOverwrite||old.etag!==opts.ifMatch))throw new (require('@vercel/blob').BlobPreconditionFailedError)()
   rows.set(path,{data,etag:require('crypto').randomUUID()})
  }
 }
 async function call(action,body,cookie){
  const headers={}
  const res={setHeader(k,v){headers[k]=v},end(text){this.body=JSON.parse(text)}}
  await handler(store)({url:'/api/'+action,body,method:'POST',headers:{cookie,origin:'https://test.invalid',host:'test.invalid','content-type':'application/json'}},res)
  return {status:res.statusCode,...res.body,cookie:headers['Set-Cookie']?.split(';')[0]}
 }
 const user={name:'test_account',password:require('crypto').randomUUID()}
 const {cookie,id}=await call('register',user)
 assert.ok(id)
 const planner={tasks:[],classes:[['Synthetic',1,2]]}
 const write=()=>call('write',{id,rev:0,planner},cookie)
 assert.deepEqual((await Promise.all([write(),write()])).map(x=>x.status).sort(),[200,409])
 const second=await call('login',user)
 assert.deepEqual((await call('read',{id},second.cookie)).planner,planner)
 await call('logout',{},cookie)
 assert.equal((await call('read',{id},cookie)).status,401)
 assert.equal((await call('read',{id},second.cookie)).status,200)
 const request={...user,id,confirm:'DELETE'}
 assert.equal((await call('delete',{...request,password:'wrong password'},second.cookie)).status,403)
 assert.equal((await call('delete',request,second.cookie)).status,200)
 assert.equal((await call('read',{id},second.cookie)).status,401)
 assert.equal([...rows.keys()].filter(x=>x.startsWith('accounts/')).length,0)
 const {allow}=require('./api/[action].js')
 for(let n=0;n<12;n++)assert.ok(await allow(store,'test',60000))
 assert.equal(await allow(store,'test',60000),false)
 assert.ok(await allow(store,'test',120000))
})
