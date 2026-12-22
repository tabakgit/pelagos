import {Sculpture,dye,beam,PI,sin,cos,TAU,abs,cubic} from './sculpture'
import type {V} from './sculpture'

// The mouth perimeter is shared by the cheek, gum and palate. Weight the
// mandible and teeth at their roots so each curved tooth moves as one piece.
export function anglerHead(s:Sculpture){
 const lip=(a:number):V=>[-.971+.559*sin(a)**2,-.084+.31*cos(a),.413*sin(a)]
 const cheek=(u:number,a:number):V=>{
  const y=cos(a),z=sin(a)
  const p=cubic(lip(a),[-.787+.51*z*z,.031+.654*y,.56*z],
    [-.313,.043+.579*y,.512*z],[-.068,.016+.443*y,.416*z],u)
  const k=.008*sin(PI*u)*(sin(47*a+12*u)+sin(17*a-15*u))
  return [p[0],p[1]+k*y,p[2]+k*z]
 }
 s.patch(62,108,dye(0x624138,12),(u,v)=>cheek(u,TAU*v),true)
 s.loft([[-.068,.016,.443,.416],[.134,.005,.386,.371],[.298,-.023,.29,.26],[.524,.002,.129,.123],[.793,.015,.058,.043]],dye(0x694638,9),46,72)
 // Corrugated floor of the oral cavity narrows to a dark pharynx.
 s.patch(55,112,dye(0x651d31,13),(u,v)=>{
  const a=TAU*v,p=lip(a)
  const ridge=(.018*sin(a*29+u*4)+.006*sin(a*51-u*6)+.012*sin(u*36))*sin(PI*u)
  const r=(1-u)**.64+ridge
  return [p[0]+(-.149-p[0])*u,-.084+.31*cos(a)*r-.066*u,.413*sin(a)*r]
 },true)
 for(const low of [false,true]){
  const side=low?1:0
  const arc=(v:number)=>(v-.5)*PI+side*PI
  const gum=Array.from({length:57},(_,i)=>lip(arc(i/56)))
  for(const end of [0,1])s.ball(gum[end*56],[.021,.024,.023],dye(0x825046,15),0,9)
  s.tube(gum,u=>.021+.014*sin(PI*u)**.54,dye(low?0x935145:0x975745,low?14:15),91,12)
  for(const second of [0,1]){
   const count=second?19:28
   for(let j=0;j<count;j++){
    const v=.046+.908*(j+.2+s.roll()*.6)/count,a=arc(v)
    const [x,y,z]=lip(a)
    const root:V=[x+.002+second*.017,y,z*(1-second*.031)]
    const len=(.026+sin(v*PI)**1.65*(.119+.109*s.roll()))*(second?.5:1)
    const up=low?1:-1
    const inward=-z*.72
    const enamel=dye(second?0xb19880:0xe6d7b7,low?16:17)
    s.tube([root,[root[0]+.005,y+up*.24*len,root[2]+inward*len*.22],
     [root[0]+len*.061,y+up*.68*len,root[2]+inward*len*.48],
     [root[0]+len*(.26+s.roll()*.24),y+up*len,root[2]+inward*len]],
     f=>(.004+.054*len)*(1-f)**.77,enamel,13,8)
   }
  }
 }
 for(let i=0;i<232;i++){
  const a=(s.roll()-.5)*PI*1.55,u=.11+.869*s.roll()
  const p=cheek(u,a),r=.005+s.roll()**2*.021
  s.ball(p,[r,.84*r,r],dye(i%7?0x704938:0x997756,12),0,6)
 }
 for(const q of [-1,1]){
  const socket=cheek(.293,q*.779)
  const [x,y,z]=socket
  s.ball(socket,[.142,.137,.107],dye(0x301d21,9),-.27,21)
  s.ball([x-.031,y+.006,z+.048*q],[.092,.091,.075],dye(0xb98643,7),0,22)
  s.ball([x-.049,y+.012,z+.064*q],[.076,.077,.071],dye(0x050b17,8),0,22)
  s.ball([x-.101,y+.017,z+.046*q],[.046,.069,.064],dye(0xa97442,7),0,19)
  s.ball([x-.118,y+.017,z+.045*q],[.04,.058,.051],dye(0x030811,8),0,19)
  s.ball([x-.153,y+.042,z+.061*q],[.011,.014,.014],beam(0xa7eeff,.8),0,10)
  for(let k=0;k<11;k++){
   const a=PI+q*(.025+.071*k),root=cheek(.133,a)
   const [xx,yy,zz]=root
   s.tube([root,[xx+.03,yy-.069,zz+.034*q],[xx+.11,yy-.14-.087*s.roll(),zz+.08*q]],
    f=>.012*(1-f),dye(0x74533e,14),12,6)
  }
 }
 s.tube([[-.342,.421,0],[-.506,.787,0],[-.838,.926,0],[-1.049,.802,0],[-1.099,.563,0]],u=>.023-.016*u,dye(0xb69971,18),67,10)
 const tip:V=[-1.1,.517,0]
 s.ball(tip,[.058,.073,.055],dye(0x7cfcff,19,1,1.43),0,27)
 s.glow(tip,2.29,0x1d9fad)
 s.glow(tip,.96,0x2bf3e9)
 s.glow(tip,.44,0xc0ffff)
}
