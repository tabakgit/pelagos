import {bloodyBelly,barreleye,vampireSquid} from './mesopelagic'
import {manta} from './mobula'
import {Sculpture,dye,beam,PI,sin,cos,TAU,abs,sqrt,max,pow,mix} from './sculpture'
import type {V} from './sculpture'

import {anglerHead} from './angler'
import {sediment} from './abyssal'
import {phantom} from './phantom'

type Form=(s:Sculpture)=>number
const redJelly:Form=s=>{
 const rim=0xff8756
 const bell=(u:number,b:number):V=>{
  const angle=u*1.954
  const r=.674*sin(angle)*(1+.014*pow(u,3)*cos(24*b))
  return [r*cos(b),.153+cos(angle)*.674*.878+.019*u*u*u*sin(24*b),r*sin(b)]
 }
 s.patch(72,192,dye(0xf43828,4,1,.16),(u,v)=>bell(u,-v*TAU),true)
 const edge=Array.from({length:121},(_,i)=>bell(1,i*TAU/120))
 s.tube(edge,.008,dye(rim,0,.82,.54),154,6)
  s.ball([0,.167,0],[.387,.256,.387],dye(0x670714,25),0,32)
  for(let i=0;i<7;i++){
   const a=i*TAU/7, length=.76+.103*sin(i*8.4)
   s.patch(56,32,dye(rim,25),(u,v)=>{
    const theta=a+.29*sin(5.*u+i)
    const r=.193+.14*u+.048*sin(6.*u+i)
    const fold=TAU*v
    const radius=.103*pow(1.001-u,.306)*(1+.048*sin(24*u+i)+.1*sin(4*fold))
    return [r*cos(theta)+radius*cos(fold),.206-u*length+.009*sin(4*fold),r*sin(theta)+radius*sin(fold)]
   },true)
  }
 return 13
}
function octopus(s:Sculpture){
 const c=0xc56537,soft=dye(c,9), highlight=0xffb17a
 s.ball([.058,.42,-.093],[.416,.526,.394],soft,-.31)
 s.ball([0,.147,.04],[.453,.307,.361],soft)
 for(const side of [-1,1]){
  s.ball([side*.295,.167,.281],[.17,.162,.157],dye(0xcf8240,7))
  s.ball([side*.304,.163,.341],[.157,.108,.113],dye(0x0d0916,8))
  s.ball([side*.289,.219,.425],[.036,.018,.03],beam(0xffe4ca,.82),0,7)
  s.ball([side*.316,.162,.418],[.125,.019,.04],0x090310)
 }
 for(let j=0;j<88;j++){
  const a=s.roll()*TAU,b=s.roll()*PI, r=s.roll()*.024+.007
  s.ball([.061+.417*cos(a)*sin(b)+.057*cos(b),.412+.50*cos(b),-.09+.394*sin(b)*sin(a)],[r,r,r],dye(highlight,9),0,4)
 }
 const arm=(i:number,u:number):V=>{
  const a=i*PI/4+.22+u*u*.57
  const r=.244+.55*u+.137*sin(4*u)-.139*sin(u*6.23+i*1.3)*u
  return [r*cos(a),.089-.79*u+.204*sin(i*9.+u*6.)*u+.149*pow(u,4),r*sin(a)]
 }
 for(let i=0;i<8;i++){
  const rad=(u:number)=>.118*pow(1.016-u,1.23)+.007
  s.patch(48,12,soft,(u,v)=>{
   const a=arm(i,u),b=TAU*v,r=rad(u)
   return [a[0]+r*cos(b),a[1]+.036*cos(b+i),a[2]+r*sin(b)]
  },true)
  s.patch(28,12,dye(c,9),(u,v)=>{
   const j=u*.33
   const a=mix(arm(i,j),arm(i+1,j),v)
   return [a[0],a[1]+.194*u*sin(v*PI),a[2]]
  })
  for(let k=0;k<13;k++){
   const u=.199+.056*k,pt=arm(i,u),r=rad(u)
   const x=pt[0]-.43*r*cos(i*PI/4),z=pt[2]+r*.62
   s.ball([x,pt[1]-.036,z],[r*.446,r*.427,r*.37],highlight,0,5)
   s.ball([x,pt[1]-.036,z+r*.295],[r*.244,r*.244,r*.098],0x6d2a27,0,4)
  }
 }
 return 6
}

// Tail fans, a hinged mandible, and the unpaired fins share attachment
// points with the body profiles below.
function fish(s:Sculpture,id:string){
 const viper=id==='engerek',whip=id==='yutucu',angler=id==='fener',snail=id==='salyangoz',cusk=id==='morina'
 const hide=viper?0x63788e:whip?0x582946:angler?0x774b37:snail?0xffc4bc:0xb79e82
 const trim=viper?0x9fdaf8:whip?0x833452:angler?0xc79365:snail?0xffdbd2:0xddc092
 const skin=dye(hide,snail?28:angler?9:6,snail?.6:1)
 const fin=dye(trim,5,snail?.46:.7)
 if(whip){
  s.loft([[-1.04,.165,.006,.008],[-.882,.16,.046,.118],[-.647,.115,.089,.162],[-.431,.013,.194,.194],[-.14,.001,.131,.109],[.229,.035,.066,.055],[.562,.128,.034,.031],[.8,.111,.022,.022],[1.04,-.094,.015,.014],[1.217,-.211,.009,.01],[1.52,-.09,.003,.003]],skin)
  s.eyes(-.888,.172,.114,.028)
  const tip:V=[1.52,-.09,0]
  s.ball(tip,[.033,.013,.012],beam(0xff8e82));s.glow(tip,.32,0xe24d6a)
 }else if(viper){
  s.loft([[-1,.123,.01,.02],[-.863,.127,.08,.112],[-.665,.071,.142,.161],[-.439,.016,.169,.15],[.014,-.005,.127,.104],[.605,-.027,.061,.057],[.831,-.016,.025,.029]],skin)
  s.eyes(-.796,.134,.127,.069,0xc7d8dd)
  s.tube([[-.33,.15,0],[-.55,.482,0],[-.784,.596,0],[-1.093,.477,0]],u=>.013-.008*u,trim,32)
  s.ball([-1.093,.477,0],[.027,.027,.027],beam(0x7cefff));s.glow([-1.093,.477,0],.327,0x65beff)
  for(const q of [-1,1])for(let j=0;j<28;j++){
   const x=-.564+j*.045
   const a:V=[x,-.128+.084*j/28,(.104-.071*j/28)*q]
   s.ball(a,[.012,.011,.014],beam(0x8de7fb,1.61),0,6)
   s.glow(a,.113,0x55caff)
   if(!(j%4))s.glow(a,.39,0x164e8c)
  }
 }else if(angler){
  anglerHead(s)
 }else{
  const length=snail?1:1.23
  s.loft([[-1.038,-.031,.007,.02],[-.922,.014,.173,.213],[-.682,.025,.269,.301],[-.425,.01,.263,.27],[-.17,-.026,.209,.206],[.063,-.039,.149,.124],[.467,-.04,.086,.077],[.757,.006,.062,.041],[length,.042,.007,.008]],skin)
  if(snail){
   s.ball([-.498,-.06,0],[.282,.138,.159],dye(0x983f43,9))
   s.ball([-.355,-.082,.032],[.173,.101,.131],dye(0xda876b,9))
   for(let j=0;j<24;j++){
    const x=-.335+j*.049,h=.12*(1-j/24)
    for(const side of [-1,1])s.tube([[x,.017,0],[x+.058,.016-h*.51,h*.43*side],
     [x+.091,.015-h*.87,h*.56*side]],.0041,dye(0xffddb3,1),6,4)
   }
   s.tube([[-.477,.084,0],[.063,-.039,0],[.6,-.017,0],[.961,.024,0]],u=>.025-.02*u,0xd9ad96)
  }
  s.eyes(-.823,.076,.245,snail?.047:.063,snail?0x703d32:0xd4b054)
  for(const q of [-1,1]){
   s.tube([[-1.033,-.046,0],[-.938,-.065,.177*q],[-.849,-.078,.23*q],[-.725,-.069,.289*q]],.012,0x653631)
   if(cusk)s.tube([[-.94,-.116,0],[-.937,-.205,.014*q],[-.867,-.264,.017*q]],u=>.009*(1-u),trim)
  }
  for(const q of [-1,1])s.patch(76,9,fin,(u,v)=>{
   const x=(q>0?-.436:-.075)*(1-u)+length*u, y=-.007-.035*sin(PI*u*1.4)
   const h=(q>0?.228:.147)*pow(1-u,1.49)
   return [x+.132*v,y+q*(h+(v*.148-.022)*pow(1.03-u,.54)),.016*v*sin(24*u)]
  })
 }
 if(whip||viper){
  const upper:V=whip?[-1.04,.137,0]:[-1,.113,0]
  const lower:V=whip?[-1.014,-.327,0]:[-1.032,-.191,0]
  const hinge:V=whip?[-.421,-.077,.189]:[-.612,-.067,.144]
  const edge=(u:number,top:boolean,q:number):V=>{
   const p=mix(top?upper:lower,hinge,u)
   p[2]=q*hinge[2]*sqrt(u)*(1+.26*sin(PI*u))
   p[1]+=(top?.058:-.069)*sin(PI*u);return p
  }
  s.patch(30,22,dye(0x380f1c,9),(u,v)=>[hinge[0]-.176*(1-v*v)+.069*sin(u*PI),lower[1]+u*(upper[1]-lower[1]),hinge[2]*(2*v-1)])
  for(const q of [-1,1]){
   s.patch(36,14,0x280e19,(u,v)=>{
    const pt=mix(edge(u,false,q),edge(u,true,q),v)
    pt[0]+=.23*(1-u)*sin(PI*v)
    pt[2]*=1-.43*sin(PI*v)
    return pt
   })
   s.patch(33,18,skin,(u,v)=>{
    const a=edge(u,false,q),b:V=[hinge[0]+.378,-.058,.103*q]
    const p=mix(a,b,v)
    p[1]-=(whip?.222:.158)*sin(PI*v)
    p[2]+=q*.071*sin(PI*v)
    return p
   })
   for(const high of [true,false]){
    s.tube(Array.from({length:13},(_,k)=>edge(k/12,high,q)),.017,dye(hide,9),26)
    const total=viper?11:16
    for(let i=0;i<total;i++){
     const u=(i+.37)/total,pt=edge(u,high,q)
     const len=(viper?.229:whip?.069:.29)*(1-.76*u)*(.43+.77*s.roll())
     const d=high?-1:1
     s.tube([pt,[pt[0]+len*.057,pt[1]+d*len*.48,pt[2]+.022*q],[pt[0]+.263*len,pt[1]+d*len,pt[2]+.013*q]],f=>(1-f)*.009,0xf1e2bd,8,5)
    }
   }
  }
 }
 if(!snail&&!cusk&&!whip){
  const x=.763
  for(const q of [-1,1]){
   s.fin([x,0,0],[x+.074,q*.203,0],[1.202,q*.014,0],[1.079,q*(angler?.263:.237),0],.026,fin)
   s.fin([.195,q*.057,0],[.344,q*.366,0],[.712,q*.036,0],[.548,q*.218,0],.022,fin)
  }
 }
 for(const q of [-1,1]){
  const a:V=snail||cusk?[-.576,0,q*.259]:angler?[-.214,-.102,q*.387]:[-.442,-.023,q*.137]
  const w=snail?.563:whip?.206:.435
  s.patch(23,snail?76:40,snail?dye(0xffb8b0,29,.45):fin,(u,v)=>{
   if(snail){
    const arc=1.86*v-.57
    const spread=w*u*(.73+.31*sin(PI*v)+.013*cos(v*113.1))
    return [a[0]+spread*cos(arc),.009-spread*.75*sin(arc),
     a[2]+q*(.169*u+.039*sin(PI*u)+.014*u*cos(arc*4.))]
   }
   const arc=v*1.56-.441
   return [a[0]+w*u*cos(arc),a[1]-w*u*sin(arc)*.78,a[2]+q*u*(.223+.051*sin(arc*3.)+.011*cos(v*72))]
  })
  for(let j=0;j<3;j++)s.tube([[a[0]-.045+j*.022,a[1]+.086,a[2]],[a[0]+j*.022,a[1],a[2]+q*.031],[a[0]-.036+j*.022,a[1]-.098,a[2]]],.005,0x342326,9,5)
 }
 return snail?28:angler?9:whip||cusk?8:7
}

const pig:Form=s=>{
 sediment(s,-.553)
 const jelly=dye(0xff9d91,11,.73,.064),foot=dye(0xffb2ac,9,.89,.072)
 s.loft([[-.751,-.081,.004,.004],[-.688,-.048,.184,.175],[-.509,-.014,.29,.27],
  [-.18,.008,.352,.342],[.172,.011,.341,.347],[.49,.021,.289,.258],
  [.71,.012,.18,.157],[.801,-.016,.004,.005]],jelly,80,46)
 s.ball([.022,.008,0],[.577,.24,.23],dye(0xba5362,9))
 for(const q of [-1,1]){
  for(let j=0;j<6;j++){
   const x=-.564+.226*j
   s.tube([[x,-.057,q*.14],[x,-.159,q*.273],[x*1.19,-.428,q*.391],[x*1.24,-.537,q*.398]],u=>.019+.053*pow(1-u,.72)+.021*sin(u*3.4),foot,24,16)
   s.ball([x*1.24,-.537,q*.397],[.031,.02,.034],foot,0,12)
  }
  for(const d of [-1,1]){
   const start=.42*d
   s.tube([[start,.117,q*.164],[start*1.13,.399,q*.214],[start*1.39,.603,q*.281],[start*1.746,.658,q*.414],[start*1.94,.616,q*.44]],u=>.085*(1-u)+.016,jelly,30,13)
  }
  for(let j=0;j<6;j++)s.ball([j*.164-.402,.154,.277*q],[.024,.021,.019],foot,0,9)
 }
 for(let i=0;i<10;i++){
  const a=i*PI/5
  s.tube([[-.624,-.123,0],[-.792,-.181+.122*cos(a),.141*sin(a)],[-.809,-.45+.094*cos(a),.128*sin(a)]],u=>.028+.013*cos(TAU*u),foot)
 }
 return 10
}
const amphipod:Form=s=>{
 const plate=dye(0xdfb990,9), leg=dye(0xf8cfa2,11,.86)
 const spine=(u:number):V=>[-.724+1.623*u-.149*pow(u,6),.352-.604*pow(abs(2*u-.766),2),0]
 for(let i=0;i<=12;i++){
  const f=i/12, a=spine(f), h=.266-.152*f*f
  const tilt=Math.atan2(-1.208*(2*f-.766),.84)
  s.ball(a,[.218-.115*f,h,h*.69],plate,tilt)
  s.patch(22,24,dye(i%2?0xf3d5ac:0xffe2b7,11,.84),(u,v)=>{
   const b=PI*(v*1.21-.605),r=h*(1.034+.041*sin(PI*u))
   const x=(u-.5)*(.208-f*.076)+.112*(1-cos(b)),y=r*cos(b)
   return [a[0]+x*cos(tilt)-y*sin(tilt),a[1]+x*sin(tilt)+y*cos(tilt),r*.706*sin(b)]
  })
 }
 for(const q of [-1,1]){
  for(let i=1;i<=9;i++){
   const a=spine(i/12)
   const d=i<5?-1:1, l=i>7?.64:1
   const knee:V=[a[0]+d*.155,a[1]-.259*l,q*.237]
   const claw:V=[a[0]+d*.209,a[1]-.566*l,q*.223]
   s.tube([[a[0],a[1]-.062,q*.106],knee],u=>.05-.022*u,plate,8,9)
   s.tube([knee,[a[0]+d*.05,a[1]-.451*l,q*.342],claw],u=>.032-.021*u,leg,13,8)
   s.tube([claw,[claw[0]+d*.044,claw[1]-.114,claw[2]],[claw[0]+d*.011,claw[1]-.173,claw[2]]],u=>.014*(1-u),plate,8,5)
   for(let k=0;k<4;k++){
    const b=mix(knee,claw,k*.22)
    s.tube([b,[b[0]+d*.074,b[1]-.103,b[2]+q*.028]],u=>.004*(1-u),leg,4,4)
   }
  }
  for(let i=0;i<2;i++){
   s.tube([[-.782,.011,q*.072],[-1.012,.027+i*.143,q*.154],[-1.211,.041+i*.227,q*.226],[-1.37,-.331+i*.289,q*.23],[-1.26,-.581+i*.399,q*.173]],u=>.019*(1-u)+.002,plate,36)
   s.fin([.718,-.464,0],[.902,-.641,q*.14],[.627,-.634,q*.051],[.804+i*.126,-.72,q*.136],.033,leg)
  }
 }
 return 11
}
const animalForms:Record<string,Form>={

 kizil:redJelly,ahtapot:octopus,hiyar:pig,amfipot:amphipod
}
export function makeSpecimen(id:string){
 if(id==='tarak')return bloodyBelly()
 if(id==='kubbe')return barreleye()
 if(id==='vampir')return vampireSquid()
 if(id==='manta')return manta()
 if(id==='hayalet')return phantom()
 const s=new Sculpture()
 const mode=animalForms[id]?animalForms[id](s):fish(s,id)
 const model=s.build(mode,id==='hiyar'||id==='salyangoz'||id==='amfipot')
 model.group.name=id
 return model
}
