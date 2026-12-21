let account=JSON.parse(localStorage.csAccount||'null'),busy=false,conflict=null
function workspace(){
 return demoMode?'csDemo':account?'cs:'+account.id:'csPersonal'
}
function snapshot(){return JSON.parse(localStorage.getItem(workspace())||'null')}
function localPlanner(){
 const value=snapshot()
 return !demoMode&&account?value?.planner:value
}
function persist(){
 const key=workspace()
 if(!demoMode&&account){
  const prior=snapshot()
  localStorage.setItem(key,JSON.stringify({rev:prior?.rev||0,dirty:true,planner:data}))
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
 if(!account||demoMode||busy||conflict||$('box').open)return
 const id=account.id,key=workspace(),initial=localStorage.getItem(key)
 const before=JSON.parse(initial||'null')
 busy=true
 try{
  const remote=await api(before?.dirty?'write':'read',{id,...(before?.dirty?{rev:before.rev,planner:before.planner}:{})})
  if(key!==workspace()||account?.id!==id||!localStorage.csAccount)return
  if(before?.dirty){
   const latest=snapshot()
   if(!latest)return
   latest.rev=remote.rev
   latest.dirty=initial!==localStorage.getItem(key)
   localStorage.setItem(key,JSON.stringify(latest))
   if(latest.dirty)return
  }else if(before?.rev!==remote.rev){
   if($('box').open||initial!==localStorage.getItem(key))return
   const planner=checked(remote.planner)
   localStorage.setItem(key,JSON.stringify({planner,rev:remote.rev,dirty:false}))
   load()
  }
  syncStatus('Synced')
 }catch(e){
  if(key!==workspace())return
  if(e===409){conflict=id;syncStatus('Resolve changes')}
  else syncStatus(e===401?'Sign in again':e===413?'Too large':e===400?'Invalid data':'Offline')
 }finally{busy=false}
}
function accounts(){
 if(location.protocol==='file:'||!window.isSecureContext)return modal('Offline planner','<p>Open the CampusSync server to sign in. This local file stays separate.</p>',()=>{})
 
 const pending=account&&JSON.parse(localStorage.getItem('cs:'+account.id)||'null')?.dirty
 const actions=account?'<p>'+esc(account.name)+(pending?' · Unsynced edits':'')+'</p><button type=button id=manual>'+(conflict?'Resolve changes':'Sync now')+'</button> <button type=button id=logout>Sign out</button>':''
 modal('Account & sync',actions+'<p>Account planners are separate from guest and demo data. Confirmed notice text, grades in your profile and attendance sync to the server. Your offline copy remains readable after session expiry. Use a private device and sign out online to clear it. Use fictional data during testing.</p><label>Username<input id=username required pattern="[a-zA-Z0-9_\\-]{3,32}" autocomplete=username></label><label>Password · 12–128 characters<input type=password required minlength=12 maxlength=128 id=password autocomplete=current-password></label><button class=primary>Sign in</button> '+(account?'':'<button value=register>Create account</button>')+'<p role=status id=authError></p>',()=>{})
 if(account){
  $('username').value=account.name
  $('username').readOnly=true
  $('manual').onclick=()=>{$('box').close();demoMode=false;localStorage.csMode='personal';load();if(conflict)resolveChanges();else syncNow()}
  $('logout').onclick=async()=>{
   if(busy||pending){$('authError').textContent='Finish syncing before signing out.';return}
   try{
    await api('logout',{})
    const key='cs:'+account.id
    localStorage.removeItem(key)
    localStorage.removeItem(key+'Alerts')
    localStorage.removeItem('csAccount')
    location.reload()
   }catch{$('authError').textContent='Reconnect to sign out.'}
  }
 }
 const form=$('box').querySelector('form')
 form.onsubmit=async e=>{
  e.preventDefault()
  if(busy)return
  busy=true
  try{
   const user=await api(e.submitter?.value==='register'?'register':'login',{name:$('username').value,password:$('password').value})
   if(account&&account.id!==user.id)throw 401
   conflict=null
   localStorage.csAccount=JSON.stringify(user)
   localStorage.csMode='personal'
   location.reload()
  }catch(err){
   if($('authError'))$('authError').textContent=({401:'Incorrect sign-in details.',409:'Username taken.',429:'Please wait a minute.',400:'Check username and password.'})[err]||'Sync server unavailable. Open the Node server and try again.'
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
   localStorage.setItem(workspace(),JSON.stringify({rev:other.rev,dirty:id==='mine',planner:id==='mine'?data:planner}))
   conflict=null;$('box').close();load();syncNow()
  }
 }catch{conflict=null;syncStatus('Retry sync')}
}
function startSync(){
 syncStatus('Checking')
 if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
 addEventListener('online',()=>syncNow())
 addEventListener('storage',e=>{if(e.key==='csAccount')location.reload()
  else if(account&&!demoMode&&e.key===workspace()&&!$('box').open)load()})
 setInterval(syncNow,15000)
 syncNow()
}

