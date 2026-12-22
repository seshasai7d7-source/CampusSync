const bioFields=['name','role','summary','email','website','education','experience']
const workFields=['title','problem','contribution','outcome','skills','repo','demo']
function htmlText(value){
 return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
function safeLink(value){
 try{
  const u=new URL(value)
  return u.protocol==='https:'&&!u.username&&!u.password?u.href:''
 }catch{return ''}
}
function githubPath(input){
 const match=input.trim().match(/^(?:https:\/\/github\.com\/)?([a-z0-9][a-z0-9-]{0,38})\/([a-z0-9_.-]{1,100})\/?$/i)
 if(!match||/^\.{1,2}$/.test(match[2]))throw Error('Enter owner/repository or a public GitHub repository URL.')
 return match[1]+'/'+match[2].replace(/\.git$/i,'')
}
function skillCounts(projects){
 const skills=new Map()
 for(const p of projects){
  const seen=new Set()
  for(const value of p.skills.split(',')){
   const label=value.trim(),key=label.toLowerCase()
   if(!key||seen.has(key))continue
   seen.add(key)
   const item=skills.get(key)||{label,count:0}
   item.count++
   skills.set(key,item)
  }
 }
 return [...skills.values()].sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label))
}
function exportPage(portfolio,resume=false){
 const h=htmlText
 const bio=portfolio.bio||{}
 const projects=portfolio.projects.filter(p=>p.selected===true)
 const text=(tag,value)=>value?.trim()?'<'+tag+'>'+h(value)+'</'+tag+'>':''
 const link=(url,label)=>safeLink(url)?'<a href="'+h(safeLink(url))+'" target="_blank" rel="noopener noreferrer">'+h(label)+'</a>':''
 const skills=skillCounts(projects).map(s=>s.label)
 const badges=list=>list.map(s=>'<span>'+h(s)+'</span>').join('')
 const contact=[h(bio.email),link(bio.website,bio.website)].filter(Boolean).join(' · ')
 const works=projects.map((p,i)=>{
  const urls=[link(p.repo,resume?p.repo:'Repository ↗'),link(p.demo,resume?p.demo:'Live project ↗')].filter(Boolean).join(' · ')
  return '<article>'+(resume?'':'<small>PROJECT '+String(i+1).padStart(2,'0')+'</small>')+text('h3',p.title)+text('p',p.problem)+text('p',p.contribution)+text('strong',p.outcome)+
   (resume?text('p',p.skills):'<div>'+badges(skillCounts([p]).map(s=>s.label))+'</div>')+textLinks(urls)+'</article>'
 }).join('')
 function textLinks(content){return content?'<footer>'+content+'</footer>':''}
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${h(bio.name)} · ${resume?'Résumé':'Portfolio'}</title>
 <style>
 *{box-sizing:border-box}body{margin:0;background:#f5f5fb;font:16px/1.6 system-ui;color:#22223e;overflow-wrap:anywhere}
 main{max-width:970px;margin:auto;padding:5%}header{background:#232043;color:white;border-radius:22px;padding:6%}header a{color:#d3ccff}
 h1,h2,h3{line-height:1.15;letter-spacing:-.035em}h1{font-size:clamp(32px,6vw,62px);margin:0 0 12px}h2{margin:32px 0 14px}h3{font-size:23px;margin:12px 0}header h3{color:#ccc1ff}
 p,strong{display:block;white-space:pre-line;margin:10px 0}small{color:#5f46ca;letter-spacing:.15em;font-weight:700}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:18px}
 article{background:white;padding:24px;border-radius:18px;break-inside:avoid}span{display:inline-block;color:#4e37ab;background:#eae6ff;padding:4px 10px;border-radius:8px;margin:4px 5px 0 0;font-size:14px}footer{margin-top:14px}a{color:#5236bd}
 .cv{background:white;font:15px/1.45 Arial,sans-serif}.cv main{max-width:830px}.cv header,.cv article{padding:0;background:white;color:#111}.cv h1{font-size:32px}.cv h2{font-size:17px;border-bottom:1px solid #444;text-transform:uppercase;letter-spacing:.05em;margin:18px 0 7px}.cv h3{font-size:17px;color:#222;margin:7px 0}.cv section{display:block}.cv article{margin-bottom:15px}.cv a{color:#254091}.cv p,.cv footer,.cv strong{margin:4px 0}
 @page{margin:16mm}@media print{.cv main{padding:0}.cv{font-size:11pt}}
 </style><body class="${resume?'cv':'site'}"><main>
 <header>${text('h1',bio.name)}${text('h3',bio.role)}${text('p',bio.summary)}${textLinks(contact)}</header>
 ${skills.length?'<h2>Skills</h2>'+(resume?h(skills.join(', ')):badges(skills)):''}
 ${bio.experience?'<h2>Experience</h2>'+text('p',bio.experience):''}
 ${works?'<h2>Selected projects</h2><section>'+works+'</section>':''}
 ${bio.education?'<h2>Education</h2>'+text('p',bio.education):''}
 </main></body></html>`
}
if(typeof module!=='undefined')module.exports={exportPage,githubPath,skillCounts,safeLink}
function portfolioData(){return data.portfolio||{bio:{},projects:[]}}
function portfolioFields(keys,values){
 const labels={name:'Display name',role:'Target role',summary:'Professional summary',email:'Contact email',website:'Website or GitHub URL',education:'Education',experience:'Experience',title:'Project name',problem:'Problem addressed',contribution:'My contribution',outcome:'Outcome or current status',skills:'Skills, separated by commas',repo:'Repository URL',demo:'Demo or evidence URL'}
 return keys.map(k=>{
  const type=['website','repo','demo'].includes(k)?'url':k==='email'?'email':'text'
  const required=['name','title','contribution'].includes(k)?'required':''
  const value=esc(values[k]||'')
  return '<label>'+labels[k]+(['name','title','contribution'].includes(k)?' *':'')+(['summary','experience','education','problem','outcome','contribution'].includes(k)?
   '<textarea id="pf_'+k+'" '+required+' maxlength=2000>'+value+'</textarea>':
   '<input id="pf_'+k+'" maxlength=500 '+required+' type='+type+' '+(type==='url'?'placeholder="https://…"':'')+' value="'+value+'">')+'</label>'
 }).join('')
}
function editPortfolio(index,initial={},bio=false){
 const profile=portfolioData(),old=profile.projects[index],fields=bio?bioFields:workFields
 modal(bio?'Recruiter profile':old?'Edit project':'New project',portfolioFields(fields,bio?profile.bio:old||initial)+
 '<p>Use only information you want recruiters to see. Links must use HTTPS.</p><label class=resumeItem><input required type=checkbox id=verifyClaims>I have checked these details and my contributions.</label>'+
 (bio?'':'<label class=resumeItem><input type=checkbox id=includeProject '+(old?.selected?'checked':'')+'>Include in résumé and portfolio</label>')+
 '<button class=primary>Save '+(bio?'profile':'project')+'</button>',()=>{
  const entry=Object.fromEntries(fields.map(k=>[k,$('pf_'+k).value.trim()]))
  if(bio?!entry.name:!entry.title||!entry.contribution)return alert('Complete the required fields.')
  if([entry.website,entry.repo,entry.demo].some(v=>v&&!safeLink(v)))return alert('Use an HTTPS link without embedded credentials.')
  if(bio)profile.bio=entry
  else profile.projects[index??profile.projects.length]={...entry,selected:$('includeProject').checked}
  data.portfolio=profile;save()
 })
}
function importRepo(){
 modal('Import from GitHub','<label>Public repository<input id=repoPath required placeholder="owner/repository"></label><p>Fetch public metadata from GitHub. Review the draft and describe your own contribution before saving.</p><button class=primary id=fetchRepo>Fetch project</button><p role=status id=repoInfo></p>',async()=>{
  const status=$('repoInfo'),button=$('fetchRepo')
  let path
  try{path=githubPath($('repoPath').value)}catch(e){status.textContent=e.message;return}
  button.disabled=true;status.textContent='Reading public repository…'
  try{
   const res=await fetch('https://api.github.com/repos/'+path,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
   if(!res.ok)throw Error()
   const repo=await res.json()
   if(!status.isConnected||!$('box').open)return
   editPortfolio(undefined,{title:repo.name,problem:repo.description||'',skills:[repo.language,...(repo.topics||[])].filter(Boolean).join(', '),repo:safeLink(repo.html_url),demo:safeLink(repo.homepage)})
  }catch{status.textContent='Unable to read that public repository. Check the URL or add the project manually.'}
  finally{button.disabled=false}
 })
}
function completedProject(){
 const choices=data.tasks.filter(t=>t.done&&(t.area==='Portfolio'||t.type==='Project'))
 modal('From completed work','<label>Completed projects<select id=projectTask>'+choices.map(t=>'<option>'+esc(t.title)+'</option>').join('')+'</select></label><p>Only the title is copied. Review it before saving.</p><button class=primary>Start private draft</button>',()=>editPortfolio(undefined,{title:choices[$('projectTask').selectedIndex].title}))
}
function removeProject(i){
 if(confirm('Remove this project from the builder? Existing downloads will stay unchanged.')){
  data.portfolio.projects.splice(i,1);save()
 }
}
function drawPortfolio(){
 const p=portfolioData(),included=p.projects.filter(t=>t.selected)
 $('showcaseTitle').textContent=p.bio.name||'Build your recruiter profile'
 $('showcaseRole').textContent=p.bio.role||'Add a name, target role and optional contact details.'
 $('fromTask').disabled=!data.tasks.some(t=>t.done&&(t.area==='Portfolio'||t.type==='Project'))
 $('showcaseList').innerHTML=p.projects.map((t,i)=>'<div class=row><div class=line><b>'+esc(t.title)+'</b><button onclick="editPortfolio('+i+')">Edit</button></div><p>'+esc(t.contribution)+'</p><small>'+esc(t.skills)+'</small><div class=line><label class=resumeItem><input type=checkbox '+(t.selected?'checked':'')+' onchange="data.portfolio.projects['+i+'].selected=this.checked;save()">Include in exports</label><button onclick="removeProject('+i+')">Remove</button></div></div>').join('')||'<p>Add a project to describe what you built, how you contributed and what changed.</p>'
 const skills=skillCounts(p.projects)
 $('skillList').innerHTML=skills.map(s=>'<div class=row><div class=line><b>'+esc(s.label)+'</b><small>'+s.count+' / '+p.projects.length+' projects</small></div><progress aria-label="Skill usage" max="'+p.projects.length+'" value="'+s.count+'"></progress></div>').join('')||'<p>List skills on projects to track where you have used them.</p>'
 $('shareCount').textContent=included.length+' of '+p.projects.length+' projects selected. Exports contain your recruiter profile and selected projects, including their skills and links.'
 $('pfHelp').hidden=!!p.bio.name
 $('pfPreview').disabled=$('cvPreview').disabled=!p.bio.name
 $('recruiterPreview').replaceChildren()
}
function previewPortfolio(resume){
 const p=portfolioData(),page=exportPage(p,resume)
 const area=$('recruiterPreview')
 area.innerHTML='<section><div class=line><h2>'+(resume?'Résumé':'Recruiter portfolio')+' preview</h2><button id=closePreview>Close</button></div><p>Review your contact details and links. Downloading creates a local file. Nothing is published.</p><div class=line><button class=primary id=downloadPage>Download HTML</button><button id=printPage>Print / Save PDF</button></div><iframe title="Export preview" sandbox="allow-same-origin allow-modals allow-popups allow-popups-to-escape-sandbox"></iframe></section>'
 const frame=area.querySelector('iframe')
 frame.srcdoc=page
 $('closePreview').onclick=()=>area.replaceChildren()
 $('downloadPage').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([page],{type:'text/html;charset=utf-8'}))
  a.download=resume?'resume.html':'portfolio.html';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),4000)
 }
 $('printPage').onclick=()=>frame.contentWindow.print()
 area.scrollIntoView({block:'start'})
}
