import {preview} from 'vite'
import {spawn} from 'node:child_process'
import {readFileSync,mkdirSync} from 'node:fs'
const host='127.0.0.1'
const server=await preview({preview:{host,port:4173,open:false}})
const {port}=server.httpServer.address()
mkdirSync('.qa',{recursive:true})
try{
 for(const profile of ['mobile','desktop']){
  const file='.qa/'+profile+'.json'
  const args=['node_modules/lighthouse/cli/index.js','http://'+host+':'+port+'/',
   '--chrome-flags=--headless=new --no-first-run','--only-categories=performance,accessibility,best-practices,seo',
   '--quiet','--output=json','--output-path='+file]
  if(profile==='desktop')args.push('--preset=desktop')
  const exit=await new Promise(done=>spawn(process.execPath,args,{stdio:'inherit'}).on('exit',done))
  const result=JSON.parse(readFileSync(file,'utf8'))
  if(exit!==0&&Date.now()-new Date(result.fetchTime).valueOf()>180000)throw Error('Denetim tamamlanamadı')
  console.log(profile, Object.entries(result.categories).map(([k,v])=>k+' '+Math.round(v.score*100)).join(' | '))
  console.log(Object.values(result.audits).filter(a=>a.score!=null&&a.score<.95).map(a=>a.id+' '+(a.displayValue||'')).join('\n'))
  console.log(['first-contentful-paint','largest-contentful-paint','speed-index','total-blocking-time','cumulative-layout-shift'].map(id=>result.audits[id].displayValue).join(' / '))
 }
}finally{server.httpServer.close()}
