import {Sculpture,TAU,PI,cos,sin,dye} from './sculpture'
import type {V} from './sculpture'

// A thin patch of sediment shares the subject's frame and contact plane.
// The outer edge dissolves into the wider terrain.
export function sediment(s:Sculpture,y:number){
 s.patch(37,64,dye(0x637576,30,.94),(u,v)=>{
  const x=2.94*u*cos(TAU*v),z=2.72*u*sin(TAU*v)
  return [x,y+u*(.036*sin(8*x+z)*cos(4*z)+.009*sin(z*31-x*2)),z]
 },true)
 for(let j=0;j<58;j++){
  const a=TAU*s.roll(),d=1.18+s.roll()*.86
  const r=.016+.072*s.roll()**3
  s.ball([cos(a)*d,y,sin(a)*d],[r*1.33,r*.56,r],dye(j%3?0x34414b:0x887665,36),0,5)
 }
}

function glass(){
 const s=new Sculpture()
 sediment(s,-.89)
 // A thin mesh of intersecting spicules, with a flared open rim.
 function cup(x:number,z:number,h:number,lean:number){
  function point(u:number,a:number):V{
   const r=h*(.044+.119*sin(1.98*u)+.033*u**6+.005*sin(11*a+u*8))
   return [x+h*lean*u*u+r*cos(a),-.9+h*(u+.012*u**6*sin(7*a)),z+r*sin(a)]
  }
  // Silica anchor fibres fan out into the mud at the narrow base.
  const big=h>1
  for(let j=0;j<(big?42:22);j++){
   const a=TAU*j/(big?42:22),r=h*(.068+.065*s.roll())
   const tip:V=[x+r*cos(a),-.901,z+r*sin(a)]
   const root=point(.052+.091*s.roll(),a)
   s.tube([root,[root[0]+.015*cos(a),-.835,root[2]+.015*sin(a)],tip],u=>.0038*(1.2-u),dye(0xb3ae96,32),7,4)
  }
  s.patch(46,64,dye(0x89b8ba,31,.38),(u,v)=>point(u,v*TAU),true)
  for(let j=0;j<(big?24:12);j++){
   const side=j%2?1:-1,a=TAU*j/(big?24:12)
   s.tube(Array.from({length:20},(_,k)=>point(k/19,a+side*4.7*k/19)),.0049*h,
    dye(j%2?0xeed8b6:0xc0dedd,32),32,5)
  }
  for(let k=1;k<=11;k++){
   s.tube(Array.from({length:31},(_,j)=>point(k/11,TAU*j/30)),h*(k===11?.012:.003),dye(0xe4dac2,32),35,5)
  }
 }
 cup(0,0,1.83,-.079)
 cup(.49,-.25,.93,.21)
 cup(-.51,.11,.64,-.145)
 return s.build(20,true)
}

function brittle(){
 const s=new Sculpture()
 sediment(s,-.11)
 s.ball([0,0,0],[.236,.119,.236],dye(0xc1744e,33),0,24)
 for(let j=0;j<5;j++){
  const a=TAU*j/5+.17
  function arm(u:number,offset=0):V{
   const r=.16+1.05*u
   const bend=a+.25*sin(5*u+j*3.1)*u+.38*u*u
   return [r*cos(bend)-offset*sin(bend),-.008-.058*u+.019*sin(8*u+j),r*sin(bend)+offset*cos(bend)]
  }
  s.tube(Array.from({length:26},(_,k)=>arm(k/25)),u=>.071-.067*u,dye(0xbd6143,33),50,9)
  for(let k=0;k<30;k++){
   const u=k/30,r=.071-.063*u
   const [x,y,z]=arm(u)
   s.ball([x,y+.018,z],[r,r*.83,r],k%4===1?0xb44f36:0xe7a569,0,6)
   if(k<24)for(const q of [-1,1]){
    const [tx,ty,tz]=arm(u+.041,r*q*1.89)
    s.tube([arm(u,q*r*.63),[tx,ty+r*.58,tz]],v=>.011*(1.03-v),0xf5d3a5,3,4)
   }
  }
  s.tube([[0,.116,0],[.096*cos(a),.11,.096*sin(a)],[.195*cos(a),.073,.195*sin(a)]],.009,0xf2c191,7,5)
 }
 return s.build(21,true)
}

function squirrel(){
 const s=new Sculpture(),skin=dye(0xbc91ae,34)
 sediment(s,-.233)
 s.loft([[-.96,0,.012,.036],[-.917,.018,.109,.189],[-.76,.026,.193,.346],[-.46,.061,.231,.42],
  [.051,.082,.26,.427],[.442,.072,.232,.366],[.73,.022,.162,.288],[.842,.009,.097,.166],[.89,.005,.007,.009]],skin,98,56)
 // The broad dorsal appendage rises near the rear of the body.
 s.patch(52,44,dye(0xc399b8,35,.84),(u,v)=>{
  const r=.093+.193*sin(PI*u)-.087*u**7
  return [.449+.62*u-.17*sin(PI*u)+.093*cos(TAU*v)*sin(PI*u),
   .177+.88*u+.053*sin(6.28*v)*sin(PI*u),r*sin(TAU*v)]
 },true)
 for(const q of [-1,1]){
  s.patch(54,16,dye(0xe9bcca,35,.71),(u,v)=>{
   const r=sin(PI*u)**.53
   return [-.946+1.81*u,-.048-.083*v+.051*r*v*sin(41*u),q*r*(.344+.207*v)]
  })
  for(let k=0;k<12;k++){
   const x=-.84+.136*k
   s.tube([[x,-.061,q*.162],[x-.024,-.204,q*.238],[x-.048,-.236,q*.26]],u=>.039-.018*u,skin,7,6)
  }
 }
 for(let j=0;j<15;j++){
  const a=j*TAU/15
  s.tube([[-.88,-.023,.1*sin(a)],[-.98,-.081+.055*cos(a),.155*sin(a)],
   [-1.05+.061*cos(a),-.212,.188*sin(a)]],u=>.013+.02*u*u,0xcc443b,11,6)
 }
 return s.build(22,true)
}

function grenadier(){
 const s=new Sculpture(),skin=dye(0x766b5d,6),fin=dye(0x777473,5,.68)
 s.loft([[-1.223,.072,.009,.013],[-1.16,.054,.109,.13],[-1.03,.018,.19,.188],
  [-.827,.012,.268,.228],[-.655,.014,.299,.244],[-.42,.016,.267,.212],[-.14,.02,.197,.148],
  [.376,.031,.11,.081],[.891,.041,.048,.033],[1.49,.071,.004,.004]],skin,115,56)
 s.eyes(-.937,.085,.196,.078,0xadb49f)
 s.fin([-.614,.302,0],[-.456,.728,0],[-.273,.164,0],[-.264,.279,0],.017,fin)
 for(const q of [-1,1]){
  s.fin([-.61,-.065,.207*q],[-.461,-.26,.38*q],[-.459,-.076,.21*q],[-.172,-.218,.46*q],.014,fin)
  s.tube([[-1.163,-.038,.044*q],[-1.057,-.101,.133*q],[-.941,-.107,.175*q]],.009,0x201f23)
  s.tube([[-.733,.151,.183*q],[-.675,.024,.247*q],[-.755,-.155,.182*q]],.012,0x393434)
  s.patch(96,8,fin,(u,v)=>{
   const x=-.246+1.731*u
   return [x,.018+.052*u+q*(1-u)*(.216-.093*u+v*(.121+.016*sin(197*u))),.014*v*sin(41*u)]
  })
 }
 s.tube([[-1.006,-.142,0],[-1.025,-.21,0],[-.99,-.262,0]],u=>.012-.01*u,0xb49676)
 return s.build(23,true)
}

export const abyssalCasts=[
 {at:17.462,half:.169,make:glass,size:2.03,mode:20},
 {at:17.699,half:.148,make:brittle,size:1.92,mode:21},
 {at:18.302,half:.157,make:squirrel,size:1.98,mode:22},
 {at:18.565,half:.17,make:grenadier,size:2.02,mode:23}
]
