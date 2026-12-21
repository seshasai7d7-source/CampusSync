const test=require('node:test'),assert=require('node:assert/strict')
const create=require('./server.cjs')
test('account isolation, write races, session invalidation and origin checks',async t=>{
 const server=create(':memory:')
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 t.after(()=>server.close())
 const origin='http://127.0.0.1:'+server.address().port
 const call=(method,body,cookie='',source=origin)=>fetch(origin+'/api/'+method,{method:'POST',headers:{origin:source,cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
 const creds={name:'synthetic',password:require('crypto').randomUUID()}
 assert.equal((await call('register',creds,'','https://example.org')).status,403)
 const signup=await call('register',creds)
 const cookie=signup.headers.get('set-cookie').split(';')[0]
 const {id}=await signup.json()
 assert.equal((await call('read',{id})).status,401)
 assert.equal((await call('login',{...creds,password:'wrong-password'})).status,401)
 const second=await call('register',{...creds,name:'different'})
 assert.equal((await call('read',{id},second.headers.get('set-cookie').split(';')[0])).status,401)
 const update={id,rev:0,planner:{tasks:[],classes:[]}}
 assert.equal((await call('write',update,cookie)).status,200)
 assert.equal((await call('write',update,cookie)).status,409)
 await call('logout',{},cookie)
 assert.equal((await call('read',{id},cookie)).status,401)
})
