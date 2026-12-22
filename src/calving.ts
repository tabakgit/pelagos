import * as T from 'three'

// One sculpt per berg, shared between the visible face, sunlight, reflection
// and contact passes. Coordinates are in fractions of the block dimensions.
const {abs,cos,sin,floor,max,min,PI}=Math
const clamp=(x:number)=>max(0,min(1,x))
function smooth(a:number,b:number,x:number){
 const u=clamp((x-a)/(b-a))
 return u*u*(3-2*u)
}
function hash(i:number,j:number){
 let a=Math.imul(i,374761393)+Math.imul(j,668265263)
 a=Math.imul(a^(a>>>13),1274126177)
 return ((a^(a>>>16))>>>0)/4294967296
}
function noise(x:number,y:number){
 const i=floor(x),j=floor(y)
 const u=smooth(0,1,x-i),v=smooth(0,1,y-j)
 return (1-v)*((1-u)*hash(i,j)+u*hash(i+1,j))+v*((1-u)*hash(i,j+1)+u*hash(i+1,j+1))
}
function fracture(x:number){
 // Inclined shear planes with a sharp cleft and one wider bevel.
 const j=floor(x),local=x-j,center=.24+.48*hash(j,47)
 const d=local-center
 return (1-smooth(.007,d<0?.116:.212,abs(d)))*(.48+.52*hash(j,64))
}

export function calve(index:number,lean:number,slope:number,small:boolean){
 const main=index<3,chip=index>=8
 const columns=(index===0?512:main?320:chip?96:144)/(small?2:1)
 const rows=(index===0?112:main?88:chip?32:48)/(small?2:1)
 const stride=columns+1
 const positions=new Float32Array(stride*(rows+1)*3)
 const detail=new Float32Array(stride*(rows+1)*3)
 // Project the front arc of each fixed wall onto the mean high-water lip.
 const lip=new Float32Array(chip||small?0:columns+2)
 const seed=index*11.61+2.1
 const shoulder=chip?.58:.78
 const scale=chip?2.3:3.29+1.52*hash(index,83)
 const driftRate=.35+.67*hash(index,33)
 const skew=.13+.49*hash(index,51)
 const step=hash(index,11)*.19-.1
 for(let i=0;i<=columns;i++){
  const a=2*PI*(i%columns)/columns
  const c=cos(a),s=sin(a),power=chip?3.1:5.5
  const k=(abs(c)**power+abs(s)**power)**(-1/power)
  const x=k*c,z=k*s
  const flank=x-.36*z
  const ridge=noise(flank*2.6+seed,z*2.8)
  const block=noise(4.1*x+seed,z*4.6)
  const edge=noise(x*16+seed,z*16)
  const facets=.067*(ridge-.5)+.087*(block-.5)+.033*(edge-.5)
  const profile=1+facets+.09*x*z-.052*abs(x*z)
  const channel=seed+(x-skew*z)*scale+.44*ridge-.16*block
  let peak=0,topRift=0
  for(let j=0;j<=rows;j++){
   const t=j/rows
   const v=min(1,t/shoulder),cap=max(0,(t-shoulder)/(1-shoulder))
   const r=1-cap,rx=r*x,rz=r*z
   const drift=(driftRate+.41*(ridge-.5))*v+.125*v*v
   const stratum=v-.172*flank+.035*block
   const flake=noise(flank*14+seed-1.12*v,stratum*7)
   const fault=fracture(channel-drift+.127*(flake-.5))
   const secondary=fracture(channel*2.31+.83*v+.097*flake)
   const crack=fault*(.26+.74*smooth(.05,.86,v))
   // Vertical strips share a single summit until they turn onto the cap.
   if(j===0||cap>0){
    const sample=seed+rx-.36*rz
    const plane=rx-.42*rz+.073*noise(rx*9+seed,rz*8)
    const saddle=index===0?.096*smooth(.11,.41,plane)-.094*smooth(.43,.53,plane):0
    const scarp=.125*smooth(.32,.39,rx-.27*rz+step)
              -.081*smooth(-.45,-.27,rx+.33*rz)
    const topRidge=noise((rx-.36*rz)*2.6+seed,rz*2.8)
    topRift=fracture(seed+(rx-skew*rz)*scale+.44*topRidge-.16*noise(4.1*rx+seed,rz*4.6)
     -driftRate-.41*(topRidge-.5)-.125)
    const summit=1+slope*rx+.087*rz+.177*(noise(sample*3.25,rz*3.1)-.5)+
     .073*(noise(sample*10.2,rz*9.6)-.5)+.032*(noise(sample*34,rz*30)-.5)
     +scarp+saddle-(chip?.051:.183)*topRift-.039*cap*cap
    peak=chip?.88*summit+.105-.117*abs(rx*rz)-.104*r*r:summit
   }
   // A submerged skirt keeps the foot closed as a trough passes. The
   // concave band above it meets a cantilevered lip on the exposed wall.
   const tide=.108+.019*(block-.5)+.008*(edge-.5)
   const arch=1-smooth(.003,chip?.117:.078,abs(v-tide))
   const groove=(.066+.12*ridge)*arch
   const terrace=.043*smooth(.29,.35,stratum)-.049*smooth(.41,.49,stratum)
   const undercut=main?.163*arch*smooth(.32,.88,block):0
   const bias=noise(flank*4.1+seed-.83*v,v*2.5)
   const width=profile-(chip?.183:.2)*v-groove-undercut+terrace+
    .113*(bias-.5)+.037*(flake-.5)-(chip?.081:.204)*crack-.037*secondary+.054*(1-smooth(.01,.09,v))
   const ix=3*(j*stride+i)
   positions[ix]=rx*width+lean*v*v+.115*rz
   positions[ix+1]=v*peak-.105
   positions[ix+2]=rz*width+.098*v
   if(2*i<lip.length && j===Math.round(rows*shoulder*.165)){
    lip[2*i]=positions[ix]
    lip[2*i+1]=positions[ix+2]
   }
   detail[ix]=smooth(0,.079,cap)
   detail[ix+1]=r*(crack+.28*secondary)+cap*topRift
   detail[ix+2]=r*(arch+undercut)
  }
 }
 // Coarser passes reuse the vertex buffers. The last ring is a single
 // point, so the top fan only needs one triangle per column.
 const pos=new T.BufferAttribute(positions,3),features=new T.BufferAttribute(detail,3)
 function surface(step:number,limit=rows){
  const faces=new Uint16Array(columns*limit*6/(step*step))
  let n=0
  for(let j=0;j<limit;j+=step)for(let i=0;i<columns;i+=step){
   const a=j*stride+i,b=a+step,c=a+step*stride,d=c+step
   faces[n++]=a;faces[n++]=c;faces[n++]=b
   if(j+step<rows){faces[n++]=b;faces[n++]=c;faces[n++]=d}
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',pos)
  geo.setAttribute('features',features)
  geo.setIndex(new T.BufferAttribute(faces.subarray(0,n),1))
  return geo
 }
 return {lip,face:surface(1),mirror:surface(2),foot:surface(2,chip?rows:Math.ceil(rows*.21)*2)}
}
