import {cubic,mix,TAU,cos,sin,type V} from './sculpture'
import * as T from 'three'

// Cross sections run from the inner mouth to the tail. The first two
// auxiliary channels store lip/gill motion and cavity depth on the trunk.
type Ring=[number,number,number,number]
const profile:Ring[]=[
 // Station, section height radius, half beam, center height
 [-.941,.043,.162,-.017],[-.921,.058,.173,-.012],[-.875,.075,.192,-.007],
 [-.79,.091,.206,-.003],[-.685,.111,.211,.003],[-.555,.131,.203,.009],
 [-.442,.148,.193,.017],[-.243,.153,.17,.024],[-.04,.142,.143,.031],
 [.213,.11,.108,.036],[.466,.072,.071,.034],[.67,.033,.046,.034],
 [.766,.031,.036,.035],[.81,.019,.022,.037],[.833,.001,.002,.038]
]
function section(x:number):Ring{
 const i=Math.max(0,profile.findIndex(b=>x<=b[0])-1)
 const a=profile[i],b=profile[i+1]
 const t=(x-a[0])/(b[0]-a[0])
 const at=(k:number)=>{
  const slope=(j:number)=>{
   const lo=profile[Math.max(0,j-1)],hi=profile[Math.min(j+1,profile.length-1)]
   return (hi[k]-lo[k])/(hi[0]-lo[0])
  }
  return a[k]+(b[k]-a[k])*t*t*(3-2*t)+(b[0]-a[0])*t*(1-t)*((1-t)*slope(i)-t*slope(i+1))
 }
 return [x,at(1),at(2),at(3)]
}
const ramp=(x:number,a:number,b:number)=>T.MathUtils.smoothstep(x,a,b)
const sq=(x:number)=>x*x
const signed=(x:number,p:number)=>Math.sign(x)*Math.pow(Math.abs(x),p)
type Sample=(u:number,v:number)=>V
export function sharkGeometry(){
 const vertices:number[]=[],faces:number[]=[]
 function strip(rows:number,around:number,draw:(i:number,v:number)=>void){
  const start=vertices.length/6
  for(let i=0;i<=rows;i++)for(let j=0;j<around;j++){
   draw(i,j/around)
   if(i===rows)continue
   const a=start+i*around+j,b=start+i*around+(j+1)%around
   faces.push(a,b,a+around,b,b+around,a+around)
  }
 }
 function patch(rows:number,around:number,id:number,sample:Sample){
  strip(rows,around,(i,v)=>vertices.push(...sample(i/rows,v),i/rows,v,id))
 }

 // A recessed throat, the rounded inner edge, then the outer lip.
 // Depth is interpolated continuously across the rim for soft shadowing.
 const mouth:[...Ring,number][]=[
  [-.724,0,0,-.019,1],[-.75,.063,.108,-.014,1],
  [-.843,.047,.137,-.017,.94],[-.916,.032,.148,-.018,.76],
  [-.942,.031,.151,-.018,.45],[-.948,.035,.154,-.018,.21],
  [-.946,.042,.158,-.017,.04],[-.941,.043,.162,-.017,0]
 ]
 const stations=mouth.map(([x,h,w,y,cavity])=>({x,h,w,y,cavity,fold:0}))
 function body(x:number,fold=0,cavity=0){
  const [,h,w,y]=section(x)
  stations.push({x,h,w,y,cavity,fold})
 }
 for(let k=1;k<=23;k++)body(-.941+.254*k/23)
 // The rear lip of each gill can lift clear of its darker inner wall.
 const pleat=[[0,0,0],[.24,.15,0],[.49,.77,0],[.57,1,0],[.605,1,.106],
              [.66,.46,.68],[.734,-.12,.88],[.798,-.19,.51],[.885,-.1,.06]]
 for(let slit=0;slit<5;slit++)for(const [u,fold,cavity] of pleat)body(-.686+.045*(slit+u),fold,cavity)
 for(let k=0;k<=112;k++)body(k===112?.833:-.461+1.294*k/112)
 strip(stations.length-1,96,(i,v)=>{
  const {x,h,w,y,cavity,fold}=stations[i]
  const phi=TAU*v,cosine=cos(phi),sine=sin(phi)
  const front=i<mouth.length?1:1-ramp(x,-.941,-.701)
  const elevation=signed(cosine,1-.31*front)
  const breadth=signed(sine,1-.36*front)
  const slit=(1-ramp(x,-.483,-.394))*ramp(x,-.748,-.686)
  const span=1-ramp(Math.abs(elevation+.046),.574,.879)
  const arc=.035*(1-sq(elevation-.137))*slit
  const ridge=(u:number,r:number)=>Math.exp(-sq((elevation-u)/r))
  const keel=ramp(x,-.485,-.218)*(1-ramp(x,.63,.814))
  const spine=keel*(.009*ridge(.736,.073)+.011*ridge(.434,.069)+(.012+.012*ramp(x,.22,.66))*ridge(.083,.083))
  const dx=front*(.048*sq(breadth)+.003*elevation)
  const jaw=y+h*elevation+front*.009*sq(breadth)
  vertices.push(x+dx+arc,jaw,breadth*(w+spine+.0058*fold*span),fold*span,
    cavity*(i<mouth.length?1:span),0)
 })
 function eye(c:V,r:V,id:number){
  patch(22,38,id,(u,v)=>[c[0]+r[0]*sin(Math.PI*u)*cos(TAU*v),c[1]+r[1]*cos(Math.PI*u),c[2]+r[2]*sin(Math.PI*u)*sin(TAU*v)])
 }
 function foil(a:[V,V,V,V],b:[V,V,V,V],width:number,side=0){
  patch(38,28,side?2:1,(u,v)=>{
   const chord=.5+.5*cos(TAU*v)
   const edge=mix(cubic(...a,u),cubic(...b,u),chord)
   const skin=width*sin(TAU*v)*Math.pow(1-u,.79)*(1.36-.73*chord)
   if(side){edge[1]+=skin;edge[2]*=side}
   else edge[2]+=skin
   return edge
  })
 }
 for(const q of [-1,1]){
  foil([[-.433,-.025,.133],[-.397,-.062,.338],[-.164,-.142,.521],[.078,-.156,.578]],
       [[-.092,-.058,.115],[-.231,-.092,.295],[.006,-.127,.446],[.078,-.156,.578]],.036,q)
  foil([[.182,-.028,.058],[.212,-.084,.131],[.334,-.104,.18],[.39,-.093,.184]],
       [[.342,-.021,.047],[.316,-.075,.111],[.398,-.084,.152],[.39,-.093,.184]],.017,q)
  eye([-.78,.009,.203*q],[.0155,.0119,.0076],3)
  eye([-.781,.009,.207*q],[.0104,.0093,.0074],4)
 }
 foil([[-.151,.144,0],[-.038,.192,0],[.056,.388,0],[.215,.365,0]],
      [[.233,.11,0],[.126,.23,0],[.203,.319,0],[.215,.365,0]],.033)
 foil([[.402,.078,0],[.48,.118,0],[.52,.192,0],[.593,.18,0]],
      [[.599,.055,0],[.543,.131,0],[.599,.159,0],[.593,.18,0]],.017)
 foil([[.426,-.017,0],[.513,-.041,0],[.579,-.096,0],[.628,-.085,0]],
      [[.568,.008,0],[.577,-.015,0],[.596,-.046,0],[.628,-.085,0]],.012)
 foil([[.662,.034,0],[.769,.093,0],[.844,.366,0],[1.013,.409,0]],
      [[.856,.018,0],[.801,.184,0],[.973,.288,0],[1.013,.409,0]],.036)
 foil([[.667,.044,0],[.744,-.042,0],[.806,-.225,0],[.987,-.249,0]],
      [[.856,.047,0],[.81,-.062,0],[.94,-.153,0],[.987,-.249,0]],.031)
 // Two smaller fish ride the slipstream under the belly. Use the same
 // spine deformation as the host, with independent tail motion in the shader.
 function rider(x:number,z:number,length:number,id:number){
  const at=(u:number,h:number,w:number):V=>{
   const pos=x+u*length
   const [,height,width,y]=section(pos)
   const floor=y-height*Math.sqrt(Math.max(.01,1-sq(z/width)))
   return [pos,floor-length*(.123+h),z+length*w]
  }
  patch(36,18,id,(u,v)=>{
   const taper=Math.sqrt(Math.min(1,u*9))*(1-ramp(u,.935,1))
   const r=taper*(.057+.022*ramp(u,.05,.27)-.061*ramp(u,.27,.91))
   return at(u,r*cos(TAU*v),r*1.13*sin(TAU*v))
  })
  // Close each fin along the outer edge and sink its root into the trunk.
  for(const sign of [-1,1]){
   patch(12,10,id+.25,(u,v)=>{
    const chord=(.5+.5*cos(TAU*v))*(1-u)
    return at(.836+.269*u+.141*chord,sign*(.129*u-.012*chord),.008*(1-u)*sin(TAU*v))
   })
   patch(12,10,id+.25,(u,v)=>at(.221+.212*u+.066*cos(TAU*v)*(1-u),.01*sin(TAU*v)+.029*u,sign*(.043+.105*u)))
   patch(14,10,id+.25,(u,v)=>at(.459+.39*u,sign*(.023+.068*(1-u)+.038*cos(TAU*v)),.005*sin(TAU*v)))
  }
 }
 rider(-.391,-.047,.132,6)
 rider(-.109,.068,.107,7)
 const geo=new T.BufferGeometry()
 const data=new T.InterleavedBuffer(new Float32Array(vertices),6)
 geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geo.setAttribute('extra',new T.InterleavedBufferAttribute(data,3,3))
 geo.setIndex(faces)
 geo.computeVertexNormals()
 return geo
}
