const http=require('node:http')
const fs=require('node:fs'),path=require('node:path')
const {DatabaseSync}=require('node:sqlite')
const {randomBytes,scrypt,timingSafeEqual,createHash}=require('node:crypto')
const derive=require('node:util').promisify(scrypt)
const random=()=>randomBytes(32).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const files=new Set(['index.html','core.js','readers.js','analytics.js','portfolio.js','learn.js','placement.js','app.js','inbox.js','calendar.js','vault.js','sync.js','sw.js','validate.js'])
function createServer(file){
 const db=new DatabaseSync(file)
 db.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT UNIQUE,salt TEXT,hash BLOB,rev INTEGER DEFAULT 0,body TEXT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT,expires INTEGER);`)
 const attempts=new Map()
 const server=http.createServer(async(req,res)=>{
  const send=(status,obj={})=>{
   res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
   res.end(JSON.stringify(obj))
  }
  try{
   const url=req.url
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'none'")
   const asset=url==='/'?'index.html':url.slice(1)
   if(req.method==='GET'&&files.has(asset)){
    res.writeHead(200,{'Content-Type':asset.endsWith('.js')?'text/javascript':'text/html; charset=utf-8','Cache-Control':'no-cache'})
    return fs.createReadStream(path.join(__dirname,asset)).pipe(res)
   }
   if(req.method!=='POST'||!url.startsWith('/api/'))return send(404)
   const origin=process.env.PUBLIC_ORIGIN||'http://127.0.0.1:'+server.address().port
   if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403)
   let size=0,chunks=[]
   for await(const chunk of req){
    size+=chunk.length
    if(size>2000000)return send(413)
    chunks.push(chunk)
   }
   const body=JSON.parse(Buffer.concat(chunks).toString())
   const token=digest(req.headers.cookie?.match(/(?:^|; )csSession=([a-f0-9]{64})/)?.[1]||'')
   const cookie=value=>res.setHeader('Set-Cookie','csSession='+value+'; HttpOnly; SameSite=Strict; Path=/; Max-Age='+(value?604800:0)+(origin.startsWith('https:')?'; Secure':''))
   const revoke=()=>db.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(token,Date.now())
   if(url==='/api/logout'){revoke();cookie('');return send(200)}
   if(['/api/register','/api/login','/api/delete'].includes(url)){
    const name=String(body.name).trim().toLowerCase()
    if(!/^[a-z0-9_-]{3,32}$/.test(name)||typeof body.password!=='string'||body.password.length<12||body.password.length>128)return send(400)
    const ip=req.socket.remoteAddress
    const hits=(attempts.get(ip)||[]).filter(t=>Date.now()-t<60000)
    if(hits.length>=15)return send(429)
    attempts.set(ip,[...hits,Date.now()])
    if(url==='/api/delete'){
     const owner=db.prepare('SELECT id,salt,hash FROM users JOIN sessions ON owner=id WHERE token=? AND expires>? AND name=?').get(token,Date.now(),name)
     if(!owner||owner.id!==body.id)return send(401)
     if(body.confirm!=='DELETE')return send(400)
     const hash=await derive(body.password,owner.salt,64,{N:32768,r:8,p:3,maxmem:67108864})
     if(!timingSafeEqual(owner.hash,hash))return send(403)
     db.exec('BEGIN IMMEDIATE')
     try{
      db.prepare('DELETE FROM sessions WHERE owner=?').run(owner.id)
      db.prepare('DELETE FROM users WHERE id=?').run(owner.id)
      db.exec('COMMIT')
     }catch(e){db.exec('ROLLBACK');throw e}
     cookie('')
     return send(200)
    }
    const existing=db.prepare('SELECT id,salt,hash FROM users WHERE name=?').get(name)
    const salt=existing?.salt||random()
    const hash=await derive(body.password,salt,64,{N:32768,r:8,p:3,maxmem:67108864})
    const id=existing?.id||random()
    if(url==='/api/register'){
     if(!db.prepare('INSERT OR IGNORE INTO users(id,name,salt,hash) VALUES(?,?,?,?)').run(id,name,salt,hash).changes)return send(409)
    }else if(!existing||!timingSafeEqual(existing.hash,hash))return send(401)
    revoke()
    const session=random()
    db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(session),id,Date.now()+604800000)
    cookie(session)
    return send(200,{id,name})
   }
   const user=db.prepare('SELECT id,rev,body FROM users JOIN sessions ON owner=id WHERE token=? AND expires>?').get(token,Date.now())
   if(!user||body.id!==user.id)return send(401)
   if(url==='/api/read')return send(200,{rev:user.rev,planner:JSON.parse(user.body)})
   if(url!=='/api/write')return send(404)
   const planner=body.planner
   if(!Array.isArray(planner?.tasks)||!Array.isArray(planner.classes))return send(400)
   try{require('./validate')(planner)}catch{return send(400)}
   const change=db.prepare('UPDATE users SET rev=rev+1,body=? WHERE id=? AND rev=?').run(JSON.stringify(planner),user.id,body.rev)
   return change.changes?send(200,{rev:user.rev+1}):send(409)
  }catch(e){send(e instanceof SyntaxError?400:500)}
 })
 server.on('close',()=>db.close())
 return server
}
module.exports=createServer
if(require.main===module){
 const dir=process.env.DATA_DIR||path.join(require('node:os').homedir(),'Documents','Codex','CampusSync-private')
 fs.mkdirSync(dir,{recursive:true})
 const port=Number(process.env.PORT||8090)
 createServer(path.join(dir,'planner.sqlite')).listen(port,process.env.PUBLIC_ORIGIN?.startsWith('https://')?'0.0.0.0':'127.0.0.1',()=>console.log('CampusSync listening on '+port))
}
