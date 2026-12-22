let readerReady
function loadReaders(){
 if(!readerReady)readerReady=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='readers.js'
  script.onload=resolve
  script.onerror=()=>{readerReady=null;script.remove();reject(Error('Reader unavailable'))}
  document.head.append(script)
 })
 return readerReady
}
function bytes(key){
 return Uint8Array.from(atob(assets[key]),c=>c.charCodeAt(0))
}
function scriptURL(...keys){
 return URL.createObjectURL(new Blob(keys.flatMap(k=>[bytes(k),'\n;\n']),{type:'text/javascript'}))
}
let pdfEngine
async function readNotice(file,status,study=false,handwriting=false){
 if(file.size>12*1024*1024)throw Error('Choose a file smaller than 12 MB.')
 status('Loading offline reader…')
 await loadReaders()
 let worker,url,job
 async function scan(image){
  if(!worker){
   // Supply the packaged language to the isolated OCR worker without network access.
   const loader="const nativeFetch=self.fetch.bind(self);self.fetch=async path=>String(path).includes('eng.traineddata')?new Response(Uint8Array.from(atob('"+assets.english+"'),c=>c.charCodeAt(0))):nativeFetch(path);"
   url=URL.createObjectURL(new Blob([loader,bytes('core'),'\n;',bytes('worker')],{type:'text/javascript'}))
   worker=await Tesseract.createWorker('eng',1,{
    workerPath:url,workerBlobURL:false,cacheMethod:'none',errorHandler:console.warn
   })
  }
  if(handwriting){
   const ctx=image.getContext('2d')
   const pixels=ctx.getImageData(0,0,image.width,image.height)
   for(let i=0;i<pixels.data.length;i+=4){
    const gray=(pixels.data[i]+pixels.data[i+1]+pixels.data[i+2])/3
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=(gray-150)*1.6+150
   }
   ctx.putImageData(pixels,0,0)
   await worker.setParameters({tessedit_pageseg_mode:'6'})
  }
  const result=(await worker.recognize(image)).data
  if(study&&result.confidence<65)status('Low confidence. Check the transcript carefully.')
  return result.text.trim()
 }
 try{
  if(file.type.startsWith('image/')){
   status('Reading screenshot…')
   const bitmap=await createImageBitmap(file)
   try{
    if(bitmap.width*bitmap.height>20000000)throw Error('Crop this image to under 20 megapixels.')
    const canvas=document.createElement('canvas')
    canvas.width=bitmap.width
    canvas.height=bitmap.height
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(bitmap,0,0)
    const text=await scan(canvas)
    return study?[text]:text
   }finally{bitmap.close()}
  }
  if(file.type!=='application/pdf')throw Error('Choose a PDF, PNG or JPEG.')
  status('Opening PDF…')
  if(!pdfEngine){
   pdfEngine=await import(scriptURL('pdf'))
   pdfEngine.GlobalWorkerOptions.workerSrc=scriptURL('pdfWorker')
  }
  job=pdfEngine.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true})
  const doc=await job.promise
  const limit=study?60:10
  if(doc.numPages>limit)throw Error('Choose a PDF with up to '+limit+' pages.')
  const pages=[]
  for(let n=1;n<=doc.numPages;n++){
   status('Reading page '+n+' of '+doc.numPages+'…')
   const page=await doc.getPage(n)
   let text=(await page.getTextContent()).items.map(t=>(t.str||'')+(t.hasEOL?'\n':' ')).join('').trim()
   if(!text||handwriting){
    const size=page.getViewport({scale:1})
    const viewport=page.getViewport({scale:Math.min(3,2400/Math.max(size.width,size.height))})
    const canvas=document.createElement('canvas')
    canvas.width=viewport.width
    canvas.height=viewport.height
    await page.render({canvas,viewport}).promise
    text=await scan(canvas)
   }
   pages.push(text)
   page.cleanup()
  }
  if(study)return pages
  return pages.join('\n\n').trim()
 }finally{
  await worker?.terminate()
  if(url)URL.revokeObjectURL(url)
  await job?.destroy()
 }
}
function inbox(){
 const field=$('source'),picker=$('upload'),zone=$('drop'),info=$('info'),review=$('review')
 let busy=false
 async function receive(file){
  if(!file||busy)return
  if(field.value.trim()&&!confirm('Replace the current draft with this file’s text?'))return
  busy=review.disabled=picker.disabled=field.readOnly=true
  try{
   const text=await readNotice(file,msg=>info.textContent=msg)
   if(!text)throw Error('No readable text. Try a clearer screenshot or paste text.')
   field.value=text
   info.textContent=file.name+' · Check for missing lines or OCR errors before continuing.'
  }catch(e){
   info.textContent=/^(Choose|Crop|No readable)/.test(e.message)?e.message:'Could not read this file. Try an unlocked PDF, a screenshot or pasted text.'
   console.warn(e)
  }finally{
   busy=review.disabled=picker.disabled=field.readOnly=false
   picker.value=''
  }
 }
 picker.onchange=()=>receive(picker.files[0])
 zone.ondragover=e=>{e.preventDefault();zone.classList.add('over')}
 zone.ondragleave=()=>zone.classList.remove('over')
 zone.ondrop=e=>{e.preventDefault();zone.classList.remove('over');receive(e.dataTransfer.files[0])}
 field.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();receive(e.clipboardData.files[0])}}
}

