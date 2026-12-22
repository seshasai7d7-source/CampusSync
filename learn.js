const skipWords=new Set('is at to of as by an on or it if be so in do me am for tell about can you would please the a and this these that those there are were was has have for from what when how why does did do will which where can would could should with into about explain define please using used describe give notes their uses use its they than then also your you between more most who'.split(' '))
function terms(text){
 return (text.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>w.length>1&&!skipWords.has(w)).map(w=>w.length>4?w.replace(/(?<!s)s$/,''):w)
}
function passages(pages){
 const out=[]
 pages.forEach((page,i)=>{
  const lines=page.replace(/([^.!?\n])\n(?=[a-z])/g,'$1 ').split(/(?<=[.!?])\s+|\n+/)
  for(const line of lines){
   const text=line.trim()
   if(text.length<5)continue
   for(let n=0;n<text.length;n+=600){
    const part=text.slice(n,n+600),tokens=terms(part)
    if(tokens.length)out.push({page:i+1,text:part,tokens})
   }
  }
 })
 return out
}
function retrieve(pages,question){
 const rows=passages(pages),query=[...new Set(terms(question).slice(0,24))]
 if(!query.length)return []
 const weights=query.map(w=>Math.log(1+(rows.length+1)/(1+rows.filter(r=>r.tokens.includes(w)).length)))
 return rows.map(r=>{
  let score=0,hits=0
  query.forEach((w,i)=>{
   if(r.tokens.includes(w)){score+=weights[i];hits++}
  })
  return {...r,hits,score:score/Math.sqrt(10+r.tokens.length)}
 }).filter(r=>r.hits>=Math.ceil(query.length*.6)).sort((a,b)=>b.score-a.score).slice(0,3)
}
function studyOutline(pages){
 const rows=passages(pages),freq=new Map()
 for(const r of rows)for(const w of r.tokens)freq.set(w,(freq.get(w)||0)+1)
 const seen=new Set(),result=[]
 for(let i=1;i<=pages.length;i++){
  const candidates=rows.filter(r=>r.page===i)
  for(const r of candidates){
   r.score=[...new Set(r.tokens)].reduce((s,w)=>s+Math.log(1+freq.get(w)),0)/Math.sqrt(r.tokens.length)
   if(/\b(is|means|refers to|defined as|because|are)\b/i.test(r.text))r.score*=1.35
  }
  const chosen=candidates.filter(r=>!seen.has(r.text)).sort((a,b)=>b.score-a.score).slice(0,Math.min(3,Math.ceil(candidates.length/4)))
  for(const r of candidates)if(chosen.includes(r)){result.push(r);seen.add(r.text)}
 }
 return result
}
function makeCards(pages){
 const cards=[],used=new Set()
 for(const row of [...studyOutline(pages),...passages(pages)]){
  const definition=row.text.match(/^(.{2,65}?)\s*(?:\s+(?:is|are|means|refers to)\s+|:\s+)(.{4,})$/i)
  const word=definition?.[1]||row.text.match(/[\p{L}\p{N}]{4,}/gu)?.filter(x=>terms(x).length).sort((a,b)=>b.length-a.length)[0]
  if(!word||used.has(word.toLowerCase()))continue
  used.add(word.toLowerCase())
  cards.push({question:row.text.replace(word,'_____'),answer:word,page:row.page,level:0,due:''})
  if(cards.length===40)break
 }
 return cards
}
function reviewDate(card,ok,now=new Date()){
 const level=ok?Math.min(5,card.level+1):0
 const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+[1,2,4,7,14,30][level])
 return {level,due:[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
}
if(typeof module!=='undefined')module.exports={studyOutline,retrieve,makeCards,reviewDate}
let lessonIndex=0,lessonTab=0,cardIndex=0,quiz=null
function lesson(){return data.lessons?.[lessonIndex]}
function chooseLesson(index){
 lessonIndex=index;lessonTab=0;cardIndex=0;quiz=null;drawLesson()
}
function importLesson(example=false){
 const sample='An array is an ordered collection of elements. A stack is a collection that removes the newest item first. A queue is a collection that removes the oldest item first. Binary search is a search algorithm that repeatedly halves a sorted range.'
 modal('Add lecture notes',`<label>Lecture title<input id=lessonName required maxlength=120></label>
 <label>PDF or photo · 12 MB, up to 60 pages<input type=file id=material accept="application/pdf,image/png,image/jpeg,image/webp"></label>
 <label class=resumeItem><input type=checkbox id=ink>Handwriting mode · English block letters</label>
 <small>Choose handwriting mode before selecting a file. Check every page, especially cursive, formulas and diagrams.</small>
 <p id=readerState role=status></p><select id=pageChoice aria-label="Transcript page"></select>
 <label>Review transcript or paste notes<textarea id=transcript placeholder="Paste your lecture notes here"></textarea></label>
 <small>Reviewed text and study progress are saved with your planner and sync when signed in. Original files stay on this device.</small>
 <p id=lessonError role=alert></p><button class=primary id=saveLesson>Save and study</button>`,()=>{
  const title=$('lessonName').value.trim()
  if(!title||!pages.some(x=>x.trim()))return $('lessonError').textContent='Enter a title and readable notes.'
  if(pages.some(x=>!x.trim())&&!confirm('Some pages have no text. Save without their contents?'))return
  const record={title,pages,cards:makeCards(pages),id:crypto.randomUUID()}
  const lessons=[...(data.lessons||[]),record]
  if(new Blob([JSON.stringify({...data,lessons})]).size>1750000)return $('lessonError').textContent='Planner is too large. Use a shorter excerpt or remove unused material.'
  const previous=data.lessons
  data.lessons=lessons
  try{save();chooseLesson(lessons.length-1)}catch{
   data.lessons=previous
   $('lessonError').textContent='Storage full. Choose a shorter excerpt.'
  }
 })
 const picker=$('material'),field=$('transcript'),select=$('pageChoice'),info=$('readerState'),button=$('saveLesson'),name=$('lessonName')
 let pages=[example?sample:'']
 if(example)name.value='Data structures · sample lecture'
 function show(){
  select.innerHTML=pages.map((x,i)=>'<option value="'+i+'">Page '+(i+1)+(x.trim()?'':' · Check text')+'</option>').join('')
  field.value=pages[0]
 }
 show()
 field.oninput=()=>{pages[select.selectedIndex]=field.value;select.selectedOptions[0].textContent='Page '+(select.selectedIndex+1)+(field.value.trim()?'':' · Check text')}
 select.onchange=()=>field.value=pages[select.selectedIndex]
 picker.onchange=async()=>{
  const file=picker.files[0]
  if(!file||pages.some(x=>x.trim())&&!confirm('Replace this transcript?'))return
  picker.disabled=select.disabled=button.disabled=field.disabled=true
  const ink=$('ink').checked
  let low=false
  try{
   pages=await readNotice(file,msg=>{info.textContent=msg;if(msg.startsWith('Low'))low=true},true,ink)
   name.value=file.name.replace(/\.[^.]+$/,'').slice(0,120)
   show()
   info.textContent=pages.length+' page(s). '+(low?'Low OCR confidence. ':'')+'Correct recognition errors before saving.'
  }catch(e){info.textContent=/^(Choose|Crop)/.test(e.message)?e.message:'Could not read this file. Try another file or paste the text.'}
  finally{picker.disabled=select.disabled=button.disabled=field.disabled=false;picker.value=''}
 }
}
function sourcePage(page){
 modal('Page '+page,'<article style="max-height:60vh">'+esc(lesson().pages[page-1])+'</article><button>Back</button>',()=>$('box').close())
}
function evidenceButton(page){return '<button type=button onclick="sourcePage('+page+')">Source · p. '+page+'</button>'}
function excerpt(row){return '<article>'+esc(row.text)+evidenceButton(row.page)+'</article>'}
function tabLesson(i){lessonTab=i;quiz=null;drawLesson()}
function drawLesson(){
 const body=$('lessonBody')
 if(!data.lessons?.length){
  body.innerHTML='<div class=welcome><h2>Turn notes into practice</h2><p>Import lecture text, a PDF or a photo. Review the transcript, explore key passages and test your recall. Processing runs on this device.</p><button onclick="importLesson(true)">Try a sample lecture</button></div>'
  return
 }
 if(!lesson()){lessonIndex=0;quiz=null;cardIndex=0}
 const doc=lesson(),cards=doc.cards
 const due=cards.filter(c=>!c.due||c.due<=localDay(new Date())).length
 body.innerHTML='<div class="line entry"><select id=lecture aria-label="Lecture" onchange="chooseLesson(this.selectedIndex)">'+data.lessons.map((v,i)=>'<option '+(lessonIndex===i?'selected':'')+'>'+esc(v.title)+'</option>').join('')+'</select><button id=dropLesson>Remove lecture</button></div>'+
 '<small>'+doc.pages.length+' pages · '+cards.length+' cards · '+due+' new or due</small><div class=picker>'+['Summary','Ask notes','Flashcards','Quiz','Revision'].map((label,i)=>'<button aria-pressed="'+(lessonTab===i)+'" onclick="tabLesson('+i+')">'+label+'</button>').join('')+'</div><div id=studyContent></div>'
 $('dropLesson').onclick=()=>{
  if(!confirm('Remove this lecture, its cards and quiz history? Existing tasks retain their source excerpts.'))return
  data.lessons.splice(lessonIndex,1);chooseLesson(0);save()
 }
 const panel=$('studyContent')
 if(lessonTab===0){
  const outline=studyOutline(doc.pages)
  panel.innerHTML='<p>Key sentences selected from your reviewed text.</p>'+outline.map(excerpt).join('')+'<label>Read original transcript<select id=readPage>'+doc.pages.map((p,i)=>'<option value="'+(i+1)+'">Page '+(i+1)+(p.trim()?'':' · Empty')+'</option>').join('')+'</select></label><button onclick="sourcePage(Number($(\'readPage\').value))">Read page</button>'
 }else if(lessonTab===1){
  panel.innerHTML='<form id=askForm><input id=question aria-label="Question" maxlength=300 required placeholder="What is a stack?"><button class=primary>Ask</button></form><div id=answers role=status></div>'
  $('askForm').onsubmit=e=>{
   e.preventDefault()
   const results=retrieve(doc.pages,$('question').value)
   $('answers').innerHTML=results.length?'<p>Closest passages from your notes. Check the source for context.</p>'+results.map(excerpt).join(''):'<p>No matching evidence in this lecture. Try terms from the transcript.</p>'
  }
 }else if(lessonTab===2){
  if(cardIndex>=cards.length)cardIndex=0
  const c=cards[cardIndex]
  panel.innerHTML='<p><button onclick="manualCard()">＋ Write a card</button></p>'
  if(!c)return
  panel.innerHTML+='<div class=flash><small>Card '+(cardIndex+1)+' of '+cards.length+'</small><p>'+esc(c.question)+'</p><button id=reveal>Reveal answer</button><div hidden id=solution><b>'+esc(c.answer)+'</b><p>'+evidenceButton(c.page)+'</p><button onclick="gradeCard(false)">Review again</button><button class=primary onclick="gradeCard(true)">I knew it</button></div></div><div class=line><button onclick="stepCard(-1)">Previous</button><button onclick="stepCard(1)">Next</button></div>'
  $('reveal').onclick=()=>{$('solution').hidden=false;$('reveal').hidden=true}
 }else if(lessonTab===3)drawQuiz(panel)
 else{
  panel.innerHTML='<p>New cards are ready today. Missed cards return tomorrow. Correct answers lengthen the interval up to 30 days.</p>'+cards.map((c,i)=>({...c,i})).sort((a,b)=>a.due.localeCompare(b.due)).map(c=>'<article>'+esc(c.question)+'<br><small>'+esc(c.due||'New')+'</small><button onclick="revisionTask('+c.i+')">Schedule review</button></article>').join('')
 }
}
function manualCard(){
 const doc=lesson()
 modal('Write a card','<label>Question<input required maxlength=500 id=front></label><label>Answer<textarea required maxlength=1000 id=back></textarea></label><label>Source page<input required type=number min=1 max='+doc.pages.length+' value=1 id=reference></label><button class=primary>Save card</button>',()=>{
  cardIndex=doc.cards.push({question:$('front').value,answer:$('back').value,page:Number($('reference').value),level:0,due:''})-1
  save()
 })
}
function stepCard(n){const size=lesson().cards.length;cardIndex=(cardIndex+n+size)%size;drawLesson()}
function gradeCard(ok){
 const c=lesson().cards[cardIndex]
 logMetric(data,{cards:1})
 Object.assign(c,reviewDate(c,ok));cardIndex=(cardIndex+1)%lesson().cards.length;save()
}
function shuffled(values){
 const copy=[...values]
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}
function drawQuiz(panel){
 const doc=lesson(),cards=doc.cards
 if(!cards.length){panel.textContent='Write a flashcard first.';return}
 if(!quiz||quiz.id!==doc.id)quiz={id:doc.id,order:shuffled(cards.map((_,i)=>i)).sort((a,b)=>cards[a].due.localeCompare(cards[b].due)).slice(0,10),at:0,score:0}
 const q=quiz
 if(q.at===q.order.length){
  panel.innerHTML='<div class=flash>Score · '+q.score+' / '+q.order.length+'<p>See Revision for suggested review dates.</p><button onclick="tabLesson(3)">New quiz</button></div>'
  return
 }
 const c=cards[q.order[q.at]]
 const options=shuffled([c.answer,...shuffled([...new Set(cards.map(x=>x.answer))].filter(a=>a!==c.answer)).slice(0,3)])
 panel.innerHTML='<p>Question '+(q.at+1)+' of '+q.order.length+(doc.lastScore?' · Last score '+esc(doc.lastScore):'')+'</p><article>'+esc(c.question)+'</article><div id=choices></div><div id=answerReview role=status></div>'
 function answer(value){
  const ok=value.trim().toLowerCase()===c.answer.trim().toLowerCase()
  if(ok)q.score++
  logMetric(data,{answers:1,correct:ok?1:0})
  Object.assign(c,reviewDate(c,ok))
  if(q.at+1===q.order.length)doc.lastScore=q.score+' / '+q.order.length
  persist()
  $('choices').hidden=true
  $('answerReview').innerHTML='<article class="'+(ok?'good':'miss')+'">'+(ok?'Correct':'Review this answer')+' · '+esc(c.answer)+evidenceButton(c.page)+'</article><button class=primary id=advance>Continue</button>'
  $('advance').onclick=()=>{q.at++;drawLesson()}
 }
 if(options.length===1){
  $('choices').innerHTML='<form><input required aria-label="Your answer"><button>Check</button></form>'
  $('choices').firstChild.onsubmit=e=>{e.preventDefault();answer(e.target.elements[0].value)}
 }else for(const value of options){
  const b=document.createElement('button');b.className='choice';b.textContent=value;b.onclick=()=>answer(value);$('choices').append(b)
 }
}
function cardSource(doc,c){
 const page=doc.pages[c.page-1]
 const location=page.indexOf(c.question.replace('_____',()=>c.answer))
 const start=Math.max(0,location-350)
 return doc.title+' · Page '+c.page+'\n'+c.question+'\n'+c.answer+'\n'+page.slice(start,start+2000)
}
function revisionTask(i){
 const doc=lesson(),c=doc.cards[i],id=doc.id+'-'+i
 const today=localDay(new Date())
 let day=c.due>today?c.due:today
 const budgets=data.study?.limits
 if(budgets?.some(Boolean)){
  for(let k=0;k<7;k++){
   const d=new Date(day+'T12:00')
   if(budgets[d.getDay()])break
   d.setDate(d.getDate()+1);day=localDay(d)
  }
 }
 const index=data.tasks.findIndex(t=>t.reviewId===id&&!t.done)
 modal('Schedule review','<article>'+esc(c.question)+'</article><p>'+(index<0?'Add to Study tasks.':'Update the existing open review.')+'</p><label>Review date<input type=date required min="'+today+'" value="'+day+'" id=reviewOn></label><label>Minutes<input required type=number min=1 max=180 value=10 id=reviewLength></label><button class=primary>Confirm review date</button>',()=>{
  const old=data.tasks[index]
  const task=revise(old,{area:'Study',manual:true,type:'Reading',title:'Review '+doc.title+' · Card '+(i+1),reviewId:id,lectureId:doc.id,lecturePage:c.page,minutes:Number($('reviewLength').value),date:$('reviewOn').value,time:'',priority:'Normal',source:cardSource(doc,c)})
  data.tasks[index<0?data.tasks.length:index]=task
  save();view(1);resetFilters()
 })
}
