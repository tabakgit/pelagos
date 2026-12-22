import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
const read=f=>readFileSync(f,'utf8')
// Inline the only style sheet and make the two display fonts discoverable early.
const original=read('dist/index.html')
const cssPath=original.match(/<link[^>]*rel="stylesheet"[^>]*href="(.+?)"[^>]*>/)[1]
const styles=read(join('dist',cssPath)).replaceAll('url(./','url(./assets/')
const fonts=[...styles.matchAll(/url\(([^)]*(?:title|mavi)-[a-zA-Z0-9_-]+\.woff2)\)/g)].filter(x=>!x[1].includes('ext-'))
const start=styles.match(/url\(([^)]*\/start-[a-zA-Z0-9_-]+\.webp)\)/)[1]
const phone=styles.match(/url\(([^)]*\/phone-[a-zA-Z0-9_-]+\.webp)\)/)[1]
const early='<link rel="preload" as="image" href="'+start+'" media="(min-aspect-ratio:11/10) and (min-width:701px)" fetchpriority="auto"><link rel="preload" as="image" href="'+phone+'" media="(max-aspect-ratio:11/10),(max-width:700px)" fetchpriority="auto">'+fonts.map(x=>'<link rel="preload" as="font" href="'+x[1]+'" type="font/woff2" crossorigin>').join('')
const markup=original.replace(/<link[^>]*rel="stylesheet"[^>]*>/,()=>'<style>'+styles+'</style>').replace('<title>',()=>early+'<title>')
writeFileSync('dist/index.html',markup)
let html=markup.replace(early,'')
const data=(src,path)=>{
 if(src.startsWith('data:'))return src
 const type=src.endsWith('.woff2')?'font/woff2':'image/webp'
 return 'data:'+type+';base64,'+readFileSync(join(dirname(path),src)).toString('base64')
}
const photos=Array.from({length:17},(_,i)=>{
 try{return 'data:image/webp;base64,'+readFileSync('dist/species/'+i+'.webp').toString('base64')}catch{return ''}
})
const js='window.pelagosPhotos='+JSON.stringify(photos)+';'+read(join('dist',html.match(/<script[^>]*src="(.*?)"/)[1]))
 .replace(/import\(["']\.\/(polar-[\w-]+\.js)["']\)/g,(_,src)=>{
   const renderer=readFileSync(join('dist/assets',src))
   if(/(?:from|import)\s*["']\.\.?\//.test(renderer.toString()))throw Error('Tek dosya için 3B modüldeki göreli bağlantıları kaldırın.')
   const blob=renderer.toString('base64')
   return 'import("data:text/javascript;base64,'+blob+'")'
 })
if(!js.includes('data:text/javascript;base64,'))throw Error('3B katman dosyaya eklenemedi')
html=html.replace(/<script[^>]*src=.*?<\/script>/,'')
 .replace(/url\(["']?(\.\/assets\/[^)'"]+)["']?\)/g,(_,url)=>'url('+data(url,'dist/index.html')+')')
const license=['outfit','fraunces'].map(f=>read('node_modules/@fontsource-variable/'+f+'/LICENSE')).concat(read('node_modules/@fontsource/cormorant-garamond/LICENSE')).concat(read('node_modules/three/LICENSE')).join('\n')
writeFileSync('dist/LICENCES.txt',license)
html=html.replace('</body>',()=>'<script type="text/plain" id="licenses">'+license+'</script><script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body>')
writeFileSync('dist/PELAGOS.html',html)
copyFileSync('dist/PELAGOS.html','PELAGOS.html')
