import * as T from 'three'
import {Sculpture,beam,sin,cos,TAU} from './sculpture'
import type {V} from './sculpture'

const field=`
 float rand(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1177,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(rand(i),rand(i+vec2(1,0)),f.x),mix(rand(i+vec2(0,1)),rand(i+1.),f.x),f.y);
 }
 float field(vec2 p){
  return .53*noise(p)+.27*noise(p*2.07)+.14*noise(p*4.24)+.06*noise(p*9.51);
 }
`

// A field of mineral chimneys and the particulate plume from each orifice.
// Position and plume source are derived from the same 3D anchor.
function chimneys(){
 const rocks=new T.InstancedBufferGeometry(),smoke=new T.InstancedBufferGeometry()
 const attrs:number[]=[],flux:number[]=[]
 const rng=new Sculpture()
 for(const side of [-1,1]){
  for(let i=0;i<27;i++){
   const a=side*(i===0?(side<0?.343:.392):.294+.261*rng.roll())
   const z=i===0?12.7:(i<11?10.6+3*rng.roll():15+14*rng.roll())
   const h=i===0?(side<0?.637:.482):(.087+.445*rng.roll())*(i<11?.69:1.09)
   attrs.push(a,z,h,.59+rng.roll()*.94)
   if(i===0||i>=11&&i%6===2)flux.push(...attrs.slice(-4))
  }
 }
 // Slice the two foreground plumes back to front. Each slice has its own
 // perspective and turbulent eddies but shares the moving vent opening.
 const layers:number[]=[],slices:number[]=[]
 for(let j=-2;j<=2;j++)for(let i=0;i<flux.length;i+=4){
  const near=flux[i+1]===12.7
  if(!near&&j!==0)continue
  layers.push(...flux.slice(i,i+4))
  slices.push(.36*j,near?.46:1)
 }
 smoke.setAttribute('sliceInfo',new T.InstancedBufferAttribute(new Float32Array(slices),2))
 const uniforms={offset:{value:0},time:{value:0},ratio:{value:1},fade:{value:0},gaze:{value:new T.Vector2()},tap:{value:new T.Vector3(0,0,-30)},height:{value:1}}
 const common=`
 uniform float time,ratio,offset,fade,height;
 uniform vec3 tap;
 uniform vec2 gaze;
 varying vec2 at;
 varying float fog;
 varying vec3 point;
 `
 const layout=common+`
 attribute vec4 anchor;
 vec3 base(){
  float d=anchor.y;
  float mobile=1.-smoothstep(.5,1.4,ratio);
  float near=smoothstep(-.894,-.517,offset)*(1.-smoothstep(-.476,-.097,offset));
  float pass=smoothstep(.039,.611,offset);
  vec3 p=vec3((anchor.x+sign(anchor.x)*.076*mobile)*ratio*d*.893+gaze.x*.77,
    (-.41+.23*offset+.022*sin(d*4.))*d*.893+gaze.y*.36,-d+offset*3.4);
  // Steer in beside the tallest vent, then glide through the gap.
  p+=near*vec3((3.48+1.16*mobile)*ratio,-1.36,7.39-1.84*mobile);
  p+=pass*vec3(-1.78*ratio,-1.43,1.51);
  if(anchor.y<12.69)p.y-=near*.67;
  return p;
 }
 `
 function build(geo:T.InstancedBufferGeometry,seeds:number[],vs:string,fs:string,haze:boolean){
  const plane=new T.PlaneGeometry(1,1,haze?1:36,haze?24:56)
  geo.index=plane.index
  geo.setAttribute('position',plane.attributes.position);geo.setAttribute('uv',plane.attributes.uv)
  geo.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
  geo.instanceCount=seeds.length/4
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
   vertexShader:layout+field+vs,fragmentShader:common+field+fs,
   transparent:true,side:T.DoubleSide,depthWrite:!haze,forceSinglePass:true,uniforms
  }))
  mesh.renderOrder=haze?4:3;mesh.visible=false;mesh.frustumCulled=false
  return mesh
 }
 const stacks=build(rocks,attrs,`
 void main(){
  float a=uv.x*6.283185;
  vec2 direction=vec2(cos(a),sin(a));
  float h=uv.y;
  at=vec2(direction.x+.56*direction.y+anchor.x*25.,h*anchor.z*12.);
  float k=field(at*3.4);
  float w=(.275+1.05*pow(1.-h,3.)+.065*sin(11.*h+anchor.y))*(.58+1.12*k);
  w+=.024*(.48+.52*cos(117.*h+1.76*k))+.033*sin(9.*a+11.*h);
  w*=anchor.w*(.62+.46*min(ratio,1.5))*(1.-.62*smoothstep(.957,1.,h));
  point=base();
  point.xz+=w*direction+vec2(.119*sin(9.*h),.09*sin(15.*h))*(1.-h);
  point.y+=anchor.z*anchor.y*.893*h+.17*(k-.5)-.9*(1.-smoothstep(0.,.31,h));
  fog=smoothstep(11.,29.,anchor.y);
  gl_Position=projectionMatrix*vec4(point,1.);
 }`,`
 void main(){
  vec3 n=normalize(cross(dFdx(point),dFdy(point)));
  float n1=field(at*7.4);
  float mineral=field(at*vec2(3.8,1.48)+n1*1.33);
  float salt=smoothstep(.465,.82,mineral+.14*n1);
  float light=max(0.,dot(n,normalize(vec3(-sign(point.x),.79,.28))));
  float fleck=.74*noise(at*53.)+.26*rand(gl_FragCoord.xy);
  vec2 uv=gl_FragCoord.xy/height;
  vec2 spot=vec2(tap.x*ratio,1.-tap.y);
  float focused=exp(-dot(uv-spot,uv-spot)*10.)*(1.-smoothstep(.45,2.1,time-tap.z));
  vec3 ore=mix(vec3(.061,.12,.143),vec3(.88,.56,.27),salt);
  ore=mix(ore,vec3(.74,.84,.795),smoothstep(.76,.889,mineral+n1*.18));
  vec3 col=ore*(.18+.94*light)*(.55*n1+.56*fleck+.31);
  col+=vec3(.04,.23,.31)*pow(1.-abs(n.z),3.)*(.24+light)*n1;
  col+=vec3(.16,.39,.47)*pow(1.-abs(n.z),3.)*.46;
  col+=vec3(.126,.079,.037)*n1+vec3(.052,.134,.162)*noise(at*26.1);
  col+=vec3(.27,.38,.389)*focused*(.42+n1);
  col=mix(col,vec3(.017,.101,.136),fog*.81);
  gl_FragColor=vec4(col,fade);
 }`,false)
 const plumes=build(smoke,layers,`
 attribute vec2 sliceInfo;
 varying vec2 layer;
 void main(){
  layer=sliceInfo;
  float y=uv.y;
  float r=.061+.235*sqrt(y)+.58*y;
  float span=mix(2.41,3.47,smoothstep(.53,1.48,ratio));
  float swell=.043*sqrt(y)*sin(28.*y+anchor.x*3.8-time*1.44);
  float shear=.19*y+.096*sin(17.*y+anchor.y-time*.93)*sqrt(y)+swell;
  at=vec2((uv.x-.5)*2.65*r-shear,y);
  point=base()+vec3(at.x*span,anchor.z*anchor.y*.893+y*9.5-.099,.044+layer.x*r*span);
  fog=anchor.y;
  gl_Position=projectionMatrix*vec4(point,1.);
 }`,`
 varying vec2 layer;
 void main(){
  float y=at.y;
  float span=sqrt(y);
  float x=at.x+.19*y+.096*sin(17.*y+fog-time*.93)*span;
  x+=.18*span*(noise(vec2(y*7.8-time*.54,fog))-.5);
  x+=.038*span*sin(28.*y+layer.x-time*1.44);
  vec2 v=vec2(x*6.,y*9.-time*.58+fog)+layer.x*vec2(.83,1.14);
  v.x+=.15*layer.x*sin(time*1.73-21.*y);
  float f=field(v*1.22+1.8*field(v+time*.09));
  float wisps=field(v*3.35+f*3.8);
  float billow=.5+.5*sin(27.3*y-1.88*time+2.7*wisps+.317*fog);
  float width=(.061+.235*sqrt(y)+.58*y)*(.86+.29*billow);
  float k=length(vec2(x/width,layer.x))+.98*(f-.46)+.45*(wisps-.58);
  float a=(1.-smoothstep(.46,1.13,k))*(1.-smoothstep(.15,.93,y))*smoothstep(0.,.019,y);
  vec3 color=mix(vec3(.004,.01,.021),vec3(.18,.35,.406),(.44*wisps+.72*f)*(.18+.71*k));
  float edge=smoothstep(.3,.95,k)*wisps;
  color*=.58+.43*wisps;
  color+=vec3(.17,.42,.48)*edge;
  color+=vec3(.061,.106,.12)*smoothstep(.39,.77,wisps)*f;
  color+=vec3(.21,.16,.103)*exp(-y*21.)*wisps;
  color+=vec3(.048,.098,.114)*pow(wisps,2.)*billow;
  vec2 ray=gl_FragCoord.xy/height-vec2(tap.x*ratio,1.-tap.y);
  float spot=exp(-dot(ray,ray)*15.)*(1.-smoothstep(.39,1.94,time-tap.z));
  color+=vec3(.32,.45,.47)*spot*(.54+.41*layer.x)*(.29+.86*wisps);
  color*=1.+.17*layer.x;
  gl_FragColor=vec4(color,a*layer.y*fade*(1.-.81*smoothstep(12.,27.,fog)));
 }`,true)
 // Mineral particles follow the expanding plume from the same vent
 // openings. A single point batch covers all chimneys, including distant ones.
 const dust=new T.BufferGeometry(),seeds:number[]=[],vents:number[]=[]
 for(let i=0;i<flux.length;i+=4){
  const count=flux[i+1]===12.7?318:64
  for(let j=0;j<count;j++){
   seeds.push(rng.roll(),rng.roll(),rng.roll())
   vents.push(...flux.slice(i,i+4))
  }
 }
 dust.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
 dust.setAttribute('anchor',new T.Float32BufferAttribute(vents,4))
 const particles=new T.Points(dust,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms,
  vertexShader:layout+`
   varying float strength;
   void main(){
    float y=fract(position.y+time*(.058+.083*position.z));
    float angle=position.x*6.283+1.25*sin(y*19.-time+anchor.x)+y*6.;
    float r=(.041+.26*sqrt(y)+.58*y)*(.7+.63*position.z);
    float shear=.19*y+.096*sin(17.*y+anchor.y-time*.93)*sqrt(y)+.043*sqrt(y)*sin(28.*y+anchor.x*3.8-time*1.44);
    float span=mix(2.41,3.47,smoothstep(.53,1.48,ratio));
    vec3 p=base()+vec3((r*cos(angle)-shear)*span,anchor.z*anchor.y*.893+y*9.5,.07+span*r*sin(angle));
    gl_Position=projectionMatrix*vec4(p,1.);
    vec2 uv=.5+vec2(.5,-.5)*gl_Position.xy/gl_Position.w;
    vec2 delta=(uv-tap.xy)*vec2(ratio,1.);
    float beam=(1.-smoothstep(.41,1.95,time-tap.z))*exp(-dot(delta,delta)*12.);
    strength=fade*smoothstep(.0,.052,y)*(1.-smoothstep(.12,.82,y))*(.27+.49*position.z+.71*beam);
    gl_PointSize=clamp((.014+.058*position.x*position.x)*height/max(.5,-p.z),1.2,9.);
   }`,
  fragmentShader:`
   varying float strength;
   void main(){
    vec2 uv=gl_PointCoord-.5;
    float r=dot(uv,uv);
    gl_FragColor=vec4(.38,.73,.82,strength*(exp(-57.*r)+.24*exp(-17.*r)));
   }`
 }))
 particles.frustumCulled=false;particles.renderOrder=5;particles.visible=false
 return {stacks,plumes,particles,uniforms}
}

// Inspection vehicle with an articulated lamp rig and two external thrusters.
// Model coordinates use -X for the nose, Y up, and Z starboard.
function surveyor(){
 const s=new Sculpture()
 const yellow=0xf7aa1c,alloy=0x859daa,black=0x102230
 s.loft([[-1.34,.05,.053,.136],[-1.21,.066,.353,.421],[-.86,.12,.521,.478],[.67,.119,.48,.454],[1.07,.132,.335,.383],[1.25,.12,.09,.104]],yellow)
 s.ball([-1.16,.059,0],[.362,.333,.357],0x152e3e)
 s.ball([-1.297,.074,.041],[.269,.24,.272],0x204053)
 s.ball([-1.481,.158,.18],[.062,.052,.021],beam(0x99dfff,.87))
 s.tube([[.52,.56,0],[.54,1.06,0]],.024,alloy)
 s.ball([.54,1.08,0],[.048,.069,.048],beam(0xff5513,2.6))
 s.glow([.54,1.08,0],.85,0xff4611)
 for(const q of [-1,1]){
  for(const x of [-.78,.54]){
   const loop:V[]=Array.from({length:37},(_,j)=>[x,.105+.519*sin(j*TAU/36),.474*cos(j*TAU/36)])
   s.tube(loop,.032,black,34,7)
   s.tube([[x,.12,q*.39],[x,-.64,q*.377]],.037,alloy,5)
  }
  s.tube([[-1.11,-.5,q*.37],[-.95,-.646,q*.37],[.78,-.646,q*.37],[1.01,-.546,q*.37]],.048,alloy)
  s.tube([[-.98,-.36,q*.415],[.88,-.36,q*.415]],.034,black,6)
  s.tube([[-.66,-.41,q*.41],[.417,-.41,q*.41]],.121,0x425967)
  s.tube([[.49,.1,q*.371],[.71,.113,q*.659]],.08,black)
  s.tube([[.55,.117,q*.661],[1.09,.117,q*.661]],.185,black)
  for(const x of [.55,1.09]){
   const loop:V[]=Array.from({length:37},(_,j)=>[x,.117+.182*sin(j*TAU/36),q*.66+.182*cos(j*TAU/36)])
   s.tube(loop,.031,alloy,36)
  }
  for(let i=0;i<5;i++){
   s.ball([-.47+.167*i,.223,q*.467],[.053,.072,.022],black,0,8)
  }
  s.tube([[-.77,-.37,q*.34],[-1.221,-.52,q*.43]],.062,black)
  s.tube([[-1.1,-.498,q*.41],[-1.307,-.548,q*.46]],.105,alloy)
  const lamp:V=[-1.32,-.562,q*.46]
  s.ball(lamp,[.063,.089,.091],beam(0xddffff,2.6))
  s.glow(lamp,1.49,0x6cefff)
  s.glow(lamp,.58,0xc2ffff)
 }
 return s.build(0,true)
}
function beams(){
 const uniforms={t:{value:0},fade:{value:0},height:{value:720},aim:{value:0}}
 const beam=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  side:T.BackSide,
  uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`
   varying vec2 k;
   void main(){
    k=vec2(uv.x*2.-1.,uv.y);
    vec3 p=vec3(k.x*(.087+3.91*k.y),-14.*k.y,0.);
    k.x=p.x;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:field+`
   varying vec2 k;
   uniform float t,fade,height,aim;
   // Screen-space particles drift independently of lamp rotation.
   float marineSnow(vec2 q){
    vec2 id=floor(q);
    vec2 centre=.17+.66*vec2(rand(id),rand(id+14.1));
    vec2 delta=fract(q)-centre;
    return exp(-dot(delta,delta)*392.)*smoothstep(.62,1.,rand(id+1.2));
   }
   void main(){
    float y=k.y,x=k.x/(.087+3.91*y);
    float f=noise(vec2(x*18.,t*.44))+.39*noise(vec2(x*69.,t*.6));
    float cloud=field(vec2(x*(1.+y*6.),y*10.-t*.48));
    float light=exp(-x*x*3.91)*(1.-smoothstep(.13,1.,y))*(1.-smoothstep(.74,1.,abs(x)));
    vec2 st=gl_FragCoord.xy/height;
    float dust=marineSnow(st*29.+vec2(.17,.65)*t)+.57*marineSnow(st*43.-vec2(.3,-.42)*t);
    float shaft=(.32+.28*f+.47*cloud)*(.173+.687*exp(-y*8.));
    float scatter=shaft*(1.+.29*aim)+dust*(.57+.52*aim);
    gl_FragColor=vec4(mix(vec3(.28,.73,1.),vec3(.74,.97,1.),.41*exp(-y*8.)+dust*.4),fade*light*scatter);
   }`
 }))
 beam.frustumCulled=false
 beam.renderOrder=6
 return {beam,uniforms}
}
// The camera passes across a bed of tube worms. All stems and crowns use
// the same per-animal transform. A local disturbance retracts nearby plumes.
function garden(){
 const random=new Sculpture()
 const nodes:number[]=[],index:number[]=[],pack:number[]=[]
 const roll=()=>random.roll()
 for(let i=0;i<164;i++){
  const x=roll()*2.-1
  const dist=4.4+roll()*7
  pack.push(x,dist,.17+.42*roll()**2+.12*cos(9*x+dist*.71),roll())
 }
 for(let k=0;k<2;k++){
  const ring=k?28:12
  const rows=k?11:19
  for(let i=0;i<=rows;i++)for(let j=0;j<=ring;j++){
   const start=nodes.length/3
   nodes.push(i/rows,j/ring,k)
   if(j<ring&&i<rows)index.push(start,start+1,start+ring+1,start+ring+1,start+1,start+ring+2)
  }
 }
 // Separate gill filaments break up the contour of each crown.
 for(let i=0;i<15;i++)for(let j=0;j<=7;j++){
  const start=nodes.length/3
  const a=i/15
  nodes.push(j/7,a-.024,2,j/7,a+.024,2)
  if(j<7)index.push(start,start+1,start+2,start+2,start+1,start+3)
 }
 const geometry=new T.InstancedBufferGeometry()
 geometry.setIndex(index)
 geometry.setAttribute('position',new T.Float32BufferAttribute(nodes,3))
 geometry.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(pack),4))
 geometry.instanceCount=pack.length/4
 const uniforms={t:{value:0},stage:{value:0},ratio:{value:1},gaze:{value:new T.Vector2()},tap:{value:new T.Vector3(0,0,-30)},center:{value:.5}}
 const common=`
 varying vec3 local,site;
 varying float glow,visibility,seed;
 uniform float stage,t,ratio,center;
 uniform vec2 gaze;
 uniform vec3 tap;
 `
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:true,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:common+`
   attribute vec4 anchor;
   void main(){
    float u=position.x,a=6.283185*position.y;
    float head=position.z;
    seed=anchor.w;
    float near=1.-smoothstep(4.,11.4,anchor.y);
    float z=anchor.y-2.91*(stage-.47);
    float lean=(seed-.5)*.51;
    float time=t*.92+seed*17.;
    float h=max(.079,anchor.z)*(.59+.6*near);
    float x=anchor.x*.86-(stage-.5)*(1.85+near*.43);
    float st=.998+.58*(1.-smoothstep(.01,.45,stage))+.076*sin(anchor.x*9.+anchor.y);
    st+=.56*smoothstep(.55,.835,stage);
    vec2 base=vec2(x*ratio,center-st)+gaze*vec2(.63,-.27)/z;
    vec2 top=base+vec2(lean*h+.021*sin(time),h);
    float age=t-tap.z;
    float dist=length((top-vec2((tap.x-.5)*ratio,center-tap.y)));
    float reaction=(1.-smoothstep(.059,.36,dist))*smoothstep(.0,.17,age)*(1.-smoothstep(.42,1.91,age));
    float s=mix(u,1.,min(head,1.));
    float width=(.0059+seed*.0078)*(.86+.26*near)*min(1.,.64+.31*ratio);
    float radius=width*(1.22-.23*s+.051*cos(53.*s+seed*7.));
    vec2 line=base+vec2(s*s*lean*h+.018*sin(time)*s*s+.027*sin(s*5.+seed*9.)*s,h*s);
    if(head>.5){
     float crown=(.031+h*.104)*(.81+.29*seed)*(1.-.97*reaction);
     float strand=step(1.5,head);
     float lift=.76+.29*sin(seed*12.+a*3.)+.24*strand+.11*cos(7.*a);
     line.y+=u*crown*lift;
     line.x+=u*(lean*crown+(.012*cos(time*1.69)*u+.023*sin(u*2.7+time)*u)*(1.-reaction));
     radius*=.56+1.23*pow(sin(3.135*u),.59)*(.96+.23*cos(a*4.+1.7*u));
     radius+=strand*width*(.4+u*1.16);
     radius*=1.-.92*reaction;
     a+=.5*sin(time*.67+u*2.6)*u;
     radius*=1.-strand*pow(u,6.)*.74;
    }
    site=vec3(line+vec2(radius*cos(a),0.),radius*sin(a))*z*.893;
    site.z-=z;
    local=position;
    glow=.34*reaction;
    float fade=smoothstep(.064,.365,stage)*(1.-smoothstep(.548,.761,stage));
    visibility=fade;
    gl_Position=projectionMatrix*vec4(site,1.);
   }`,
  fragmentShader:common+`
   void main(){
    float u=local.x,a=local.y*6.283185;
    vec3 n=normalize(cross(dFdx(site),dFdy(site)));
    float shine=max(0.,dot(n,normalize(vec3(-.47,.71,.59))));
    float edge=pow(max(0.,1.-abs(n.z)),2.);
    float grain=.5+.5*sin(u*164.+.53*sin(3.*a)+seed*35.);
    float depth=1.-smoothstep(4.,11.,-site.z);
    vec3 color;
    if(local.z>.5){
     float ridges=pow(.5+.5*sin(39.*a+u*2.5),3.);
     color=mix(vec3(.72,.046,.02),vec3(1.,.32,.127),ridges*.56+.44*u);
     color+=vec3(.3,.077,.042)*step(1.5,local.z);
     color+=vec3(.39,.156,.063)*edge;
    }else{
     color=mix(vec3(.29,.24,.15),vec3(.96,.917,.751),smoothstep(.11,.81,u));
     color*=.83+grain*.111;
     color*=vec3(.93,.95,.95);
     color+=.23*exp(-abs(u-.964)*132.);
    }
    color*=vec3(.19,.31,.36)+shine*.95+edge*.11+glow*.55;
    color=mix(vec3(.019,.126,.161),color,.23+.76*depth);
    color/=1.+max(0.,max(color.r,max(color.g,color.b))-.73)*.73;
    color*=.42+.58*smoothstep(.0,.65,u+local.z);
    gl_FragColor=vec4(color,visibility*smoothstep(0.,.17,u+local.z));
   }`
 })
 const mesh=new T.Mesh(geometry,material)
 mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=4.2
 return {mesh,uniforms}
}

export class Expeditions{
 private colony=garden()
 private vents=chimneys()
 private drone?:ReturnType<typeof surveyor>
 private lights=[beams(),beams()]
 readonly pools=new T.Vector4()
 constructor(private scene:T.Scene){
  this.colony.uniforms.tap=this.vents.uniforms.tap
  scene.add(this.vents.plumes,this.vents.stacks,this.vents.particles,this.colony.mesh)
  for(const {beam} of this.lights){beam.visible=false;scene.add(beam)}
 }
 aim(x:number,y:number,t:number){this.vents.uniforms.tap.value.set(x,y,t)}
 update(p:number,t:number,camera:T.PerspectiveCamera,look:number[],center:number,height:number){
  const ratio=camera.aspect
  const {stacks,plumes,uniforms}=this.vents
  const delta=p-17
  this.colony.mesh.visible=delta>.03&&delta<.417
  if(this.colony.mesh.visible){
   const u=this.colony.uniforms
   u.t.value=t;u.stage.value=delta*2.04;u.ratio.value=ratio;u.center.value=center
   u.gaze.value.fromArray(look)
  }
  stacks.visible=plumes.visible=this.vents.particles.visible=delta>-.96&&delta<.573
  if(stacks.visible){
   uniforms.offset.value=delta;uniforms.ratio.value=ratio;uniforms.time.value=t
   uniforms.gaze.value.fromArray(look)
   uniforms.height.value=height
   uniforms.fade.value=T.MathUtils.smoothstep(delta,-.96,-.54)*(1-T.MathUtils.smoothstep(delta,.254,.573))
  }
  const d=p-20
  const ending=p>22.43
  const active=d>-.61&&d<.393||ending
  for(const {beam} of this.lights)beam.visible=active
  if(!active){if(this.drone)this.drone.group.visible=false;return}
  if(!this.drone){this.drone=surveyor();this.scene.add(this.drone.group)}
  const {group,uniforms:u}=this.drone
  group.visible=true
  const phone=ratio<1.12
  const run=T.MathUtils.smoothstep(d,.06,.88)
  const fade=ending?T.MathUtils.smoothstep(p,22.455,22.674):T.MathUtils.smoothstep(d,-.61,-.32)*(1-T.MathUtils.smoothstep(d,.6,.93))
  // Back the ROV out of the macro shot before the shrimp enters.
  const clear=ending?1:1-T.MathUtils.smoothstep(d,.192,.393)
  const turn=T.MathUtils.smoothstep(d,.055,.504)
  const entry=1-T.MathUtils.smoothstep(d,-.57,-.18)
  const x=ending?(phone?.728:.819)+.095*(1-T.MathUtils.smoothstep(p,22.46,22.86)):.5+(phone?.119:.204)*(1-turn)-.079*turn+.094*T.MathUtils.smoothstep(d,.49,.76)-.15*Math.min(d,0)+entry*(phone?.72:.45)
  const y=ending?.174+.009*sin(t*.67)+.132*(1-T.MathUtils.smoothstep(p,22.48,22.83)):.219+.244*run+.022*Math.sin(t*.37)+.048*look[1]
  const dist=ending?13:8.6+2.4*d*d+run*4.7
  const scale=ending?.769:1.04
  group.position.copy(camera.position)
  group.position.x+=(x-.5+.02*cos(t*.27))*ratio*dist/1.12
  group.position.y+=(center-y)*dist/1.12
  group.position.z-=dist
  group.scale.setScalar(scale*Math.min(1.,.23+.6*ratio)*(ending?1:1-.41*run))
  group.rotation.set(.149+.16*look[1],.543+.3*sin(t*.37)+.36*look[0]+(ending?0:-1.99*turn),.087+.042*sin(t*.79)+(ending?0:.29*turn),'YXZ')
  u.depth.value=1;u.t.value=t;u.viewHeight.value=height
  u.mist.value=.06+.94*(1.-fade*clear);u.strength.value=fade*clear
  group.updateMatrixWorld()
  const tap=uniforms.tap.value,age=t-tap.z
  const aim=ending&&tap.y<=.62?0:T.MathUtils.smoothstep(age,0,.31)*(1-T.MathUtils.smoothstep(age,.52,2.28))
  for(const [i,{beam,uniforms:v}] of this.lights.entries()){
   const side=i?1:-1
   beam.position.set(-1.32,-.562,side*.46).applyMatrix4(group.matrixWorld)
   const sweep=(ending?-.36:-.38+.32*d)+.26*sin(t*.74)+.41*look[0]+side*.161
   // Each emitter has a different origin. Intersect the pointer ray
   // with its local light plane and limit the travel of the gimbal.
   const span=(camera.position.z-beam.position.z)/camera.projectionMatrix.elements[5]
   const dx=(tap.x-.5)*ratio*2*span+camera.position.x-beam.position.x
   const dy=(tap.y-center)*2*span+beam.position.y-camera.position.y
   const angle=T.MathUtils.clamp(Math.atan2(dx,Math.max(.34,dy)),-1.18,1.18)
   if(ending){
    // Project the lamp centres once. The floor and both shafts then
    // share their endpoints even during the pullback and manual aim.
    const x0=.5+(beam.position.x-camera.position.x)/(2*span*ratio)
    const y0=center-(beam.position.y-camera.position.y)/(2*span)
    const search=.739+.087*sin(.58*t)+.13*look[0]+.054*side
    const tx=T.MathUtils.lerp(search,tap.x,aim)
    const ty=T.MathUtils.lerp(.842+.027*cos(.67*t+side),Math.max(.706,tap.y),aim)
    if(i===0)this.pools.setX(tx).setY(ty)
    else this.pools.setZ(tx).setW(ty)
    const vx=(tx-x0)*ratio,vy=ty-y0
    beam.rotation.z=Math.atan2(vx,vy)
    beam.scale.set(.86,2*span*Math.hypot(vx,vy)/11.9,1)
   }else{
    beam.rotation.z=T.MathUtils.lerp(sweep,angle,aim)
    beam.scale.setScalar(1)
    const reach=5.6/(2*span)
    const tx=.5+((beam.position.x-camera.position.x)/(2*span)+reach*sin(beam.rotation.z))/ratio
    const ty=center-(beam.position.y-camera.position.y)/(2*span)+reach*cos(beam.rotation.z)
    if(i===0)this.pools.setX(tx).setY(ty)
    else this.pools.setZ(tx).setW(ty)
   }
   v.height.value=height
   v.aim.value=aim
   v.t.value=t;v.fade.value=fade*clear
  }
 }
}
