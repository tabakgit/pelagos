import {dragonfish,fangtooth} from './mesopelagic'
import {trenchCasts} from './trenchLife'
import {abyssalCasts} from './abyssal'
import * as T from 'three'
import {Sculpture,beam,dye,TAU,PI,sin,cos,release} from './sculpture'
import type {Specimen,V} from './sculpture'

// The large forehead, suspended lower jaw, low dorsal hump and horizontal
// flukes share one deforming body. The long axis runs nose to tail.
function cachalot(){
 const s=new Sculpture(),skin=dye(0x5f7278,25),lip=dye(0xadb7ab,26)
 s.loft([[-2.19,.17,.018,.025],[-2.16,.15,.256,.193],[-2.04,.136,.372,.314],
  [-1.75,.147,.391,.349],[-1.32,.128,.385,.361],[-.94,.069,.404,.367],
  [-.61,.025,.439,.392],[-.24,.006,.437,.384],[.22,.015,.392,.328],
  [.62,.027,.31,.231],[.97,.01,.243,.177],[1.34,-.024,.161,.106],
  [1.68,-.052,.088,.075],[1.87,-.056,.059,.088],[2.06,-.061,.002,.006]],skin,148,80)
 s.loft([[-2.02,-.229,.012,.048],[-1.96,-.255,.041,.106],[-1.59,-.278,.045,.133],
  [-1.24,-.302,.062,.174],[-.92,-.324,.068,.207],[-.69,-.316,.078,.242],[-.43,-.282,.027,.1]],lip,52,30)
 for(const side of [-1,1]){
  s.tube([[-2.084,-.177,.106*side],[-1.93,-.216,.154*side],[-1.51,-.231,.184*side],[-1.14,-.248,.213*side],[-.91,-.222,.284*side]],.009,0x101e27,36,6)
  s.ball([-.897,-.117,.342*side],[.074,.049,.025],dye(0x25343b,29),-.16,22)
  s.tube([[-.962,-.106,.34*side],[-.91,-.074,.358*side],[-.854,-.084,.346*side],[-.79,-.116,.324*side]],u=>.012*sin(PI*u),skin,31,9)
  s.ball([-.915,-.114,.361*side],[.031,.027,.017],dye(0x02131a,30),0,21)
  s.ball([-.925,-.104,.377*side],[.007,.006,.003],beam(0xb4e8ef,.82),0,7)
  s.fin([-.726,-.168,.293*side],[-.79,-.26,.681*side],[-.224,-.241,.393*side],[-.189,-.376,.701*side],.049,skin)
  s.patch(44,20,skin,(u,v)=>{
   const r=sin(PI*u),a=TAU*v
   return [1.878+.343*u-(.12+.176*r)*(1-u**6)*cos(a),-.06+.063*u*u+.047*(1-u)*sin(a),side*(.018+.729*u)]
  },true)
 }
 s.fin([.363,.344,0],[.62,.678,0],[.766,.278,0],[.896,.224,0],.064,skin)
 for(let j=0;j<6;j++){
  const r=.061-.006*j
  s.ball([.884+.128*j,.271-j*.041,0],[.127,r,.052],skin,-.31,12)
 }
 // Small silhouettes peel off the leading edge at different depths.
 for(let j=0;j<16;j++){
  const x=-2.51+s.roll()*2.1,y=-.51-.51*s.roll(),z=.2+s.roll()*.55
  s.ball([x,y,z],[.058,.012,.011],dye(0x8bacb4,27),0,6)
  s.fin([x+.033,y,z],[x+.077,y+.041,z],[x+.077,y-.041,z],[x+.069,y,z],.002,dye(0x65828b,27))
 }
 return s.build(14,true)
}
function pelican(){
 const s=new Sculpture(),skin=dye(0x46283d),fin=dye(0x61364d,5,.62)
 s.loft([[-1.21,.172,.005,.008],[-1.13,.183,.064,.062],[-.88,.172,.12,.129],[-.644,.12,.147,.151],[-.329,.034,.114,.13],[.033,.012,.094,.083],[.51,0,.049,.042],[1.29,0,.009,.009],[1.61,0,.005,.005]],skin)
 s.eyes(-1.114,.202,.054,.026)
 // The mouth opens into a tapered throat. Both lips and the floor of
 // the pouch share a single section curve to keep the seam closed.
 const pouch=(u:number,v:number,side:number):V=>{
  const r=sin(u*PI)
  const roof=.13-.094*u
  return [-1.203+.713*u,roof-v*(.46-.31*u+.214*r),side*(.029+.081*u+.096*r*sin(PI*v))]
 }
 s.patch(44,24,dye(0x763040,28),(u,v)=>{
  const [x,y,z]=pouch(u,1,1)
  return [x,y-.021*sin(PI*v),z*(2*v-1)]
 })
 s.patch(24,30,dye(0x3c192c,28),(u,v)=>{
  const [x,y,z]=pouch(.952,v,1)
  return [x,y,z*(2*u-1)]
 })
 for(const q of [-1,1]){
  s.patch(46,20,dye(0xa34a57,28,.86),(u,v)=>{
   return pouch(u,v,q)
  })
  s.tube([[-1.198,.13,.032*q],[-.884,.08,.123*q],[-.505,.036,.116*q]],.016,0xbf7a7a)
  s.tube(Array.from({length:21},(_,i)=>pouch(i/20,1,q)),.017,dye(0xe09e84,28),34,8)
  for(let k=0;k<9;k++){
   const f=.06+.084*k
   s.tube(Array.from({length:11},(_,j)=>pouch(f+.038*sin(j*PI/10),j/10,q)),
    u=>.0026*sin(u*PI),dye(0xc8877c,28,.67),18,5)
  }
 }
 s.patch(56,12,fin,(u,v)=>[-.48+u*1.78,(.094+.132*v)*(1-u),.008])
 s.glow([1.56,0,0],.184,0x51d5fc)
 s.ball([1.56,0,0],[.021,.012,.012],beam(0x70dfff))
 return s.build(15,true)
}
function lureChain(){
 const s=new Sculpture()
 const axis=(u:number):V=>[.13*sin(5*u),.96-1.96*u,.115*cos(4*u)]
 s.tube(Array.from({length:20},(_,i)=>axis(i/19)),.016,dye(0xe9b991,0,.63))
 for(let i=0;i<34;i++){
  const [x,y,z]=axis(i/34),a=i*2.4
  const r=i<12?.14:.085
  s.ball([x+r*cos(a),y,z+r*sin(a)],[r*.76,r,r*.76],dye(0xf6c0b3,0,.32),a,11)
  s.ball([x+r*cos(a),y,z+r*sin(a)],[.023,r*.71,.031],0x9c3032,a,8)
  if(i<10||i%2)continue
  const end:V=[x+.53*cos(a),y-.25-.29*s.roll(),z+.51*sin(a)]
  s.tube([[x,y,z],[x+.24*cos(a),y-.055,z+.22*sin(a)],[end[0]-.032,y-.21,end[2]],end],.006,0xbc8b8f,25,5)
  s.ball(end,[.041,.018,.022],beam(0xff4b32,1.28),a,10)
  s.glow(end,.268,0xff2412)
 }
 return s.build(16,true)
}
function loosejaw(){
 const s=new Sculpture(),skin=dye(0x21263a)
 s.loft([[-1.12,.086,.01,.01],[-.91,.126,.087,.117],[-.698,.079,.161,.153],[-.413,.018,.185,.178],[.178,0,.145,.142],[.618,-.018,.116,.1],[1.029,0,.037,.036]],skin)
 for(const q of [-1,1]){
  s.tube([[-1.11,-.134,.012*q],[-.943,-.196,.073*q],[-.631,-.148,.141*q],[-.57,.015,.131*q]],.017,0x8f6877)
  for(let j=0;j<11;j++){
   const x=-1.094+j*.034
   s.tube([[x,-.14-.05*sin(j*.29),.008*j*q],[x+.031,-.136+.105*s.roll(),.008*j*q]],u=>.009*(1-u),0xbbcfd2,4,4)
  }
  s.fin([.96,0,0],[1.27,.33*q,0],[1.09,.02*q,0],[1.32,.196*q,0],.009,skin)
  s.ball([-.783,.023,.147*q],[.069,.021,.013],beam(0xff3821,1.6),.041,16)
  s.glow([-.78,.02,.165*q],.37,0xff220e)
  s.glow([-.63,.102,.152*q],.146,0x58c4fd)
 }
 s.eyes(-.804,.121,.128,.071)
 s.fin([.45,.096,0],[.596,.32,0],[.858,.068,0],[.884,.063,0],.007,skin)
 return s.build(17,true)
}
function dumbo(){
 const s=new Sculpture(),skin=dye(0xc57c6b),web=dye(0xd37e72,0,.86)
 s.ball([0,.14,0],[.402,.536,.414],skin,.17,39)
 s.ball([0,-.14,0],[.429,.235,.419],skin,0,29)
 for(const q of [-1,1]){
  s.fin([q*.284,.27,0],[q*.64,.944,.056],[q*.53,.061,.041],[q*.906,.446,-.11],.096,web)
  s.ball([.286*q,.005,.312],[.123,.117,.111],0xb56e69,0,18)
  s.ball([.29*q,.006,.372],[.076,.081,.075],0x132131,0,19)
  s.ball([.29*q-.023,.034,.437],[.015,.015,.011],beam(0x9adffa),0,7)
 }
 for(let i=0;i<8;i++){
  function arm(u:number,v:number):V{
   const a=(i+v)*TAU/8+.21*u
   const arch=sin(PI*v),r=.28+.36*u+.083*sin(u*PI)-.115*arch*u
   return [r*cos(a),-.152-.535*u+.13*arch*u+.098*sin(a*3)*u*u,r*sin(a)]
  }
  s.patch(24,12,web,arm)
  s.tube(Array.from({length:16},(_,j)=>arm(j/15,0)),u=>.073*(1.03-u),skin)
  for(let k=1;k<10;k++){
   const [x,y,z]=arm(k*.095,0)
   s.ball([x*.94,y,z*.94],[.026,.019,.026],0xffceb5,0,7)
  }
 }
 return s.build(18,true)
}
function tripod(){
 const s=new Sculpture(),skin=dye(0x918879,6)
 s.loft([[-1.059,.024,.007,.009],[-.881,.05,.108,.091],[-.54,.05,.155,.131],[-.241,.04,.155,.122],[.249,.032,.091,.074],[.871,-.011,.025,.019]],skin)
 s.eyes(-.842,.087,.092,.018)
 for(const q of [-1,1]){
  s.tube([[-.26,-.025,.074*q],[-.356,-.42,.29*q],[-.636,-1.13,.582*q]],u=>.016-.01*u,0xdbc99e)
  for(let j=0;j<5;j++)s.tube([[-.59,.048,.106*q],[-.76,.14+.068*j,.32*q],[-1.12-.06*j,.176+.097*j,.47*q]],.004,0xafe4ee)
  s.fin([.79,0,0],[1.1,.28*q,0],[.94,-.05*q,0],[1.17,.15*q,0],.009,skin)
 }
 s.tube([[.879,-.012,0],[1.087,-.46,0],[1.41,-1.13,0]],u=>.019-.012*u,0xe2c197)
 s.fin([-.417,.16,0],[-.338,.364,0],[.073,.115,0],[.18,.113,0],.008,skin)
 // Keep the tips grounded while the two long pectoral fins sense the current.
 s.patch(30,56,dye(0x526259,29,.89),(u,v)=>{
  const x=3.15*u*cos(TAU*v),z=2.65*u*sin(TAU*v)
  const sand=.018*sin(x*7+z*3)*sin(z*9)+.012*sin(z*21-4*x)
  const contact=Math.min(Math.hypot(x+.636,Math.abs(z)-.582),Math.hypot(x-1.41,z))
  return [x,-1.125+sand*T.MathUtils.smoothstep(contact,.03,.26),z]
 },true)
 return s.build(19,true)
}

// Each subject has a fixed place in the descent. Build a little ahead of
// the lens, and keep a margin on either side for reversing the scroll.
const casts=[
 {at:7.718,half:.153,make:dragonfish,size:2.16,mode:28},
 {at:8.695,half:.168,make:fangtooth,size:1.96,mode:29},
 {at:11.48,half:.411,make:cachalot,size:3.61,mode:14},
 {at:12.324,half:.201,make:pelican,size:1.96,mode:15},
 {at:13.273,half:.177,make:lureChain,size:2.18,mode:16},
 {at:13.551,half:.183,make:loosejaw,size:1.93,mode:17},
 {at:14.768,half:.181,make:dumbo,size:2.14,mode:18},
 {at:16.43,half:.246,make:tripod,size:1.66,mode:19},
 ...abyssalCasts, ...trenchCasts
]
export class Bathyal{
 private models=new Map<number,Specimen>()
 // Project emitting organs into the same off-axis lens as the animals.
 readonly emitter=new T.Vector3()
 private source=new T.Vector3()
 constructor(private scene:T.Scene){}
 update(p:number,t:number,camera:T.PerspectiveCamera,look:number[],center:number,height:number,probe:T.Vector4,echoAge:number){
  this.emitter.z=0
  const a=camera.aspect,phone=1-T.MathUtils.smoothstep(a,.59,1.3)
  for(const {at,half,make,size,mode} of casts){
   let life=this.models.get(mode)
   // An early, distant crossing foreshadows the inspection at 1,240 m.
   // Both passes use the same specimen cache and the same tail stroke.
   const shadow=mode===14&&p<9.4
   const delta=p-(shadow?7.303:at),radius=shadow?.192:half,d=delta/radius
   if(life)life.group.visible=false
   if(Math.abs(delta)>radius+.86){
    if(life){release(life.group);this.models.delete(mode)}
    continue
   }
   if(!life&&Math.abs(delta)<radius+(mode===28||mode===29?.365:.21)){
    life=make()
    life.group.visible=false
    this.scene.add(life.group)
    this.models.set(mode,life)
   }
   if(!life||Math.abs(d)>=1)continue
   const {group,uniforms:u}=life
   const smooth=(l:number,h:number)=>T.MathUtils.smoothstep(d,l,h)
   if(mode===29){
    // Hold a side view, turn toward the camera, then let the jaw snap shut.
    const near=smooth(-.83,.026)
    const strike=smooth(.032,.431),leave=smooth(.39,.93)
    const blink=T.MathUtils.smoothstep(echoAge,0,.104)*(1-T.MathUtils.smoothstep(echoAge,.16,.84))
    const distance=9.27-4.71*near-1.73*strike+3.65*leave-.33*blink
    const x=.497+.34*(1-near)-.133*strike-.95*leave+.021*sin(.95*t)
    const y=.418+.21*(1-near)+.023*sin(t*.72)-.21*leave
    group.position.copy(camera.position)
    group.position.x+=(x-.5)*distance*a/1.12+look[0]*.21
    group.position.y+=(center-y)*distance/1.12+look[1]*.18
    group.position.z-=distance
    group.rotation.set(.094*cos(t*.72),.25+.71*(1-near)+.81*strike-1.16*leave+.176*look[0],.064*sin(.86*t)-.129*strike,'ZYX')
    group.scale.setScalar(size*Math.min(1.,a*.73))
    u.t.value=t;u.viewHeight.value=height
    u.lightDir.value.set(-.41+.49*look[0],.78,.66)
    u.strength.value=smooth(-1,-.47)*(1-smooth(.59,.988))
    u.mist.value=.61*(1-near)+.44*leave
    u.jaw.value=.034+.63*smooth(-.395,.14)*(1-smooth(.24,.411))+.32*blink
    group.visible=true
    continue
   }
   if(shadow||mode===28){
    const hunter=mode===28
    const near=smooth(-.84,.072)*(1-smooth(.38,.99))
    const age=T.MathUtils.smoothstep(echoAge,0,.14)*(1-T.MathUtils.smoothstep(echoAge,.35,1.54))
    const dart=smooth(.08,.53)
    const distance=hunter?9.2-4.65*near-1.44*dart-.39*age:24.2-5.2*near
    const x=hunter?.56-.242*d-.53*d*d*d-.049*age:.492-.58*d-.52*d*d*d
    const y=hunter?.392-.004*phone-.096*d+.018*cos(.9*t):.284+.116*d-.038*phone+.013*sin(t*.59)
    const scale=hunter?size*Math.min(.94,a*.64):Math.min(5.82,3.08*a+.16*phone)
    group.position.copy(camera.position)
    group.position.x+=(x-.5)*distance*a/1.12+look[0]*.18
    group.position.y+=(center-y)*distance/1.12+look[1]*.14
    group.position.z-=distance
    group.scale.setScalar(scale)
    group.rotation.set(hunter?.098*sin(.83*t):.36+.081*sin(t*.39),
     hunter?.38-.74*d+.061*cos(t)+.19*age:.15-.24*d,
     hunter?-.087+.17*dart+.049*sin(.74*t):.147+.18*phone+.031*cos(.91*t),'ZYX')
    u.t.value=t;u.viewHeight.value=height
    u.lightDir.value.set(-.34+.44*look[0],.85,.57)
    u.mist.value=hunter?.72*(1-near):0
    u.depth.value=.76
    u.strength.value=smooth(-1,-.412)*(1-smooth(.56,1))*(hunter?1:.84)
    u.reveal.value=hunter?smooth(-.84,-.16):1
    u.jaw.value=hunter?.08+.33*age+.76*smooth(-.32,.32)*(1-smooth(.32,.524)):0
    u.echoAge.value=echoAge
    group.visible=true
    continue
   }
   const whale=mode===14,bottom=mode===19,drift=mode===16||mode===18
   const near=smooth(-.71,.07)*(1-smooth(.37,.91))
   const strength=smooth(-1,-.54)*(1-smooth(.57,1))
   const approach=smooth(-.47,.093)*(1-smooth(.37,.827))
   const exit=smooth(.129,.86)
   const distance=whale?13.7-5.53*approach+2.1*d*d:mode===15?9.6-4.36*near:8.92-2.53*near
   let x=.5+.036*sin(.79*t+at)+look[0]*.065
   let y=.44+.041*cos(t*.61+at)+look[1]*.046
   let trim=.06*cos(t*.69+at)
   let yaw=.28*sin(t*.63+at)+.35*d
   const bed=(mode>=20&&mode<=22)||mode>=25
   if(bed){
    x=.5+.058*look[0]-.19*d
    y=.447+.31*d*d+.028*look[1]
    trim=.024*look[0]
    yaw=.35-.67*d+.14*look[0]
    if(mode===27){
     y-=.052
     yaw=.36-.76*d+.29*look[0]
    }
   }else if(mode===24){
    x+=.105-.43*d-.67*d*d*d
    y+=.031-.16*d+.018*sin(t*1.84)
    trim+=.37*phone+.081*d
    yaw=.25*cos(.85*t)-.34*d
   }else if(mode===23){
    x+=.065-.36*d-.71*d*d*d
    y+=.026-.17*d
    trim+=.32*phone+.09*d
   }else if(whale){
    // The snout arrives first. Track the eye, then let the tail leave overhead.
    x=.501+.91*(1-smooth(-.933,-.432))+(.257+.049*phone)*approach-.973*exit+.025*look[0]
    y=.448-.038*phone-.047*approach-.386*exit+.024*cos(t*.63)+.041*look[1]
    trim=.145-.47*phone+.046*approach+.113*exit+.025*cos(t*.69)
    yaw=.262-.336*smooth(-.621,.563)+.081*look[0]
   }else if(mode===15){
    // Rise below the pouch, then orbit around its opening.
    x=.581-.078*phone-.249*d-.681*d*d*d+.049*look[0]
    y=.418-.083*d+.027*sin(t*.73)+.04*look[1]
    trim=-.058+.18*d+.047*sin(t*.66)
    yaw=.42+.541*smooth(-.18,.45)+.124*look[0]+.06*sin(t*.71)
   }else if(mode===17){
    x=.554-.304*d-.713*d*d*d+.041*look[0]
    y=.446-.062*d+.028*cos(t*.54)
    yaw=.169+.371*d+.142*look[0]
   }else if(bottom){
    x=.52-.27*d+.048*look[0];y=.435+.41*d*d
    trim=0;yaw=.38-.43*d
   }else if(drift){
    y-=.82*d*d*d
    x+=.13*d
    trim+=.29*d
   }else{
    x-=.22*d+.74*d*d*d
    y-=.07*d
    trim+=.13*sin(t*.5)+.28*phone
   }
   group.visible=true
   group.position.copy(camera.position)
   group.position.x+=(x-.5)*a*distance/1.12
   group.position.y+=(center-y)*distance/1.12
   group.position.z-=distance
   const pitch=bed?(mode===21?1.04:mode===22||mode===25?.33:mode===27?.46:.19)+.14*near+.077*look[1]:bottom?.14+.055*look[1]:.11*sin(.62*t+at)+.16*look[1]
   group.rotation.set(pitch,yaw,trim,'ZYX')
   group.scale.setScalar(size*Math.min(1.,a*(mode===20?2.08:mode===23||mode===24?.96:mode===21?1.06:mode===25?1.11:mode===26?1.19:whale?.67:mode===15?.736:drift?2.02:1.37)))
   u.t.value=t;u.viewHeight.value=height
   u.strength.value=strength;u.mist.value=(1-near)*.64
   u.lightDir.value.set(-.32+.42*look[0],.84-.37*look[1],.66)
   u.echoAge.value=echoAge
   if(whale||mode===17){
    const nose=this.source
    if(whale)nose.set(-2.164,.173,.061)
    else nose.set(-.783,.023,.149)
    nose.multiply(group.scale).applyQuaternion(group.quaternion)
     .add(group.position).sub(camera.position).applyMatrix4(camera.projectionMatrix)
    this.emitter.set(.5+.5*nose.x,.5-.5*nose.y,(whale?1:-1)*strength)
   }
   if(mode===15){
    const touch=T.MathUtils.smoothstep(echoAge,0,.21)*(1-T.MathUtils.smoothstep(echoAge,.46,1.53))
    u.jaw.value=.1+.69*smooth(-.63,.094)*(1-smooth(.241,.549))+.19*touch
   }
   u.depth.value=1;u.dark.value=.64;u.probe.value.copy(probe)
  }
 }
}
