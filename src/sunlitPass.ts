import * as T from 'three'
import type {Ring} from './fieldShapes'
// Pass shared assets across the lazy module boundary. The offline build
// loads the renderer from a data URL, where relative imports cannot resolve.
export type FieldKit={
 sightings:typeof import('./sunlit').sightings
 anatomy:typeof import('./fieldShapes').anatomy
 illustration:typeof import('./fieldShapes').illustration
}
import {silverside,swimming,scales,startle} from './silver'

function seeds(count:number){
 let n=619
 const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
 const a=new Float32Array(4*count)
 for(let i=0;i<a.length;i++)a[i]=r()
 return new T.InstancedBufferAttribute(a,4)
}

// Interpolate successive cross sections of each animal. Fin rays taper to
// their own tips and the two pectorals leave the body at opposite angles.
function loft(id:string,count:number,anatomy:FieldKit['anatomy']){
 const {body,fins}=anatomy(id)
 const xyz:number[]=[],uv:number[]=[],indices:number[]=[],part:number[]=[]
 function strip(rows:Ring[],sides:number,fin:number){
  const base=xyz.length/3
  const squid=id==='cilek'&&fin>0,arm=squid&&fin<=10
  const segments=(rows.length-1)*(squid?9:fin?1:3)
  for(let j=0;j<=segments;j++){
   const f=j/segments*(rows.length-1),k=Math.min(rows.length-2,Math.floor(f)),u=f-k
   const [x,y,h,w]=rows[k].map((v,m)=>{
    const b=rows[k+1][m]
    if((fin&&!squid)||m===0)return T.MathUtils.lerp(v,b,u)
    const a=rows[Math.max(0,k-1)][m],c=rows[Math.min(k+2,rows.length-1)][m]
    return v+.5*u*((b-a)+u*((2*a-5*v+4*b-c)+u*(3*(v-b)+c-a)))
   })
   for(let s=0;s<sides;s++){
    const a=s*2*Math.PI/sides
    const b=y+h*Math.cos(a)
    const breadth=arm?.86*h:Math.min(4,h*.18)
    const z=fin?w+Math.sin(a)*breadth:Math.sin(a)*w
    xyz.push((x-500)*.001,(320-b)*.001,z*.001)
    uv.push(x*.001,1-b/640)
    part.push(fin)
    if(j){
     const i=base+j*sides+s,l=base+j*sides+(s+1)%sides
     indices.push(i-sides,i,l,l,l-sides,i-sides)
    }
   }
  }
 }
 strip(body,24,0)
 fins.forEach((fin,j)=>strip(fin.rows,8,j+1))
 const geo=new T.InstancedBufferGeometry()
 geo.setIndex(indices)
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('part',new T.Float32BufferAttribute(part,1))
 geo.setAttribute('pack',seeds(count))
 geo.instanceCount=count
 geo.computeVertexNormals()
 return geo
}

// Shared track for the shark and its surrounding shoal. xy is the centre
// in viewport coordinates, z is distance to the lens and w is the bank.
const blueTrack=`
 vec4 blueTrack(float f,float clock){
  float glide=sin(clock*1.46+f*2.);
  float level=.624-.116*f-.046*smoothstep(-.5,.32,f)+.012*glide;
  float compact=1.-smoothstep(.76,1.42,projectionMatrix[1][1]/projectionMatrix[0][0]);
  float pan=.445+.055*compact+.548*f+.44*f*f*f;
  return vec4(pan,level,1.79+3.7*f*f,.18+.41*sin(f*3.3)+.062*glide);
 }
`
const fishVertex=`
 ${startle}
 ${blueTrack}
 uniform float beat,ratio,center,offset,form,span,lane;
 uniform vec2 gaze;
 attribute vec4 pack;
 attribute float part;
 varying vec2 chart;
 varying vec3 N,point;
 varying float membrane,fog,opacity,normalSide;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
  float lead=1.-step(.5,float(gl_InstanceID));
  float seed=pack.z;
  float phase=offset+.19*(1.-lead)*(pack.x-.5);
  float track=phase*phase*phase;

  float dir=mod(form,2.)>.5?-1.:1.;
  float t=beat*(1.+seed*.21)+seed*32.;
  float bulk=min(1.,ratio*1.42);
  float depth=mix(4.2+7.4*pack.w,3.1,lead)+2.7*phase*phase;
  float stretch=form==0.?1.26:.77;
  vec2 shoal=(pack.xy-.5)*vec2(stretch,.49)*(1.-lead);
  float x=.5+dir*(.092-.201*phase-.79*track+.039*cos(t*.52))+shoal.x;
  float y=lane+.039*sin(t*.66)+shoal.y+.08*phase+.063*sin(phase*3.14);
  float hide=0.;
  float circle=beat*.83+float(gl_InstanceID)*2.0944;
  if(form==4.){
   float age=beat-shoalTap.z-.125*pack.w;
   float nearNest=length((shoalTap.xy-vec2(.61,.61))*vec2(ratio,1.));
   hide=(1.-smoothstep(.23,.68,nearNest))*smoothstep(0.,.33,age)*(1.-smoothstep(.84,2.21,age));
   float width=mix(.105,.163,1.-lead);
   x=.596+width*sin(circle)+.024*cos(circle*2.4)-.21*phase;
   y=.532+.039*cos(circle*1.72)+.39*phase*phase+.137*(1.-lead);
   x=mix(x,.642+.071*sin(circle),hide);
   y+=hide*(.236+.048*pack.y);
   depth=2.34+.46*(1.-lead)+.14*cos(circle)+.79*hide;
  }
  float roll=.23*sin(t*.78+phase*2.6)+.18*phase;
  float yaw=.32*cos(t*.64)+.58*phase+(dir<0.?3.141593:0.);

  float pitch=dir*(.089*cos(t*.66)-.09+.15*phase);
  if(form==18.){
   float rank=pack.w;
   float turn=beat*.58+phase*3.8-rank*4.5;
   x=.52-phase*.52+.53*(pack.x-.5)*(1.-lead)+.086*cos(turn);
   y=.458+.29*(pack.y-.5)*(1.-lead)+.11*sin(turn)+phase*.19;
   depth=mix(3.54+rank*6.6,2.61,lead)+2.6*phase*phase;
   pitch=.22*cos(turn);yaw=.52*sin(turn)+phase*.51;roll=.31*sin(turn*1.51);
  }
  if(form==4.){
   yaw=1.57+1.41*tanh(2.42*cos(circle))-.79*hide;
   pitch=.154*sin(circle*1.72)+.51*hide;
   roll+=.17*cos(circle);
  }
  if(form==11.){
   vec4 path=blueTrack(phase,beat);
   x=path.x;y=path.y;depth=path.z;
   roll=path.w;
   yaw=3.141593-.86*tanh(phase*2.83)+.132*sin(beat*1.04+phase);
   pitch=.091+.086*phase+.043*cos(beat*1.46);
  }
  if((form>0.&&form<11.&&form!=4.)||form==18.){
   vec3 at=vec3((x-.5)*ratio,center-y,-1.12)*depth/1.12;
   vec3 kick=startle(at,beat,pack.w);
   x+=kick.x*.96/(depth*ratio);y-=kick.y*.96/depth;
   roll+=kick.z*(seed-.5)*2.;
   pitch-=dir*4.1*kick.y/depth;
   yaw+=.71*kick.z;
  }
  vec3 p=position;
  normalSide=normal.z;
  vec3 n=normal;
  float tail=smoothstep(-.31,.48,p.x);
  float freq=form>=10.?3.85:7.6;
  float wave=t*freq+phase*2.4-p.x*6.9;
  float bend=.108*tail*tail;
  if(form==4.){
   wave+=4.1*hide;
   bend*=.72+.52*hide;
   float flutter=sin(beat*12.1+phase+part)*smoothstep(.049,.111,abs(position.z));
   if(part>4.)p.z+=.043*flutter;
  }
  if(form==11.){
   // A stiff snout, a travelling bend down the spine and a delayed
   // caudal stroke. Bank the long pectorals independently at their roots.
   float side=sign(position.z);
   float reach=smoothstep(.046,.255,abs(p.z));
   float lift=reach*(.038*side*roll+.013*sin(beat*1.76+side));
   p.y+=lift;
   n.yz=rot(-lift*side*4.)*n.yz;
   tail=smoothstep(-.36,.47,p.x);
   wave=beat*3.56+phase*2.1-7.2*p.x-.84*abs(p.y);
   bend=.002+.087*tail*tail+.017*smoothstep(.28,.464,p.x);
   float turn=.097*tanh(phase*3.);
   p.z+=turn*tail*tail;
   n.xz=rot(turn*tail*2.5)*n.xz;
  }
  if(form==13.){
   float stroke=4.9*t-16.*p.x;
   p.y+=.047*sin(stroke*.52);
   p.z+=.064*cos(stroke*.52);
   if(part>.5)p.x+=.045*sin(stroke)*smoothstep(.025,.14,abs(position.y));
   pitch+=dir*.39;
  }
  if(form==16.){
   // Look past the long arms, then around the mantle to the smaller eye.
   float arc=smoothstep(.045,.738,phase);
   float lean=sin(t*.72);
   depth=2.36+3.19*phase*phase;
   x=.55-.36*phase-.61*track+.038*lean;
   y=.45-.19*phase+.027*cos(t*.84);
   pitch=.84+.22*lean+.28*arc;
   yaw=-.28+.23*sin(t*.47)+3.28*arc;
   roll=.124*cos(t*.83);
   bulk=min(1.,ratio*1.1);
   if(part>.5&&part<10.5){
    float flex=smoothstep(.203,.499,-p.x);
    p.y+=flex*(.043*sin(t*2.89+15.*p.x+part*.68)+.024*cos(part*3.3+t*1.3));
    p.z+=flex*.062*cos(t*2.68+9.4*p.x+part*.68);
   }
   if(part>10.){
    float reach=smoothstep(.069,.172,abs(p.y));
    p.z+=.119*reach*sin(beat*3.93-12.*p.x);
    p.y*=1.+.18*reach*cos(beat*3.93-12.*p.x);
   }
  }
  if(form==12.||form==16.){
   bend=.08*(1.-tail);
   wave=t*3.2+part*.8+p.x*8.;
   if(form==16.)bend*=smoothstep(.193,.433,-p.x);
   p.y+=bend*.36*cos(wave);
   p.yz*=1.+.053*sin(t*3.5)*smoothstep(-.11,.16,p.x);
   x+=.028*sin(t*3.5);
  }
  if(form==0.&&part>3.)p.x+=.026*sin(t*13.-part*.69)*smoothstep(.0,.106,-p.y);
  if(part>0.&&form!=11.)p.z+=.031*sin(t*3.+part*.34)*smoothstep(.07,.18,abs(p.y));
  p.z+=bend*sin(wave);
  p.x-=.044*tail*tail*pow(abs(sin(wave)),2.);
  float slope=(form==11.?-.67:-.55)*tail*cos(wave);
  n.xz=rot(slope)*n.xz;
  p.yz=rot(roll)*p.yz;n.yz=rot(roll)*n.yz;
  p.xz=rot(yaw)*p.xz;n.xz=rot(yaw)*n.xz;
  p.xy=rot(pitch)*p.xy;n.xy=rot(pitch)*n.xy;
  if(form==11.)bulk=min(1.,ratio*.71);
  float length3d=span*bulk*mix(.54+.34*seed,1.,lead);
  point=vec3((x-.5)*ratio,center-y,-1.12)*depth/1.12+p*length3d;
  point.xy+=gaze*(form==11.?.087:.28);
  chart=uv;N=n;membrane=min(part,1.);
  fog=1.-exp(-.127*max(0.,depth-3.1));
  opacity=1.-smoothstep(.60,.99,abs(phase));
  gl_Position=projectionMatrix*vec4(point,1.);
 }`
const fishFragment=`
 uniform float beat,form,sun;
 uniform sampler2D pigment;
 varying vec2 chart;
 varying vec3 N,point;
 varying float membrane,fog,opacity,normalSide;
 void main(){
  if(opacity<.003)discard;
  vec3 n=normalize(N),v=normalize(-point);
  if(dot(n,v)<0.)n=-n;
  vec3 l=normalize(vec3(-.3,.91,.44));
  vec3 pigmentRGB=texture2D(pigment,chart).rgb;
  // The strawberry squid has a much smaller eye on the opposite side.
  if(form==16.&&point.z<0.){
   vec2 delta=(chart-vec2(.356,.5875))*vec2(1.,.64);
   if(length(delta)<.073&&normalSide<0.){
    pigmentRGB=mix(vec3(.012,.024,.035),vec3(.81,.23,.29),smoothstep(.022,.026,length(delta)));
   }
  }
  vec2 s=chart*vec2(162.,112.);
  float pores=sin(s.x*3.1416+.88*sin(s.y*3.1416))*cos(s.y*3.1416);
  float aa=1.-smoothstep(.22,1.62,fwidth(s.x));
  float gleam=pow(max(0.,dot(normalize(l+v),n)),31.);
  float rim=pow(1.-abs(dot(n,v)),3.);
  vec2 q=point.xy*7.6+point.z*2.8;
  float band=abs(sin(q.x+.83*beat+.7*sin(q.y))+.67*cos(q.y+.49*beat));
  float caustic=exp(-6.1*band)*sun*sun;
  float light=.55+.54*max(0.,dot(l,n))+.06*aa*pores+.28*caustic;
  vec3 ambient=mix(vec3(.16,.45,.75),vec3(.91,1.,1.),sun);
  vec3 col=pigmentRGB*light*ambient;
  col+=vec3(.41,.72,.81)*(.37*rim+gleam*(.32+.31*sun));
  col+=membrane*vec3(.097,.136,.121)*(.53+.47*sin(s.x+s.y));
  if(form==4.)col*=1.-.26*smoothstep(2.59,3.31,-point.z);
  if(form==11.){
   col=col*vec3(.64,.79,.87)+vec3(.012,.032,.053);
   // Countershading follows the body even in a bank. Keep fine highlights
   // off the eye and restore them only on the corneal reflection.
   float belly=1.-smoothstep(.478,.523,chart.y-.009*sin(chart.x*8.));
   float glints=pow(max(0.,dot(n,normalize(v+vec3(-.2,.78,.09)))),54.);
   col+=vec3(.083,.151,.185)*belly*(.66+.34*n.y);
   col+=vec3(.32,.69,.91)*(.43*glints+.15*rim)*(1.-belly*.63);
   float eye=length((chart-vec2(.139,.52969))*vec2(1.,.64));
   float aaEye=max(.0004,fwidth(eye));
   float iris=1.-smoothstep(.009,.011+aaEye,eye);
   vec3 glass=vec3(.003,.012,.024)+vec3(.31,.41,.45)*smoothstep(.006,.012,eye);
   glass+=vec3(.81,1.,1.)*(1.-smoothstep(.001,.002+aaEye,length((chart-vec2(.136,.535))*vec2(1.,.64))));
   col=mix(col,glass,iris);
  }
  if(form==12.)col*=.85+.25*sin(beat*2.4+chart.x*3.9);
  float opacityScale=1.;
  if(form>=13.){
   // Broad observation light fades into the blue. Photophores keep their own colour.
   float beam=exp(-dot(point.xy,point.xy)*.94);
   col=mix(col,pigmentRGB*(.49+.36*beam+.22*n.y),.69);
   float pulse=.55+.45*sin(beat*3.6-chart.x*19.);
   float lamps=smoothstep(.84,1.,pigmentRGB.g)*smoothstep(.75,1.,pigmentRGB.b);
   if(form==13.)lamps=smoothstep(.82,1.,pigmentRGB.r);
   if(form==16.){
    float blush=pow(.5+.5*cos(beat*2.47-17.*chart.x+2.6*chart.y),3.);
    float speck=smoothstep(.61,.84,pigmentRGB.g)*smoothstep(.69,.91,pigmentRGB.r);
    col+=speck*vec3(.82,.415,.165)*(.16+.91*blush);
    col+=vec3(.219,.075,.061)*rim*(.59+blush);
    if(chart.x<.31&&membrane>.5){
     float rings=pow(.5+.5*cos(238.*chart.x),3.);
     col=mix(col,vec3(.64,.173,.14)*(.51+.52*light)+vec3(.28,.149,.086)*rings,.68);
    }
    vec2 iris=(chart-vec2(.356,.5875))*vec2(1.,.64);
    float radius=length(iris);
    if(normalSide>0.&&radius<.069&&membrane<.5){
     float edge=smoothstep(.044,.058,radius)*(1.-smoothstep(.061,.069,radius));
     float streak=.73+.22*cos(atan(iris.y,iris.x)*53.);
     col+=edge*streak*vec3(.28,.47,.32)+vec3(.32,.49,.55)*gleam;
    }
   }
   if(form==18.){
    float path=(chart.x-.197)/.03;
    float line=.5-.015625-.0595*(1.-path*path/366.);
    vec2 q=vec2(.03*(fract(path+.5)-.5),.64*(chart.y-line));
    float track=smoothstep(-.6,0.,path)*(1.-smoothstep(17.,17.6,path));
    float shine=pow(.5+.5*cos(beat*3.1-chart.x*10.+point.x*2.7),4.);
    col+=vec3(.049,.57,.81)*exp(-length(q)*104.)*track*(.54+1.56*shine);
   }
   col+=lamps*mix(vec3(.095,.56,.79),vec3(.8,.56,.095),float(form==13.))*(.44+.56*pulse);
   if(form==14.)col+=vec3(.42,.69,.79)*pow(max(0.,dot(n,v)),17.)*.52;
   if(form==13.)opacityScale=.72;
  }
  vec3 sea=mix(vec3(.012,.071,.161),vec3(.034,.307,.395),sun);
  gl_FragColor=vec4(mix(col,sea,fog),opacity*opacityScale*(1.-.18*membrane));
 }`

// A toroidal braid, with a travelling change of heading. The camera slips
// through the opening. Fish closer to the lens peel away faster.
function curtain(compact:boolean,tap:T.Vector3){
 const geo=new T.InstancedBufferGeometry(),shape=silverside()
 geo.setIndex(shape.index)
 for(const [key,attr] of Object.entries(shape.attributes))geo.setAttribute(key,attr)
 const count=compact?960:2160
 geo.setAttribute('pack',seeds(count));geo.instanceCount=count
 const uniforms={beat:{value:0},offset:{value:0},center:{value:.5},ratio:{value:1},shoalTap:{value:tap},blue:{value:0}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,depthWrite:true,
 vertexShader:`
  uniform float beat,offset,ratio,center,blue;
  ${startle}
  ${blueTrack}
  attribute vec4 pack;
  varying vec3 tint;
  varying float power;
  mat2 rotate2(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  ${swimming}
  void blueShoal(){
   vec4 shark=blueTrack(offset,beat);
   // A left-moving ribbon crosses the shark. Each rank sees the bow
   // slightly later. After the tail passes the two streams braid together.
   float side=pack.y>.5?1.:-1.;
   float lane=abs(pack.y*2.-1.);
   float run=fract(pack.x-beat*(.058+.013*pack.z)-offset*.16);
   float x=run*1.36-.18;
   float ribbon=run*6.1+beat*.32+.57*pack.w;
   float course=x-shark.x;
   float size=min(1.45,2.04/ratio)*1.12/shark.z;
   float ahead=size*.54+.037-.14*pack.z;
   float open=1.-smoothstep(ahead-.062,ahead+.19,course);
   float close=1.-smoothstep(-size*.55-.37,-size*.55-.04,course);
   float surge=4.*open*(1.-open);
   float join=4.*close*(1.-close);
   float split=open*(1.-close);
   float mid=.606+.093*sin(ribbon)+.053*offset;
   float width=.016+.122*lane+.046*pack.w;
   float y=mix(mid,shark.y+.047*course,split)+side*(width+split*(.116+.065*pack.z)+.052*surge);
   x+=.06*surge+.038*join;
   float z=2.78+pack.z*8.8+.56*sin(ribbon*2.1)-.71*surge;
   vec3 at=vec3((x-.5)*ratio,center-y,-1.12)*z/1.12;
   vec3 kick=startle(at,beat,pack.w);
   at.xy+=kick.xy;
   float bank=side*(surge-.77*join);
   float pitch=atan(.39*cos(ribbon)/ratio)+bank*.89-4.*kick.y/z;
   float roll=.26*sin(beat*2.+pack.w+7.*run)+bank*1.02+kick.z;
   float yaw=.26*sin(ribbon)+.64*bank+.25*kick.z;
   float opacity=smoothstep(-1.,-.41,offset)*(1.-smoothstep(.53,1.13,offset));
   opacity*=(.86-.54*pack.z)*smoothstep(0.,.094,run)*(1.-smoothstep(.906,1.,run));
   float clarity=1.-smoothstep(1.82,11.6,z);
   vec3 p=swimFish(yaw,pitch,roll,clarity,opacity);
   float strip=sin(8.1*run-4.7*offset+beat*1.84+.7*pack.z);
   tint*=vec3(.59,.81,.93)*(.49+.72*clarity);
   tint+=vec3(.135,.226,.249)*smoothstep(.61,.998,strip)*clarity;
   tint+=vec3(.18,.33,.41)*clarity*(surge+.63*join+.56*kick.z);
   gl_Position=projectionMatrix*vec4(at+p*(.12+.133*pack.w)*min(1.,.54+.33*ratio),1.);
  }
  void main(){
   if(blue>.5){blueShoal();return;}
   float lane=floor(pack.y*5.);
   float a=pack.x*6.283185+beat*(.25+.032*lane)+lane*1.62;
   float spiral=sin(a*3.+lane*.82);
   float bend=smoothstep(.12,.89,offset);
   float part=smoothstep(.36+.14*pack.z,.84,offset);
   float z=4.9+lane*1.66+pack.w*2.7+1.15*spiral-6.4*bend;
   float ring=.62+lane*.22+1.21*pack.z+.23*spiral+2.7*part;
   vec2 xy=vec2(cos(a)*(.91+.56*ratio),sin(a))*ring;
   xy.x+=(.46-offset)*6.3;
   xy.y+=.53*sin(a*2.19+pack.w*.7+beat*.41);
   float yaw=sin(a+beat*.3)*.53+.69*part;
   float pitch=atan(-cos(a),sin(a));
   float light=.47+.39*sin(3.*a+beat*1.22);
   float alpha=smoothstep(0.,.31,offset)*(1.-smoothstep(.72,1.,offset))*smoothstep(.75,2.3,z);
   vec3 at=vec3(xy.x,xy.y+(center-.47)*z/1.12,-z);
   vec3 kick=startle(at,beat,pack.w);
   at.xy+=kick.xy;
   pitch+=5.*dot(kick.xy,vec2(sin(pitch),-cos(pitch)))/max(.8,z);
   float bank=light+3.14159*(1.-smoothstep(-.47,.47,sin(a)))+1.16*kick.z;
   vec3 p=swimFish(yaw+.62*kick.z,pitch,bank,1.-smoothstep(2.,14.,z),alpha);
   tint+=vec3(.14,.26,.28)*kick.z;
   gl_Position=projectionMatrix*vec4(at+p*(.24+.18*pack.y),1.);
  }`,fragmentShader:'varying vec3 tint;varying float power;'+scales})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false;mesh.visible=false
 mesh.name='İstavrit geçidi';mesh.renderOrder=8
 return {mesh,uniforms}
}

// A single instanced draw for the anemone. Rings are rooted on a convex
// foot, with current lag and lateral displacement increasing toward the tip.
function anemone(compact:boolean,tap:T.Vector3){
 const geo=new T.InstancedBufferGeometry()
 const v:number[]=[],idx:number[]=[]
 const sides=8,steps=16,count=compact?136:294
 for(let i=0;i<=steps;i++)for(let j=0;j<sides;j++){
  const a=j*2*Math.PI/sides
  // Concentrate the last four rings around the soft hemispherical tip.
  const height=i<=steps-4?.933*i/(steps-4):.933+.067*Math.sin((i-steps+4)*Math.PI/8)
  v.push(Math.cos(a),height,Math.sin(a))
  if(i){
   const k=i*sides+j,l=i*sides+(j+1)%sides
   idx.push(k-sides,l-sides,l,l,k,k-sides)
  }
 }
 geo.setIndex(idx)
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geo.setAttribute('pack',seeds(count));geo.instanceCount=count
 const uniforms={shoalTap:{value:tap},offset:{value:0},beat:{value:0},ratio:{value:1},center:{value:.5}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,vertexShader:`
  attribute vec4 pack;
  uniform float offset,beat,ratio,center;
  uniform vec3 shoalTap;
  varying vec3 color;
  varying float fade;
  void main(){
   float r=sqrt(pack.x);
   float angle=float(gl_InstanceID)*2.39996;
   vec2 dir=vec2(cos(angle),sin(angle));
   float s=position.y;
   float t=beat*1.14+dir.x*2.13+dir.y*1.89-.82*s;
   float cap=clamp((s-.933)/.067,0.,1.);
   float radius=(.017+.017*pack.z)*(.82+.14*s+.41*smoothstep(.76,.927,s))*sqrt(max(.0001,1.-cap*cap));
   float age=beat-shoalTap.z-.24-.27*r;
   float brush=(1.-smoothstep(.23,.68,length((shoalTap.xy-vec2(.61,.61))*vec2(ratio,1.))))*
    smoothstep(0.,.216,age)*(1.-smoothstep(.28,1.39,age));
   vec2 crossflow=dir*r*(.81+.26*s*s)+s*s*vec2(.118*sin(t)+.056*sin(t*2.3+pack.w),.093*cos(t));
   crossflow+=s*s*(.084*dir*brush+.026*vec2(sin(4.*s+t),cos(5.*s+t)));
   float z=3.42+crossflow.y+.24*offset;
   float y=1.19+.77*offset*offset;
   vec3 p=vec3(.15*ratio*z+(crossflow.x-.61*offset)*min(1.,ratio*1.43),(center-y)*z/1.12,-z);
   p.y+=.25*(1.-r*r)+s*(.61+.64*pack.w+.051*cos(t*1.52)-.156*brush);
   p.xz+=radius*position.xz;
   vec3 skin=mix(vec3(.042,.207,.171),vec3(.466,.737,.519),s*s);
   skin=mix(skin,vec3(.94,.633,.443),smoothstep(.79,.98,s)*(.45+.5*pack.y));
   color=skin*(.46+.17*position.z-.14*position.x+.37*s+.11*sin(t*2.6+pack.x));
   color*=vec3(.58,.83,.85)*(.63+.26*s+.21*cap);
   vec3 n=normalize(vec3(position.x*sqrt(1.-cap*cap),cap,position.z*sqrt(1.-cap*cap)));
   float glint=pow(max(0.,dot(n,normalize(vec3(-.33,.63,.72)))),9.);
   color+=vec3(.53,.77,.75)*(.52*glint+.133*cap+.079*(1.-abs(n.z)))*s;
   fade=1.-smoothstep(.65,1.,abs(offset));
   gl_Position=projectionMatrix*vec4(p,1.);
  }`,fragmentShader:`
  varying vec3 color;
  varying float fade;
  void main(){gl_FragColor=vec4(color,fade);}
 `})
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Denizşakayığı';mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=9
 return {mesh,uniforms}
}

export function sunlitPass(scene:T.Scene,software:boolean,wake:()=>void,{sightings,illustration,anatomy}:FieldKit,tap:T.Vector3){
 const swarm=curtain(software||innerWidth<700,tap)
 const fullCount=swarm.mesh.geometry.instanceCount
 const host=anemone(software||innerWidth<700,tap)
 scene.add(swarm.mesh,host.mesh)
 const size=[.68,1.02,1.06,.77,.83,.81,.79,.78,1.41,.83,1.51,2.04,1.42]
 const count=[96,16,3,29,3,3,6,4,11,7,6,1,3]
 const lane=[.625,.48,.65,.66,.54,.345,.525,.42,.47,.66,.44,.599,.439]
 const loader=new T.TextureLoader()
 // Some entries are handled by their own animated colony, swarm or bell.
 // All other encounters share the loft shader, including four twilight models.
 const twilight:Record<string,[number,number,number,number,number]>={
  tomopteris:[13,1.34,2,.32,.162],balta:[14,1.24,3,.39,.143],
  cilek:[16,1.84,1,.45,.181],
  kil:[18,1.09,47,.57,.181]
 }
 const shoals=sightings.filter(a=>a.phase<6||a.id in twilight).map(({phase,id,name},i)=>{
  const [form,length,instances,y,radius]=twilight[id]??[i,size[i],count[i],lane[i],[.226,.207,.192,.176,.156,.142,.124,.128,.152,.166,.185,.191,.213][i]]
  const uniforms={beat:{value:0},ratio:{value:1},center:{value:.5},offset:{value:0},
   gaze:{value:new T.Vector2()},form:{value:form},span:{value:length},lane:{value:y},
   shoalTap:{value:tap},sun:{value:1},pigment:{value:null as T.Texture|null}}
  const mat=new T.ShaderMaterial({uniforms,vertexShader:fishVertex,fragmentShader:fishFragment,
   side:T.DoubleSide,transparent:true,depthWrite:true})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(loft(id,instances,anatomy),mat)
  mesh.name=name;mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=10
  scene.add(mesh)
  return {phase,uniforms,mesh,id,radius}
 })
 return {warm:[swarm.mesh,shoals[0].mesh,host.mesh],update(p:number,t:number,ratio:number,center:number,look:number[],sun:number){
  const stage=p<1.65?0:p<2?1+(p-1.65)/.35:p
  const drift=(stage-2.796)/.187
  host.mesh.visible=Math.abs(drift)<1
  if(host.mesh.visible){
   const u=host.uniforms
   u.beat.value=t;u.offset.value=drift;u.center.value=center;u.ratio.value=ratio
  }
  const blue=(stage-5.288)/.191
  const crossing=blue> -1&&blue<1.13
  swarm.mesh.visible=crossing||(stage>1.405&&stage<1.986)
  if(swarm.mesh.visible){
   const u=swarm.uniforms
   swarm.mesh.geometry.instanceCount=crossing?Math.round(fullCount*.56):fullCount
   u.blue.value=crossing?1:0
   u.beat.value=t;u.offset.value=crossing?blue:(stage-1.405)/.581;u.ratio.value=ratio;u.center.value=center
  }
  for(const {mesh,phase,uniforms:u,id,radius} of shoals){
   const d=stage-phase
   if(Math.abs(d)<.78&&!u.pigment.value){
    const src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(illustration(id,true))
    u.pigment.value=loader.load(src,wake)
   }
   mesh.visible=Math.abs(d)<radius&&!!u.pigment.value?.image
   if(!mesh.visible)continue
   u.offset.value=d/radius;u.beat.value=t;u.center.value=center;u.ratio.value=ratio
   u.sun.value=sun;u.gaze.value.set(look[0],look[1])
  }
 }}
}
