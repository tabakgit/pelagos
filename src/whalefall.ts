import * as T from 'three'
import {Sculpture,PI,TAU,cos,sin,dye,release} from './sculpture'
import type {V} from './sculpture'

// Store soft contact shadows on the sediment in the skeleton's own XZ plane.
// Both the ribs and their footprints use the same curves as the camera orbits.
function whaleFall(){
 const s=new Sculpture()
 const rand=()=>s.roll()
 const bone=dye(0xe4cead,1)
 const chalk=dye(0xb6af93,1)
 const pixels=new Uint8Array(512*256)
 function contact([x,y,z]:V,r:number){
  const a=(x+8+.28*y)*32,b=(z+4-.12*y)*32
  const size=Math.max(1.6,32*(2.83*r+.34*Math.max(0,y)))
  for(let j=Math.max(0,Math.floor(b-size));j<=Math.min(255,b+size);j++){
   for(let i=Math.max(0,Math.floor(a-size));i<=Math.min(511,a+size);i++){
    const d=((i-a)**2+(j-b)**2)/(size*size)
    const weight=Math.max(0,1-d)**3/(1+Math.max(0,y)*1.42)
    const idx=j*512+i
    pixels[idx]=Math.min(244,pixels[idx]+(255-pixels[idx])*weight*.73)
   }
  }
 }
 function shaft(curve:V[],radius:number){
  const path=new T.CatmullRomCurve3(curve.map(p=>new T.Vector3(...p)))
  for(const v of path.getPoints(24))contact(v.toArray(),radius)
  s.tube(curve,u=>radius*(.85+.21*cos(TAU*u)+.09*sin(PI*6*u)),bone,32,10)
 }
 // Gently bowed backbone, neural spines, transverse processes and ribs.
 for(let i=0;i<48;i++){
  const u=i/47,x=-2.29+u*9.04,y=.144+1.55*Math.exp(-((x+.97)**2)*.142)
  const z=.19*sin(x*.76)+.91*u*u*sin(x*1.34)
  const r=.185*(1-.64*u)+.02*rand()
  s.ball([x,y,z],[.096,r,r],i%4?bone:chalk,.06*sin(i),9)
  contact([x,y,z],r)
  s.tube([[x,y+r*.62,z],[x+.024,y+r*1.7,z],[x+.117,y+2.88*r,z+.018]],v=>r*(.41-.24*v),bone,8,6)
  for(const side of [-1,1]){
   s.tube([[x,y,z],[x+.04,y+.072,z+side*r*1.5],[x+.081,y+.045,z+side*r*2.43]],v=>r*(.45-.25*v),chalk,8,6)
   // Root the gill plumes in the vertebra, not the surrounding sediment.
  if(i>=5&&i<=16){
   for(let j=0;j<8;j++){
    const px=x+.105*(rand()-.5),pz=z+side*r*(.38+.32*rand())
    const base=y+.53*r,h=.072+.088*rand()
    s.tube([[px,base,pz],[px+.02,base+h,pz+side*.047]],.011,dye(0xe5bb91,1),5,5)
    for(let k=0;k<4;k++){
     const a=TAU*k/4+rand()*.25
     s.tube([[px+.02,base+h,pz+side*.047],[px+.02+.028*cos(a),base+h+.058,pz+side*.047+.023*sin(a)],
      [px+.022+.043*cos(a),base+h+.112,pz+side*.048+.042*sin(a)]],u=>.004+.009*sin(PI*u),dye(k%2?0xd83b2b:0xff744f,5),7,5)
    }
   }
  }
  if(i>=14)continue
   const f=i/13,w=(.68+.59*sin(PI*(.072+f*.83)))*side
   const dx=.118+.38*f
   const buried=i>9&&side===1
   const points:V[]=[[x,y,z],[x+.012,y+.017,z+.39*w],
    [x+dx*.31,y*.91,z+.81*w],[x+dx*.66,y*.58,z+w],
    [x+dx*.89,y*.24,z+.94*w],[x+dx,buried?.192+.25*rand():.026,z+w*(buried?.92:.67)]]
   shaft(points,.065+.017*(1-f))
  }
 }
 // Cranium, tapering rostrum, open jaw, cheek arches and orbit.
 s.loft([[-6.17,.165,.042,.069],[-5.68,.244,.096,.16],[-4.37,.562,.141,.324],
  [-3.44,.941,.309,.589],[-2.99,1.19,.526,.754],[-2.62,1.29,.443,.55],[-2.28,1.36,.214,.239]],bone,78,40)
 for(let i=0;i<20;i++)contact([-6.1+i*.18,.19,0],.164+i*.028)
 for(const side of [-1,1]){
  shaft([[-6.32,.09,.13*side],[-5.58,.08,.57*side],[-4.41,.12,.95*side],[-3.19,.25,1.02*side],[-2.79,.65,.837*side]],.131)
  shaft([[-6.12,.156,.089*side],[-5.07,.339,.293*side],[-3.99,.59,.599*side],[-3.41,.73,.85*side],[-2.75,.837,.84*side]],.102)
  shaft([[-3.66,.87,.42*side],[-3.23,1.15,1.002*side],[-2.96,1.21,1.013*side],[-2.647,.907,.873*side],[-2.53,.731,.613*side]],.137)
  s.ball([-3.08,.95,.716*side],[.294,.213,.105],0x132024,.116,14)
  // A partly buried shoulder and splayed flipper.
  s.ball([-1.77,.221,1.25*side],[.456,.186,.392],chalk,.28,15)
  shaft([[-1.98,.28,1.3*side],[-1.57,.16,1.71*side],[-1.034,.132,1.91*side]],.13)
  for(const q of [-1,1])shaft([[-1.07,.132,(1.91+.08*q)*side],[-.661,.086,(2.15+.106*q)*side],[-.31,.093,(2.295+.11*q)*side]],.078)
  for(let j=0;j<4;j++)for(let k=0;k<6-j;k++){
   const at:V=[-.238+.196*k,.066,(2.174+.118*j+.042*k*(1+j))*side]
   s.ball(at,[.104,.046,.051],chalk,0,5);contact(at,.06)
  }
 }
 // Pebbles, patches of tube-dwelling animals and small visitors on the bones.
 for(let i=0;i<420;i++){
  const pos:V=[(rand()-.5)*15,-.038,(rand()-.5)*8]
  const r=.04+.24*rand()**6
  s.ball(pos,[r*1.36,r*.82,r],dye(i%2?0x566465:0x4a5156,2),rand(),5)
  contact(pos,r)
 }
 for(let i=0;i<22;i++){
  const x=-4.89+rand()*7.66,z=(.64+rand()*.97)*(i%2?1:-1)
  for(let j=0;j<9;j++){
   const a=x+rand()*.43,b=z+.29*rand(),h=.096+.305*rand()
   s.tube([[a,-.034,b],[a+.015,h*.51,b],[a+.046,h,b]],.013,dye(0xd3d7bc,1),6,4)
   s.ball([a+.048,h+.035,b],[.03,.062,.027],dye(0xb53c2a,3),-.36,5)
  }
 }
 for(let i=0;i<19;i++){
  const q=rand()*19,x=rand()*8-4.5,y=.36+rand()*1.62,z=rand()*3.55-1.86
  const size=.18+rand()*.31,body=dye(i%3?0x779da5:0xc88b5c,4,1,q)
  s.ball([x,y,z],[size,size*.228,size*.183],body,0,8)
  for(const sign of [-1,1]){
   s.fin([x+.79*size,y,z],[x+1.63*size,y+.3*size*sign,z],[x+1.15*size,y,z],[x+1.47*size,y+.22*size*sign,z],.015,body)
   s.ball([x-size*.74,y+.059*size,z+size*.132*sign],[.018,.018,.012],dye(0x061019,4,1,q),0,5)
  }
 }
 const shadow=new T.DataTexture(pixels,512,256,T.RedFormat)
 shadow.magFilter=T.LinearFilter;shadow.minFilter=T.LinearFilter;shadow.needsUpdate=true
 const uniforms={tap:{value:new T.Vector3(0,0,-20)},shadow:{value:shadow},light:{value:new T.Vector4()},fade:{value:0},time:{value:0},view:{value:new T.Vector2()}}
 const group=s.build(0).group
 const ground=new T.Mesh(new T.PlaneGeometry(34,26,186,124))
 group.add(ground)
 group.children.forEach(child=>{
  const mesh=child as T.Mesh<T.BufferGeometry,T.Material>
  mesh.material.dispose()
  const floor=mesh===ground
  mesh.material=new T.ShaderMaterial({uniforms,defines:{BED:floor?1:0},side:T.DoubleSide,
   vertexShader:common+vertex,fragmentShader:common+fragment,transparent:true,forceSinglePass:true,depthWrite:true})
  mesh.renderOrder=floor?2.1:2.2
  mesh.frustumCulled=false
 })
 group.name='Balina iskeleti'
 return {group,uniforms,shadow}
}

const common=`
 uniform vec4 light;
 uniform vec3 tap;
 uniform vec2 view;
 uniform float fade,time;
 varying vec3 site,point,albedo;
 varying float kind;
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
`
const vertex=`
 #if !BED
 attribute vec4 info,tint;
 #endif
 void main(){
  vec3 v=position;
  #if BED
   v=vec3(v.x,-.042,v.y);
   v.y+=(noise(v.xz*2.)-.5)*.086;
   v.y+=smoothstep(1.15,6.,abs(v.z))*(noise(v.xz*.48)*.4+.116*sin(v.x*2.));
   kind=0.;albedo=vec3(.27,.326,.34);
  #else
   kind=info.z;albedo=tint.rgb;
   if(kind==4.){
    float t=info.w+time*.73;
    v.x+=.76*cos(t*.62);
    v.y+=.134*sin(t*1.6);
    v.z+=.34*sin(t*.37)+.069*cos(t*6.3-6.3*v.x);
   }else if(kind==5.||kind==3.){
    // Stagger the response in projected coordinates along the backbone.
    vec4 where=projectionMatrix*modelViewMatrix*vec4(position,1.);
    vec2 uv=.5+vec2(.5,-.5)*where.xy/where.w;
    float r=length((uv-tap.xy)*vec2(view.x/view.y,1.));
    float age=time-tap.z-r*1.72;
    float fold=smoothstep(.0,.119,age)*(1.-smoothstep(.37,1.68,age))*(1.-smoothstep(.07,.43,r));
    float flex=kind==5.?info.x:1.;
    v.x+=flex*(.032*sin(2.28*time+v.z*8.+v.x*4.)+.056*fold);
    v.y-=.088*flex*fold;
    v.z+=.026*flex*sin(time*1.86+v.x*3.36);
   }
  #endif
  site=v;
  vec4 pos=modelViewMatrix*vec4(v,1.);
  point=pos.xyz;
  gl_Position=projectionMatrix*pos;
 }`
const fragment=`
 uniform sampler2D shadow;
 void main(){
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  vec2 p=site.xz+site.y*vec2(.54,.91);
  float sediment=noise(p*3.71)*.56+noise(p*13.)*.27+noise(p*39.)*.17;
  float tooth=noise(p*79.)*.81+hash(gl_FragCoord.xy)*.19;
  float separation=1.;
  float contact=1.;
  vec3 paint=albedo;
  #if BED
   contact=1.-.78*texture2D(shadow,p/vec2(16.,8.)+.5).r;
   contact*=1.-.26*exp(-site.z*site.z*.38);
   separation=1.-smoothstep(5.4,12.8,length(site.xz*vec2(.76,1.12)));
   paint*=.49+.59*sediment+.38*tooth+.076*sin(14.*p.x+13.*sediment);
  #else
   float mineral=smoothstep(.3,.61,sediment+.125*(tooth-.5));
   if(abs(kind-1.)<.5){
    paint=mix(vec3(.25,.215,.121),paint,.37+.62*mineral);
    paint*=.68+.56*tooth;
    paint=mix(vec3(.144,.192,.19),paint,smoothstep(-.054,.16,site.y));
   }
   if(abs(kind-4.)<.5)paint*=.9+.1*sin(site.x*111.);
   contact=.37+.63*smoothstep(-.12,.42,site.y);
  #endif
  vec2 st=gl_FragCoord.xy/view;
  vec2 d=(st-vec2(light.x,1.-light.y))*vec2(view.x/view.y,1.);
  float cone=exp(-dot(d,d)*4.61);
  vec3 L=normalize(vec3(-.53+light.x*.83,.86,.54));
  float lit=max(.0,dot(n,L));
  float rim=pow(1.-abs(n.z),3.);
  vec3 color=paint*(vec3(.074,.173,.219)+vec3(.86,.995,.99)*(.29+.84*cone)*(.19+.82*lit));
  color+=vec3(.111,.406,.548)*rim*(.34+.31*sediment);
  if(abs(kind-5.)<.5){
   float back=pow(1.-abs(n.z),2.);
   color+=vec3(.57,.089,.041)*(.41+back)*(.18+.89*cone);
  }
  color*=contact;
  float haze=smoothstep(.88,1.62,-point.z/light.z);
  color=mix(color,vec3(.019,.084,.126),.76*haze);
  gl_FragColor=vec4(color,separation*fade);
 }`

export class Fall{
 private life?:ReturnType<typeof whaleFall>
 private tap=new T.Vector3(.5,.5,-10)
 constructor(private scene:T.Scene){}
 aim(x:number,y:number,time:number){this.tap.set(x,y,time)}
 update(p:number,t:number,camera:T.PerspectiveCamera,look:number[],center:number,height:number){
  if(p<14.84||p>16.66){
   if(this.life){this.life.shadow.dispose();release(this.life.group);this.life=undefined}
   return
  }
  if(!this.life){
   this.life=whaleFall()
   this.scene.add(this.life.group)
  }
  const {group,uniforms:u}=this.life
  const rise=(a:number,b:number)=>T.MathUtils.smoothstep(p,a,b)
  const power=rise(15.14,15.41)*(1-rise(16.13,16.47))
  group.visible=power>.001
  if(!group.visible)return
  const a=camera.aspect
  const phone=1-T.MathUtils.smoothstep(a,.58,1.43)
  const zoom=rise(15.35,15.637)*(1-rise(15.66,15.97))
  const sweep=rise(15.25,15.951)
  const exit=rise(15.644,15.862)
  const macro=rise(15.51,15.646)*(1-rise(15.671,15.792))
  const dist=16.7-zoom*5.48+exit*3.3-(4.82-.95*phone)*macro
  const size=Math.min(1.76,.931*a+.37*phone)
  const x=.566-.071*sweep-.12*exit+.061*look[0]
  const y=.966-.365*rise(15.16,15.46)+.344*exit-.095*phone*zoom+.136*rise(16.,16.4)+.044*look[1]+(.271-.176*phone)*macro
  group.position.copy(camera.position)
  group.position.x+=(x-.5)*dist*a/1.12
  group.position.y+=(center-y)*dist/1.12
  group.position.z-=dist
  group.scale.setScalar(size)
  group.rotation.set(.285+.158*zoom+.36*phone-.107*exit+.064*look[1],.58-.94*sweep+.14*look[0]+phone*1.06,.028+.116*phone,'XYZ')
  const tap=1-T.MathUtils.smoothstep(t-this.tap.z,.41,1.96)
  const lx=T.MathUtils.lerp(.281+.404*sweep+look[0]*.82,this.tap.x,tap)
  const ly=T.MathUtils.lerp(y-.093+.43*look[1],this.tap.y,tap)
  u.tap.value.copy(this.tap)
  u.light.value.set(lx,ly,dist,0)
  u.fade.value=power;u.time.value=t;u.view.value.set(height*a,height)
 }
}
