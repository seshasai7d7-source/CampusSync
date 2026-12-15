const fs=require('node:fs')
const read=p=>fs.readFileSync('node_modules/'+p)
const assets={
 pdf:'pdfjs-dist/build/pdf.min.mjs',
 pdfWorker:'pdfjs-dist/build/pdf.worker.min.mjs',
 core:'tesseract.js-core/tesseract-core-lstm.wasm.js',
 worker:'tesseract.js/dist/worker.min.js',
 english:'@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'
}
const payload=Object.fromEntries(Object.entries(assets).map(([key,path])=>[key,read(path).toString('base64')]))
fs.writeFileSync('readers.js',read('tesseract.js/dist/tesseract.min.js')+'\n;const assets='+JSON.stringify(payload)+';\n')
fs.writeFileSync('LICENSES.txt',['pdfjs-dist','tesseract.js','tesseract.js-core','@tesseract.js-data/eng'].map(pkg=>pkg+' '+JSON.parse(read(pkg+'/package.json')).version+'\n'+(pkg.includes('data')?JSON.parse(read(pkg+'/package.json')).license:read(pkg+(pkg==='tesseract.js'?'/LICENSE.md':'/LICENSE')))).join('\n'))
