import {joinFins} from './flippers'
import * as T from 'three'
import {Sculpture,TAU,sin,cos,mix,cubic,dye} from './sculpture'

// Stations from the tip of the short beak to the caudal peduncle.
// The paired ridges at the narrow end blend into the roots of the flukes.
export function dolphin(){
 const rows=180,around=72
 const fins:Parameters<typeof joinFins>[3]=[]
 const s=new Sculpture()
 const fin=dye(0x101f2c,1)
 s.loft([
  [-1.718,-.047,.001,.001],[-1.707,-.043,.029,.049],[-1.674,-.04,.049,.079],
  [-1.562,-.032,.067,.114],[-1.511,-.024,.082,.132],[-1.466,.001,.126,.153],
  [-1.386,.034,.194,.183],[-1.272,.037,.229,.212],[-1.113,.037,.258,.24],
  [-.92,.035,.284,.263],[-.651,.029,.304,.269],[-.393,.026,.31,.26],
  [-.091,.017,.297,.238],[.196,.002,.262,.201],[.462,-.009,.212,.154],
  [.744,-.022,.158,.106],[.989,-.032,.116,.072],[1.175,-.041,.074,.058],
  [1.295,-.046,.048,.065],[1.438,-.046,.013,.024],[1.457,-.045,.001,.001]
 ],0x243849,rows,around)
 // A recurved leading edge, rounded base and thin trailing edge.
 fins.push({from:-.315,to:.475,center:0,half:5,depth:34,shape:(u,v)=>{
  const a=cubic([-.286,.248,0],[.053,.367,0],[.029,.652,0],[.413,.641,0],u)
  const b=cubic([.464,.153,0],[.196,.362,0],[.263,.592,0],[.413,.641,0],u)
  const r=.5+.5*cos(TAU*v),x=mix(a,b,r)
  // A rounded leading edge, a fine trailing edge and shallow healed nicks.
  const notch=(c:number,w:number)=>Math.exp(-(((u-c)/w)**2))
  x[0]-=r**6*(.016*notch(.495,.025)+.008*notch(.704,.019))
  x[2]=.086*(1-u)*sin(TAU*v)*(1.36-.75*r)+.024*u*u
  return x
 }})
 for(const q of [-1,1]){
  fins.push({from:-.885,to:-.501,center:q*23,half:4,depth:36,shape:(u,v)=>{
   const edge=cubic([-.931,-.07,.169],[-.864,-.122,.47],[-.61,-.337,.704],[-.293,-.387,.74],u)
   const trail=cubic([-.493,-.151,.152],[-.571,-.202,.438],[-.344,-.301,.619],[-.293,-.387,.74],u)
   const r=.5+.5*cos(TAU*v),a=mix(edge,trail,r)
   const thickness=-q*.068*(1-u)*sin(TAU*v)*(1.28-.59*r)
   return [a[0],a[1]+thickness+.028*sin(u*Math.PI)*(.6-r),q*(a[2]+thickness*.43)]
  }})
  fins.push({from:1.025,to:1.413,center:q*18,half:9,depth:34,shape:(u,v)=>{
   const a=cubic([1.037,-.042,0],[1.111,-.068,.35],[1.302,-.032,.567],[1.614,-.002,.616],u)
   const b=cubic([1.441,-.046,0],[1.679,-.028,.132],[1.375,-.103,.4],[1.614,-.002,.616],u)
   const r=.5+.5*cos(TAU*v),p=mix(a,b,r)
   return [p[0],p[1]-q*.056*(1-u)*sin(TAU*v)*(1.37-.73*r)+.022*sin(Math.PI*u)*r,q*p[2]]
  }})
  s.tube([[-1.718,-.049,0],[-1.671,-.053,.078*q],[-1.558,-.049,.114*q],[-1.465,-.045,.144*q],[-1.371,-.044,.174*q],[-1.268,-.033,.203*q],[-1.206,-.007,.221*q]],u=>.0068*(.45+.55*sin(u*3.14159)),dye(0x030b12,2),36,9)
  // A single convex cornea carries the iris and moving reflection.
  s.ball([-1.108,.003,q*.236],[.053,.031,.012],dye(0x0a1822,2),.1,16)
  s.ball([-1.114,.003,q*.241],[.032,.0225,.015],dye(0x251b15,3),.08,21)
  s.tube([[-1.167,.006,q*.23],[-1.138,.024,q*.24],[-1.102,.029,q*.245],[-1.065,.017,q*.244],[-1.045,.011,q*.245]],u=>.0061*sin(Math.PI*u),fin,28,9)
  s.tube([[-1.155,-.001,q*.232],[-1.127,-.016,q*.24],[-1.097,-.018,q*.243],[-1.056,.004,q*.244]],u=>.0044*sin(Math.PI*u),fin,23,9)
 }
 // The closed blowhole sits flush with the crown.
 s.tube([[-.963,.311,-.043],[-.99,.313,0],[-.963,.311,.043]],u=>.0046*sin(Math.PI*u),dye(0x01070d,2),24,8)
 const m=s.build(0).group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 m.material.dispose()
 return joinFins(m.geometry,rows,around,fins)
}
