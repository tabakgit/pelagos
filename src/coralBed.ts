import * as T from 'three'
import {Sculpture,sin,cos,PI,TAU,type V} from './sculpture'

// Each colony has a root, and all its vertices share the lateral offset
// used to frame the channel in portrait. Heights are above the sand.
export function coralBed(){
 const rng=new Sculpture(),rnd=()=>rng.roll()
 const xyz:number[]=[],surface:number[]=[],indices:number[]=[],root:number[]=[]
 let X=0,Z=0,S=1
 function patch(n:number,m:number,id:number,seed:number,sample:(u:number,a:number)=>V,loop=true){
  const b=xyz.length/3,row=loop?m:m+1
  for(let i=0;i<=n;i++)for(let j=0;j<row;j++){
   const u=i/n,v=j/m,[x,y,z]=sample(u,v*TAU)
   xyz.push(x*S,y*S,Z+z*S)
   root.push(X)
   surface.push(u,v,id,seed)
   if(i===n||j===m)continue
   const k=b+i*row+j,l=b+i*row+(j+1)%row
   indices.push(k,l,k+row,l,l+row,k+row)
  }
 }
 patch(104,140,0,0,(u,a)=>{
  const x=(a/PI-1)*36,z=4+u*31
  return [x,.071*sin(x*1.65+z*.59)+.087*cos(1.74*z-x*.5)+.034*sin(x*3.2+z*3.6),z]
 },false)
 function boulder(x:number,y:number,z:number,w:number,h:number,id=1){
  const seed=rnd()
  patch(w<.35?5:13,w<.35?9:28,id,seed,(u,a)=>{
   const r=sin(u*PI),dx=r*cos(a),dz=r*sin(a),dy=cos(u*PI)
   const crag=1+(id===1?.14:.035)*(sin(dx*6+seed*24+dy*3)*cos(9*dz)+.52*sin(17*dx+dy*9))
   return [x+w*dx*crag,y+h*dy*crag,z+w*dz*crag*.81]
  })
 }
 function foliose(x:number,y:number,z:number,r:number,seed:number){
  patch(3,7,1,seed,(u,v)=>{
   const stem=r*(.127+.23*u**3)
   return [x+stem*cos(v),y-.97*(1-u)+.012,z+stem*sin(v)]
  })
  patch(6,44,2,seed,(u,a)=>{
   const k=.079*sin(5*a+seed*11)+.025*cos(11*a)+.014*cos(16*a)
   const reach=r*u*(1+k)
   return [x+reach*cos(a),y+reach*(.26+.138*sin(3*a+seed*5)+k)-.061*r*u**7,z+reach*sin(a)]
  })
 }
 function antler(x:number,y:number,z:number,h:number,seed:number,fan:boolean){
  function grow(x:number,y:number,z:number,L:number,a:number,k:number,twist:number){
   const dx=sin(a)*L,dy=cos(a)*L,dz=twist*L
   const w=h*(fan?.009:.019)*(1+k*.32),bow=(rnd()-.5)*.27
   patch(3,5,fan?4:3,seed,(u,v)=>{
    const r=w*(1-.39*u-(k?0:.57)*u**6)
    const side=r*cos(v)+L*bow*sin(u*PI)
    return [x+dx*u+side*cos(a),y+dy*u-side*sin(a),z+dz*u+sin(v)*r]
   })
   if(!k)return
   for(const sign of [-1,1]){
    const q=.77+.23*rnd()
    grow(x+dx*q,y+dy*q,z+dz*q,L*(.64+.27*rnd()),a*.68+sign*(.23+.52*rnd()),k-1,(rnd()-.5)*(fan?.37:1.43))
   }
  }
  const branches=fan?7:5
  for(let j=0;j<branches;j++){
   const g=j/(branches-1)-.5
   grow(x+g*h*.14,y,z+(rnd()-.5)*h*(fan?.09:.58),h*(.268+rnd()*.14),g*2.16,fan?4:3,(rnd()-.5)*(fan?.17:.82))
  }
 }
 function meadow(x:number,z:number,h:number){
  for(let i=0;i<16;i++){
   const a=rnd()*TAU,len=h*(.42+.62*rnd()),bend=rnd()-.5,w=.015+.036*rnd(),seed=rnd()
   patch(7,1,5,seed,(u,v)=>[x+.21*cos(a)+bend*len*u*u+(v/PI-1)*w*(1-u**4),
    -.16+u*len,z+.21*sin(a)+.092*sin(u*4+seed*7)],false)
  }
 }
 function tubes(x:number,y:number,z:number){
  for(let j=0;j<6;j++){
   const a=j*2.4,h=.36+.41*rnd(),r=.089+.088*rnd()
   patch(7,12,6,rnd(),(u,v)=>{
    const d=u<.75?u/.71:1-(u-.73)*1.64
    const radius=r*(u<.75?1+.09*sin(v*4+u*7):.69)
    return [x+(.15+.23*d)*cos(a)+radius*cos(v),y+h*d+.02*cos(v*3),z+(.15+.23*d)*sin(a)+radius*sin(v)]
   })
  }
 }
 const banks=[
  [-6.6,9.1,1.27],[6.18,9.6,1.13],[-4.13,12.08,.89],[4.48,13.36,.84],
  [-6.8,16.7,1.58],[7.48,17.8,1.42],[-3.38,19.35,1.16],[3.61,20.56,1.19],
  [-11,17,2.12],[11,15.21,1.83],[-10,24,2.6],[9,25,2.2],[-2,28,2.35],[4,29,1.73]
 ]
 for(const [i,bank] of banks.entries()){
  ;[X,Z,S]=bank
  const side=Math.sign(X)
  boulder(0,.23,0,1.84,1.07)
  for(let j=0;j<7;j++){
   const a=j*2.39996,r=.85+.69*rnd()
   boulder(r*cos(a),.14,r*sin(a),.45+.59*rnd(),.37+.66*rnd(),j===2||j===5?7:1)
  }
  if(i%3!==2)boulder(-side*.63,.96,-.38,.55,.53,7)
  for(let j=0;j<(i<8?14:7);j++){
   const a=2.4*j,off=.77+.79*rnd()
   foliose(off*cos(a),1.24-.406*off+.23*rnd(),off*sin(a),.26+.57*rnd(),.32*(i%3)+rnd()*.32)
  }
  antler(side*.39,1.01,.23,1.06+.37*rnd(),rnd(),false)
  if(i<8){
   antler(-side*1.14,.78,.33,.64+.51*rnd(),rnd(),false)
   if(i!==3)antler(side*.76,.87,.67,i<2?2.05:1.34,rnd(),true)
   tubes(-side*.85,.59,-.92)
   for(let j=0;j<6;j++)meadow((rnd()-.5)*3.7,-1.11-rnd(),.48+.53*rnd())
  }
 }
 for(let i=0;i<60;i++){
  X=(i%2?-1:1)*(1.9+4.9*rnd());Z=6+17*rnd();S=.5+.66*rnd()
  if(i<31)meadow(0,0,.55+.46*rnd())
  boulder(.1,.025,-.04,.17+.21*rnd(),.095+.31*rnd())
  for(let k=0;k<4;k++){
   const a=k*2.4+X,r=.23+.59*rnd(),w=.052+.083*rnd()
   boulder(cos(a)*r,.029,sin(a)*r,w,w*.66)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('plant',new T.Float32BufferAttribute(surface,4))
 geo.setAttribute('rootX',new T.Float32BufferAttribute(root,1))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 return geo
}
