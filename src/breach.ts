import {dermisGLSL} from './materials'
import {causticsGLSL} from './sunlight'
import * as T from 'three'
import {Sculpture,dye,PI,TAU,cos,sin,cubic,mix} from './sculpture'
import type {V} from './sculpture'

// Longitudinal measurements for the rostrum, throat, back and caudal peduncle.
// Curves also locate the mouth, tubercles and ventral pleats on the skin.
function humpback(){
 const s=new Sculpture()
 const hull=[
  [-5.46,.24,.023,.098],[-5.33,.241,.259,.507],[-4.94,.238,.407,.807],
  [-4.35,.209,.503,.962],[-3.37,.164,.709,1.049],[-2.76,.184,.883,1.09],
  [-2.24,.131,1.009,1.082],[-1.54,.066,1.146,1.129],[-.44,.012,1.203,1.132],
  [.738,-.042,1.068,.979],[1.744,-.033,.892,.741],[2.578,-.022,.729,.533],
  [3.51,-.094,.562,.382],[4.6,-.19,.355,.215],[5.327,-.17,.262,.204],[5.898,-.134,.119,.243]
 ]
 const curve=(k:number)=>new T.CatmullRomCurve3(hull.map(r=>new T.Vector3(r[0],r[1],r[k])),false,'catmullrom',.426)
 const c=curve(2),w=curve(3)
 function body(u:number,b:number,extra=0):V{
  const p=c.getPoint(u),z=w.getPoint(u).z
  return [p.x,p.y+(p.z+extra)*cos(b),(z+extra)*sin(b)]
 }
 const skin=dye(0x223646,0),pearl=dye(0xcfe1e5,1),fin=dye(0xc7d9de,2)
 s.patch(146,96,skin,(u,v)=>body(u,v*TAU),true)
 for(const q of [-1,1]){
  const lip=Array.from({length:39},(_,j)=>body(.011+j*.00877,q*(1.32+.37*sin(j/38*2.52)),.009))
  s.tube(lip,.034,0x050b15,66)
  s.tube(lip.map(([x,y,z]):V=>[x,y-.057,z]),.026,dye(0x99b1b9,4),64)
  const eye=body(.366,q*1.421)
  s.ball(eye,[.181,.089,.048],0x111925,-.16,14)
  s.ball([eye[0]-.017,eye[1],eye[2]+q*.04],[.064,.058,.031],0x030810)
  s.ball([eye[0]-.044,eye[1]+.016,eye[2]+q*.076],[.014,.012,.012],0xd5f6f9)
  for(let row=0;row<3;row++)for(let j=0;j<9;j++){
   const at=body(.041+j*.0306,q*(.11+row*.514+.067*s.roll()),0)
   const r=.048+.045*s.roll()
   s.ball(at,[1.24*r,.82*r,r],dye(0x405364,4),-.14,7)
  }
  const slit=body(.352,q*.095,.012)
  s.ball(slit,[.187,.028,.042],0x070e14,-.11,12)
  // Exceptionally long pectorals with an irregular, scalloped leading edge.
  const flipper=(u:number,v:number):V=>{
   const leading=cubic([-1.994,-.128,.871],[-1.752,-.473,2.076],[-.17,-.833,3.694],[1.386,-.72,4.151],u)
   const trailing=cubic([-.68,-.405,.741],[-.941,-.763,2.352],[.882,-.84,3.855],[1.386,-.72,4.151],u)
   const a=mix(leading,trailing,v)
   return [a[0]-.063*(1-v)*sin(PI*u)*cos(62.*u),a[1],a[2]*q]
  }
  s.patch(88,31,fin,(u,v)=>{
   const a=flipper(u,.5+.5*cos(TAU*v))
   a[1]+=(.184*(1-u)+.009)*sin(TAU*v)
   return a
  },true)
  for(let j=0;j<9;j++){
   const a=flipper(.131+j*.086,0),r=.059-.003*j
   s.ball(a,[r,r*.861,r],pearl,0,8)
  }
  s.patch(62,24,dye(0x263848,3),(u,v)=>{
   const leading=cubic([4.95,-.16,.012],[5.078,-.143,.918],[5.439,.153,1.88],[6.569,.246,2.028],u)
   const trailing=cubic([5.91,-.17,0],[6.188,-.236,.54],[5.8,.24,1.377],[6.569,.246,2.028],u)
   const a=mix(leading,trailing,.5+.5*cos(v*TAU))
   return [a[0]+.022*sin(86*u),a[1]+(.145-.138*u)*sin(v*TAU),q*a[2]]
  },true)
 }
 s.patch(29,22,skin,(u,v)=>{
  const leading=cubic([1.72,.77,0],[2.573,.93,0],[2.661,1.279,0],[3.257,1.301,0],u)
  const trailing=cubic([3.24,.427,0],[2.955,.822,0],[2.981,1.169,0],[3.257,1.301,0],u)
  const a=mix(leading,trailing,.5+.5*cos(v*TAU))
  return [a[0],a[1],(.126-.119*u)*sin(v*TAU)]
 },true)
 const m=s.build(0).group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 m.material.dispose()
 return m.geometry
}
const flex=`
 uniform float sprint,seconds;
 vec3 flex(vec3 v){
  float spine=smoothstep(.1,5.91,v.x);
  float arm=smoothstep(1.12,4.2,abs(v.z))*(1.-smoothstep(1.51,3.,v.x));
  v.y+=spine*(.74*sin(4.47*sprint-.31*v.x)+.34)+arm*(.41-.72*sin(2.28*sprint+v.z*.18));
  v.z+=spine*.31*sin(3.24*sprint-.48*v.x);
  v.x+=arm*.227*cos(3.2*sprint);
  return v;
 }
`
const vertexShader=flex+`
 attribute vec4 tint,info;
 varying vec3 local,world,N,rgb;
 varying float kind;
 void main(){
  vec3 p=flex(position);
  local=position;world=(modelMatrix*vec4(p,1.)).xyz;
  N=normalMatrix*normal;rgb=tint.xyz;kind=info.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`
const fragmentShader=causticsGLSL+dermisGLSL+`
 uniform float mask;
 uniform float seconds;
 varying vec3 local,world,N,rgb;
 varying float kind;
 float hash(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.103,.0973));h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 float noise(vec2 p){
  vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
 }
 void main(){
  if(mask>.5){gl_FragColor=vec4(1.);return;}

  vec3 V=normalize(cameraPosition-world);
  vec3 n=normalize(N);
  vec3 tri=normalize(cross(dFdx(world),dFdy(world)));
  if(dot(n,V)<0.)n=-n;
  if(dot(tri,V)<0.)tri=-tri;
  n=normalize(mix(n,tri,.22));
  vec3 p=local;
  vec2 uv=vec2(p.x+.42*p.y,p.z+.56*p.y);
  float spots=.51*noise(uv*6.2)+.32*noise(uv*17.5)+.17*noise(uv*83.);
  float grain=noise(uv*125.);
  float scars=smoothstep(.636,.773,spots+.058*grain);
  vec3 skin=rgb;
  vec3 textureField=hideDetail(p*.53);
  float angle=atan(abs(p.z),.122-p.y);
  float throat=(1.-smoothstep(.04,2.9,p.x))*(1.-smoothstep(1.02,1.52,angle));
  float folds=angle*45.+.26*p.x+.18*sin(p.x*4.)+.115*textureField.x;
  float pleat=sin(folds);
  float visibleFolds=1.-smoothstep(1.45,3.6,fwidth(folds));
  float groove=pow(.5+.5*pleat,3.3)*throat*visibleFolds*(1.-step(.5,kind));
  float rake=abs(sin(uv.y*88.+5.82*uv.x+.51*sin(uv.x*3.4)+.34*textureField.x));
  float scratches=(1.-smoothstep(.04,.34,rake))*smoothstep(.1,.29,textureField.x)*smoothstep(.41,.71,spots);
  float bump=dot(textureField,vec3(.017,.009,.0026))-.011*groove-.004*scratches;
  n=relief(n,world,bump);
  if(kind<.5){
    float bib=1.-smoothstep(.33,.66,angle*.53+.122*abs(p.x+1.18)+.271*(spots-.5));
    skin=mix(skin*vec3(.66,.717,.79),vec3(.854,.881,.865),bib);
    float stripes=groove;
    skin*=1.-stripes*.48;
    skin+=vec3(.124,.164,.176)*throat*(.5+.5*cos(angle*46.+.26*p.x));
    n=normalize(n+vec3(-.039,.042,.02)*pleat*throat*visibleFolds);
  }else if(kind>1.5&&kind<2.5){
    float patches=smoothstep(.65,.86,spots+smoothstep(2.99,4.18,abs(p.z))*.23);
    skin=mix(skin,vec3(.064,.096,.127),max(patches,1.-smoothstep(.94,1.95,abs(p.z))));
  }else if(kind>2.5&&kind<3.5){
    skin+=vec3(.76,.824,.88)*smoothstep(.51,.738,spots+.08*sin(p.z*9.))*(1.-smoothstep(-.07,.1,p.y));
  }
  skin*=.80+.31*spots+.072*grain+dot(textureField,vec3(.32,.31,.11));
  skin+=vec3(.54,.62,.68)*(.20*scars+.34*scratches);
  vec3 col;
  {
   vec3 light=normalize(vec3(-.41,.86,-.76));
   float edge=pow(1.-clamp(dot(n,V),0.,1.),2.45);
   float facing=clamp(dot(n,light),0.,1.);
   float bounce=caustics(vec2(p.x,p.z)+p.y*.37,seconds*.61);
   float flecks=.59+.41*noise(uv*93.);
   float fill=.302+.19*max(n.y,0.);
   col=skin*vec3(.218,.459,.53)*(fill+.84*facing);
   col+=vec3(.004,.047,.092)+vec3(.051,.36,.46)*edge*(.24+.76*max(n.y,0.));
   col+=vec3(.12,.73,.83)*(pow(facing,2.)*.36+edge*.083)*flecks;
   col+=vec3(.17,.66,.84)*bounce*(.057+.298*facing+.126*edge)*flecks;
   col+=vec3(.009,.055,.087)*smoothstep(-.2,5.7,p.x);
   col=mix(col,vec3(.013,.23,.31),.14*smoothstep(9.,15.,length(cameraPosition-world)));
  }
  gl_FragColor=vec4(col,1.);
 }`

export function submergedWhale(scene:T.Scene){
 const uniforms={mask:{value:0},seconds:{value:0},sprint:{value:0}}
 const whale=new T.Mesh(humpback(),new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide}))
 whale.frustumCulled=false
 whale.visible=false
 scene.add(whale)
 return whale
}
