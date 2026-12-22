import {dermisGLSL} from './materials'
import {causticsGLSL} from './sunlight'
import * as T from 'three'

// Anatomical surfaces are sampled in model space. Batch solid skin and
// translucent membranes independently, keeping the joints in the same space.
export type V=[number,number,number]
export const {sin,cos,PI,abs,pow,sqrt,max,min}=Math
export const TAU=PI*2
export const lerp=(a:number,b:number,f:number)=>a+(b-a)*f
export const mix=(a:V,b:V,f:number):V=>[lerp(a[0],b[0],f),lerp(a[1],b[1],f),lerp(a[2],b[2],f)]
export function cubic(a:V,b:V,c:V,d:V,u:number):V{
 const left=mix(a,b,u),middle=mix(b,c,u),right=mix(c,d,u)
 return mix(mix(left,middle,u),mix(middle,right,u),u)
}
type Sampler=(u:number,v:number)=>V
type Ink={hex:number,kind:number,alpha:number,light:number}
type Skin=number|Ink
// Surface codes are shared with the lighting shader below.
export const dye=(hex:number,kind=0,alpha=1,light=0):Ink=>({hex,kind,alpha,light})
export const beam=(hex:number,power=1)=>dye(hex,0,1,power)
const vec=(p:V)=>new T.Vector3(...p)
class Batch{
 xyz:number[]=[]
 flags:number[]=[]
 rgb:number[]=[]
 faces:number[]=[]
 grid(w:number,h:number,skin:Ink,point:Sampler,loop:boolean){
  const start=this.xyz.length/3, stride=loop?h:h+1
  const {hex,kind,alpha,light}=skin
  const r=(hex>>16)/255,g=(hex>>8&255)/255,b=(hex&255)/255
  for(let i=0;i<=w;i++)for(let j=0;j<stride;j++){
   const u=i/w,v=j/h
   this.xyz.push(...point(u,v))
   this.rgb.push(r,g,b,alpha)
   this.flags.push(u,v,kind,light)
   if(i===w||j===h)continue
   const a=start+i*stride+j,an=start+i*stride+(j+1)%stride
   this.faces.push(a,a+stride,an,an,a+stride,an+stride)
  }
 }
 build(){
  const geo=new T.BufferGeometry()
  geo.setIndex(this.faces)
  geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  geo.setAttribute('tint',new T.Float32BufferAttribute(this.rgb,4))
  geo.setAttribute('info',new T.Float32BufferAttribute(this.flags,4))
  geo.computeVertexNormals()
  return geo
 }
}
export class Sculpture{
 private solid=new Batch()
 private glass=new Batch()
 private lights:number[]=[]
 private colors:number[]=[]
 private seed=863
 roll(){this.seed=(1664525*this.seed+1013904223)>>>0;return this.seed/4294967296}
 patch(w:number,h:number,paint:Skin,sample:Sampler,loop=false){
  const k=typeof paint==='number'?dye(paint):paint
  ;(k.alpha<1?this.glass:this.solid).grid(w,h,k,sample,loop)
 }
 ball(at:V,radii:V,paint:Skin,rot=0,detail=16){
  const [x,y,z]=at,[rx,ry,rz]=radii,c=cos(rot),s=sin(rot)
  this.patch(detail,detail*2,paint,(u,v)=>{
   const a=rx*cos(PI*u),b=ry*sin(PI*u)*cos(TAU*v)
   return [x+a*c-b*s,y+a*s+b*c,z+rz*sin(PI*u)*sin(TAU*v)]
  },true)
 }
 // Spines, filaments and arms use parallel-transported local cross sections.
 tube(path:V[],radius:number|((u:number)=>number),paint:Skin,steps=18,sides=7){
  const line=new T.CatmullRomCurve3(path.map(vec))
  line.arcLengthDivisions=max(8,steps*2)
  const frames=line.computeFrenetFrames(steps,false)
  const centers=Array.from({length:steps+1},(_,i)=>line.getPointAt(i/steps))
  this.patch(steps,sides,paint,(u,v)=>{
   const j=Math.round(steps*u),r=typeof radius==='number'?radius:radius(u)
   return centers[j].clone().addScaledVector(frames.normals[j],r*cos(TAU*v)).addScaledVector(frames.binormals[j],r*sin(TAU*v)).toArray()
  },true)
 }
 // Loft an entire body from a table of x, y, vertical radius, half breadth.
 loft(profile:[number,number,number,number][],paint:Skin,steps=70,radial=38){
  const c=new T.CatmullRomCurve3(profile.map(([x,y,h])=>new T.Vector3(x,y,h)),false,'catmullrom',.42)
  const width=new T.CatmullRomCurve3(profile.map(([x,, ,z])=>new T.Vector3(x,z,0)),false,'catmullrom',.42)
  this.patch(steps,radial,paint,(u,v)=>{
   const at=c.getPoint(u)
   return [at.x,at.y+max(.001,at.z)*cos(v*TAU),max(.001,width.getPoint(u).y)*sin(v*TAU)]
  },true)
 }
 fin(base:V,leading:V,trailing:V,tip:V,thick:number,paint:Skin){
  this.patch(32,16,paint,(u,v)=>{
   const a=mix(base,leading,u),b=mix(base,trailing,u)
   const edge=mix(mix(a,tip,u),mix(b,tip,u),.5+.5*cos(v*TAU))
   const z=thick*sin(PI*u)*sin(v*TAU)
   if(abs(tip[2]-base[2])>abs(tip[1]-base[1]))edge[1]+=z
   else edge[2]+=z
   return edge
  },true)
 }
 eyes(x:number,y:number,z:number,r:number,iris=0xb7a371){
  for(const s of [-1,1]){
   this.ball([x,y,z*s],[r*1.17,r*1.13,r*.47],0x102231,0,12)
   this.ball([x,y,(z+.19*r)*s],[r,r,r*.49],dye(iris,7),0,13)
   this.ball([x-.08*r,y,(z+.31*r)*s],[.77*r,.79*r,r*.52],dye(0x020915,8),0,13)
   this.ball([x-.36*r,y+.32*r,(z+.755*r)*s],[.16*r,.12*r,.05*r],beam(0xdffcff,.82),0,6)
  }
 }
 glow(at:V,size:number,color:number){
  this.lights.push(...at)
  this.colors.push((color>>16)/255,(color>>8&255)/255,(color&255)/255,size)
 }
 build(mode:number,softFade=false){
  const group=new T.Group()
  const uniforms={
   probe:{value:new T.Vector4()},echoAge:{value:10},jaw:{value:0},reveal:{value:1},dark:{value:0},t:{value:0},mode:{value:mode},mist:{value:0},depth:{value:0},
   lightDir:{value:new T.Vector3(-.4,.68,.6)},viewHeight:{value:720},strength:{value:1},softFade:{value:softFade}
  }
  for(const [batch,glass] of [[this.solid,false],[this.glass,true]] as const){
   if(!batch.xyz.length)continue
   const mat=new T.ShaderMaterial({vertexShader:skinVertex,fragmentShader:skinFragment,
    side:T.DoubleSide,uniforms,transparent:glass||softFade,depthWrite:!glass})
   const mesh=new T.Mesh(batch.build(),mat)
   mesh.frustumCulled=false;mesh.renderOrder=glass?7:4
   group.add(mesh)
  }
  if(this.lights.length){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(this.lights,3))
   geo.setAttribute('halo',new T.Float32BufferAttribute(this.colors,4))
   const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:deform+`
      attribute vec4 halo; varying vec3 tint;
      uniform float viewHeight,dark,echoAge;
      void main(){
       vec3 p=swim(position);
       vec4 mv=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*mv;
       gl_PointSize=clamp(viewHeight*length(modelViewMatrix[0].xyz)*halo.w/max(.25,-mv.z),1.,290.);
       float pulse=pow(.5+.5*cos(t*2.4-position.x*7.+position.z*2.),3.);
       tint=halo.rgb*mix(.88+.12*sin(t*2.+position.x*20.),.68+1.18*pulse,dark);
       if(mode==16||mode==17){
        float delay=mode==16?.36*(1.-position.y):.04;
        float wave=smoothstep(0.,.152,echoAge-delay)*(1.-smoothstep(.163,.827,echoAge-delay));
        tint*=1.+2.74*wave;
        gl_PointSize*=1.+.52*wave;
       }
      }`,
    fragmentShader:`
      varying vec3 tint;
      uniform float strength;
      void main(){
       float d=length(gl_PointCoord-.5)*2.;
       float a=pow(max(0.,1.-d),3.)*.95+exp(-48.*d*d)*.28;
       gl_FragColor=vec4(tint,a*strength);
      }`
   })
   const glow=new T.Points(geo,mat)
   glow.renderOrder=10;glow.frustumCulled=false;group.add(glow)
  }
  return {group,uniforms}
 }
}
export type Specimen=ReturnType<Sculpture['build']>
export function release(g:T.Group){
 g.traverse(o=>{
  if(o instanceof T.Mesh||o instanceof T.Points){
   o.geometry.dispose();o.material.dispose()
  }
 })
 g.removeFromParent()
}
// Each vertex carries its anatomical location. All attached ornamentation
// travels with the same wave, including teeth, luminous organs and suckers.
const deform=`
uniform float t;
uniform int mode;
vec3 swim(vec3 a){
 vec3 p=a;
 if(mode==14){
  float flex=smoothstep(.01,2.12,a.x);
  float beat=1.63*t-1.37*a.x+.25*sin(t*.6);
  p.y+=flex*.41*sin(beat);
  p.x-=flex*.073*cos(beat)*cos(beat);
  p.z+=.041*flex*cos(.83*t-a.x);
  float paddle=smoothstep(.37,.72,abs(a.z))*(1.-smoothstep(-.19,.1,a.x));
  p.y+=paddle*.086*sin(t*1.16+a.z);
  if(a.y<-.455){
   p.x+=.29*sin(1.51*t+3.*a.z);
   p.y+=.107*cos(1.6*t+a.z*7.);
  }
 }else if(mode==15||mode==17){
  float wave=smoothstep(-.44,1.51,a.x);
  p.z+=wave*.32*sin(2.47*t-a.x*4.3);
  p.y+=wave*.08*sin(1.14*t-a.x*3.5);
  float hinge=(1.-smoothstep(-.88,-.48,a.x))*(1.-smoothstep(-.17,.096,a.y));
  p.y+=hinge*(.09+.075*sin(t*1.27));
 }else if(mode==16){
  float ripple=sin(t*2.67+5.1*a.y);
  p.x+=.065*ripple;
  p.z+=.09*cos(t*1.47+a.y*4.);
  p.y+=.058*sin(t*1.73+4.12*a.x);
 }else if(mode==18){
  float wave=sin(t*2.46+4.7*abs(a.x));
  float flap=smoothstep(.34,.89,abs(a.x))*smoothstep(.01,.2,a.y);
  p.y+=flap*.25*wave;
  p.z+=flap*.086*cos(t*2.37+2.3*a.x);
  float skirt=1.-smoothstep(-.68,-.16,a.y);
  p.xz*=1.+.17*skirt*sin(t*1.74+a.y*4.82);
  p.y+=skirt*.087*cos(t*1.66+4.*a.x+a.z);
 }else if(mode==19){
  p.z+=.037*sin(1.62*t+4.53*a.x)*smoothstep(-1.,-.16,a.y);
  p.x+=.041*sin(1.3*t+a.z*4.)*smoothstep(.1,.54,a.y);
 }else if(mode==20){
  float tip=smoothstep(-.88,1.,a.y);
  p.x+=tip*.029*sin(.84*t+a.z*3.);
  p.z+=tip*.016*cos(.79*t+a.x);
 }else if(mode==21){
  float r=length(a.xz),s=smoothstep(.23,1.22,r);
  float f=1.66*t-5.3*r+2.7*a.z+1.8*a.x;
  float turn=.21*s*sin(f);
  p.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*a.xz;
  p.y+=.05*s*(1.+cos(f));
 }else if(mode==22){
  float flap=smoothstep(.21,.96,a.y);
  p.z+=flap*.112*sin(t*1.24-3.*a.y);
  p.x+=flap*.067*sin(t*.84-a.y*2.);
  p.y+=.036*sin(t*1.65+9.*a.x)*smoothstep(.34,.53,abs(a.z));
  p.y+=.016*sin(2.1*t+a.z*28.)*(1.-smoothstep(-.93,-.71,a.x));
 }else if(mode==23){
  float bend=smoothstep(-.62,1.56,a.x);
  float f=2.21*t-4.17*a.x+.36*sin(.75*t);
  p.z+=.34*bend*sin(f);
  p.x-=.079*bend*cos(f)*cos(f);
  p.y+=.047*bend*cos(1.45*t-a.x*3.);
  p.y+=.081*smoothstep(.24,.43,abs(a.z))*sin(t*2.91);
 }else if(mode==24){
  float beat=sin(2.34*t-4.7*a.x);
  float tail=smoothstep(-.15,1.,a.x);
  p.y+=tail*.146*beat;
  p.z+=tail*.054*cos(1.56*t-3.*a.x);
  float antenna=1.-smoothstep(-1.72,-.84,a.x);
  p.y+=antenna*.135*sin(t*1.24+3.*a.z);
  p.z+=antenna*.128*cos(1.72*t+a.x*4.);
  float limb=(1.-smoothstep(-.46,-.046,a.y))*(1.-smoothstep(-.22,.1,a.x));
  p.x+=.082*limb*sin(5.*t+11.*a.x+4.*a.z);
 }else if(mode==25){
  float foot=(1.-smoothstep(-.27,-.02,a.y))*smoothstep(.17,.44,abs(a.z));
  p.x+=.058*sin(1.45*t+5.6*a.x+3.*a.z)*foot;
  p.y+=.024*(1.+cos(1.45*t+5.6*a.x+3.*a.z))*foot;
  p.x+=.065*smoothstep(.23,.62,a.y)*sin(1.21*t+a.x*3.);
  p.y+=.026*sin(t*2.+9.*a.z)*(1.-smoothstep(-.93,-.7,a.x));
 }else if(mode==26){
  float tip=smoothstep(.19,.87,length(a.xz));
  float current=sin(t*1.1+3.2*a.x+1.7*a.z);
  p.x+=tip*(.092*current+.07);
  p.y+=tip*.12*cos(t*1.28-3.7*a.z+a.x*4.);
  p.z+=tip*.11*sin(.94*t+2.*a.y);
 }else if(mode==13){
  float clock=1.39*t+p.y*1.68+.13*sin(.37*t);
  float beat=sin(clock-.38*cos(clock));
  float skirt=1.-smoothstep(-.14,.65,p.y);
  p.xz*=1.+.086*skirt*beat;
  p.y+=.062*beat-.057*(1.-skirt)*beat;
  float flex=1.-smoothstep(-.58,.094,p.y);
  p.x+=flex*.089*sin(t*1.19+4.*a.y+3.*a.z);
  p.z+=flex*.103*cos(t*1.31+4.3*a.y+2.*a.x);
 }else if(mode==5){
  p.xz*=1.+.044*sin(2.*t+5.*a.y);p.y*=1.-.03*sin(t*2.);
 }else if(mode==6){
  float f=1.-smoothstep(-.87,.02,a.y);
  float q=atan(a.z,a.x)+.24*sin(t*.91+a.y*2.);
  p.x+=f*.105*sin(2.23*t+6.*a.y+q);
  p.y+=f*.1*cos(1.9*t+5.*a.y+q*2.);
  p.z+=f*.103*sin(1.52*t+a.y*6.+q);
  if(a.y>.05)p.xz*=1.+.025*sin(t*1.93+a.y*4.);
 }else if(mode==28){
  float beat=2.57*t-4.9*a.x+.53*sin(t*.91);
  float flex=smoothstep(-.62,1.,a.x);
  p.z+=.209*flex*sin(beat);
  p.x-=.067*flex*pow(cos(beat)*.5+.5,2.);
  p.y+=.046*flex*cos(beat*.86);
 }else if(mode==7||mode==8||mode==9){
  float wave=mode==8?.24:.132;
  float flex=smoothstep(-.43,1.2,p.x);
  float beat=t*2.37+.42*sin(t*1.31)-p.x*4.33;
  float thrust=.73+.27*sin(t*.97+float(mode));
  p.z+=sin(beat)*flex*wave*thrust;
  p.x-=flex*wave*.21*thrust*thrust*sin(beat)*sin(beat);
  p.y+=flex*.04*cos(1.88*t-p.x*3.);
  if(mode==9){
   float lure=smoothstep(.354,.434,a.y)*(1.-smoothstep(-.923,-.537,a.x));
   p.z+=lure*.105*cos(t*1.94);
   p.x+=lure*.042*sin(t*1.94);
  }
 }else if(mode==10){
  // A travelling gait with a longer planted phase. Feet, pads and
  // their contact shadows follow the same phase along the body.
  float leg=1.-smoothstep(-.45,-.12,a.y);
  float stride=t*2.34-a.x*7.2+sign(a.z)*1.43;
  p.x+=leg*.047*sin(stride);
  p.y+=leg*.057*smoothstep(.24,.99,cos(stride));
  p.y+=(1.-leg)*.017*sin(2.*t-6.*a.x);
  p.x+=smoothstep(.17,.69,a.y)*.052*sin(t*1.46+a.x*5.);
 }else if(mode==12){
  float span=smoothstep(.35,2.94,a.x);
  float whip=smoothstep(.376,1.75,a.x);
  float ripple=sin(1.64*t-3.61*a.x);
  p.y+=whip*.128*ripple+span*.27*sin(1.07*t-1.95*a.x+a.z*1.2);
  p.z+=whip*.142*cos(t*1.24-a.x*3.24+a.y*2.3)+span*.24*sin(1.53*t-a.x*3.);
  float blade=smoothstep(.19,.483,abs(a.z))*(1.-smoothstep(-1.3,-.92,a.x));
  p.y+=blade*.198*sin(t*2.63+a.x*4.5);
  p.yz*=1.+.047*(1.-smoothstep(-.48,-.06,a.x))*sin(t*2.8-a.x*3.);
 }else if(mode==11){
  p.y+=.17*pow(max(0.,p.x+.15),2.)*sin(t*2.5-2.*p.x);
  p.x-=smoothstep(.2,1.,p.x)*.075*cos(2.5*t);
  p.x+=.052*sin(t*5.+a.x*11.)*(1.-smoothstep(-.64,-.1,p.y));
  p.z+=.072*sin(t*2.4+p.x*4.);
 }
 return p;
}
`
const skinVertex=deform+`
attribute vec4 tint,info;
uniform float jaw,echoAge;
varying vec4 dye,uvk;
varying vec3 N,P,A;
void main(){
 bool fixedBed=(mode==10||mode>=20)&&(abs(info.z-30.)<.5||info.z>35.5);
 vec3 p=fixedBed?position:swim(position);
 vec3 axis=normal;
 if(mode==28 && abs(info.z-29.)<.5){
  float stroke=3.83*t-1.89*info.x-1.19*info.y;
  p.z+=sign(position.z)*.102*info.x*sin(stroke);
  p.y+=.085*info.x*cos(stroke);
  p.x-=.072*info.x*sin(stroke);
 }
 if(!fixedBed && echoAge<2.6){
  if(mode==21){
   float r=length(position.xz);
   float age=echoAge-.72*r;
   float lift=smoothstep(.0,.26,age)*(1.-smoothstep(.26,1.16,age))*smoothstep(.15,.87,r);
   float bend=lift*.29*sin(4.*r-3.1*echoAge+position.z);
   mat2 turn=mat2(cos(bend),sin(bend),-sin(bend),cos(bend));
   p.xz=turn*p.xz;
   axis.xz=turn*axis.xz;
   p.y+=.124*lift;
  }else if(mode==26){
   // Retract the crown in a travelling fold, leaving its base fixed.
   float delay=.12+.13*cos(3.*atan(position.z,position.x+.00001))+.21*length(position.xz);
   float age=echoAge-delay;
   float flex=smoothstep(.0,.29,age)*(1.-smoothstep(.5,2.08,age));
   float crown=smoothstep(.13,.32,position.y)+.63*smoothstep(.29,.65,length(position.xz));
   p.xz*=1.-.58*min(1.,crown)*flex;
   p.y-=(.26*smoothstep(-.68,.16,position.y)+.27*max(0.,position.y-.23))*flex;
  }else if(mode==24||mode==11||mode==28){
   float age=echoAge-.19*smoothstep(-.5,.91,position.x);
   float kick=smoothstep(.0,.17,age)*(1.-smoothstep(.18,.84,age));
   float flex=smoothstep(-.41,.94,position.x);
   if(mode==28){
    p.z+=.27*flex*kick*sin(8.*age-position.x*2.3);
    p.y+=kick*.047;
   }else{
    p.y-=.32*flex*kick;
    p.x-=.17*flex*kick;
    p.x+=.21*kick;
   }
  }else if(mode==10||mode==22||mode==25){
   float age=echoAge-.27*abs(position.x);
   float flex=smoothstep(.0,.28,age)*(1.-smoothstep(.31,1.72,age));
   p.y-=flex*smoothstep(.13,.64,position.y)*.13;
   p.x-=flex*smoothstep(.24,.69,position.y)*.087*sign(position.x);
  }
 }
 if(mode==12){
  // Compress the mantle in a travelling jet stroke, then let the two
  // feeding tentacles curl past the lens with a delay at their tips.
  float span=smoothstep(.46,3.44,position.x);
  float mantle=1.-smoothstep(-.48,-.083,position.x);
  p.yz*=1.-.158*jaw*mantle;
  p.y+=span*(.33*jaw+.18*sin(1.77*t+position.y*3.));
  p.z+=span*(.53*jaw+.12*cos(t*1.9+position.y*3.));
  p.x-=.31*span*jaw;
 }
 if(mode==15&&abs(info.z-28.)<.5){
  float open=.36+.72*jaw;
  float weight=clamp((.13-position.y)/.52,0.,1.);
  p.y=.13+(position.y-.13)*open;
  p.z*=1.+.45*jaw*weight;
  p.x-=.127*weight*jaw;
 }
 if(mode==9){
  float part=info.z;
  float weight=(1.-smoothstep(-.157,-.081,position.y))*(1.-smoothstep(-.484,-.16,position.x));
  if(abs(part-14.)<.5||abs(part-16.)<.5)weight=1.;
  if(abs(part-15.)<.5||abs(part-17.)<.5)weight=0.;
  float angle=jaw*weight;
  mat2 hinge=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec2 pivot=vec2(-.412,-.084);
  p.xy=pivot+hinge*(p.xy-pivot);
  axis.xy=hinge*axis.xy;
 }
 A=position;
 vec4 v=modelViewMatrix*vec4(p,1.);
 P=v.xyz;
 N=normalMatrix*axis;
 uvk=info;dye=tint;
 gl_Position=projectionMatrix*v;
}`
const skinFragment=causticsGLSL+dermisGLSL+`
uniform int mode;
uniform float reveal;
uniform vec4 probe;
uniform float t,mist,depth,strength,dark,viewHeight,echoAge;
uniform bool softFade;
uniform vec3 lightDir;
varying vec4 dye,uvk;
varying vec3 N,P,A;
float hash(vec2 p){
 vec3 h=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
 vec3 V=normalize(-P);
 vec3 n=normalize(N+vec3(.0001));
 if(dot(n,V)<0.)n=-n;
 vec3 realN=normalize(cross(dFdx(P),dFdy(P)));
 if(dot(realN,V)<0.)realN=-realN;
 n=normalize(mix(n,realN,.16));
 // Backlit first pass. Silhouette and cold rim only, through blue haze.
 if(mode==14&&depth<.9){
  float rim=pow(max(0.,1.-abs(dot(n,V))),2.5);
  float crown=smoothstep(.18,.87,n.y);
  vec3 mist=vec3(.0016,.009,.023)+vec3(.004,.029,.047)*crown;
  gl_FragColor=vec4(mist+vec3(.02,.109,.143)*rim*(.12+.88*crown),strength);
  return;
 }
 vec3 field=hideDetail(A*1.52);
 float layerHeight=dot(field,vec3(.0043,.0021,.00062));
 float k=uvk.z;
 float scale=0.;
 if(k>5.5&&k<6.5){
  vec2 sc=uvk.xy*vec2(59.,28.);
  sc.x+=.5*mod(floor(sc.y),2.);
  scale=length(fract(sc)-.5);
  layerHeight+=.0018*(1.-smoothstep(.08,.59,scale));
 }
 float size=length(vec2(length(dFdx(P)),length(dFdy(P))))/
            max(.00001,length(vec2(length(dFdx(A)),length(dFdy(A)))));
 n=relief(n,P,layerHeight*min(size,8.));
 vec3 L=normalize(lightDir);
 float lum=max(0.,dot(n,L));
 float soft=clamp(.46+.54*dot(n,L),.0,1.);
 float rim=pow(1.-clamp(dot(n,V),.0,1.),2.7);
 float gloss=max(dot(n,normalize(V+L)),.0);
 vec3 C=dye.rgb;
 float emission=uvk.w,alpha=dye.a,spec=.29;
 vec2 uv=uvk.xy;
 vec2 pos=vec2(A.x+.44*A.z,A.y+.48*A.z);
 float mottled=noise(pos*28.)*.69+noise(pos*113.)*.31;
 float dust=noise(pos*286.);
 if(k>3.5&&k<4.5){
  float folded=pow(.5+.5*cos(uv.y*150.8+1.4*sin(uv.x*9.)),4.);
  C*=.72+.3*folded+.12*mottled;
  emission+=.16*folded+.16*rim;
  spec=.64;
 }else if(k>4.5&&k<5.5){
  float fin=pow(.5+.5*cos(uv.x*99.+uv.y*2.),6.);
  C*=.7+.28*fin+.15*mottled;
  alpha*=.69+.31*fin;
 }else if(k>5.5&&k<6.5){

  C*=.83+.19*smoothstep(.27,.49,scale)+mottled*.26;
  C=mix(C,C*1.44+vec3(.076,.085,.093),smoothstep(.36,.51,uv.y)*(1.-smoothstep(.5,.68,uv.y)));
  spec=.48;
 }else if(k>6.5&&k<7.5){
  C*=.68+.33*sin(uv.y*300.)+.24*mottled;emission+=.24;
 }else if(k>7.5&&k<8.5){
  spec=1.1;
 }else if(k>8.5&&k<9.5){
  C=mix(C*.57,C*1.11,mottled);
  C+=smoothstep(.59,.75,noise(pos*76.))*.155;
 }else if(k>9.5&&k<10.5){
  vec3 rainbow=.6+.46*cos(6.283*(vec3(.0,.33,.67)+uv.x*3.-t*.29));
  float ripple=.55+.45*sin(uv.x*212.-t*9.);
  C=rainbow;emission+=.58+.56*ripple;
 }else if(k>10.5&&k<11.5){
  C*=.75+.49*mottled;spec=.74;emission+=.26*rim;
 }
 C*=.936+.12*dust+.142*field.x+.158*field.y;
 float nacre=smoothstep(.173,.571,scale);
 vec3 coolFilm=.5+.5*cos(vec3(.52,2.,3.2)+dot(n,V)*8.4+field.x);
 C+=nacre*coolFilm*vec3(.066,.119,.129)*(.23+.77*rim);
 vec3 scatter=mix(vec3(.15,.35,.49),vec3(.14,.16,.245),depth);
 vec3 color=C*(scatter+vec3(.44,.52,.52)*soft+vec3(.38,.35,.34)*lum);
 color+=vec3(.27,.84,.99)*(.16+.63*max(0.,n.y))*rim;
 color+=vec3(.54,.88,1.)*spec*(pow(gloss,29.)*.74+pow(gloss,88.)*.45);
 color+=vec3(.36,.69,.81)*wetHighlight(n,V,L,.39+.12*field.x)*spec*.47;
 if(mode==5||mode==6||mode==13){
  float transmitted=pow(max(dot(-V,L),0.),3.)+.49*rim;
  color+=C*transmitted*(.23+.26*mottled);
 }
 float back=max(dot(n,normalize(vec3(.44,.79,-.61))),0.);
 color+=vec3(.28,.68,.88)*pow(back,4.)*.52;
 float caustic=caustics((A.xz+A.y*.44)*3.41,t*.61);
 color+=vec3(.27,.81,.86)*caustic*.34*(1.-depth)*lum;
 // Preserve the inspection light on the face as overhead light recedes.
 color*=mix(vec3(1.),vec3(.57,.68,.83)+.24*lum,dark);
 float flash=pow(.5+.5*cos(t*2.4-A.x*7.+A.z*2.),3.);
 if(mode==6){
  float tips=1.-smoothstep(-.69,-.32,A.y);
  color+=vec3(.044,.52,.89)*dark*tips*(.19+flash)*(.34+rim);
 }
 if(mode==7)color+=vec3(.04,.29,.47)*rim*flash*dark*.49;
 color+=C*emission*mix(.93+.07*cos(t*2.1+11.*uv.x),.81+.95*flash,dark);
 if(alpha<.99)alpha=min(.95,alpha+rim*.41+pow(gloss,28.)*.37);
 vec3 fog=mix(vec3(.025,.268,.382),vec3(.013,.058,.11),depth);
 color=mix(color,fog,mist);
 if(mode==28 && k>27.5){
  vec2 ray=gl_FragCoord.xy/viewHeight-vec2(probe.x*probe.z,1.-probe.y);
  float focus=exp(-dot(ray,ray)*13.)*probe.w;
  float thin=clamp(rim+.53*back,0.,1.);
  if(k<28.5){
   float pore=smoothstep(.57,.87,noise(pos*163.));
   float flush=exp(-length((A.xy-vec2(-.49,-.053))*vec2(2.,4.)));
   color=mix(vec3(.425,.345,.444),vec3(.989,.794,.682),soft)*(.75+.23*mottled);
   color+=vec3(.22,.036,.013)*flush+vec3(.138,.32,.46)*thin;
   color+=vec3(.38,.47,.56)*(.18*pore+.57*pow(gloss,39.));
   alpha=.38+.29*thin+.14*soft-.129*focus;
  }else{
   float fibre=uv.y*113.097+.25*sin(uv.x*8.+uv.y*12.);
   float raylet=pow(.5+.5*cos(fibre),6.)*(1.-smoothstep(.9,3.3,fwidth(fibre)));
   color=vec3(.706,.53,.52)*(.49+.61*soft)+vec3(.43,.52,.61)*(.54*raylet+.5*thin);
   alpha=.21+.37*raylet+.14*thin+.13*(1.-uv.x);
  }
  color=mix(color*(.81+.39*focus),vec3(.015,.058,.11),mist);
 }
 if(mode==10||(mode>=14&&mode<=27)){
  vec2 screen=gl_FragCoord.xy/viewHeight;
  vec2 ray=screen-vec2(probe.x*probe.z,1.-probe.y);
  float spot=exp(-dot(ray,ray)*8.)*probe.w;
  if(mode==14){
   float ripples=sin(69.*A.x+8.*A.y+5.*field.y+2.6*sin(A.y*12.));
   float folds=smoothstep(-1.11,-.46,A.x)*(1.-smoothstep(1.16,1.67,A.x));
   float skin=.88+folds*(.043*ripples+.14*field.x)+.061*dust;
   float scar=0.;
   for(int i=0;i<6;i++){
    float j=float(i);
    vec2 p=(A.xy-vec2(-1.74+.164*j,.191*sin(j*7.31)))*vec2(.86,1.);
    float ring=length(p)-.023-.007*cos(2.7*j)-.012*(field.x-.5);
    scar+=exp(-181.*abs(ring))*smoothstep(.24,.76,field.y);
   }
   vec3 bounce=vec3(.069,.17,.236)*(.29+.71*rim);
   color=C*skin*(.14+.86*spot)*(.27+.72*soft)+bounce+vec3(.12,.18,.22)*scar*(.21+spot);
   color+=vec3(.25,.54,.64)*(pow(gloss,32.)+.46*rim)*(.12+spot);
   float sweep=exp(-abs(A.x+.52+.05*cos(1.7*t))*13.);
   float creases=smoothstep(-1.32,-.72,A.x)*(1.-smoothstep(.65,1.39,A.x));
   float grooves=sin(93.*A.x+6.71*field.x+3.*sin(A.y*19.+A.z*7.));
   color*=1.+.051*grooves*creases+.071*(dust-.5);
   color+=vec3(.032,.111,.152)*sweep*spot*rim;
   if(k==29.)color=mix(color,vec3(.027,.098,.117),.5)+.12*spot*rim;
   if(k==30.)color=vec3(.002,.011,.02)+vec3(.19,.61,.84)*(.19*rim+.72*pow(gloss,83.));
   color+=C*emission;
  }else{
   color*=.53+.74*spot;
   if(mode==15){
    if(abs(k-28.)<.5){
     float fold=.5+.5*sin(36.*uv.x+6.*uv.y+field.y*4.);
     float thin=sin(uv.x*3.14159)*sin(uv.y*3.14159);
     color+=vec3(.35,.074,.072)*spot*(.29+.59*thin)*(.46+fold);
     color+=vec3(.12,.22,.35)*rim*.38;
    }
    color+=vec3(.036,.16,.22)*pow(gloss,24.);
   }
   if(mode==17){
    float red=exp(-length(A.xy-vec2(-.785,.023))*14.)*(1.+1.35*exp(-2.7*echoAge));
    color+=vec3(.59,.02,.008)*red*(.54+.46*sin(2.63*t));
   }
   if(mode==10 && k<29.5){
    float fibre=.5+.5*sin(112.*A.x+4.*field.y+14.*A.y);
    float fill=.84+.48*spot;
    float film=.86+.08*fibre+.09*mottled;
    vec3 flesh=mix(vec3(.63,.246,.26),vec3(1.,.638,.554),soft)*film;
    color=flesh*(.46+.45*soft+.18*back)*fill;
    color+=vec3(.31,.45,.56)*rim*(.54+spot*.42);
    color+=vec3(.92,.86,.91)*pow(gloss,43.)*(.21+.41*spot);
    color*=.58+.42*smoothstep(-.56,-.15,A.y);
    alpha=(k>10.5?.49:.65)+.19*rim;
   }
   if(mode>=20||mode==10){
    float cone=exp(-dot(ray,ray)*14.)*probe.w;
    float edgeLight=.23+.72*cone;
    color*=.82+.54*cone;
    if(mode==20&&k>30.5&&k<35.5){
     float weave=pow(.5+.5*cos(uv.y*150.8+uv.x*110.),5.);
     color+=vec3(.42,.72,.73)*edgeLight*(.42*rim+.17*weave+pow(gloss,46.));
     if(k<31.5){
      vec2 grid=uv*vec2(44.,94.);
      vec2 aa=max(fwidth(grid),vec2(.01));
      vec2 fibre=1.-smoothstep(vec2(.025),.065+aa,abs(fract(grid+.5)-.5));
      float lattice=max(fibre.x/(1.+aa.x*6.),fibre.y/(1.+aa.y*6.));
      color+=vec3(.53,.74,.78)*lattice*(.48+.71*cone);
      alpha=.16+.24*weave+.28*rim+.32*lattice;
     }
    }
    if(mode==21)color+=C*(.14+.39*cone)*(.53+soft);
    if(mode==22&&k>33.5){
     float papillae=smoothstep(.61,.84,noise(A.xy*42.+A.z*19.));
     color+=vec3(.47,.225,.323)*(.39*rim+.19*papillae+.21*soft)*(.71+cone);
     color+=vec3(.44,.66,.77)*pow(gloss,43.)*edgeLight;
    }
    if(mode==23)color+=vec3(.39,.64,.78)*edgeLight*(.33*rim+.47*pow(gloss,29.));
    if(mode==24){
     float plate=pow(.5+.5*cos(A.x*41.+A.y*3.),5.);
     color+=vec3(.62,.192,.075)*(.24*rim+.21*soft+.15*plate)*edgeLight;
     color+=vec3(.51,.66,.78)*pow(gloss,45.)*edgeLight;
    }
    if(mode==25&&k<29.5){
     float skin=noise(pos*58.)*.6+noise(pos*153.)*.4;
     float pore=smoothstep(.59,.77,skin);
     float belly=smoothstep(-.32,.18,A.y);
     color=mix(vec3(.327,.162,.146),vec3(.887,.689,.562),.28+.67*soft)*(.51+.54*belly)*(.64+.33*cone);
     color*=.84+.15*skin+.11*pore;
     color+=vec3(.35,.48,.61)*(.37*rim+.58*pow(gloss,43.)+.19*back)*edgeLight;
    }
    if(mode==26){
     float thread=.5+.5*cos(119.*A.y+field.x*4.);
     color+=vec3(.67,.264,.105)*(.11*thread+.41*rim+.29*soft)*edgeLight;
    }
    if(mode==27){
     float fleck=smoothstep(.49,.88,noise(pos*98.));
     color*=.69+.4*mottled+.37*fleck;
     color+=vec3(.55,.42,.25)*(.58*rim+.24*fleck+.19*soft)*edgeLight;
    }
    if(k>29.5&&k<30.5){
     vec2 xy=A.xz;
     float grains=.51+.37*noise(xy*148.)+.14*noise(xy*16.);
     float contact=mode==22?length(xy*vec2(.55,1.2)):length(xy);
     if(mode==20)contact=min(contact,min(length(xy-vec2(.49,-.25)),length(xy-vec2(-.51,.11))));
     float shade=1.-.91*exp(-contact*contact*6.);
     if(mode==25){
      float foot=clamp(round((xy.x+.631)/.335),0.,3.)*.335-.631;
      float beat=1.45*t+5.6*foot+sign(xy.y)*1.47;
      vec2 delta=vec2(xy.x-foot-.058*sin(beat),abs(xy.y)-.49);
      shade=(1.-.84*exp(-dot(delta,delta)*71.))*(1.-.76*exp(-xy.x*xy.x*2.3-xy.y*xy.y*6.9));
     }
     if(mode==10){
      float foot=clamp(round((xy.x+.69936)/.28024),0.,5.)*.28024-.69936;
      float phase=t*2.34-foot*7.2+sign(xy.y)*1.43;
      vec2 delta=vec2(xy.x-foot-.047*sin(phase),abs(xy.y)-.397);
      shade=(1.-.8*exp(-dot(delta,delta)*111.)*(1.-.72*smoothstep(.24,.99,cos(phase))))
       *(1.-.78*exp(-xy.x*xy.x*2.2-xy.y*xy.y*6.9));
     }
     float relief=.51+.37*soft+.12*noise(xy*48.);
     float silt=noise(xy*3.8);
     float pool=exp(-dot(xy,xy)*.56);
     color=mix(vec3(.085,.134,.161),vec3(.232,.24,.241),silt)*grains*relief*(.48+.64*pool+1.32*cone)*shade;
     alpha=.97*(1.-smoothstep(.89,2.52,length(xy)+.25*(silt-.5)));
    }
    if(k>35.5){
     color*=.46+.46*cone;
     alpha*=1.-smoothstep(1.2,2.14,length(A.xz));
    }
   }
   if(mode>=24&&echoAge<1.52){
    float gap=length(ray)+.06*abs(A.z)-1.04*echoAge;
    float line=exp(-abs(gap)*76.)+.24*exp(-abs(gap+.056)*126.);
    color+=vec3(.14,.77,.87)*line*(.31+.84*rim)*smoothstep(.0,.08,echoAge);
   }
   if(mode==19&&k>28.5){
    vec2 sand=A.xz;
    float contact=min(length(vec2(sand.x+.636,abs(sand.y)-.582)),length(sand-vec2(1.41,0.)));
    float trail=length((sand-vec2(.16,-.32))*vec2(.74,2.1));
    float occlusion=(1.-.83*exp(-contact*14.))*(1.-.54*exp(-trail*trail));
    float grain=.63+.38*noise(sand*86.)+.17*noise(sand*14.);
    color=vec3(.14,.19,.21)*grain*occlusion*(.34+.66*soft)*(.46+.83*spot);
    alpha=.94*(1.-smoothstep(1.53,2.62,length(sand*vec2(.84,1.))));
   }
   if(mode==18)color+=vec3(.17,.045,.03)*rim*(1.+.5*mottled);
  }
  color=mix(color,vec3(.004,.024,.053),mist);
 }
 if(mode==12||mode==13){
  vec2 ray=gl_FragCoord.xy/viewHeight-vec2(probe.x*probe.z,1.-probe.y);
  float focal=exp(-dot(ray,ray)*6.7)*probe.w;
  if(mode==12){
   float grain=noise(A.xy*97.+A.z*18.)*.57+noise(A.xy*334.+A.z*111.)*.43;
   float cells=pow(noise(A.xy*34.+A.z*12.),2.);
   float fleck=smoothstep(.63,.86,grain);
   float facing=pow(max(0.,1.-abs(dot(n,V))),2.);
   float response=smoothstep(0.,.16,echoAge)*(1.-smoothstep(.39,1.97,echoAge));
   float flush=exp(-abs(A.x+.16+.67*sin(t*1.21))*3.23);
   cells*=1.+.84*response+.32*flush;
   vec3 skin=C*(.44+.43*mottled+.4*grain-.23*cells);
   skin+=vec3(.21,.11,.051)*fleck;
   vec3 shade=mix(vec3(.073,.142,.277),vec3(.92,.75,.67),focal*.93);
   color=skin*shade*(.42+.87*soft);
   color+=vec3(.93,.27,.123)*focal*lum*(.096+.18*cells);
   color+=vec3(.023,.46,.72)*(.18+.62*soft)*facing;
   color+=vec3(.089,.248,.374)*pow(back,3.)*(.5+.49*grain);
   color+=vec3(.54,.89,1.)*(.21+.61*focal)*pow(gloss,37.);
   if(abs(k-21.)<.5)color+=vec3(.49,.114,.07)*focal*pow(.5+.5*sin(uv.x*87.+uv.y*2.),5.)*.27;
   if(abs(k-22.)<.5){
    float angle=atan(A.y-.036,A.x-.23);
    float r=length(A.xy-vec2(.23,.036));
    float iris=.41+.52*noise(vec2(angle*88.,r*46.+sin(4.*angle)));
    float edge=smoothstep(.088,.11,r)*(1.-smoothstep(.119,.136,r));
    color=mix(vec3(.146,.63,.68),vec3(.94,.58,.261),.49+.4*sin(angle))*iris*(.27+focal)*(.28+.82*edge);
    color+=vec3(.051,.147,.184)*pow(gloss,6.);
   }
   if(abs(k-23.)<.5){
    vec3 lobe=normalize(vec3(.35*(probe.x-.5),.63-probe.y,.71)+V);
    float lamp=pow(max(dot(n,lobe),0.),118.);
    float band=exp(-83.*abs(dot(n,normalize(vec3(.06,.82,.24)))-.5));
    color=vec3(.002,.009,.023)+vec3(.13,.61,.82)*(.14*facing+.47*pow(gloss,53.));
    color+=vec3(.24,.69,.84)*focal*(lamp*.54+band*.19+response*.08);
   }
   if(abs(k-24.)<.5)color+=vec3(.71,.44,.26)*(.21+.44*facing)*focal;
   if(emission>1.)color=vec3(.66,.96,1.);
   color=mix(color,vec3(.005,.051,.084),mist);
  }else{
   float bell=step(abs(k-4.),.5);
   float vein=pow(.5+.5*cos(uv.y*150.796+.52*sin(uv.x*8.)),8.)*bell*smoothstep(.14,.56,uv.x);
   float grain=noise(A.xy*74.+A.z*9.)*.7+dust*.3;
   float layer=.57+.26*mottled+.21*grain+.1*vein;
   vec3 ruby=vec3(.79,.097,.071)*layer;
   color=ruby*(.23+.59*soft+.31*lum)*(.49+.86*focal);
   color+=vec3(.98,.31,.112)*(.29*rim+.17*vein+.22*pow(back,4.))*(.46+focal);
   color+=vec3(.44,.058,.031)*bell*pow(1.-abs(dot(n,V)),1.6);
   color+=vec3(.113,.046,.033)*grain;
   color*=1.-.52*bell*float(!gl_FrontFacing);
   color+=vec3(.34,.072,.021)*pow(max(.0,1.-abs(dot(n,V))),3.)*bell;
   color+=vec3(.28,.076,.029)*(1.-bell)*(.56+.45*grain)*(.19+focal);
   color+=vec3(.99,.69,.47)*(.46*pow(gloss,46.)+.36*pow(gloss,92.));
   color+=vec3(.22,.64,.91)*rim*.42;
   color=mix(color,vec3(.006,.024,.056),mist);
  }
 }
 if(mode==9){
  float pulse=.82+.18*sin(2.1*t);
  float bulb=step(18.5,k);
  float dist=length(A-vec3(-1.1,.517,0.));
  float shine=exp(-dist*2.7)*pulse;
  float enamel=step(15.5,k)*(1.-step(17.5,k));
  float throat=1.-step(.5,abs(k-13.));
  float shineAngle=clamp(dot(n,normalize(vec3(-.42,1.,.36))),0.,1.);
  float edge=pow(1.-clamp(dot(n,V),0.,1.),3.);
  float wrap=pow(max(.0,dot(n,normalize(vec3(.21,.86,.46)))),3.);
  vec3 wet=vec3(.27,.78,.92)*(edge*.26+wrap*.21);
  vec3 reflected=vec3(.13,.89,1.)*shine*(.58+1.31*shineAngle+enamel);
  color=color*vec3(.69,.61,.58)+wet+reflected;
  color+=vec3(.096,.049,.025)*mottled;
  color+=vec3(.49,.86,.97)*pow(gloss,72.)*.39;
  if(throat>.5){
   float ridge=sin(uv.y*182.+4.*sin(uv.x*8.));
   color=vec3(.22,.036,.067)*(.47+.38*ridge+.34*mottled)+.164*pow(gloss,12.);
   color*=pow(1.-uv.x,2.87);
  }
  if(abs(k-12.)<.5||abs(k-9.)<.5){
   vec2 hide=A.zy+vec2(.54,.46)*A.x;
   float mottling=noise(hide*19.)*.41+noise(hide*73.)*.31+noise(hide*254.)*.28;
   color*=.21+.83*mottling;
   color+=vec3(.061,.112,.129)*pow(noise(hide*42.),3.);
   color+=vec3(.19,.38,.49)*pow(dust,6.)*(.08+shineAngle);
  }
  if(enamel>.5){
   float root=smoothstep(.052,.285,uv.x);
   color=mix(vec3(.23,.114,.094),color+vec3(.32,.36,.34)*(.18+.58*uv.x),root);
  }
  if(k>18.5)color=vec3(.49,1.,.981)+vec3(.69)*pow(abs(dot(n,V)),1.36);
  color*=mix(reveal,1.,bulb);
  color+=shine*vec3(.012,.035,.048)*smoothstep(.06,.34,reveal);
 }
 if(!softFade&&alpha>.99&&strength<.999&&hash(floor(gl_FragCoord.xy))>strength)discard;
 gl_FragColor=vec4(color,alpha*strength);
}`
