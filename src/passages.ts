import {silverside,swimming,scales,startle} from './silver'
import {raySurface} from './mobula'
import * as T from 'three'
import {Sculpture} from './sculpture'
import {crown} from './crown'
import {colony} from './twilight'

// Camera-space shoals. Each draw uses a single indexed template, with a stable
// seed per animal. The camera moves through the formation in either direction.
const header=`
attribute vec4 pack;
uniform float beat,offset,ratio,visibility;
uniform vec2 gaze;
varying vec3 tint;
varying float power;
const float tau=6.283185;
mat2 rotate2(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
`

function drifting(base:T.BufferGeometry,records:number[],vs:string,fs:string,glow=false){
 const geo=new T.InstancedBufferGeometry()
 geo.setIndex(base.index)
 for(const [name,a] of Object.entries(base.attributes))geo.setAttribute(name,a)
 geo.setAttribute('pack',new T.InstancedBufferAttribute(new Float32Array(records),4))
 geo.instanceCount=records.length/4
 const uniforms={beat:{value:0},ratio:{value:1},offset:{value:0},visibility:{value:0},gaze:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({vertexShader:header+vs,fragmentShader:`
 varying vec3 tint;
 varying float power;
 `+fs,side:T.DoubleSide,uniforms,transparent:true,depthWrite:false,blending:glow?T.AdditiveBlending:T.NormalBlending})
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false
 mesh.visible=false
 mesh.renderOrder=glow?4:3
 return {mesh,uniforms}
}

// Draw the furthest instances first so nearer fish cover the distant ones.
function school(count:number,vs:string){
 const rng=new Sculpture(),attrs=[]
 for(let i=0;i<count;i++)attrs.push(rng.roll(),rng.roll(),1-(i+rng.roll())/count,rng.roll())
 const batch=drifting(silverside(),attrs,startle+swimming+vs,scales)
 batch.mesh.material.uniforms.shoalTap={value:new T.Vector3(0,0,-20)}
 batch.mesh.material.forceSinglePass=true
 return batch
}

export function coastalShoal(escort=false){
 const {mesh,uniforms:u}=school(escort?96:156,`
 uniform float screenY,escort;
 void main(){
  float z=12.+pack.z*21.;
  float lane=floor(pack.w*3.);
  float x=(fract(pack.x-beat*(.025+.004*lane))-.5)*1.41;
  float a=x*7.2+beat*.186+lane*.54;
  float y=(pack.y-.5)*.131+.097*sin(a)+.071*lane+.123*cos(offset*2.93)+.089;
  float pitch=atan(.42*cos(a)/ratio);
  float bank=sin(a+beat*1.18+pack.y*.88);
  float len=.365+.46*fract(pack.w*3.);
  if(escort>.5){
   // The near ranks peel around the bow first. More distant ranks rise
   // behind the caudal fin, then gather above the reef.
   float side=pack.y<.51?-1.:1.;
   float laneY=fract(pack.y*1.96)-.5;
   float wave=pack.x-.5;
   float response=2.083+.088*pack.x+.067*pack.z;
   float split=smoothstep(response,response+.137,offset);
   float surge=sin(split*3.14159);
   float rejoin=smoothstep(2.37,2.686,offset);
   float run=smoothstep(2.012,2.564,offset);
   float swim=.032*sin(beat*.73+wave*4.+pack.z*1.36);
   float drift=sin(beat*.4+wave*3.6+pack.w*.64);
   float narrow=1.-smoothstep(.57,1.15,ratio);
   float h=.497+.12*side+laneY*.125+.083*wave+swim;
   h-=narrow*(.209+.033*side)*(1.-smoothstep(2.052,2.157,offset));
   h+=side*(.205*split+.103*surge+.157*laneY*split);
   h=mix(h,.47+.211*side-.18*wave+.03*drift+.124*laneY,rejoin);
   float sx=.636+.393*wave+.054*(pack.z-.5)-.314*run+.046*drift;
   sx+=.227*wave*split+.079*side*surge;
   sx=mix(sx,.5+.318*side+.28*wave+.032*drift-.073*rejoin,rejoin);
   z=3.28+pack.z*7.6+rejoin*10.2-1.19*surge;
   x=(sx-.5)/1.12;
   y=(screenY-h)/1.12;
   len=(.121+.142*fract(pack.w*3.))*(1.+.63*rejoin);
   pitch=.168+.116*drift+side*surge*.98-.47*side*sin(3.14159*rejoin);
   bank=sin(beat*1.36+wave*5.+pack.z)+side*.8*surge;
  }
  vec3 at=vec3(x*ratio*z,y*z,-z);
  vec3 kick=startle(at,beat,pack.w);
  at.xy+=kick.xy;
  bank+=kick.z*(pack.y-.5)*2.1;
  pitch-=4.7*kick.y/z;
  vec3 p=swimFish(bank*.48,pitch+.076*sin(pack.x*77.+beat),.74*bank,1.-pack.z,visibility);
  tint+=vec3(.12,.23,.26)*kick.z*(1.-pack.z);
  p*=len*min(1.,.59+.33*ratio);
  gl_Position=projectionMatrix*vec4(p+at,1.);
 }`)
 const screenY={value:.5}
 Object.assign(mesh.material.uniforms,{screenY,escort:{value:escort?1:0}})
 return {mesh,uniforms:{clock:u.beat,stage:u.offset,ratio:u.ratio,fade:u.visibility,screenY}}
}

function shoal(){
 return school(1920,`
 void main(){
  float time=beat*.215+offset*.92;
  float z=6.+pack.z*26.-offset*6.1;
  float a=pack.x*tau+time*(.69+.74*pack.y)+pack.z*1.83;
  float edge=pow(pack.y,1.54);
  float snug=.33+.18*edge+.094*pack.z+.049*sin(2.*a+2.*pack.z+time);
  float k=1.+.12*offset;
  vec2 radii=vec2((.43+.25*edge)*ratio,snug);
  float scale=k*(.94+pack.w*.16)*(.92+.19*cos(pack.z*6.+offset));
  vec2 path=radii*vec2(cos(a),sin(a))*scale;
  path+=vec2(.05*sin(pack.z*4.+time),.034*cos(pack.z*10.+time)+.13*offset);
  float arc=atan(cos(a)*radii.y,-sin(a)*radii.x);
  float dist=max(2.9,z);
  float outer=smoothstep(.215,.382,length(path/vec2(ratio,1.)));
  float clarity=1.-smoothstep(6.,31.,z);
  float opacity=visibility*(.25+.71*clarity)*outer*smoothstep(2.9,5.5,z);
  float roll=.68*sin(a*3.+pack.z*6.+beat*1.7+.6*pack.w);
  float yaw=.69*sin(a*2.+pack.z*6.)+.24*roll;
  float turn=arc+3.14159+.085*sin(beat*2.+pack.z*30.);
  // Roll through the side turns so the dorsal fin faces up on both legs.
  roll+=3.14159*(1.-smoothstep(-.48,.48,sin(a)));
  vec3 at=vec3(path*dist*.893+gaze*.71,-dist);
  vec3 kick=startle(at,beat,pack.w);
  at.xy+=kick.xy;
  turn+=5.*dot(kick.xy,vec2(sin(turn),-cos(turn)))/dist;
  vec3 fish=swimFish(yaw+.68*kick.z,turn,roll+1.24*kick.z,clarity,opacity);
  tint+=vec3(.09,.24,.32)*kick.z*clarity;
  fish*=(.217+.46*pack.w)*min(1.,.54+.32*ratio);
  vec3 p=fish+at;
  gl_Position=projectionMatrix*vec4(p,1.);
 }`)
}

// Bells, oral arms, thin marginal tentacles and scattered light use the same
// local pulse and current, so filaments stay attached as the bell contracts.
const swim=`
uniform vec3 tap;
uniform float centerY;
varying vec3 part;
varying float impulse;
varying float phaseShift;
void main(){
 float a=position.x, v=position.y, kind=position.z;
 float t=beat*(.79+.39*fract(pack.w*8.))+pack.y*21.;
 float z=pack.z-3.6*offset;
 float pulse=.5+.5*cos(t*1.85+.51*sin(t*1.85));
 phaseShift=t*1.85;
 float r=.87+.156*pulse;
 float lengthScale=.88+.16*(1.-pulse);
 float hue=fract(pack.z*2.4);
 vec3 body;
 if(kind<.5){
  float angle=v*1.76;
  float radius=r*sin(angle)*(1.+.034*sin(15.*a)*v*v);
  body=vec3(cos(a)*radius,lengthScale*cos(angle)*.94+.043*sin(24.*a)*pow(v,6.),sin(a)*radius);
 }else if(kind<1.5){
  float id=floor(a);
  float side=fract(a)-.5;
  float oral=step(11.5,id);
  float b=id*2.39996;
  float extent=1.1+1.78*fract(id*.71+pack.z);
  float u=v*extent;
  float w=side*mix(.016,.24,oral)*(1.-v*.87);
  float rad=mix(.981*r,.295,oral)*(1.-.54*v);
  body=vec3(cos(b)*rad,-.176*lengthScale-u,sin(b)*rad);
  body.x+=v*(.48*sin(t-2.6*u)+.17*cos(b+4.6*u+t)+.52)+.056*oral*sin(19.*u+id+t)+w;
  body.z+=v*.24*cos(u*3.+t+b);
 }else body=vec3(position.xy*2.6,0.);
 float size=pack.w*min(1.,.34+ratio*.52);
 body.xy=rotate2(.24*sin(t*.54+pack.z)-offset*.13)*body.xy;
 vec2 path=pack.xy*vec2(ratio,1.);
 path.y+=.035*sin(t)+offset*(.22+3.3/pack.z)+.023*cos(beat*.31+pack.z);
 path.x+=.039*sin(t*.52)+.065*offset;
 float d=max(2.6,z);
 vec3 p=vec3(path*d*.893+gaze*.92,-d)+body*size;
 float dim=smoothstep(.14,.435,length(path/vec2(ratio,1.)));
 dim*=mix(.13+.87*smoothstep(.08,.298,abs(path.y)),1.,smoothstep(.55,1.1,ratio));
 power=visibility*(.32+.68*(1.-smoothstep(9.,32.,z)))*(.11+.89*dim)*smoothstep(2.6,4.,z);
 tint=mix(vec3(.085,.76,1.),vec3(.71,.29,.99),smoothstep(.22,.82,hue));
 if(hue>.92)tint=vec3(1.,.387,.455);
 vec2 screen=vec2(.5,centerY)+vec2(1.,-1.)*(path+gaze*1.03/d)/vec2(ratio,1.);
 float lag=(beat-tap.z)-length((screen-tap.xy)*vec2(ratio,1.))*1.87;
 impulse=smoothstep(-.11,.087,lag)*(1.-smoothstep(.087,1.21,lag));
 float shimmer=pow(.5+.5*cos(t*2.16-1.34*v+offset*4.),4.);
 tint=mix(tint,vec3(.23,.97,.89),impulse*.79);
 power*=.52+.73*shimmer+.84*impulse;
 tint+=vec3(.07,.24,.17)*shimmer;
 part=position;
 gl_Position=projectionMatrix*vec4(p,1.);
}`
function medusae(impact:T.Vector3){
 const rng=new Sculpture(),pods=[]
 for(let j=0;j<48;j++){
  const side=j%2?-1:1
  pods.push(side*(.179+.397*rng.roll()),rng.roll()*1.32-.61,13+rng.roll()*21,.35+rng.roll()*.8)
 }
 pods.push(-.354,.16,8.48,1.08, .39,-.116,7.84,1.19,.268,.308,11.78,.62,-.18,-.356,11.36,.74,-.476,-.34,6.77,.37)
 const xyz:number[]=[],indices:number[]=[]
 function strip(cols:number,rows:number,write:(a:number,b:number)=>void){
  const first=xyz.length/3
  for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
   write(i/cols,j/rows)
   if(i===cols||j===rows)continue
   const k=first+i*(rows+1)+j
   indices.push(k,k+1,k+rows+2,k,k+rows+2,k+rows+1)
  }
 }
 strip(68,18,(a,b)=>xyz.push(a*Math.PI*2,b,0))
 for(let i=0;i<18;i++)strip(1,39,(a,b)=>xyz.push(i+a*.99,b,1))
 strip(1,1,(a,b)=>xyz.push(a*2-1,b*2-1,2))
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(indices)
 const batch=drifting(geo,pods,swim,`
 varying vec3 part;
 varying float impulse;
 varying float phaseShift;
 void main(){
  vec3 color=tint;
  float weight;
  if(part.z<.5){
   float a=part.x,v=part.y;
   float vein=pow(.5+.5*cos(a*12.+.43*sin(v*7.)),17.);
   float thread=pow(.5+.5*cos(a*48.+sin(v*13.)),10.);
   float flash=exp(-abs(v-.949)*73.)+.33*exp(-abs(v-.867)*96.);
   float rosette=pow(.5+.5*cos(a*4.),4.)*exp(-abs(v-.367)*9.);
   float lace=pow(.5+.5*sin(a*97.+v*6.),5.)*smoothstep(.81,.87,v);
   float emission=pow(.5+.5*sin(8.*a-2.*phaseShift+v*2.),4.);
   float lips=exp(-abs(v-.967)*19.);
   float arc=pow(.5+.5*cos(4.*a+.36*sin(7.*v)),12.);
   weight=.084+vein*.197+thread*.059+flash*.62+rosette*.46+lace*.38;
   weight+=lips*emission*(.61+.61*impulse)+.17*arc;
   color+=vec3(.48,.89,.89)*impulse*emission;
   color+=vec3(.4,.32,.24)*(vein+flash+.4*lace);
  }else if(part.z<1.5){
   float w=fract(part.x);
   float fil=step(12.,part.x);
   weight=(.46-.21*fil+fil*.23*sin(part.y*51.+part.x*9.))*(1.-part.y);
   weight*=.54+.46*sin(w*3.14);
  }else weight=(.38+.33*impulse)*pow(max(0.,1.-length(part.xy)),2.24);
  gl_FragColor=vec4(color,weight*power);
 }`,true)
 Object.assign(batch.mesh.material.uniforms,{tap:{value:impact},centerY:{value:.5}})
 batch.mesh.material.uniforms.shoalTap={value:new T.Vector3(0,0,-20)}
 batch.mesh.material.forceSinglePass=true
 return batch
}

// Smaller rays travel behind the main manta, each following its own glide.
function squadron(){
 const xyz:number[]=[],indices:number[]=[]
 // A coarser version of the same planform, with a forked snout and tail.
 for(let i=0;i<=48;i++)for(let j=0;j<=12;j++){
  const z=(i/48-.5)*3.4
  const point=raySurface(z,j/12,true)
  xyz.push(...point)
  if(i===48||j===12)continue
  const k=i*13+j
  indices.push(k,k+1,k+13,k+13,k+1,k+14)
 }
 for(const side of [-1,1]){
  const k=xyz.length/3
  xyz.push(-.566,.144,side*.208,-.603,.087,side*.357,-1.046,.064,side*.299,-.871,.092,side*.194)
  indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 const a=xyz.length/3
 xyz.push(.33,.093,.031,.33,.093,-.031,2.14,-.075,0)
 indices.push(a,a+1,a+2)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(indices)
 return drifting(geo,[-.42,.21,15,.76, -.143,.324,21,.91, .21,.302,18,.73, .397,.075,13,.67,-.186,-.011,17,.927],`
 void main(){
  vec3 p=position;
  float phi=beat*(1.14+pack.w*.18)+pack.z;
  float beatAngle=phi-abs(p.z)*1.09-.93*p.x;
  p.y+=pow(abs(p.z),1.58)*.33*sin(beatAngle);
  p.z*=1.-.126*sin(beatAngle)*sin(beatAngle);
  p.z+=smoothstep(.58,2.14,p.x)*.182*sin(phi);
  p.y+=.056*cos(p.x*3.4-phi);
  p.yz=rotate2(.98+.15*sin(phi*.57))*p.yz;
  p.xz=rotate2(.22+.28*sin(phi*.31))*p.xz;
  p.xy=rotate2(-.14+.27*cos(phi*.41))*p.xy;
  float depth=pack.z-4.*offset;
  vec2 q=pack.xy+vec2(-.32*offset+.06*sin(phi*.31),.21*offset+.019*cos(phi*.67));
  p=p*pack.w*1.52*min(1.,ratio)+vec3(q*vec2(ratio,1.)*depth*.893+gaze*.64,-depth);
  gl_Position=projectionMatrix*vec4(p,1.);
  tint=mix(vec3(.003,.065,.13),vec3(.08,.38,.49),.15+.08*sin(phi+position.z*2.));
  float marking=smoothstep(-.59,-.45,position.x)*(1.-smoothstep(-.04,.08,position.x+.88*abs(position.z)))*smoothstep(.05,.19,abs(position.z));
  tint+=vec3(.087,.194,.237)*marking+vec3(.052,.133,.156)*max(0.,position.y*2.63);
  power=visibility*(.81-.015*pack.z);
 }`,`void main(){gl_FragColor=vec4(tint,power);}`)
}

// A current of light in the mesopelagic water. A passing disturbance leaves
// a short-lived luminous band, brightest near the cursor or touch point.
function plankton(impact:T.Vector3,squidTrail:T.Vector4){
 const random=new Sculpture()
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:6300},()=>random.roll()),3))
 const uniforms={t:{value:0},phase:{value:0},ratio:{value:1},gaze:{value:new T.Vector2()},height:{value:0},impact:{value:impact},screenY:{value:.5},squidTrail:{value:squidTrail}}
 const mesh=new T.Points(geometry,new T.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float t,phase,ratio,height,screenY;
   uniform vec4 squidTrail;
   uniform vec3 impact;
   uniform vec2 gaze;
   varying vec3 color;
   varying float alpha;
   void main(){
    vec3 seed=position;
    float dist=3.4+17.8*seed.z;
    float time=t*.23;
    float a=seed.x*12.+time*.77+phase*.92;
    float lane=sin(a)*.11+.082*sin(2.24*a+time);
    float x=(seed.x-.5)*1.35+.044*cos(time+seed.y*12.);
    float y=fract(seed.y+time*.061+phase*2.61/dist)-.5;
    vec2 q=vec2(x,y)+gaze*.61/dist;
    float cloud=exp(-abs(y-lane)*13.);
    float cursor=length((q-vec2(gaze.x,-gaze.y))*vec2(ratio,1.));
    float wake=exp(-cursor*8.);
    float glint=pow(max(0.,cos(3.55*time+seed.z*914.)),8.);
    vec2 screen=vec2(.5+q.x,screenY-q.y);
    float delta=length((screen-impact.xy)*vec2(ratio,1.));
    float ripple=exp(-abs(delta-(t-impact.z)*.52)*17.)*exp(-delta*1.48);
    float bloom=smoothstep(5.96,6.9,phase)*(1.-smoothstep(10.84,12.44,phase));
    float diffuse=smoothstep(6.2,7.6,phase)*(1.-smoothstep(10.,10.88,phase));
    float delay=t-impact.z-delta*1.92;
    float afterglow=smoothstep(0.,.076,delay)*(1.-smoothstep(.076,.94,delay));
    float echo=diffuse*afterglow*exp(-delta*2.16)*smoothstep(.55,.92,seed.z);
    float brightness=(.076+.67*cloud+.61*wake+bloom*(.094+.87*cloud))*(1.-.39*diffuse)+ripple*4.65+1.68*echo;
    if(squidTrail.w>0.){
     vec2 tangent=vec2(cos(squidTrail.z),sin(squidTrail.z));
     vec2 trail=(screen-squidTrail.xy)*vec2(ratio,1.);
     float along=dot(trail,tangent);
     float lateral=dot(trail,vec2(-tangent.y,tangent.x));
     float curve=.065*sin(along*12.-t*1.41)+.107*sin(along*2.73+t*.93);
     float sparks=squidTrail.w*smoothstep(.16,.6,along)*exp(-abs(lateral-curve)*9.1-.48*along);
     glint+=1.17*sparks;
     brightness+=1.67*sparks;
    }
    float range=smoothstep(5.69,6.96,phase)*(1.-smoothstep(15.,16.4,phase));
    range*=1.-.991*smoothstep(13.2,13.49,phase)*(1.-smoothstep(13.74,14.15,phase));
    range*=1.-.957*smoothstep(14.1,14.334,phase)*(1.-smoothstep(14.55,14.9,phase));
    alpha=max(range,1.17*ripple)*(glint+.25+.6*ripple)*brightness*(1.-smoothstep(.34,.49,abs(y)));
    color=mix(vec3(.028,.855,.956),vec3(.37,.36,.92),seed.z);
    color=mix(color,vec3(.24,1.,.78),min(1.,ripple+echo));
    gl_Position=projectionMatrix*vec4(q*vec2(ratio,1.)*dist*.893,-dist,1.);
    // Keep the expanding ring visible on a phone without washing out
    // captions. Section titles and species notes use different baselines.
    float compact=1.-smoothstep(.62,1.12,ratio);
    float species=smoothstep(6.39,6.72,phase)*(1.-smoothstep(9.27,9.62,phase));
    float labelY=mix(.497,.599,species);
    float caption=(1.-smoothstep(.132,.214,abs(screen.y-labelY)))*
                  (1.-smoothstep(.13,.268,abs(phase-floor(phase+.5))));
    float protect=compact*(1.-smoothstep(10.26,10.64,phase));
    float limit=mix(1.02,.109,caption);
    alpha=mix(alpha,min(alpha*.69,limit),protect);
    float pixelScale=1.-protect*(.36+.22*caption);
    gl_PointSize=clamp((.057+.085*glint+.115*ripple)*height*pixelScale/dist,1.5,48.);
   }`,
  fragmentShader:`
   varying vec3 color;
   varying float alpha;
   void main(){
    float r=length(gl_PointCoord-.5);
    float core=exp(-87.*r*r);
    gl_FragColor=vec4(color+core*.3,alpha*(.39*exp(-15.*r*r)+.86*core));
   }`
 }))
 mesh.frustumCulled=false;mesh.renderOrder=5;mesh.visible=false
 return {mesh,uniforms}
}


// The same deformation moves the silver flank, iris and rows of light
// organs. The outer glow is drawn on a soft quad behind each point.
function lanterns(touch:T.Vector3){
 const rng=new Sculpture(),seeds:number[]=[],pos:number[]=[],detail:number[]=[],index:number[]=[]
 // Back-to-front instances keep the organs visible through the faint
 // ranks. Reserve the last silhouette for a close pass by the camera.
 for(let j=0;j<118;j++)seeds.push(rng.roll(),rng.roll(),(118-j)/118,rng.roll())
 seeds.push(.46,.32,0,.72)
 const belly=(u:number)=>Math.pow(Math.max(0,Math.sin(Math.PI*u)),.63)*(.182-.148*u)+.012
 for(let j=0;j<=20;j++)for(let k=0;k<=10;k++){
  const u=j/20,a=k*Math.PI/5,r=belly(u)
  pos.push(u-.52,r*Math.cos(a),r*.67*Math.sin(a));detail.push(u,Math.cos(a),0)
  const n=j*11+k
  if(j<20&&k<10)index.push(n,n+1,n+11,n+1,n+12,n+11)
 }
 for(const side of [-1,1]){
  const n=pos.length/3
  pos.push(.39,side*.024,0,.472,0,0,.688,side*.149,0,.611,side*.045,0,.549,0,0)
  for(let i=0;i<5;i++)detail.push(0,i===2?1:0,1)
  index.push(n,n+1,n+2,n+2,n+1,n+3,n+1,n+3,n+4)
  // Set the dorsal and anal fin bases just inside the flank.
  for(let j=0;j<=12;j++){
   const f=j/12,rootX=(side>0?-.119:.042)+f*.249
   const base=belly(rootX+.52)*.91
   const h=Math.sin(Math.PI*Math.pow(f,.68))*(.119-.045*f)
   pos.push(rootX,side*base,0,rootX+.085*h/.094,side*(base+h),0)
   detail.push(f,0,1,f,1,1)
   const k=n+5+j*2
   if(j<12)index.push(k,k+1,k+2,k+1,k+2,k+3)
  }
 }
 for(const side of [-1,1]){
  const n=pos.length/3
  pos.push(-.268,.009,.061*side,-.159,-.073,.119*side,-.036,-.084,.137*side,-.118,-.041,.108*side)
  for(let i=0;i<4;i++)detail.push(0,i===0?0:1,1)
  index.push(n,n+1,n+2,n,n+2,n+3)
 }
 for(let i=-1;i<12;i++){
  const n=pos.length/3,u=i<0?.146:.197+.061*i
  for(const x of [-1,1])for(const y of [-1,1]){
   pos.push(u-.52,i<0?.021:-belly(u)*.79,belly(u)*.61)
   detail.push(x,y,i<0?2:3)
  }
  index.push(n,n+1,n+2,n+2,n+1,n+3)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(index)
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('organ',new T.Float32BufferAttribute(detail,3))
 const pod=drifting(geo,seeds,`
  uniform vec3 touch;
  attribute vec3 organ;
  varying vec3 region;
  varying vec3 scaleLight;
  void main(){
   float lead=1.-step(.001,pack.z);
   float passTime=(offset+.267)/.193;
   float close=1.-smoothstep(.26,1.,abs(passTime));
   float focus=lead*close;
   float z=5.8+25.*pow(pack.z,.75);
   float run=offset*.44+beat*(.017+.008*pack.w);
   float x=(fract(pack.x-run)-.5)*1.74;
   float a=4.1*x+offset*2.+beat*.29;
   float y=.165*sin(a)+.124*offset+(pack.y-.5)*.43;
   float angle=.28*cos(a)+.15*sin(pack.z*40.+beat);
   float turn=.46*cos(pack.w*47.+beat*.56);
   float compact=1.-smoothstep(.53,1.16,ratio);
   float wave=passTime+.83*x-.29*pack.z+.063*pack.y;
   float peel=smoothstep(-.73,-.17,wave)*(1.-smoothstep(.09,.81,wave));
   float bank=sin(beat*1.77+pack.w*7.+a);
   // A rolling turn runs from the top of the shoal down into the beam.
   y-=close*(.046+.096*peel)+.047*peel*bank;
   angle+=.37*peel*cos(wave*3.);
   turn+=peel*.55;
   if(lead>.5){
    x=.077-.118*compact-.59*passTime-.32*passTime*passTime*passTime+.021*sin(.66*beat);
    y=-.058+.134*compact+.149*passTime+.022*sin(beat*1.13);
    z=3.88+3.2*passTime*passTime;
    turn=.212-.82*passTime+.118*sin(beat*1.03);
    angle=-.069-.23*passTime+.063*cos(beat*.79);
   }
   float near=1.-smoothstep(6.,31.,z);
   float pulse=.5+.5*cos(beat*2.28+pack.w*13.+position.x*7.-offset*3.);
   float pass=smoothstep(.12,.79,abs(sin(3.14159*(offset+.57))));
   // Measure distance in projected coordinates so the wave starts at the
   // pointer even on a tall screen or when the camera is off-centre.
   vec4 film=projectionMatrix*vec4(vec2(x*ratio,y)*z*.893+gaze*.92,-z,1.);
   vec2 uv=.5+vec2(.5,-.5)*film.xy/film.w;
   vec2 delta=(uv-touch.xy)*vec2(ratio,1.);
   float delay=length(delta)*1.92+.009*z;
   float age=beat-touch.z-delay;
   float dodge=smoothstep(0.,.19,age)*(1.-smoothstep(.28,1.27,age));
   vec2 push=delta/max(.076,length(delta))*dodge*(1.-smoothstep(.04,.65,length(delta)));
   x+=.089*push.x/ratio;y-=.106*push.y;
   turn+=.47*dodge;angle+=.48*push.y;
   float cascade=age-.26*(position.x+.52);
   float flash=smoothstep(0.,.092,cascade)*(1.-smoothstep(.092,.72,cascade));
   float relay=exp(-26.*wave*wave)+.38*exp(-63.*(wave-.41)*(wave-.41));
   float shimmer=(.18+.34*pulse+.43*near)*(.69+.31*pass)+1.58*flash+.84*relay;
   vec3 p=position;
   float tail=smoothstep(-.29,.7,p.x);
   float phase=beat*5.6+pack.z*81.-p.x*6.+1.66*dodge;
   p.z+=tail*tail*.196*sin(phase);
   p.x-=.049*tail*tail*sin(phase)*sin(phase);
   p.yz=rotate2(.14*bank+.34*peel+.24*dodge)*p.yz;
   p.xz=rotate2(turn)*p.xz;
   p.xy=rotate2(angle)*p.xy;
   scaleLight=vec3(position.xy,focus);
   if(organ.z>1.5){
    float radius=organ.z>2.5?.074*(1.+.46*flash):.068;
    p.xy+=organ.xy*radius;
    tint=mix(vec3(.079,.74,1.),vec3(.15,1.,.79),pack.x)*shimmer;
   }else{
    float rim=pow(abs(organ.y),4.);
    tint=mix(vec3(.009,.025,.06),vec3(.07,.21,.29),.32+.31*organ.y);
    tint+=vec3(.09,.44,.6)*rim*(.12+.45*pulse);
    tint+=vec3(.032,.148,.193)*(.35+.65*near)*(.72*flash+relay+.46*focus);
    tint+=vec3(.051,.099,.16)*(1.-smoothstep(-.114,.049,position.y))*near;
    if(organ.z>.5)tint*=.65;
   }
   region=organ;
   p*=mix(min(1.,.45+.39*ratio)*(.75+1.18*pack.w),min(2.31,ratio*2.07),lead);
   vec2 center=vec2(x*ratio,y);
   p+=vec3(center*z*.893+gaze*.92,-z);
   power=visibility*(.27+.71*near+.55*flash+.29*relay)*(1.-smoothstep(.56,.82,abs(x)));
   if(lead>.5)power=close;
   gl_Position=projectionMatrix*vec4(p,1.);
  }`,`
  varying vec3 region;
  varying vec3 scaleLight;
  void main(){
   vec3 color=tint;
   if(region.z<.5&&scaleLight.z>.0){
    vec2 q=scaleLight.xy;
    float gill=abs(q.x+.241+3.8*q.y*q.y);
    color*=1.-.71*exp(-116.*gill);
    color+=vec3(.051,.124,.15)*exp(-181.*abs(q.y-.021+.021*q.x));
    float scales=sin(171.*q.x+.85*sin(141.*q.y))*cos(142.*q.y);
    color+=vec3(.012,.027,.031)*scales*(1.-smoothstep(.002,.012,fwidth(q.y)));
   }
   float a=power;
   if(region.z>.5&&region.z<1.5){
    float ray=pow(.5+.5*cos(region.x*68.),6.);
    color+=vec3(.057,.116,.146)*(.42+ray);
    a*=.36+.23*ray+.19*region.y;
   }
   if(region.z>1.5){
    float r=length(region.xy);
    if(region.z>2.5){
     float hot=exp(-76.*r*r);
     color+=vec3(.62,.97,1.)*hot;
     a*=min(1.6,hot*2.53+.41*exp(-6.3*r*r));
    }else{
     a*=1.-smoothstep(.72,.9,r);
     color*=.036+.85*exp(-abs(r-.61)*15.)+.83*exp(-length(region.xy-vec2(-.24,.24))*13.);
    }
   }
   gl_FragColor=vec4(color,a);
  }`)
 pod.mesh.renderOrder=6
 pod.mesh.material.uniforms.touch={value:touch}
 return pod
}
export class Passages{
 private impact=new T.Vector3(0,0,-20)
 private lights:ReturnType<typeof plankton>
 private atolla=crown(this.impact)
 private chain=colony(this.impact)
 private lanterns=lanterns(this.impact)
 private clouds=[shoal(),medusae(this.impact),squadron()]
 get rays(){return this.clouds[2].mesh}
 get shoal(){return this.clouds[0].mesh}
 get plankton(){return this.lights.mesh}
 constructor(scene:T.Scene,squidTrail:T.Vector4){
  this.clouds[0].mesh.material.uniforms.shoalTap.value=this.impact
  this.lights=plankton(this.impact,squidTrail)
  scene.add(this.atolla.mesh,this.lights.mesh,this.chain.mesh,this.lanterns.mesh)
  for(const {mesh} of this.clouds)scene.add(mesh)
 }
 excite(x:number,y:number,t:number){
  this.impact.set(x,y,t)
 }
 update(p:number,t:number,ratio:number,gaze:number[],height:number,center:number){
  const rise=(a:number,b:number)=>T.MathUtils.smoothstep(p,a,b)
  this.atolla.update(p,t,ratio,gaze,center)
  const chain=this.chain
  chain.mesh.visible=p>6.06&&p<7.21
  if(chain.mesh.visible){
   const u=chain.uniforms
   u.phase.value=p;u.seconds.value=t;u.aspect.value=ratio;u.centerY.value=center
   u.gaze.value.fromArray(gaze)
   u.opacity.value=rise(6.06,6.367)*(1-rise(6.66,ratio<1.12?6.849:7.056))
  }
  const pod=this.lanterns
  pod.mesh.visible=p>6.7&&p<9.83
  if(pod.mesh.visible){
   const u=pod.uniforms
   u.offset.value=p-7.57;u.beat.value=t;u.ratio.value=ratio;u.gaze.value.fromArray(gaze)
   const through=Math.pow(Math.sin(Math.PI*p),2)
   u.visibility.value=rise(6.7,7.261)*(1-rise(9.21,9.83))*(.138+.81*through+.21*rise(7.06,7.29)*(1-rise(7.3,7.47)))*(1.-.72*rise(8.83,9.27))*(1-.72*rise(7.35,7.51))
  }
  const {mesh,uniforms}=this.lights
  mesh.visible=p>5.43&&p<16.4
  if(mesh.visible){
   uniforms.screenY.value=center;uniforms.phase.value=p;uniforms.t.value=t;uniforms.gaze.value.fromArray(gaze)
   uniforms.ratio.value=ratio;uniforms.height.value=height
  }
  for(let i=0;i<this.clouds.length;i++){
   const {mesh,uniforms:u}=this.clouds[i]
   const d=p-[6,10,4][i]
   mesh.visible=Math.abs(d)<1.28
   if(!mesh.visible)continue
   u.beat.value=t;u.ratio.value=ratio;u.offset.value=d
   u.gaze.value.fromArray(gaze)
   u.visibility.value=1-T.MathUtils.smoothstep(Math.abs(d),.24,1.28)
   if(i===1){
    u.visibility.value*=1-.89*rise(10.09,10.32)
    u.visibility.value*=1-.82*rise(9.34,9.59)*(1-rise(9.78,10.06))
    mesh.material.uniforms.centerY.value=center
   }
   if(i===2)u.visibility.value*=rise(3.26,3.69)*(.47+.38*rise(4.01,4.21))*(1-rise(4.33,4.86))
   if(i===0){
    u.visibility.value*=rise(5.385,5.766)*(1-.91*rise(6.12,6.82))
    mesh.visible=u.visibility.value>.001
   }
  }
 }
}
