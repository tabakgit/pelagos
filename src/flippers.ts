import * as T from 'three'
import {TAU,cubic,mix,type V} from './sculpture'

type Root={from:number,to:number,center:number,half:number,depth:number,shape:(u:number,v:number)=>V}

// Cut windows in the loft and grow the fins from each perimeter. The
// perimeter belongs to both surfaces, even when bones deform the animal.
export function joinFins(base:T.BufferGeometry,rows:number,around:number,roots:Root[]){
 const pos=base.getAttribute('position'),info=base.getAttribute('info'),color=base.getAttribute('tint')
 const vertex=(i:number,j:number)=>i*around+(j+around)%around
 const xyz=(i:number,j:number):V=>{
  const k=vertex(i,j)
  return [pos.getX(k),pos.getY(k),pos.getZ(k)]
 }
 const coords:number[]=[],flags:number[]=[],paint:number[]=[],faces:number[]=[]
 function add(p:V,u:number,v:number,kind:number,ink:number[]){
  coords.push(...p);flags.push(u,v,kind,0);paint.push(...ink)
  return coords.length/3-1
 }
 const index=new Int32Array(pos.count).fill(-1)
 function copy(k:number){
  if(index[k]<0){
   index[k]=add([pos.getX(k),pos.getY(k),pos.getZ(k)],info.getX(k),info.getY(k),info.getZ(k),
    [color.getX(k),color.getY(k),color.getZ(k),1])
  }
  return index[k]
 }
 function station(x:number){
  let i=0
  while(i<rows&&pos.getX(i*around)<x)i++
  return i
 }
 const windows=roots.map(root=>({...root,l:station(root.from),r:station(root.to)}))
 function node(i:number,j:number){return copy(vertex(i,i===0||i===rows?0:j))}
 function triangle(a:number,b:number,c:number){
  if(a!==b&&b!==c&&c!==a)faces.push(a,c,b)
 }
 for(let i=0;i<rows;i++)for(let j=0;j<around;j++){
  if(windows.some(w=>i>=w.l&&i<w.r&&(j-w.center+w.half+around)%around<2*w.half))continue
  const a=node(i,j),b=node(i+1,j),c=node(i,j+1),d=node(i+1,j+1)
  triangle(a,b,c);triangle(c,b,d)
 }
 // Blend each rim into the corresponding fin.
 for(const {l,r,center,half,depth,shape} of windows){
  const rim:{start:V,ctrl:V,angle:number,id:number}[]=[]
  function sample(i:number,j:number){
   const dx=(i-l)*2/(r-l)-1,dy=(j-center)/half
   const start=xyz(i,j)
   const near=xyz(i-Math.sign(dx),j-Math.sign(dy))
   const a=xyz(i-Math.sign(dx),j)
   const b=xyz(i,j-Math.sign(dy))
   const influence=Math.min(1,Math.abs(dy))
   const ctrl=mix(mix(start,a,Math.abs(dx)),mix(b,near,Math.abs(dx)),influence)
   rim.push({start,ctrl,angle:Math.atan2(dy,dx)/TAU,id:node(i,j)})
  }
  for(let i=l;i<r;i++)sample(i,center-half)
  for(let j=center-half;j<center+half;j++)sample(r,j)
  for(let i=r;i>l;i--)sample(i,center+half)
  for(let j=center+half;j>center-half;j--)sample(l,j)
  let prev=rim.map(k=>k.id)
  const ink=[.059,.099,.132,1]
  for(let row=1;row<=depth;row++){
   const u=row/depth
   const tip=u===1?add(shape(1,0),1,0,1,ink):-1
   const ring=rim.map(({start,ctrl,angle,id})=>{
    if(tip>=0)return tip
    // Match the tangent of the torso at the root and the fin further out.
    const end=shape(.36,angle)
    const point=u<.36?cubic(start,mix(start,ctrl,1.45),mix(end,shape(.34,angle),4.2),end,u/.36):shape(u,angle)
    return add(point,u,flags[4*id+1],Math.min(1,u/.283),ink)
   })
   for(let j=0;j<rim.length;j++){
    const k=(j+1)%rim.length
    triangle(prev[j],prev[k],ring[j]);triangle(prev[k],ring[k],ring[j])
   }
   prev=ring
  }
 }
 const shell=coords.length/3
 const source=base.getIndex()!
 for(let k=rows*around*6;k<source.count;k++)faces.push(copy(source.getX(k)))
 const result=new T.BufferGeometry()
 result.setIndex(faces)
 result.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 result.setAttribute('tint',new T.Float32BufferAttribute(paint,4))
 result.setAttribute('info',new T.Float32BufferAttribute(flags,4))
 result.userData.shell=shell
 result.computeVertexNormals()
 base.dispose()
 return result
}
