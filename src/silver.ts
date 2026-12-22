import * as T from 'three'

// One indexed body for the whole school. The local nose is -X, +Y is dorsal.
export function silverside(detail=false){
 const xyz:number[]=[],tri:number[]=[],membrane:number[]=[]
 const rings=[
  [-.504,.003,.009,.009],[-.45,.008,.048,.036],[-.344,.006,.082,.061],
  [-.216,.003,.098,.072],[-.043,.005,.093,.066],[.112,.004,.071,.046],
  [.27,.002,.038,.029],[.361,0,.016,.014],[.401,0,.021,.008]
 ]
 const sides=detail?16:8
 for(const [x,y,h,w] of rings){
  const start=xyz.length/3
  for(let i=0;i<sides;i++){
   const a=i*Math.PI*2/sides
   xyz.push(x,y+Math.cos(a)*h,Math.sin(a)*w)
   membrane.push(0)
   if(!start)continue
   const b=start+i,c=start+(i+1)%sides
   tri.push(b-sides,c-sides,b,b,c-sides,c)
  }
 }
 for(let i=1;i<sides-1;i++)tri.push(0,i+1,i)
 function fin(points:number[][]){
  const j=xyz.length/3
  for(const p of points){xyz.push(...p);membrane.push(1)}
  for(let i=2;i<points.length;i++)tri.push(j,j+i-1,j+i)
 }
 for(const sign of [-1,1]){
  fin([[.37,0,0],[.381,.018*sign,0],[.545,.116*sign,0],[.522,.067*sign,0],[.454,0,0]])
  fin([[-.282,-.009,sign*.069],[-.24,-.041,sign*.065],[-.087,-.059,sign*.124]])
 }
 fin([[-.105,.092,0],[-.041,.153,0],[.031,.104,0],[.112,.067,0]])
 fin([[.084,-.063,0],[.231,-.083,0],[.211,-.04,0]])
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('membrane',new T.Float32BufferAttribute(membrane,1))
 geo.setIndex(tri)
 geo.computeVertexNormals()
 return geo
}

// The reaction travels in the image plane, but displacements are in view
// space. Keep the camera's off-axis horizon and zoom in the projection.
export const startle=`
 uniform vec3 shoalTap;
 vec3 startle(vec3 at,float clock,float seed){
  float elapsed=clock-shoalTap.z;
  if(elapsed<0.||elapsed>2.35)return vec3(0.);
  float distanceEye=max(.8,-at.z);
  vec4 clip=projectionMatrix*vec4(at,1.);
  vec2 delta=(.5+.5*clip.xy/distanceEye-vec2(shoalTap.x,1.-shoalTap.y))*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);
  float r=length(delta);
  float age=elapsed-1.17*r-.011*distanceEye-.078*seed;
  float force=(1.-smoothstep(.055,.454,r))*smoothstep(0.,.174,age)*(1.-smoothstep(.23,1.31,age));
  vec2 escape=delta/max(r,.022);
  escape+=vec2(-escape.y,escape.x)*(.68*age-.13);
  return vec3(escape*distanceEye*.164*force,force);
 }
`

export const swimming=`
 attribute float membrane;
 varying vec3 local;
 varying vec2 finish;
 vec3 swimFish(float yaw,float incline,float roll,float clarity,float strength){
  local=position;
  float tail=smoothstep(-.29,.57,position.x);
  float cycle=beat*(8.8+pack.w*2.7)+pack.x*51.;
  float coast=.5+.5*sin(.19*cycle+pack.y*9.);
  float pulse=cycle+1.4*coast-position.x*6.;
  float drive=.69+.33*coast+.19*min(1.,abs(yaw));
  vec3 p=position;
  p.z+=drive*sin(pulse)*(.008+tail*tail*.119);
  p.z+=.068*clamp(yaw,-1.,1.)*tail*tail;
  p.z+=membrane*position.z*.16*sin(cycle*.53);
  p.x-=.049*tail*tail*sin(pulse)*sin(pulse);
  vec3 n=normal;
  n.xz=rotate2(-.49*drive*tail*cos(pulse))*n.xz;
  n.yz=rotate2(roll)*n.yz;
  p.yz=rotate2(roll)*p.yz;
  p.xz=rotate2(yaw)*p.xz;
  n.xz=rotate2(yaw)*n.xz;
  p.xy=rotate2(incline)*p.xy;
  n.xy=rotate2(incline)*n.xy;
  // A turning wave travels through the school, bringing adjacent flanks
  // into the light together. Let the belly catch diffuse light throughout.
  float gleam=pow(max(0.,dot(n,normalize(vec3(-.21,.48,.864)))),23.);
  float light=.48+.52*n.y;
  float belly=1.-smoothstep(-.076,.045,position.y);
  float flank=.55+.45*abs(n.z);
  float sheen=(.049+.14*light+.24*belly+.49*gleam)*flank;
  tint=vec3(.005,.04,.075)+vec3(.423,.722,.834)*sheen*(.34+.66*clarity);
  tint+=vec3(.11,.188,.19)*belly*clarity;
  finish=vec2(clarity,membrane);
  power=strength;
  return p;
 }
`
export const scales=`
 varying vec3 local;
 varying vec2 finish;
 void main(){
  vec3 color=tint;
  float aa=max(.001,fwidth(local.y));
  float focus=(1.-smoothstep(.015,.048,aa))*finish.x;
  float line=1.-smoothstep(.003,.006+aa,abs(local.y-.004-.006*cos(5.*local.x)));
  float gill=abs(local.x+.282+4.9*local.y*local.y);
  float cap=1.-smoothstep(.001,.006+aa,gill);
  vec2 eye=local.xy-vec2(-.388,.02);
  float pupil=length(eye);
  color+=focus*vec3(.22,.29,.3)*line*smoothstep(-.27,-.21,local.x);
  color*=1.-.52*focus*cap;
  color+=vec3(.24,.34,.31)*focus*(1.-smoothstep(.022,.026+aa,pupil));
  color=mix(color,vec3(.001,.008,.016),focus*(1.-smoothstep(.015,.017+aa,pupil)));
  color+=vec3(.38,.52,.56)*focus*(1.-smoothstep(.003,.005+aa,length(eye+vec2(.006,-.007))));
  if(!gl_FrontFacing&&finish.y<.5)discard;
  float rays=sin(147.*local.y+49.*local.x);
  color+=vec3(.059,.092,.099)*focus*finish.y*rays;
  color+=vec3(.07,.126,.144)*focus*exp(-abs(local.y-.032)*131.)*smoothstep(-.27,-.16,local.x);
  gl_FragColor=vec4(color,power*(1.-.23*finish.y));
 }
`
