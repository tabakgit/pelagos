import {Bathyal} from './bathyal'
import * as T from 'three'
import {Sculpture,cos,sin,dye,beam,TAU,PI,release} from './sculpture'
import type {V,Specimen} from './sculpture'

// A mantle-first glide. The two long feeding tentacles end in flattened
// clubs, and the shorter arms have paired rows of recessed suckers.
function squid(){
 const s=new Sculpture(),hide=dye(0xb2493b,20),fin=dye(0x842839,21)
 s.loft([[-1.98,.054,.006,.006],[-1.81,.052,.105,.089],[-1.39,.039,.232,.194],
  [-.82,.023,.296,.258],[-.42,.012,.283,.242],[-.16,.019,.238,.205],[-.09,.014,.257,.232],
  [-.058,.019,.245,.231],[-.092,.024,.168,.155]],hide,94,64)
 s.ball([.037,-.001,0],[.295,.189,.193],0x681e23)
 s.ball([.218,.01,0],[.284,.245,.25],hide,.018,36)
 s.tube([[.16,-.083,0],[.092,-.212,0],[-.133,-.259,0]],u=>.085-.041*u,dye(0xe98d77,20),27,18)
 for(const q of [-1,1]){
  s.patch(52,42,fin,(u,v)=>{
   const x=-1.974+.817*u
   const wave=Math.pow(sin(PI*u),.76)
   const radius=.043+.54*wave*(1.26-.67*u)
   const edge=.5-.5*cos(TAU*v)
   return [x+.126*edge*wave,.056+radius*edge*q*.67+.036*wave*sin(TAU*v),q*radius*edge*.83-.052*wave*sin(TAU*v)]
  },true)
  const eye:V=[.225,.032,.207*q]
  s.ball(eye,[.177,.178,.11],dye(0x54232d,20),0,31)
  s.ball([.23,.036,.233*q],[.135,.136,.116],dye(0xcda883,22),0,34)
  s.ball([.235,.036,.282*q],[.11,.109,.078],dye(0x010611,23),0,28)
  s.ball([.215,.096,.343*q],[.015,.006,.004],beam(0xbffaff,1.24),-.51,10)
  s.ball([.245,.111,.338*q],[.006,.005,.005],beam(0xf2fffe,1.41),0,7)
  for(let j=0;j<7;j++){
   const y=(j-3)*.034
   s.tube([[-.07,y+.024,.213*q],[.001,y,.18*q],[.116,y+.013,.215*q]],.006,dye(0xfb976b,20),12,5)
  }
 }
 for(let i=0;i<10;i++){
  const long=i>=8,a=long?(i===8?.32:PI+.17):i*TAU/8+.14
  const reach=long?(i===8?3.28:2.93):1.22+.55*s.roll()
  const spine=(u:number):V=>{
   const r=.146+.16*u+.29*u*u
   const wiggle=.046*sin(u*7+i)*u
   const x=.367+reach*u-(long?0:.22*Math.pow(u,5))
   const y=r*cos(a)+u*(long?.28:.19)*sin(i*2.3+u*6.4)+wiggle
   const z=r*sin(a)+.156*u*sin(u*8.+i)
   return [x,y,z]
  }
  const radius=(u:number)=>long?.019+.016*(1-u)+.039*Math.pow(Math.max(0,sin((u-.78)*PI/.22)),2)*Number(u>.78):
   .071*Math.pow(1.004-u,.81)+.004
  s.tube(Array.from({length:36},(_,j)=>spine(j/35)),radius,hide,96,12)
  const count=long?14:28
  for(let j=0;j<count;j++){
   const u=long?.788+.19*j/count:.077+.814*j/count
   const [x,y,z]=spine(u),r=radius(u)
   for(const side of [-1,1]){
    const b=a+.42*side
    const cup:V=[x,y-.93*r*cos(b),z-.93*r*sin(b)]
    s.ball(cup,[r*.29,r*.32,r*.31],dye(0xf6ba91,24),0,5)
    s.ball([x,y-1.144*r*cos(b),z-1.144*r*sin(b)],[r*.18,r*.164,r*.167],0x340f20,0,4)
   }
  }
 }
 const body=s.build(12)
 body.group.name='Gece geçişi · Kalamar'
 return body
}

export class Midnight{
 readonly bathyal:Bathyal
 private visitor?:Specimen
 readonly squidTrail=new T.Vector4(0,0,0,0)
 private tap=new T.Vector3(.5,.5,-20)
 constructor(private scene:T.Scene,private probe:T.Vector4){this.bathyal=new Bathyal(scene)}
 aim(x:number,y:number,time:number){
  this.tap.set(x,y,time)
 }
 update(p:number,t:number,camera:T.PerspectiveCamera,look:number[],center:number,height:number){
  const a=camera.aspect
  const mobile=1-T.MathUtils.smoothstep(a,.58,1.28)
  const rise=(lo:number,hi:number)=>T.MathUtils.smoothstep(p,lo,hi)
  const focus=(mid:number,width:number)=>1-T.MathUtils.smoothstep(Math.abs(p-mid),.038,width)
  const cross=focus(10.414,.355)
  const whale=focus(11.48,.41)
  const sweep=rise(12.11,12.283)*(1-rise(13.04,13.31))
  const tap=1-T.MathUtils.smoothstep(t-this.tap.z,.42,2.06)
  const trench=p>=20.25&&p<22.57
  const bottom=trench||p>=17.27&&p<18.78
  const beamX=bottom?.5+.116*sin((p-17.43)*11.):cross>0?.77-.67*rise(10.29,10.58):whale>0?.64-.48*rise(11.26,11.79):
   p>13.2?.5+.15*sin(p*6.):.79-.498*rise(12.27,12.77)+.174*mobile
  const beamY=bottom?.451+.042*sin(p*9.):cross>0?.46:whale>0?.45:p>13.2?.46:.693-.212*rise(12.54,12.92)-.16*mobile
  // The beam follows the camera until the visitor aims it. Ease back
  // after a tap, keeping the hot spot reachable at either screen edge.
  const manual=rise(10.08,10.23)*(1-rise(13.03,13.27))
  const weight=manual*T.MathUtils.smoothstep(Math.hypot(...look),.055,.32)
  const x=T.MathUtils.lerp(T.MathUtils.lerp(beamX+.61*look[0]+.037*sin(t*.72),.5+look[0],weight),this.tap.x,tap)
  const y=T.MathUtils.lerp(T.MathUtils.lerp(beamY+.46*look[1]+.033*cos(t*.63),.5+look[1],weight),this.tap.y,tap)
  const light=Math.max(.96*rise(20.25,20.438)*(1-rise(22.42,22.57)),.94*rise(17.28,17.435)*(1-rise(18.61,18.76)),.76*cross,.88*whale,sweep,.51*focus(12.324,.19),
   .28*focus(13.273,.15),.16*focus(13.551,.18),.79*focus(14.768,.19),.84*focus(16.43,.25))
  this.probe.set(x,y,a,light*(1+.23*tap))
  this.bathyal.update(p,t,camera,look,center,height,this.probe,t-this.tap.z)
  this.squidTrail.w=0
  if(this.visitor)this.visitor.group.visible=false
  if(p<9.48||p>11.63){
   if(this.visitor){release(this.visitor.group);this.visitor=undefined}
   return
  }
  if(!this.visitor){
   this.visitor=squid()
   this.scene.add(this.visitor.group)
   this.visitor.group.visible=false
  }
  if(p<10.076||p>10.79)return
  const {group,uniforms:u}=this.visitor
  const q=(p-10.414)/.316
  // Establish the complete animal, lock on the eye, then follow the
  // two feeding clubs past the lens. The scroll curve is reversible.
  const enter=rise(10.095,10.268),pass=rise(10.451,10.754)
  const zoom=rise(10.274,10.456)*(1-rise(10.536,10.742))
  const jet=rise(10.39,10.516)*(1-rise(10.517,10.694))
  const dist=15.92+1.9*q*q-(10.27-.96*mobile)*zoom-.234*tap
  const scale=Math.min(4.48,a*2.49+1.58*mobile)
  const x0=.422+.676*(1-enter)-(.047+.022*mobile)*zoom-(1.38-.76*mobile)*pass+.054*look[0]
  const y0=.446-.074*mobile+.116*(1-enter)+.023*zoom-(.33+.584*mobile)*pass+.018*sin(t*.77)+look[1]*.054
  group.position.copy(camera.position)
  group.position.x+=(x0-.5)*dist*a/1.12
  group.position.y+=(center-y0)*dist/1.12
  group.position.z-=dist
  group.scale.setScalar(scale)
  group.rotation.set(-.227+.134*sin(t*.61)+.276*jet,.29-.52*zoom+.332*pass,
   -.189-.876*mobile+.062*cos(t*.47)-.196*pass,'ZYX')
  u.probe.value.copy(this.probe)
  u.lightDir.value.set(.7+.39*look[0],.78-.39*look[1],.38)
  u.t.value=t+3.31*p
  u.echoAge.value=t-this.tap.z
  u.jaw.value=jet
  u.depth.value=1
  u.viewHeight.value=height
  u.mist.value=.72*(1-cross)
  u.strength.value=rise(10.08,10.21)*(1-rise(10.616,10.786))
  // Screen-space anchor, direction and strength shared with the plankton.
  this.squidTrail.set(x0,y0,-group.rotation.z,Math.max(zoom,jet)*u.strength.value*(1-.43*mobile))
  group.visible=true
 }
}
