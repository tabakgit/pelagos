import {dermisGLSL} from './materials'
import {poolGLSL} from './refraction'
import {sharkGeometry} from './whaleshark'
import * as T from 'three'

const shared=`
 varying vec3 local,point,smoothN;
 varying vec2 coord;
 varying float kind;
 uniform float t;
`
const vertexShader=shared+`
 attribute vec3 extra;
 float tangent(float x,float clock){
  float f=smoothstep(-.55,.83,x);
  return (.018+.51*f*f)*sin(clock-3.89*min(x,.79))+
    .218*smoothstep(.714,.92,x)*sin(clock-4.93);
 }
 mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
  vec3 p=position;
  local=position;kind=extra.z;coord=extra.xy;
  float clock=1.684*t+.237*sin(.82*t)+.17*sin(.321*t);
  float breath=1.29*t+.36*sin(.57*t);
  if(kind<.5){
   float gulp=.5+.5*sin(breath);
   float mouth=1.-smoothstep(-.864,-.729,p.x);
   float lower=1.-smoothstep(-.035,.002,p.y);
   p.y+=mouth*(.015-.034*gulp)*lower;
   float flare=.5+.5*sin(breath-3.58-3.4*(p.x+.61));
   p.z+=sign(p.z)*extra.x*(.001+.008*flare);
   p.z*=1.+.024*flare*exp(-91.*(p.x+.563)*(p.x+.563));
   p.x+=.0047*extra.x*flare;
  }
  if(kind>5.5){
   float u=(p.x+(kind<6.5?.391:.109))/(kind<6.5?.132:.107);
   p.z+=.01*sin(kind*4.71+t*8.3-u*5.4)*smoothstep(.08,1.12,u);
   p.y-=.006*(1.+sin(t*1.84+kind*3.71+u));
  }
  if(kind==2.){
   float roll=.104*sin(clock*.63-.84*extra.x+1.42*sign(p.z));
   p.y+=roll*abs(p.z)*smoothstep(.0,.84,extra.x);
  }
  // Integrate the swimming spine in arc length so a tail beat does not
  // stretch the peduncle. The head and anterior trunk stay nearly rigid.
  float arc=max(.0,p.x+.55);
  vec2 spine=vec2(min(-.55,p.x),0.);
  for(int i=0;i<8;i++){
   float a=tangent(-.55+(float(i)+.5)*arc/8.,clock);
   spine+=vec2(cos(a),sin(a))*(arc/8.);
  }
  mat2 bank=turn(tangent(p.x,clock));
  p.xz=spine+bank*vec2(0.,p.z);
  vec3 n=normal;
  n.xz=bank*n.xz;
  smoothN=normalMatrix*n;
  point=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
 }`

const fragmentShader=shared+poolGLSL+dermisGLSL+`
 uniform float fog,mask,close,overhead;
 float mottles(vec2 uv,vec3 micro){
  vec2 q=uv*vec2(26.5,27.5);
  q+=vec2(.19*sin(.93*q.y)+.18*sin(.78*q.x+.35*q.y),.25*sin(.77*q.x+.21*q.y));
  q+=micro.xy*.074;
  vec2 cell=floor(q);
  float seed=dermHash(cell+11.11);
  vec2 offset=.395*(vec2(dermHash(cell),dermHash(cell-17.2))-.5);
  float r=length((fract(q)-.5+offset)*vec2(1.,.92+.22*seed));
  float size=.085+.104*seed+.029*micro.z+.017*sin(uv.x*82.+uv.y*107.);
  float aa=clamp(.4*length(fwidth(q)),.026,.224);
  float spot=1.-smoothstep(size-aa,size+aa+.017,r);
  float stripe=abs(fract((q.x+.1*sin(q.y*1.17))*.23)-.5);
  float bars=1.-smoothstep(.012,.041+aa*.24,stripe);
  float trail=1.-smoothstep(.014,.06+aa*.23,abs(fract(q.y*.246)-.5));
  return spot*(.44+.43*dermHash(cell+31.7))+.22*bars+.132*trail;
 }
 void main(){
  if(mask>.5){gl_FragColor=vec4(1.);return;}
  vec3 V=normalize(cameraPosition-point);
  vec3 face=normalize(cross(dFdx(point),dFdy(point)));
  vec3 N=normalize(smoothN);
  if(dot(face,V)<0.)face=-face;
  if(dot(N,V)<0.)N=-N;
  N=normalize(mix(N,face,.103));
  vec3 p=local;
  vec3 micro=hideDetail(p*4.35);
  // Directional texture in rest space. Fade detail below pixel size.
  vec2 axisUV=vec2(p.x-.08*p.z,p.y+.52*p.z);
  float resolved=close*(1.-smoothstep(.00054,.0023,length(fwidth(axisUV))));
  float grainLine=dermNoise(axisUV*vec2(185.,947.)+micro.z*1.63)-.5;
  float height=dot(micro,vec3(.0038,.0021,.00072))+.00034*grainLine*resolved;
  N=relief(N,point,height);
  float axis=mix(-.011,.035,smoothstep(-.94,.07,p.x));
  float a=atan(p.y-axis,abs(p.z)+.00001);
  float underside=1.-smoothstep(-.55,-.34,a+.052*sin(12.*p.x)+.061*micro.x);
  float lateral=p.x;
  float arc=(1.570796-a)*(.177-.096*smoothstep(.01,.732,p.x));
  vec2 uv=vec2(lateral,arc);
  vec2 planar=vec2(p.x,kind<1.5?p.y:abs(p.z));
  if(kind>.5)uv=planar;
  uv.x+=.008*sin(16.*uv.y+5.*uv.x);
  float spots=mottles(uv,micro);
  vec2 q=vec2(p.x-.52*p.z,p.y+.35*p.z);
  float grain=.47*dermNoise(q*31.)+.34*dermNoise(q*76.)+.19*dermNoise(q*159.);
  float belly=kind<.5?underside:(kind>1.5&&kind<2.5)?(.5-.5*sin(coord.y*6.283185))*.55:0.;
  float snout=kind<.5?1.-smoothstep(-.91,-.791,p.x):0.;
  float groove=kind<.5?coord.y:0.;
  float nostril=(1.-smoothstep(.51,1.,length((p.xy-vec2(-.846,.025))*vec2(107.,254.))))*smoothstep(.14,.17,abs(p.z));
  float eyeRing=1.-smoothstep(.011,.039,length((p.xy-vec2(-.78,.009))*vec2(.81,1.)));
  float aroundEye=eyeRing*smoothstep(.18,.204,abs(p.z));
  vec3 ink=mix(vec3(.043,.136,.19),vec3(.209,.319,.382),grain);
  ink*=1.+.23*micro.x+.16*micro.y;
  float contrast=(1.-.67*snout)*(1.-aroundEye)*(1.-.77*groove)*(1.-nostril);
  ink=mix(ink,vec3(.927,.916,.806),clamp(spots*contrast,0.,1.));
  ink=mix(ink,vec3(.715,.754,.712)*(.82+.31*grain),belly);
  float paleRim=snout*smoothstep(.015,.18,coord.y)*(1.-smoothstep(.29,.72,coord.y));
  ink=mix(ink,vec3(.717,.718,.634),paleRim*.75);
  ink*=1.+resolved*(.29*grainLine+.13*micro.z)+.082*micro.x;
  // Short, weathered marks and narrow folds following the gill arches.
  vec2 mark=vec2(p.x+.714,p.y-.021);
  float scars=abs(mark.y-.41*mark.x-.0014*sin(313.*p.x)-.002*micro.y);
  float scratch=(1.-smoothstep(.0003,.0017,scars))*(1.-smoothstep(.004,.031,abs(mark.x)));
  ink+=vec3(.16,.19,.16)*scratch*close;
  ink*=1.-.35*aroundEye;
  ink*=1.-.9*nostril;
  float jaw=1.-smoothstep(-.81,-.58,p.x);
  float lip=1.-smoothstep(.016,.051,abs(p.y+.032));
  float edgeLight=smoothstep(-.05,.45,-N.y);
  ink=mix(ink,vec3(.58,.624,.592),.42*jaw*lip*edgeLight);
  float pleat=kind<.5?max(.0,coord.x):0.;
  ink+=.054*pleat*vec3(.43,.88,1.);
  if(kind<.5){
   vec2 a=(vec2(p.x+.335,p.z+.047))*vec2(13.6,41.);
   vec2 b=(vec2(p.x+.059,p.z-.068))*vec2(16.,45.);
   float occlusion=exp(-dot(a,a))+exp(-dot(b,b));
   ink*=1.-.57*occlusion*belly;
   float finRoot=length((p.xy-vec2(-.286,-.052))*vec2(5.6,16.));
   ink*=1.-.37*exp(-finRoot*finRoot)*smoothstep(.06,.14,abs(p.z));
  }

  vec3 L=normalize(vec3(-.29,.933,.223));
  float diffuse=clamp(.461+.54*dot(N,L),0.,1.);
  float rim=pow(1.-clamp(dot(V,N),0.,1.),3.);
  vec3 receiver=vec3(point.xy,-point.z);
  float field=min(4.,irradiance(receiver,1.15));
  float spread=min(3.,irradiance(receiver,2.42));
  float glimmer=smoothstep(1.12,4.,field);
  float up=clamp(N.y,0.,1.);
  vec3 col=ink*vec3(.666,.863,.967)*(.51+.74*diffuse)*(.878+.122*spread);
  col+=vec3(.032,.118,.145)*pow(up,2.)+vec3(.151,.371,.423)*glimmer*diffuse*diffuse;
  col+=vec3(.131,.321,.385)*rim*(.32+.68*diffuse);
  col+=vec3(.302,.598,.666)*wetHighlight(N,V,L,.382+.096*micro.y)*(.57+.47*field);
  col+=vec3(.049,.126,.15)*edgeLight*(.42+.58*jaw);
  float throat=kind<.5?1.-smoothstep(-.738,-.703,p.x):0.;
  vec3 lining=mix(vec3(.108,.095,.093),vec3(.014,.022,.034),smoothstep(.55,.978,groove));
  float folds=abs(sin(93.*p.z+.27*sin(141.*p.x)));
  lining+=vec3(.081,.106,.109)*folds*folds*(1.-smoothstep(.61,.945,groove));
  col=mix(col,mix(vec3(.008,.028,.041),lining,throat),smoothstep(.061,.91,groove));
  if(kind>2.5&&kind<5.5){
   // A dark pupil below a convex cornea, reflecting the moving surface.
   vec2 iris=(p.xy-vec2(-.781,.009))*vec2(102.,116.);
   float radius=length(iris);
   float radial=sin(atan(iris.y,iris.x)*52.+micro.x*8.);
   vec3 R=reflect(-V,normalize(smoothN));
   float ripple=dermNoise(R.xz*9.+t*.41)+.5*dermNoise(R.xz*28.-t*.81);
   float sky=smoothstep(.41,.91,R.y+.16*ripple);
   float pointLight=pow(max(.0,dot(R,normalize(vec3(-.34,.79,.49)))),96.);
   vec3 lens=mix(vec3(.003,.011,.016),vec3(.184,.139,.087)*(.82+.18*radial),smoothstep(.57,.69,radius));
   lens*=1.-.71*smoothstep(.82,1.,radius);
   lens+=vec3(.102,.237,.316)*sky*(.42+.62*ripple)+vec3(.85,.98,1.)*pointLight;
   vec3 socket=vec3(.055,.107,.124)*(.72+.46*diffuse+micro.y*.35);
   col=kind<3.5?socket:mix(lens,socket,smoothstep(.942,1.1,radius));
  }
  // Backlit flanks still pick up diffuse light from the water below.
  float scatter=pow(max(0.,1.-dot(N,V)),2.15);
  vec3 transmitted=vec3(.075,.51,.67)*scatter*(.48+.52*up);
  col=mix(col,col*vec3(.21,.385,.445)+transmitted+vec3(.004,.034,.051),overhead);
  if(kind>5.5){
   float u=coord.x;
   float side=abs(sin(6.283185*coord.y));
   float bellySide=cos(6.283185*coord.y);
   float band=smoothstep(.66,.855,side)*(1.-smoothstep(.5,.99,u));
   vec3 silver=mix(vec3(.042,.103,.131),vec3(.221,.318,.354),smoothstep(-.96,.45,bellySide));
   col=mix(silver,vec3(.014,.052,.074),.84*band);
   float stripe=abs(bellySide-.54);
   col+=vec3(.089,.122,.126)*(1.-smoothstep(.025,.12,stripe))*smoothstep(.04,.17,u);
   float gill=abs(u-.204-.031*bellySide);
   col*=1.-.31*(1.-smoothstep(.001,.012,gill));
   vec2 eyePos=vec2(u-.138,(bellySide+.036)*.068);
   float eye=length(eyePos);
   col+=vec3(.23,.228,.183)*(1.-smoothstep(.016,.021,eye));
   col=mix(vec3(.002,.011,.015),col,smoothstep(.012,.016,eye));
   col+=.47*exp(-1.1e5*dot(eyePos+.004,eyePos+.004));
   if(fract(kind+.01)>.125)col=vec3(.058,.115,.146)*(.92+.22*cos(34.*coord.x));
   col*=.64+.38*diffuse+.19*micro.y;
   col+=vec3(.038,.086,.111)*pow(1.-abs(dot(N,V)),2.);
  }
  vec3 ext=exp(-vec3(.109,.054,.032)*max(0.,length(cameraPosition-point)-4.6));
  col=mix(vec3(.009,.222,.319),col,ext);
  gl_FragColor=vec4(mix(col,vec3(.023,.269,.365),.031+.41*fog),1.);
 }`


// A sparse cloud in the feeding current. End the paths behind the lip,
// with no connection to the far-field marine snow.
export function plankton(clock:T.IUniform<number>,feeding?:T.IUniform<number>){
 const geometry=new T.BufferGeometry()
 const count=feeding?490:820
 let seed=79261
 const marks=Float32Array.from({length:count*3},()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 })
 geometry.setAttribute('position',new T.BufferAttribute(marks,3))
 const material=new T.ShaderMaterial({
  uniforms:{t:clock,feeding:feeding??{value:-1}},
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`
   uniform float t,feeding;
   varying float opacity;
   void main(){
    float breath=1.29*t+.36*sin(.57*t);
    float gulp=.5+.5*sin(breath);
    float age=fract(position.x+t*(.142+.074*position.z)-.038*cos(breath));
    float dist=1.-age;
    float theta=position.y*6.283185;
    float r=sqrt(position.z);
    float s=dist*(.77+.23*age);
    float spread=smoothstep(.0,.71,s);
    float y=(.016+.011*gulp+.167*spread)*r*cos(theta);
    float z=(.121+.198*spread)*r*sin(theta);
    vec3 p=vec3(-.892-.736*dist*(1.+age*.45),y-.015-.012*gulp,z);
    p.y+=.027*sin(5.*theta+t*1.26)*spread;
    p.z+=.062*spread*sin(7.*dist+t*.69+theta);
    if(feeding>=0.){
     float vortex=feeding*(1.-smoothstep(.0,.68,dist));
     float a=vortex*(.8+1.41*position.z);
     p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;
     p.x+=.158;
     p.y=p.y*1.29+.031;
     p.z*=1.23;
    }
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    float size=fract(position.x*198.37);
    gl_PointSize=clamp((7.+17.*size)/max(1.,-eye.z),1.,4.);
    opacity=(.094+.38*size*size)*smoothstep(.0,.49,age)*(1.-smoothstep(.89,.978,age));
    if(feeding>=0.)opacity*=feeding*.71;
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){
    vec2 d=gl_PointCoord*2.-1.;
    gl_FragColor=vec4(.687,.89,.98,opacity*exp(-dot(d,d)*3.1));
   }`
 })
 const cloud=new T.Points(geometry,material)
 cloud.frustumCulled=false
 cloud.renderOrder=4
 return cloud
}

export function makeShark(pool:{lightCenter:T.IUniform<T.Vector2>,lightPool:T.IUniform<T.Texture>}){
 const anchor=new T.Vector3()
 const uniforms={...pool,t:{value:0},fog:{value:0},mask:{value:0},close:{value:0},overhead:{value:0}}
 const mesh=new T.Mesh(sharkGeometry(),new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader,side:T.DoubleSide
 }))
 mesh.add(plankton(uniforms.t))
 mesh.name='Rhincodon typus'
 mesh.frustumCulled=false
 mesh.renderOrder=2
 function update(p:number,t:number,cam:T.PerspectiveCamera,look:number[],center:number){
  mesh.visible=p>1.865&&p<2.516
  if(!mesh.visible)return
  const step=(a:number,b:number)=>T.MathUtils.smoothstep(p,a,b)
  const near=step(1.865,2.004),mobile=cam.aspect<1.1
  // Keep the animal at a fixed scale. Move the lens target along the
  // spine, from the eye to the caudal keel, while turning under the fin.
  const track=step(2.025,2.175),approach=step(2.058,2.235)
  const bank=step(2.163,2.326),leave=step(2.384,2.514)
  const compact=1-T.MathUtils.smoothstep(cam.aspect,.51,1.36)
  const size=Math.min(4.22,cam.aspect*(mobile?3.82:2.45))
  const wide=9.86+8*(1-near)+.19*Math.cos(.46*t)
  const fill=1.12*size/wide
  const peak=1.88-.89*compact
  const projected=fill+(peak-fill)*approach-.36*leave
  const dist=size*1.12/projected
  const x=((mobile?0:.182)+(1-near)*.41)*(1-track)+.009*Math.sin(t*.54)-.047*bank
  const y=(mobile?.291:.474)+(1-near)*.93+track*(mobile?.195:.039)-.122*bank-.052*leave+.011*Math.sin(t*.76)
  const focus=-.714*track+1.211*step(2.158,2.471)+(1.43-.54*compact)*leave
  const yaw=.581+.14*look[0]+.055*Math.sin(t*.81)-.19*track-.478*bank-.064*leave
  const roll=.207-.19*look[1]+.041*Math.sin(.75*t)-.29*track-1.15*bank+.31*leave
  mesh.rotation.set(roll,yaw,.093+.035*Math.cos(t*.52)-.214*bank+.367*leave,'ZXY')
  mesh.scale.setScalar(size)
  anchor.set(focus*size,0,0).applyQuaternion(mesh.quaternion)
  mesh.position.set(cam.position.x+x*cam.aspect*dist/1.12,cam.position.y+(center-y)*dist/1.12,cam.position.z-dist).sub(anchor)
  uniforms.close.value=approach*(1-leave)
  uniforms.overhead.value=bank*(1-leave*.63)
  uniforms.t.value=t
  uniforms.fog.value=1-near
 }
 return {mesh,update}
}
