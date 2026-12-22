let account=JSON.parse(localStorage.csAccount||'null'),busy=false,conflict=null
function workspace(){
 return demoMode?'csDemo':account?'cs:'+account.id:'csPersonal'
}
function snapshot(){if(account&&!demoMode)return structuredClone(cache);return JSON.parse(localStorage.getItem(workspace())||'null')}
function localPlanner(){
 const value=snapshot()
 return !demoMode&&account?value?.planner:value
}
function persist(){
 const key=workspace()
 if(!demoMode&&account){
  const prior=snapshot()
  storeSnapshot({rev:prior?.rev||0,dirty:true,planner:data})
  syncStatus('Pending')
  setTimeout(()=>syncNow(),100)
 }else localStorage.setItem(key,JSON.stringify(data))
}
function syncStatus(message){
 $('account').textContent=account?account.name+' · '+message:'Sign in'
}
async function api(action,body){
 const response=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!response.ok)throw response.status
 return response.json()
}
async function syncNow(){
 if(!vaultKey||!account||demoMode||busy||conflict||$('box').open)return
 const id=account.id,key=workspace(),initial=cache
 const before=initial
 busy=true
 try{
  const remote=await api(before?.dirty?'write':'read',{id,...(before?.dirty?{rev:before.rev,planner:before.planner}:{})})
  if(key!==workspace()||account?.id!==id||!localStorage.csAccount)return
  if(before?.dirty){
   const latest=snapshot()
   if(!latest)return
   latest.rev=remote.rev
   latest.dirty=initial!==cache
   await storeSnapshot(latest)
   if(latest.dirty)return
  }else if(before?.rev!==remote.rev){
   if($('box').open||initial!==cache)return
   const planner=checked(remote.planner)
   await storeSnapshot({planner,rev:remote.rev,dirty:false})
   load()
  }
  syncStatus('Synced')
 }catch(e){
  if(key!==workspace())return
  if(e===409){conflict=id;syncStatus('Resolve changes')}
  else if(e===401&&!localStorage.csExpired){localStorage.csExpired='1';lock()}
  else syncStatus(e===401?'Sign in again':e===503?'Cloud unavailable · retrying':e===413?'Too large':e===400?'Invalid data':'Offline')
 }finally{busy=false}
}
function accounts(){
 if(location.protocol==='file:'||!window.isSecureContext)return modal('Offline planner','<p>Open the CampusSync server to sign in. This local file stays separate.</p>',()=>{})
 
 if(account&&vaultKey){
  const controls=demoMode?'':'<button type=button id=backup>Download backup</button> <button type=button id=restore>Restore backup</button>'
  modal('Account & recovery','<p>'+esc(account.name)+' · '+(cache?.dirty?'Unsynced edits':'Encrypted offline storage')+'</p><button type=button id=manual>'+(conflict?'Resolve changes':'Sync now')+'</button> <button type=button id=lock>Lock</button> <button type=button id=logout>Sign out</button><p>'+controls+'</p><button type=button id=delete>Delete account</button><p role=status id=authError></p>',()=>{})
  for(const id of ['backup','restore','delete'])if($(id))$(id).onclick=()=>manage(id)
  $('lock').onclick=lock
  $('manual').onclick=()=>{$('box').close();demoMode=false;localStorage.csMode='personal';load();if(conflict)resolveChanges();else syncNow()}
  $('logout').onclick=async()=>{
   if(busy||cache?.dirty){$('authError').textContent='Finish syncing or lock this device.';return}
   try{await api('logout',{});forget()}catch{$('authError').textContent='Reconnect to sign out or use Lock.'}
  }
  return
 }
 modal('Account & sync','<p>Account data syncs to the server. Your offline copy is encrypted and locks after 15 idle minutes. Demo and guest data remain separate and unencrypted.</p><label>Username<input id=username required pattern="[a-zA-Z0-9_\\-]{3,32}" autocomplete=username></label><label>Password · 12–128 characters<input type=password required minlength=12 maxlength=128 id=password autocomplete=current-password></label><button class=primary>Sign in</button> '+(account?'<button value=offline>Unlock offline</button> <button type=button id=forget>Remove local copy</button>':'<button value=register>Create account</button>')+'<p role=status id=authError></p>',()=>{})
 if(account){$('username').value=account.name;$('username').readOnly=true
  $('forget').onclick=async()=>{
   if(!confirm('Erase this device’s planner including unsynced edits? This does not delete the server account.'))return
   try{await api('logout',{})}catch{if(!confirm('Offline. The server session may remain active. Remove local copy anyway?'))return}
   forget()
  }
 }
 const form=$('box').querySelector('form')
 form.onsubmit=async e=>{
  e.preventDefault()
  if(busy)return
  busy=true
  try{
   const password=$('password').value,online=e.submitter?.value!=='offline'
   const user=online?await api(e.submitter?.value==='register'?'register':'login',{name:$('username').value,password}):account
   if(account&&account.id!==user.id)throw 401
   conflict=null
   if(online)localStorage.removeItem('csExpired')
   await unlock(user,password,online)
   setTimeout(syncNow,0)
  }catch(err){
   if($('authError'))$('authError').textContent=err?.name==='OperationError'?'Incorrect password or damaged local copy.':({401:'Incorrect sign-in details.',409:'Username taken.',429:'Please wait a minute.',400:'Check username and password.'})[err]||'Sync server unavailable. Open the Node server and try again.'
  }finally{busy=false}
 }
}
async function resolveChanges(){
 try{
  const other=await api('read',{id:account.id})
  const planner=checked(other.planner)
  modal('Changes on two devices','<p>Choose one full planner. This replaces the other version, including attendance and profile.</p><button type=button id=mine>Keep this device ('+data.tasks.length+' tasks)</button> <button type=button id=theirs>Use server ('+planner.tasks.length+' tasks)</button>',()=>{})
  for(const id of ['mine','theirs'])$(id).onclick=()=>{
   if(!confirm('Replace the other planner and its history?'))return
   storeSnapshot({rev:other.rev,dirty:id==='mine',planner:id==='mine'?data:planner})
   conflict=null;$('box').close();load();syncNow()
  }
 }catch{conflict=null;syncStatus('Retry sync')}
}
function startSync(){
 $("account").disabled=false
 if(account){
  localStorage.removeItem('cs:'+account.id+'Alerts')
  if(!JSON.parse(localStorage.getItem('cs:'+account.id)||'null')?.cipher)syncStatus('Sign in to encrypt')
  else syncStatus('Locked')
 }else syncStatus('Checking')
 if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
 addEventListener('online',()=>syncNow())
 addEventListener('storage',e=>{if(e.key==='csAccount')location.reload()
  else if(vaultKey&&e.key==='cs:'+account.id)lock()})
 setInterval(syncNow,15000)
 syncNow()
}


