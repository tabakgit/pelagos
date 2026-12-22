import * as T from 'three'
import {Sculpture,dye} from './sculpture'

// The bell and each oral arm have their own surface coordinates. Waves
// travel from the mouth to the free ends, with a lag across each fold.
const vertexShader=`
uniform float t;
uniform float part,echoAge,jaw;
varying vec2 st;
varying vec3 eye;
varying vec3 surface;
varying float fold;
vec3 shape(float u,float v){
 vec3 p;
 // The bell contracts first. The same impulse travels down the
 // oral arms at different speeds, then falls back into the current.
 float phase=1.52*t-.37;
 float beat=sin(phase)+.21*sin(2.*phase-.8);
 float delay=part<0.?.081*v:.13+part*.067+v*(1.16+.107*part);
 float age=echoAge-delay;
 float push=smoothstep(.0,.27,age)*(1.-smoothstep(.28,1.14,age));
 float recoil=smoothstep(.36,.86,age)*(1.-smoothstep(.89,1.53,age));
 float impulse=push-.36*recoil;
 if(part<0.){
  float a=u*6.2831853, b=v*(2.09+.095*beat);
  float seam=cos(16.*a+.13*sin(3.*v+t));
  float wave=sin(5.*a+t*.73)+.41*cos(9.*a-t*.64);
  float edge=pow(v,5.);
  float lip=cos(32.*a+.53*wave);
  float r=.438*sin(b)*(1.+.042*sin(1.61*t-2.*v)+.024*wave+(.009+.045*edge)*seam*v+.014*lip*edge);
  r*=1.-.156*impulse*smoothstep(.19,.97,v);
  p=vec3(r*cos(a),.683+.386*cos(b)+edge*(.026*wave-.023*seam+.009*lip)+.021*beat,r*sin(a));
  p.y+=(.132-.052*v)*impulse;
  p.x+=.039*jaw*impulse;
  fold=seam;
 }else{
  float a=part*1.5707963+.52;
  float f=v*8.13-t*.93+part*2.24;
  float w=2.*u-1.;
  float s=smoothstep(.0,.38,v);
  float twist=a+.94*sin(f)+.65*sin(f*.56+part)+v*2.76+impulse*(.78+.29*sin(part*4.));
  vec2 tangent=vec2(cos(twist),sin(twist));
  float flounce=sin(37.*v+part*9.-t*1.33+w*2.)+.38*sin(v*96.-t*2.+part);
  float width=(.108+.059*sin(3.14159*v))*(1.+.11*flounce)*pow(1.001-v,.36);
  vec2 axis=vec2(cos(a),sin(a))*(.111+.225*s+.036*beat*(1.-s));
  axis+=s*vec2(.194*sin(f)+.12*cos(4.6*v-.81*t),.168*cos(f*.87));
  float pleat=.032*sin(5.1*w+f*.68)+.032*w*w*flounce+.009*sin(w*11.+f);
  axis+=tangent*width*w+vec2(-tangent.y,tangent.x)*pleat*(1.-v*v);
  float y=.705-v*(2.02+.21*sin(part*4.1))+.02*beat+.019*w*w*flounce;
  axis+=impulse*vec2(jaw*(.039+s*(.159+.08*sin(part*2.))),s*.131*cos(part*2.));
  y+=impulse*(.098+.052*s)+s*.049*sin(1.22*t-5.*v+part);
  p=vec3(axis.x,y,axis.y);
  fold=pleat*12.;
 }
 return p;
}
void main(){
 st=uv;
 vec3 ds=shape(uv.x+.00039,max(uv.y,.0003));
 vec3 dt=shape(uv.x,uv.y+.00039);
 vec3 p=shape(uv.x,uv.y);
 surface=normalMatrix*normalize(cross(ds-p,dt-p));
 eye=(modelViewMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*vec4(eye,1.);
}`
const fragmentShader=`
uniform float part,t,strength,mist,viewHeight;
uniform vec4 probe;
uniform vec3 lightDir;
varying vec2 st;
varying vec3 eye;
varying vec3 surface;
varying float fold;
float fleck(vec2 p){
 vec3 s=fract(p.xyx*.1031);
 s+=dot(s,s.yzx+33.33);
 return fract((s.x+s.y)*s.z);
}
float tissue(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(fleck(i),fleck(i+vec2(1.,0.)),f.x),mix(fleck(i+vec2(0.,1.)),fleck(i+1.),f.x),f.y);
}
void main(){
 vec3 view=normalize(-eye);
 vec3 n=normalize(surface);
 if(dot(view,n)<0.)n=-n;
 vec3 l=normalize(lightDir);
 float rim=pow(1.-clamp(dot(view,n),0.,1.),2.);
 float spec=pow(max(0.,dot(n,normalize(l+view))),29.);
 float key=max(0.,dot(l,n));
 float back=max(0.,dot(n,normalize(vec3(.84,.49,-.45))));
 float x=st.x,y=st.y;
 vec3 base=vec3(.125,.023,.072),col;
 vec2 uvT=part<0.?st*vec2(108.,39.):st*vec2(12.,87.);
 float grain=tissue(uvT)*.5+tissue(uvT*4.)*.32+tissue(uvT*12.)*.18;
 float gloss=.0;
 if(part<0.){
  float a=6.283185*x;
  float thread=16.*a+.13*sin(3.*y+t);
  float canal=pow(.5-.5*cos(thread),19.)*smoothstep(.05,.55,y);
  float branches=abs(sin(thread*1.5+sin(29.*y+a*3.)*.56+.4*sin(7.*a-17.*y)));
  float edge=exp(-abs(1.-y)*69.);
  float aa=max(.025,fwidth(branches)*.57);
  float vein=(1.-smoothstep(.03,.13+aa,branches))*(.18/(.18+aa))*smoothstep(.38,.92,y);
  base+=vec3(.282,.068,.077)*(.56+.29*fold+.18*sin(8.*a)*sin(y*3.14));
  base+=vec3(.35,.146,.119)*(.59*canal+.34*vein+.69*pow(y,6.));
  gloss=.93*edge+.16*canal;
 }else{
  float selvage=exp(-min(x,1.-x)*49.);
  float line=.5+.5*cos(61.*x+1.4*sin(y*10.+x*8.));
  float strand=164.*x+.92*sin(y*32.+x*24.);
  float silk=.5+.5*sin(strand)*(1.-smoothstep(1.,3.1,fwidth(strand)));
  base+=vec3(.395,.097,.118)*(.54+.36*fold+.12*line+.061*silk);
  base*=.62+.41*smoothstep(.06,.29,y);
  gloss=selvage*(.38+.21*sin(y*38.+t));
 }
 col=base*(.47+key*1.07+back*.69)*(.77+.51*grain)+vec3(.73,.36,.28)*gloss;
 col+=vec3(.51,.328,.315)*spec*.59+vec3(.91,.46,.34)*rim*(.36+.51*key);
 col+=vec3(.126,.185,.271)*(back+.54*rim)+vec3(.04,.029,.059)*grain;
 // Grazing light picks out the thinner edges of the tissue.
 vec2 ray=gl_FragCoord.xy/viewHeight-vec2(probe.x*probe.z,1.-probe.y);
 float beam=probe.w*exp(-dot(ray,ray)*17.);
 float thin=part<0.?smoothstep(.64,1.,y):exp(-min(x,1.-x)*11.);
 float transmitted=(.21+.46*thin+.22*rim)*(.66+.46*grain);
 col+=vec3(.91,.22,.114)*(back*.51+.45*beam)*thin*(.36+.64*grain);
 col*=.91+.25*beam;
 col+=beam*(vec3(.73,.26,.19)*transmitted+vec3(.22,.36,.51)*(.57*spec+.34*rim));
 col/=1.+max(.0,col.r-.77)*.71;
 col=mix(col,vec3(.017,.087,.137),mist);
 gl_FragColor=vec4(col,strength);
}`

export function phantom(){
 // A tiny companion sheltered by the bell makes the close pass legible.
 const fish=new Sculpture()
 fish.loft([[-.145,0,.002,.002],[-.105,.006,.031,.026],[-.04,.005,.036,.025],
  [.056,0,.021,.013],[.122,.005,.007,.005],[.164,.008,.003,.002]],dye(0x94b1b4,6),48,28)
 fish.eyes(-.103,.014,.024,.009)
 fish.fin([.087,.006,0],[.162,.038,0],[.157,-.031,0],[.192,.006,0],.003,0x657e87)
 for(const side of [-1,1])fish.fin([-.059,.0,.023*side],[-.031,.013,.03*side],[-.055,-.014,.032*side],[.004,-.027,.052*side],.002,0x9a9a96)
 const model=fish.build(0)
 const group=new T.Group()
 model.group.name='companion'
 group.add(model.group)
 for(let part=-1;part<4;part++){
  const geometry=part<0?new T.PlaneGeometry(1,1,256,80):new T.PlaneGeometry(1,1,36,180)
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,
   transparent:true,forceSinglePass:true,uniforms:{...model.uniforms,part:{value:part}}})
  const mesh=new T.Mesh(geometry,material)
  mesh.renderOrder=6
  mesh.frustumCulled=false
  group.add(mesh)
 }
 return {group,uniforms:model.uniforms}
}
