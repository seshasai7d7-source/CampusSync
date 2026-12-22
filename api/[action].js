const {randomBytes,scrypt,timingSafeEqual,createHash}=require('node:crypto')
const derive=require('node:util').promisify(scrypt)
const checked=require('../validate.js')
const random=()=>randomBytes(32).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
// Ask for the original representation so conditional mutations use the stored ETag.
const readOptions=()=>({access:'private',useCache:false,headers:{'Accept-Encoding':'identity'}})
function conflict(e){
 return e.name==='BlobPreconditionFailedError'||e.constructor?.name==='BlobPreconditionFailedError'||/already exists/i.test(e.message)
}
// Fixed set of private buckets. CAS prevents concurrent instances losing increments.
async function allow(store,ip,now=Date.now()){
 const hash=digest(ip)
 const key='limits/'+hash.slice(0,2)+'.json'
 const minute=Math.floor(now/60000)
 for(let retry=0;retry<4;retry++){
  const record=await store.get(key,readOptions())
  let bucket=record?await new Response(record.stream).json():null
  if(bucket?.minute!==minute)bucket={minute,counts:{}}
  if((bucket.counts[hash]||0)>=12)return false
  bucket.counts[hash]=(bucket.counts[hash]||0)+1
  try{
   await store.put(key,JSON.stringify(bucket),{access:'private',addRandomSuffix:false,
    ...(record?{allowOverwrite:true,ifMatch:record.blob.etag}:{allowOverwrite:false})})
   return true
  }catch(e){
   if(!conflict(e))throw e
  }
 }
 return false
}
function handler(store){
 return async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store')
  const send=(code,obj={})=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(obj))}
  const action=req.url.split('?')[0].split('/').pop()
  if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||req.headers['content-type']!=='application/json')return send(403)
  try{
   const body=req.body
   if(!body||typeof body!=='object')return send(400)
   if(Buffer.byteLength(JSON.stringify(body))>2000000)return send(413)
   const cookie=value=>res.setHeader('Set-Cookie','__Host-csSession='+value+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+(value?604800:0))
   const auth=['login','register'].includes(action)
   const session=req.headers.cookie?.match(/(?:^|; *)__Host-csSession=([a-f0-9]{64})\.([a-f0-9]{64})/)
   if(!auth&&!session){
    if(action==='logout'){cookie('');return send(200)}
    return send(401)
   }
   const name=String(body.name||'').trim().toLowerCase()
   if(auth){
    if(!/^[a-z0-9_-]{3,32}$/.test(name)||typeof body.password!=='string'||body.password.length<12||body.password.length>128)return send(400)
   }
   if(auth||action==='delete'){
    if(!await allow(store,req.headers['x-real-ip']||'unknown')){
     res.setHeader('Retry-After','60')
     return send(429)
    }
   }
   const path='accounts/'+(auth?digest(name):session[1])+'.json'
   stage='fetch'
   const record=await store.get(path,readOptions())
   stage='decode'
   const user=record?await new Response(record.stream).json():null
   async function save(value){
    stage='save'
    await store.put(path,JSON.stringify(value),{access:'private',addRandomSuffix:false,contentType:'application/json',
     ...(record?{allowOverwrite:true,ifMatch:record.blob.etag}:{allowOverwrite:false})})
   }
   if(auth){
    const salt=user?.salt||random()
    const hash=await derive(body.password,salt,64,{N:32768,r:8,p:3,maxmem:67108864})
    if(action==='register'&&user)return send(409)
    if(action==='login'&&(!user||!timingSafeEqual(Buffer.from(user.hash,'hex'),hash)))return send(401)
    const account=user||{id:random(),salt,hash:hash.toString('hex'),sessions:[],rev:0,planner:null}
    const token=random()
    account.sessions=account.sessions.filter(s=>s.until>Date.now()).slice(-9)
    account.sessions.push({token:digest(token),until:Date.now()+604800000})
    await save(account)
    cookie(digest(name)+'.'+token)
    return send(200,{id:account.id,name})
   }
   const token=digest(session[2])
   if(action==='logout'){
    if(user){user.sessions=user.sessions.filter(s=>s.token!==token);await save(user)}
    cookie('')
    return send(200)
   }
   if(!user||body.id!==user.id||!user.sessions.some(s=>s.token===token&&s.until>Date.now()))return send(401)
   if(action==='delete'){
    if(body.confirm!=='DELETE'||typeof body.password!=='string'||body.password.length>128)return send(400)
    const hash=await derive(body.password,user.salt,64,{N:32768,r:8,p:3,maxmem:67108864})
    if(!timingSafeEqual(Buffer.from(user.hash,'hex'),hash))return send(403)
    stage='delete'
    await store.del(record.blob.url,{ifMatch:record.blob.etag})
    cookie('')
    return send(200)
   }
   if(action==='read')return send(200,{rev:user.rev,planner:user.planner})
   if(action!=='write')return send(404)
   if(body.rev!==user.rev)return send(409)
   if(!body.planner)return send(400)
   try{checked(body.planner)}catch{return send(400)}
   user.planner=body.planner
   user.rev++
   await save(user)
   return send(200,{rev:user.rev})
  }catch(error){
   if(conflict(error))return send(409)
   console.error('Cloud operation failed', ['write','read','register','login','logout','delete'].includes(action)?action:'other',stage, ...[error,error.cause].filter(Boolean).map(e=>({
    type:e.constructor.name,code:/^[A-Z_0-9]{1,40}$/.test(e.code)?e.code:undefined,
    frame:e.stack?.match(/(?:node:|@vercel\/blob\/dist\/|action\]\.js:)[a-zA-Z0-9_.:/-]+/)?.[0],
    category:['incorrect header','decompress','terminated','unexpected end','rate limit','etag','stream','fetch failed','timeout','encoding'].find(k=>e.message?.toLowerCase().includes(k))
   })))
   return send(503)
  }
 }
}
module.exports=handler(require('@vercel/blob'))
module.exports.handler=handler

module.exports.allow=allow
