import * as T from 'three'
import {Sculpture,dye,cos,sin,PI,TAU,type V} from './sculpture'
import {dermisGLSL} from './materials'

// Bell, oral arms and fringe share the same material coordinates, so the
// canal network and the roots of the tentacles follow the contracting rim.
function dome(u:number,a:number):V{
 const theta=u*1.701
 const lobe=.014*cos(a*8)+.007*sin(16*a)+.003*sin(33*a)
 const r=.768*sin(theta)*(1+lobe*u**5)
 return [r*cos(a),.076+.379*cos(theta)+.88*lobe*u**4,r*sin(a)]
}
export function* moonJelly(){
 const s=new Sculpture()
 s.patch(58,192,dye(0,1),(u,v)=>dome(u,-TAU*v),true)
 yield
 // Four horseshoes, each with a folded inner wall. The open ends face
 // the central mouth. The arcuate ridges lie just inside the upper bell.
 for(let i=0;i<4;i++){
  const axis=TAU*(i+.5)/4
  s.patch(96,18,dye(0,2,.8),(u,v)=>{
   const a=(u-.5)*PI*1.594
   const b=v*TAU
   const size=(.024+.015*sin(PI*u))*(.97+.074*cos(132*u)+.046*sin(212*u))
   const width=size*cos(b)*(1-Math.abs(2*u-1)**8)
   const x=.218+(.112+width)*cos(a),z=(.125+width)*sin(a)
   return [x*cos(axis)-z*sin(axis),.37-.42*(x*x+z*z)+size*sin(b)*.61+.004*sin(139*u),x*sin(axis)+z*cos(axis)]
  },true)
  yield
  // The ruffled oral arms are open ribbons with two undulating margins.
  for(const side of [-1,1]){
   s.patch(139,16,dye(0,3,.5),(u,v)=>{
    const a=axis+.47*sin(6*u+i)+.99*u
    const spread=.13*(.57+.46*sin(PI*u))*(1-u**3)
    const r=.045+.123*u+.075*sin(5*u+i)*u
    const fringe=v*v*(.028*sin(61*u+2*v+i)+.009*cos(97*u+7*v))
    const w=side*v*spread*(1+.19*sin(u*39+i))
    const d=r+.061*v*v+fringe
    return [d*cos(a)-w*sin(a),.305-u*(.945+.065*cos(i*2.73))+fringe*.69,d*sin(a)+w*cos(a)]
   })
   yield
  }
 }
 for(let j=0;j<256;j++){
  if(j%64===0)yield
  const a=TAU*j/256,root=dome(1,a)
  const h=.073+.099*s.roll()+.027*sin(a*8)
  s.patch(12,1,dye(0,4,.5),(u,v)=>{
   const b=a+(v-.5)*.0048*(1-.81*u)+.007*sin(u*6+a*17)*u
   const r=Math.hypot(root[0],root[2])-.031*u*u+.009*u*cos(a*32)
   return [r*cos(b),root[1]-u*h,r*sin(b)]
  })
 }
 yield
 const model=s.build(3,true)
 model.group.name='ay'
 const [bell,inside]=model.group.children as T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]
 for(const mesh of [inside,bell]){
  const m=mesh.material
  m.depthWrite=false
  m.forceSinglePass=true
  m.vertexShader=vertex
  m.fragmentShader=mesh===bell?shell:organs
 }
 // The compositor draws the bell over the resolved colour buffer.
 bell.layers.set(2)
 bell.material.uniforms.behind={value:null}
 bell.material.uniforms.resolution={value:new T.Vector2()}
 return model
}

const shared=`
 uniform float t,strength,mist;
 uniform vec3 lightDir;
 varying vec3 rest,pos,axis;
 varying vec2 uv0;
 flat varying float part;
`
const vertex=shared+`
 attribute vec4 info;
 float squeeze(float phase){
  float u=fract(phase);
  return smoothstep(.0,.321,u)*(1.-smoothstep(.321,.877,u));
 }
 vec3 drift(vec3 p){
  float r=length(p.xz);
  float radial=min(1.,r/.768);
  float clock=t*.392+.024*sin(.957*t);
  float pulse=squeeze(clock-.077*radial);
  float lip=smoothstep(.65,1.,radial);
  float wave=sin(6.283*clock-.74*radial);
  float trail=1.-smoothstep(-.613,.24,p.y);
  float back=sin(t*1.79+p.y*6.+p.z*4.);
  p.xz*=1.032-pulse*(.054+.109*lip)-.028*lip*wave;
  p.y+=pulse*(.089-.167*lip)+.016*wave+.033*sin(6.283*clock-.87);
  p.x+=trail*(.124*back+.082*cos(t*.88));
  p.z+=trail*.099*sin(t*1.43+5.6*p.y+4.*p.x);
  return p;
 }
 void main(){
  rest=position;part=info.z;uv0=info.xy;
  vec3 p=drift(position);
  vec3 normal0=normal;
  if(part==1.){
   vec3 a=normalize(vec3(position.z+.00001,0.,-position.x));
   vec3 b=cross(normal,a);
   vec3 na=drift(position+.001*a)-p;
   vec3 nb=drift(position+.001*b)-p;
   normal0=normalize(cross(na,nb)+vec3(0.,1.e-12,0.));
  }
  axis=normalMatrix*normal0;
  pos=(modelViewMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*vec4(pos,1.);
 }`

const organs=shared+dermisGLSL+`
 void main(){
  vec3 n=normalize(axis+.00001);
  float edge=pow(1.-min(1.,abs(dot(normalize(-pos),n))),2.);
  float key=abs(dot(n,normalize(lightDir)));
  vec2 uv=uv0;
  float grain=dermNoise(rest.xy*142.+rest.z*87.);
  vec3 color;
  float alpha;
  if(part==2.){
   float rib=.5+.5*sin(uv.x*204.+4.32*grain+5.*uv.y);
   float tissue=dermNoise(vec2(uv.x*44.,uv.y*6.));
   color=mix(vec3(.562,.257,.381),vec3(1.,.716,.626),.42*key+.32*tissue+.22*rib);
   color+=vec3(.229,.248,.31)*edge;
   alpha=(.49+.28*edge+.16*rib)*smoothstep(.0,.084,min(uv.x,1.-uv.x));
  }else if(part==3.){
   float veins=.5+.5*sin(uv.y*33.+2.9*sin(uv.x*43.)+grain);
   float frill=smoothstep(.68,.99,uv.y);
   color=mix(vec3(.205,.537,.726),vec3(.881,.939,1.),.32*key+.33*frill+.36*edge);
   color+=vec3(.24,.104,.169)*uv.x*frill;
   alpha=(.085+.192*edge+.254*frill+.054*veins+.026*grain)*(1.-smoothstep(.834,1.,uv.x));
  }else{
   color=vec3(.718,.887,.969)*(.74+.26*key);
   alpha=.54*(1.-smoothstep(.15,1.,uv.x));
  }
  gl_FragColor=vec4(color,alpha*strength*(1.-mist));
 }`

const shell=shared+dermisGLSL+`
 uniform sampler2D behind;
 uniform vec2 resolution;
 float vein(float d,float w){
  float aa=clamp(fwidth(d)*.61,.0004,.018);
  return (1.-smoothstep(w-aa,w+aa,abs(d)))*min(1.,w/aa);
 }
 void main(){
  vec3 V=normalize(-pos);
  vec3 N=normalize(axis+vec3(1.e-6));
  vec3 L=normalize(lightDir);
  float facing=abs(dot(N,V));
  float fresnel=pow(1.-clamp(facing,0.,1.),2.36);
  vec3 detail=hideDetail(rest*2.3);
  float u=uv0.x;
  float a=atan(rest.z,rest.x+.000001);
  float r=length(rest.xz);
  // The canals fork at different distances from the centre. Distances
  // are measured on the undeformed disc, with a pixel-wide filter.
  float sector=a*2.546479;
  float local=fract(sector+.5)-.5;
  float id=floor(sector+.5);
  float wobble=.017*sin(21.*u+id)+.026*detail.x;
  float trunk=vein((local+wobble)*r,.0043);
  float fork=.194*smoothstep(.324+.065*sin(id),.704,u);
  float blade=abs(local+wobble)-fork;
  float pair=vein(blade*r,.0042)*smoothstep(.35,.49,u);
  float outer=vein((abs(blade)-.113*smoothstep(.578,.885,u))*r,.0033)*smoothstep(.59,.714,u);
  float channels=(.42*trunk+.47*pair+.39*outer)*smoothstep(.168,.348,r);
  float rim=exp(-abs(u-.975)*96.);
  float ribs=pow(.5+.5*cos(160.*a+3.*sin(u*13.)+detail.y),3.);
  float edge=smoothstep(.73,1.,u);
  float textureH=.00081*detail.x+.00021*detail.y+.00041*channels;
  N=relief(N,pos,textureH);
  float key=abs(dot(N,L));
  float specular=wetHighlight(N,V,L,.39);
  float body=(.39+.45*key+.14*detail.x);
  float silver=pow(max(0.,dot(reflect(-V,N),normalize(vec3(.34,.92,-.26)))),9.);
  vec2 uv=gl_FragCoord.xy/resolution;
  vec2 flow=N.xy*vec2(resolution.y/resolution.x,1.);
  float bend=(.004+.012*key+.004*detail.x)*(1.-smoothstep(.848,1.,u));
  vec2 through=clamp(uv-flow*bend,.001,.999);
  vec3 water=texture2D(behind,through).rgb;
  vec3 base=mix(water*vec3(.87,.975,.994),vec3(.217,.586,.759),.16*body);
  base+=vec3(.41,.779,.936)*(.066*body+.079*detail.y+.26*fresnel+.247*channels);
  base+=vec3(.542,.868,.974)*(.37*rim+edge*(.091+.129*ribs)+.21*silver+.47*specular);
  base+=vec3(.479,.255,.39)*(.088*fresnel+.051*ribs*edge);
  float opacity=gl_FrontFacing?.94:.39;
  gl_FragColor=vec4(base,opacity*strength*(1.-mist));
 }`
