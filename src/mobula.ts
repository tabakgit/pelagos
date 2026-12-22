import * as T from 'three'
import {Sculpture,dye,cos,sin,TAU,type V} from './sculpture'
import {plankton} from './model'
import {dermisGLSL} from './materials'
import {causticsGLSL} from './sunlight'

const sq=(v:number)=>v*v
// A single disc from tip to tip. The upper and lower skins share the
// leading edge except at the gape, where they continue into the pharynx.
function profile(z:number){
 const r=Math.abs(z),wing=Math.max(0,(r-.312)/1.388)
 const lead=-.766+.071*sq(Math.min(1,r/.36))+.79*wing+.422*wing*wing
 const rear=.59-.412*sin(Math.PI*wing)+.134*wing-.207*wing*wing
 const depth=(.086+.108*Math.exp(-sq(r/.339)))*(1-.996*wing**1.36)
 const gape=.083*Math.sqrt(Math.max(0,1-(r/.255)**6))
 return {lead,rear,depth,gape,wing}
}
export function raySurface(z:number,q:number,upper:boolean):V{
 const {lead,rear,depth,gape,wing}=profile(z)
 const x=lead+(rear-lead)*q
 const round=Math.sqrt(Math.max(0,q))*(1-q)
 const thick=depth*round*2.59+gape*Math.exp(-q*27)
 const arch=(.023*(1-q)+.009*cos(3.1*q)-.027*Math.exp(-q*22))*(1-wing**3)
 const rail=.026*Math.exp(-sq((Math.abs(z)-.316)/.073)-sq((q-.108)/.14))
 const ridge=.024*Math.exp(-sq(z/.078)-sq((q-.51)/.41))
 return [x,arch+(upper?thick+(rail+ridge)*Math.min(1,q*56,(1-q)*25):-.769*thick),z]
}
export function manta(){
 const s=new Sculpture()
 for(const upper of [true,false]){
  s.patch(160,88,dye(0,upper?1:2),(u,v)=>raySurface((u-.5)*3.4,.5-.5*cos(Math.PI*v),upper))
  // Round the inner lip and let it recede into a dark throat.
  s.patch(24,26,dye(0,upper?3:4),(u,v)=>{
   const z=(u-.5)*.51
   const [x,y]=raySurface(z,0,upper)
   const boundary=raySurface(z,0,!upper)[1]
   const rim=.5*(y+boundary)
   const span=Math.sqrt(Math.max(0,1-sq(z/.255)))
   return [x+span*(.357*v*v-.015*sin(Math.PI*v)),rim+(y-rim)*(1-v**2.7-.193*sin(Math.PI*v)),z]
  })
 }
 for(const side of [-1,1]){
  // Rolled cephalic lobes have a curved, thickened leading edge.
  s.patch(48,40,dye(0,5),(u,v)=>{
   const f=.5-.5*cos(TAU*v)
   const a=-1.61+f*3.44
   const radius=((.102-.042*u+.024*sin(Math.PI*u))*(1-u**9)+.012*sin(TAU*v)*(1-u))*(.29+.71*T.MathUtils.smoothstep(u,0,.359))
   return [-.575-.474*u+.033*f*(1-u), -.007+.035*sin(u*4.8)+.064*u**5+radius*sin(a),
    side*(.219+.041*u+radius*cos(a))]
  },true)
  // Gill flaps on the underside follow the curved ventral surface.
  for(let j=0;j<5;j++){
   s.patch(32,12,dye(0,6),(u,v)=>{
    const z=side*(.073+.205*u-.012*j*u)
    const q=.148+.059*j+.064*u*u-.031*u+.044*(v-.5)*sin(Math.PI*u)**.53
    const p=raySurface(z,q,false)
    p[1]-=.014*sin(Math.PI*u)**.69*sin(v*Math.PI)**.83*(.63+.65*v)-.0004
    return p
   })
  }
  s.ball([-.624,.062,.334*side],[.091,.052,.058],dye(0,7),.14,18)
  s.ball([-.668,.068,.369*side],[.041,.039,.029],dye(0,8),0,18)
  s.fin([.336,-.016,side*.103],[.422,-.056,side*.306],[.671,-.017,side*.069],[.673,-.056,side*.189],.023,dye(0,10))
 }
 s.patch(28,20,dye(0,10),(u,v)=>{
  const q=.5+.5*cos(TAU*v)
  return [.277+.287*u+.291*(1-u)*q,.022+.196*u+.021*(1-u)*sin(TAU*v),.031*(1-u)*sin(TAU*v)]
 },true)
 s.tube([[.439,.004,0],[.653,.003,0],[1.12,-.036,.024],[1.55,-.08,.039],[2.21,-.126,.078]],
  u=>.005+.029*Math.exp(-u*7),dye(0,11),62,10)
 const model=s.build(2)
 const mesh=model.group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 mesh.material.vertexShader=vertexShader
 mesh.material.fragmentShader=fragmentShader
 mesh.material.uniforms.mask={value:0}
 model.group.add(plankton(model.uniforms.t,model.uniforms.jaw))
 model.group.name='manta'
 return model
}

const shared=`
 uniform float t,jaw,reveal;
 varying vec3 rest,P,N;
 varying vec2 st;
 flat varying float kind;
`
const vertexShader=shared+`
 attribute vec4 info;
 mat2 rotation(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 float slope(float z,float phase){
  float w=smoothstep(.24,1.68,z);
  return (.51*w+.28*smoothstep(.29,.68,z))*sin(phase-1.27*z)
     +.24*w*sin(phase-2.72*z)+.059*w;
 }
 void main(){
  vec3 p=position,n=normal;
  rest=p;kind=info.z;st=info.xy;
  float cycle=1.28*t+.34*sin(t*.48);
  // A power stroke gives way to a near-flat glide. The outside wing
  // carries more of the turn while the cephalic lobes unfurl.
  float glide=smoothstep(.06,.86,sin(.69*t-.48));
  float side=sign(p.z);
  float span=abs(p.z);
  if(kind<2.5){
   // Integrate the tangent along each half-wing. The trailing edge
   // follows later, so the blade twists without stretching its tip.
   float phase=cycle-.94*p.x+.088*side-.29*sin(cycle)+.17*side*reveal;
   float drive=(1.-.47*glide)*(1.+.134*side*reveal);
   float trim=side*.116*reveal;
   float lengthZ=max(0.,span-.24);
   vec2 arm=vec2(0.,min(span,.24));
   for(int j=0;j<8;j++){
    float spanAt=.24+lengthZ*(float(j)+.5)/8.;
    float a=drive*slope(spanAt,phase)+trim*smoothstep(.24,1.4,spanAt);
    arm+=vec2(sin(a),cos(a))*(lengthZ/8.);
   }
   float angle=side*(drive*slope(span,phase)+trim*smoothstep(.24,1.4,span));
   mat2 bend=rotation(-angle);
   p.yz=arm*vec2(1.,side)+bend*vec2(p.y,0.);
   n.yz=bend*n.yz;
   n.xy=rotation(-.26*smoothstep(.31,1.68,span)*cos(phase-span))*n.xy;
  }
  float feed=.23+.65*jaw+.103*sin(t*1.21-.46*st.x);
  if(kind==5.){
   float w=smoothstep(.015,.96,st.x);
   float curl=side*w*(1.-feed)*1.82;
   vec2 axis=vec2(-.007+.035*sin(st.x*4.8)+.064*pow(st.x,5.),side*(.219+.041*st.x));
   p.yz=axis+rotation(curl)*(p.yz-axis);
   n.yz=rotation(curl)*n.yz;
   p.z+=side*w*(.094*feed-.039);
   p.y+=w*(.059-.087*feed);
  }
  if(kind<4.5){
   float close=(1.-feed)*(1.-smoothstep(-.766,-.535,rest.x))*(1.-smoothstep(.19,.3,span));
   p.y=mix(p.y,.013,.54*close);
  }
  if(kind==6.){
   float wave=.5+.5*sin(t*1.21-8.2*p.x-2.02);
   p.y-=(.004+.012*jaw)*wave*sin(st.x*3.14159)*sin(st.y*3.14159);
  }
  if(kind==11.){
   float whip=smoothstep(.55,2.29,p.x);
   p.z+=whip*(.189*sin(cycle*.84-2.57*p.x)-.118+.34*reveal);
   p.y+=whip*.086*cos(cycle-2.32*p.x);
  }
  P=(modelViewMatrix*vec4(p,1.)).xyz;
  N=normalMatrix*n;
  gl_Position=projectionMatrix*vec4(P,1.);
 }`

const fragmentShader=shared+dermisGLSL+causticsGLSL+`
 uniform float mask,mist;
 uniform vec3 lightDir;
 uniform mat4 modelMatrix;
 float spots(vec2 q){
  vec2 id=floor(q);
  vec2 offset=vec2(dermHash(id),dermHash(id+4.41))-.5;
  float r=length(fract(q)-.5-.54*offset);
  float size=.071+.124*dermHash(id+1.);
  float aa=clamp(.49*length(fwidth(q)),.021,.18);
  return smoothstep(.47,.59,dermHash(id-3.5))*(1.-smoothstep(size-aa,size+aa,r));
 }
 void main(){
  if(mask>.5){gl_FragColor=vec4(1.);return;}
  vec3 v=normalize(-P);
  vec3 n=normalize(N+.000001);
  if(dot(n,v)<0.)n=-n;
  vec3 face=normalize(cross(dFdx(P),dFdy(P))+.000001);
  n=normalize(mix(n,face,.17));
  vec3 g=hideDetail(rest*3.86);
  float x=rest.x,z=abs(rest.z);
  float grain=dermNoise(rest.xz*vec2(72.,174.)+g.x);
  float h=dot(g,vec3(.0015,.00057,.00026));
  float flesh=0.;
  float crease=0.;
  float contrast=1.;
  vec3 ink=vec3(.039,.067,.081)*(.74+.52*grain+.29*g.x);
  vec3 pearl=vec3(.843,.855,.8);
  if(kind==1.){
   // The two pale shoulder patches leave a dark T between them.
   vec2 q=vec2(x,z)+.051*g.xy;
   float start=smoothstep(-.532,-.507,q.x-.047*q.y);
   float spine=smoothstep(.093,.122,q.y-.065*(q.x+.42));
   float hook=exp(-pow(abs(q.y-.177)*16.,2.));
   float end=1.-smoothstep(.013,.056,q.x+.87*q.y+.014-.15*hook);
   float shoulder=start*spine*end;
   shoulder*=1.-smoothstep(.468,.676,q.y+.092*g.x);
   shoulder*=.9+.17*g.x+.12*g.y;
   float scratch=dermNoise(vec2(41.*x+7.*z,182.*z+sin(13.*x)+2.*g.y));
   ink+=vec3(.075,.128,.143)*smoothstep(.64,.89,scratch)*(.62+.54*g.x);
   float satin=exp(-abs(x+.182-.54*z)*9.)*smoothstep(.37,.87,z);
   ink+=vec3(.044,.067,.082)*satin;
   ink=mix(ink,pearl*(.77+.19*g.y),.91*shoulder);
   float ridge=sin(95.*z+.74*sin(19.*x)+g.x)*smoothstep(.56,1.58,z);
   h+=.00043*ridge;
   ink*=1.+.057*ridge;
  }else if(kind==2.||kind==6.){
   float hem=1.-smoothstep(.685,.918,st.y+.049*g.x);
   float throat=smoothstep(-.739,-.551,x+.027*g.x-.016*z);
   float tip=1.-smoothstep(1.15,1.64,z+.066*g.x);
   float mark=spots(rest.xz*vec2(12.,13.)+g.xy*.06)*smoothstep(-.087,.028,x)*(1.-smoothstep(.28,.61,z));
   float blot=length((vec2(x,z)-vec2(-.128,.136))*vec2(18.,13.))+.31*g.x;
   mark=max(mark,1.-smoothstep(.8,1.,blot));
   flesh=kind==6.?1.:hem*throat*tip*(1.-.95*mark);
   ink=mix(ink,pearl*(.94+.13*g.x+.089*g.y),flesh);
   if(kind==6.){
    crease=smoothstep(.48,.85,st.y)*smoothstep(.01,.29,st.x)*(1.-smoothstep(.86,.996,st.x));
    ink*=1.-.93*crease;
   }
  }else if(kind<4.5){
   float depth=smoothstep(.034,.884,st.y);
   float ribs=pow(.5+.5*cos(201.*rest.z+rest.x*14.+2.8*g.x+1.41*g.y),4.);
   ink=mix(vec3(.056,.094,.101),vec3(.006,.009,.015),depth);
   ink+=vec3(.058,.043,.044)*ribs*depth*(1.-st.y);
   contrast=1.-smoothstep(.011,.45,st.y);
  }else if(kind==5.){
   float edge=abs(cos(6.283*st.y));
   ink+=vec3(.124,.192,.217)*smoothstep(.76,.99,edge);
   ink*=.65+.4*grain;
  }else if(kind==8.){
   vec2 q=(rest.xy-vec2(-.668,.068))*vec2(26.,28.);
   float iris=smoothstep(.44,.59,length(q))*(1.-smoothstep(.71,.93,length(q)));
   ink=vec3(.012,.021,.026)+vec3(.317,.215,.114)*iris*(.78+.31*grain);
  }
  n=relief(n,P,h*length(modelMatrix[0].xyz));
  vec3 L=normalize(lightDir);
  float key=clamp(.33+.67*dot(n,L),0.,1.);
  float rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
  float caustic=caustics((P.xz+.47*P.y)*.654,.407*t);
  vec3 ocean=vec3(.019,.213,.303);
  float back=pow(clamp(dot(n,normalize(vec3(.31,.67,-.61))),0.,1.),3.);
  vec3 col=ink*(vec3(.18,.354,.475)+key*vec3(.537,.623,.575));
  col+=vec3(.048,.11,.142)*key*contrast;
  col+=vec3(.146,.476,.603)*(rim*.49+back*.91+caustic*key*.52)*contrast;
  col+=vec3(.33,.719,.858)*wetHighlight(n,v,L,.39+.17*g.x)*.73*contrast;
  col+=flesh*vec3(.061,.115,.129)*(1.-key)*(1.-crease);
  col+=vec3(.052,.158,.205)*pow(max(.0,dot(n,normalize(vec3(.41,.74,.69)))),5.)*contrast;
  col+=vec3(.048,.142,.156)*max(0.,-n.y)*contrast*.51;
  col*=.951+.13*g.y+.067*grain+.14*g.z;
  if(kind==2.||kind==6.){
   float chin=exp(-48.*(x+.51)*(x+.51)-96.*(z-.248)*(z-.248));
   col*=1.-.28*chin;
   col*=.918+.09*g.x+.083*smoothstep(.18,.459,z);
   col+=vec3(.034,.078,.092)*flesh*pow(abs(dot(v,n)),2.);
  }
  if(kind==8.){
   vec3 r=reflect(-v,n);
   float wave=dermNoise(r.xz*12.+t*.46);
   float sky=smoothstep(.14,.93,r.y+.25*wave);
   float gleam=pow(max(0.,dot(r,normalize(vec3(-.24,.87,.49)))),85.);
   col=ink*(.57+.39*key)+vec3(.095,.281,.346)*sky*(.38+.61*wave)+vec3(.79,.934,1.)*gleam;
  }
  // Thin trailing edges admit blue light when the animal eclipses the sun.
  if(kind<2.5){
   float edge=smoothstep(.73,.998,st.y)+smoothstep(1.16,1.68,z);
   float fibres=.72+.28*sin(163.*z+9.*x+g.x*2.);
   col+=vec3(.065,.285,.329)*fibres*edge*reveal*(.19+.63*rim);
  }
  float haze=clamp(mist+.019*max(0.,length(P)-3.4),0.,.86);
  gl_FragColor=vec4(mix(col,ocean,haze),1.);
 }`
