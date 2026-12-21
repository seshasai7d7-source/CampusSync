let vaultKey=null,cache=null,pendingSave=Promise.resolve(),saving=0,lastActivity=Date.now()
const encode64=bytes=>{
 let s=''
 for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(s)
}
const decode64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const vaultBytes=s=>new TextEncoder().encode(s)
async function deriveKey(password,salt){
 const material=await crypto.subtle.importKey('raw',vaultBytes(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:vaultBytes(salt),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
async function seal(value,key){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,vaultBytes(JSON.stringify(value)))
 return {version:1,iv:encode64(iv),cipher:encode64(new Uint8Array(encrypted))}
}
async function unseal(box,key){
 if(box.version!==1)throw Error('Unsupported backup')
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode64(box.iv)},key,decode64(box.cipher))
 return JSON.parse(new TextDecoder().decode(raw))
}
function storeSnapshot(value){
 cache=structuredClone(value)
 const copy=cache,key=vaultKey,id=account.id
 saving++
 pendingSave=pendingSave.then(async()=>{
  const encrypted=await seal(copy,key)
  if(key===vaultKey&&JSON.parse(localStorage.csAccount||'null')?.id===id)
   localStorage.setItem('cs:'+id,JSON.stringify(encrypted))
 }).catch(()=>syncStatus('Local save failed')).finally(()=>saving--)
 return pendingSave
}
function lock(){
 if(saving)return pendingSave.then(lock)
 vaultKey=null;cache=null
 document.body.replaceChildren()
 location.reload()
}
function forget(){
 vaultKey=null
 localStorage.removeItem('cs:'+account.id)
 localStorage.removeItem('cs:'+account.id+'Alerts')
 localStorage.removeItem('csAccount')
 location.reload()
}
async function unlock(user,password,online){
 const raw=JSON.parse(localStorage.getItem('cs:'+user.id)||'null')
 const key=await deriveKey(password,'CampusSync device '+user.id)
 if(!online&&!raw?.cipher)throw 401
 const value=raw?.cipher?await unseal(raw,key):raw
 if(value)checked(value.planner)
 account=user;vaultKey=key;cache=value
 localStorage.csAccount=JSON.stringify(user)
 localStorage.removeItem('cs:'+user.id+'Alerts')
 if(value&&!raw.cipher)await storeSnapshot(value)
 demoMode=false;localStorage.csMode='personal'
 lastActivity=Date.now()
 $('box').close();$('box').replaceChildren();load();view(0)
 syncStatus(online?'Checking':'Offline')
}
function manage(action){
 const removing=action==='delete',restore=action==='restore'
 const title=removing?'Delete account':restore?'Restore backup':'Download backup'
 const help=removing?'Permanently delete the server planner, account and sessions. Other offline devices and exported files may retain copies. Enter your account password and type DELETE.':restore?'Choose an encrypted CampusSync file and enter its backup passphrase. This replaces the entire planner after confirmation.':'Use a separate passphrase of at least 12 characters. Keep it safe. Lost passphrases cannot be recovered.'
 modal(title,'<p>'+help+'</p>'+(restore?'<label>Backup file<input type=file id=backupFile required></label>':'')+'<label>'+(removing?'Account password':'Backup passphrase')+'<input id=secret type=password minlength=12 maxlength=128 required autocomplete=off></label>'+(removing?'<label>Confirmation<input required pattern=DELETE id=confirmation></label>':'')+'<button class=primary>'+title+'</button><p id=result role=status></p>',async()=>{
  if(busy)return
  busy=true
  const result=$('result')
  try{
   await pendingSave
   const password=$('secret').value
   if(removing){
    await api('delete',{...account,password,confirm:$('confirmation').value})
    forget();return
   }
   if(restore){
    const file=$('backupFile').files[0]
    if(file.size>3000000)throw 413
    const box=JSON.parse(await file.text())
    const planner=checked(await unseal(box,await deriveKey(password,'CampusSync backup '+box.salt)))
    if(!result.isConnected||!$('box').open||!confirm('Replace the planner with '+planner.tasks.length+' tasks and '+planner.classes.length+' courses, including all deadline history?'))return
    data=planner;save()
   }else{
    const salt=crypto.randomUUID()
    const payload=await seal(data,await deriveKey(password,'CampusSync backup '+salt))
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify({...payload,salt})]))
    a.download='CampusSync-backup.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000)
    $('box').close()
   }
   $('box').replaceChildren()
  }catch(e){result.textContent=removing?'Could not delete. Check your password, session and connection. Retry after a minute.':'Check the backup, passphrase and available storage.'}
  finally{busy=false}
 })
}
for(const event of ['pointerdown','keydown','touchstart'])addEventListener(event,()=>lastActivity=Date.now())
setInterval(()=>{if(vaultKey&&Date.now()-lastActivity>=900000)lock()},15000)
addEventListener('beforeunload',e=>{if(saving){e.preventDefault();e.returnValue=true}})

