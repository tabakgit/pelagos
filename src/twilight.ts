import * as T from 'three'
import {Sculpture} from './sculpture'

// A swimming colony made of repeated bells. Every bell, thread and local
// halo has its own depth, but shares the same centreline and travelling pulse.
const vertex=`
 attribute vec4 segment;
 uniform float seconds,phase,aspect,centerY,opacity;
 uniform vec2 gaze;
 uniform vec3 impact;
 varying vec3 part,pigment;
 varying float strength,spark;
 const float tau=6.2831853;
 vec3 path(float u,float t,float d,float narrow){
  float a=u*7.66+.58*sin(t*.54)+d*1.57;
  float x=mix((u-.5)*1.28,.238*sin(a-.99)+.14*(u-.5),narrow);
  float y=mix(.144*sin(a-.71)+.23*(u-.5),(u-.5)*1.26,narrow);
  float close=1.-smoothstep(.01,.382,abs(d));
  float dist=8.6-2.46*sin(a-1.4)+.61*cos(15.*u+t*.31)-d*3.;
  dist*=1.-.39*close;
  x*=1.+.37*close;
  y*=1.+.34*close;
  x+=d*.39+.03*cos(t*.38);
  y+=.46-d*1.23+.024*sin(t*.58+u*4.);
  return vec3(vec2(x*aspect,centerY-y)*dist/1.12+gaze*.73,-dist);
 }
 void main(){
  float u=segment.x,t=seconds,d=phase-6.526;
  float narrow=1.-smoothstep(.66,1.24,aspect);
  vec3 axis=path(u,t,d,narrow);
  vec3 dir=normalize(path(u+.002,t,d,narrow)-axis);
  vec3 side=normalize(cross(dir,vec3(0.,0.,1.)));
  vec3 front=cross(side,dir);
  float angle=segment.y*2.39996+t*.45+u*2.3;
  float beat=.5+.5*cos(t*2.68-27.*u);
  float radius=(.207+.041*beat)*mix(.62,1.,smoothstep(.42,1.48,aspect))*(.82+.29*segment.z);
  float fade=(.35+.65*smoothstep(0.,.19,u))*(1.-.68*smoothstep(.79,1.,u));
  float v=position.y,b=position.x;
  float kind=position.z;
  vec3 outwards=side*cos(angle)+front*sin(angle);
  vec3 radial=front*cos(angle)-side*sin(angle);
  vec3 p=axis;
  if(kind<.5){
   float arc=b*tau;
   float r=.59*pow(max(0.,sin(v*2.41)),.58)*(1.+.057*cos(8.*arc));
   r*=.83+.12*beat+.088*sin(3.*v+segment.w*2.);
   p+=radius*(dir*(.71-v*1.16)+outwards*(.15+.87*v)+r*(outwards*cos(arc)+radial*sin(arc)));
  }else if(kind<1.5){
   float j=floor(b);
   float w=(fract(b)-.5)*(.041-.027*v);
   float a=segment.w*11.+j*5.6;
   float l=v*(1.12+4.62*fract(a));
   p+=radius*(outwards*(.95+.45*l)+radial*(.24*sin(a)+v*.52*sin(a+t-2.9*l))
     -dir*(.56+.55*l+v*.32*sin(t*1.4-l*2.1))+side*w);
   p.y-=radius*l*.33;
  }else if(kind<2.5){
   p+=radius*outwards*.41;
   p.xy+=position.xy*radius*3.72;
  }else{
   p=path(u+v/108.,t,d,narrow)+side*b*radius*.045;
  }
  vec2 uv=vec2(.5,centerY)+axis.xy*vec2(1.12/aspect,-1.12)/(-axis.z);
  float distanceToTap=length((uv-impact.xy)*vec2(aspect,1.));
  float wave=exp(-abs(distanceToTap-(t-impact.z)*.52)*13.)*exp(-distanceToTap*1.5);
  float flow=fract(.29*t-u*1.42+d*.65);
  float pulse=exp(-abs(flow-.36)*9.)+.43*exp(-abs(flow-.52)*20.);
  spark=.187+.164*beat+.49*pulse+.97*wave;
  float violet=.5+.5*sin(u*17.73+t*.53);
  pigment=mix(vec3(.014,.89,.94),vec3(.35,.25,1.),violet);
  pigment=mix(pigment,vec3(.36,1.,.83),min(1.,wave+pulse));
  strength=opacity*fade*(.45+.51*smoothstep(-12.,-6.,axis.z));
  part=position;
  gl_Position=projectionMatrix*vec4(p,1.);
 }`
const fragment=`
 varying vec3 part,pigment;
 varying float strength,spark;
 void main(){
  float a=part.x,v=part.y;
  vec3 c=pigment;
  float light;
  if(part.z<.5){
   float vein=pow(.5+.5*cos(a*50.2655),9.);
   float seam=exp(-abs(v-.94)*41.);
   float core=exp(-abs(v-.275)*10.);
   float fleck=pow(.5+.5*cos(126.*a+v*4.),6.)*exp(-abs(v-.747)*33.);
   light=.092+.107*vein+.42*seam+.19*core+.54*fleck;
   c+=vec3(.32,.21,.19)*(seam+.65*vein+core);
  }else if(part.z<1.5){
   float knots=pow(.5+.5*cos(83.*v+a*3.),7.);
   light=(.53+1.12*knots)*(1.-v);
   c=mix(c,vec3(.95,.33,.18),knots*.54);
  }else if(part.z<2.5){
   float r=length(part.xy);
   light=.084*pow(max(0.,1.-r),2.5)+.28*exp(-88.*r*r);
  }else{
   light=.39;
   c+=vec3(.49,.29,.16);
  }
  gl_FragColor=vec4(c,light*strength*spark);
 }`

export function colony(impact:T.Vector3){
 const nodes:number[]=[],indices:number[]=[],attr:number[]=[]
 const random=new Sculpture()
 for(let k=0;k<109;k++)attr.push(k/108,k,random.roll(),random.roll())
 function strip(n:number,m:number,kind:number,offset=0){
  const start=nodes.length/3
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const a=i/n,b=j/m
   nodes.push(kind===1?offset+a*.999:kind===0?a:2*a-1,kind===2?2*b-1:b,kind)
   if(i===n||j===m)continue
   const k=start+i*(m+1)+j
   indices.push(k,k+1,k+m+1,k+1,k+m+2,k+m+1)
  }
 }
 strip(24,11,0)
 for(let i=0;i<3;i++)strip(1,34,1,i)
 strip(1,1,2)
 strip(1,2,3)
 const geometry=new T.InstancedBufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(nodes,3))
 geometry.setAttribute('segment',new T.InstancedBufferAttribute(new Float32Array(attr),4))
 geometry.setIndex(indices)
 geometry.instanceCount=attr.length/4
 const uniforms={seconds:{value:0},phase:{value:0},aspect:{value:1},centerY:{value:.5},opacity:{value:0},gaze:{value:new T.Vector2()},impact:{value:impact}}
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true})
 const mesh=new T.Mesh(geometry,material)
 mesh.name='Işık kolonisi'
 mesh.frustumCulled=false
 mesh.visible=false
 mesh.renderOrder=6
 return {mesh,uniforms}
}
