// Pass the same rest vertices used by Three.js to the Blender rig builder.
import {build} from 'esbuild'
import {writeFileSync,mkdirSync} from 'node:fs'
mkdirSync('.qa',{recursive:true})
const result=await build({entryPoints:['src/dolphin.ts'],bundle:true,platform:'node',format:'esm',write:false})
const {dolphin}=await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].contents).toString('base64'))
const body=dolphin()
// Check the skin independently of the eyes, lips and blowhole.
const edges=new Map()
const count=body.userData.shell
for(let i=0;i<body.index.count;i+=3){
 if(body.index.getX(i)>=count)continue
 for(let j=0;j<3;j++){
  const a=body.index.getX(i+j),b=body.index.getX(i+(j+1)%3)
  const key=Math.min(a,b)*count+Math.max(a,b)
  const edge=edges.get(key)??[0,0]
  edge[0]++
  edge[1]+=a<b?1:-1
  edges.set(key,edge)
 }
}
for(const [uses,balance] of edges.values()){
 if(uses!==2||balance!==0)throw Error('Açık veya ters yüzgeç kenarı')
}
if(count-edges.size/3!==2)throw Error('Gövde yüzeyinde delik var')
console.log(count,'skin vertices',edges.size,'shared edges')
writeFileSync('.qa/dolphin.json',JSON.stringify({positions:Array.from(body.attributes.position.array),indices:Array.from(body.index.array)}))
