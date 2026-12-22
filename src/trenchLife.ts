import {Sculpture,dye,sin,cos,PI,TAU} from './sculpture'
import type {V} from './sculpture'
import {sediment} from './abyssal'

// Head faces -X. Six overlapping abdominal plates taper into the tail fan.
function prawn(){
 const s=new Sculpture(),shell=dye(0xbd4934,1),film=dye(0xe68666,5,.63)
 s.loft([[-.89,.115,.014,.021],[-.731,.119,.113,.125],[-.46,.12,.194,.171],[-.23,.124,.154,.151],[-.186,.127,.091,.104]],shell)
 s.tube([[-.53,.283,0],[-.824,.247,0],[-1.017,.311,0]],u=>.039*(1.04-u),shell)
 for(let i=0;i<6;i++){
  const r=.166-i*.014,x=-.149+i*.154,y=.133-.34*x*x
  s.ball([x,y,0],[.149,r,r*.92],i%2?0xcd6246:0xb95338,-.63*x,18)
  for(const q of [-1,1]){
   s.fin([x,y-.036,q*r*.42],[x+.034,y-.241,q*.124],[x+.11,y-.143,.07*q],[x+.128,y-.28,q*.153],.008,film)
  }
 }
 for(const q of [-1,1]){
  s.tube([[-.673,.131,.094*q],[-.8,.192,.156*q]],.026,shell,7,7)
  s.ball([-.81,.201,.157*q],[.053,.049,.041],0x151522)
  s.ball([-.826,.224,.189*q],[.014,.009,.009],0xe6e6bc,0,6)
  for(let j=0;j<2;j++){
   s.tube([[-.794,.107,.081*q],[-.97,.18,q*.119],[-1.21,.252-j*.19,q*.176],
    [-1.48,.35-j*.35,.28*q],[-1.72,.23-j*.46,.356*q]],u=>.012-.01*u,0xf0b279,29,5)
   s.fin([.598,.014,q*.024],[.871,-.137,q*(.316-.143*j)],[.772,-.128,q*.014],[1.004,-.245,q*(.218-.17*j)],.014,film)
  }
  for(let i=0;i<5;i++){
   const x=-.671+i*.092
   const leg:V[]=[[x,.025,.079*q],[x-.076,-.106,.147*q],[x+.05,-.211,.228*q],[x-.189,-.425,.202*q],[x-.246,-.46,.169*q]]
   s.tube(leg,u=>.016-.012*u,0xe48561,17,6)
   s.ball(leg[2],[.022,.021,.021],shell,0,6)
  }
 }
 return s.build(24,true)
}

function elpidia(){
 const s=new Sculpture(),skin=dye(0xd8ac98,1)
 sediment(s,-.293)
 s.loft([[-.853,-.02,.025,.036],[-.771,.004,.179,.202],[-.514,.058,.256,.366],[-.152,.081,.304,.413],
  [.311,.054,.283,.375],[.618,.028,.212,.312],[.793,0,.104,.147],[.84,.025,.006,.008]],skin)
 for(const q of [-1,1]){
  for(let i=0;i<4;i++){
   const x=-.502+i*.335
   s.tube([[x,.024,.211*q],[x-.037,-.091,.406*q],[x-.074,-.232,.487*q],[x-.129,-.279,.491*q]],
    u=>.078-.043*u,skin,19,12)
   s.ball([x-.129,-.277,.49*q],[.056,.023,.058],0xc58877,0,9)
   const h=.51+.115*cos(i*1.86)
   s.tube([[x,.153,.118*q],[x+.059,h*.79,.176*q],[x+.168,h,.237*q]],u=>.081*(1.09-u),skin,17,12)
  }
 }
 for(let i=0;i<10;i++){
  const a=TAU*i/10
  s.tube([[-.723,-.05,.103*sin(a)],[-.823,-.159,.147*sin(a)],[-.901+.101*cos(a),-.272,.201*sin(a)]],u=>.024+.021*u,0xaf6551,9,6)
 }
 return s.build(25,true)
}

function anemone(){
 const s=new Sculpture()
 sediment(s,-.79)
 s.patch(38,48,dye(0xa16b53,1),(u,v)=>{
  const a=TAU*v,r=.162+.042*cos(8.*u)+.012*sin(29*a+u)+.029*(1-u)
  return [r*cos(a),-.81+.948*u,r*sin(a)]
 },true)
 s.ball([0,.144,0],[.286,.085,.286],0xd28f62)
 s.ball([0,.215,0],[.078,.019,.064],0x632620)
 for(let j=0;j<52;j++){
  const a=TAU*j/52,r=.48+.343*s.roll(),inner=j%2
  const h=.29+.24*s.roll()+.238*inner
  const pts:V[]=Array.from({length:9},(_,i)=>{
   const u=i/8,dist=.202-.082*inner+u*r*(1-.43*inner),angle=a+.092*sin(u*4+a*9)
   return [dist*cos(angle),.164+h*sin(PI*u*.78)-.23*(1-inner)*u*u,dist*sin(angle)]
  })
  s.tube(pts,u=>.032*(1.09-u)**.78,inner?0xf6c693:0xe0926a,18,7)
 }
 return s.build(26,true)
}

function xenophyophore(){
 const s=new Sculpture()
 sediment(s,-.538)
 // Folded sediment-coated sheets, with an irregular network of ridges.
 for(let j=0;j<7;j++){
  const a=TAU*j/7
  const crown=.686+.48*s.roll()
  const fold=(u:number,v:number):V=>{
   const h=2*v-1
   const r=.032+u*(.49+.204*sin(2*a))+.09*sin(6*u+a*3+4*h)
   const w=(.048+.325*u)*h+.04*sin(u*7+a)
   const y=-.56+u*crown*(1-.31*h*h)+.043*sin(h*8+a*4)+.029*sin(19*u+8*h)
   return [r*cos(a)-w*sin(a),y,r*sin(a)+w*cos(a)]
  }
  s.patch(27,26,dye(0xab8b61,1),fold)
  for(let k=0;k<=6;k++){
   s.tube(Array.from({length:14},(_,n)=>fold(n/13,k/6)),.021,0xc8ab7d,19,6)
   s.tube(Array.from({length:14},(_,n)=>fold(.13+k*.144,n/13)),.013,0x987555,18,5)
  }
  for(let k=0;k<28;k++){
   const r=.008+.021*s.roll()
   s.ball(fold(s.roll(),s.roll()),[r,r,r],k%3?0xc4b69a:0x624931,0,5)
  }
 }
 return s.build(27,true)
}

export const trenchCasts=[
 {at:20.537,half:.237,make:prawn,size:2.21,mode:24},
 {at:21.315,half:.174,make:elpidia,size:2.08,mode:25},
 {at:21.683,half:.18,make:anemone,size:2.13,mode:26},
 {at:22.352,half:.188,make:xenophyophore,size:2.32,mode:27}
]
