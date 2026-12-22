import * as T from 'three'
import {Sculpture,dye,PI,TAU,sin,cos,mix,type V} from './sculpture'
import {dermisGLSL} from './materials'

// Local surface coordinates keep the pigment attached as the animals move.
// The shared pose and light uniforms also move the squid’s attached halos.
const uniforms=`
uniform float t,jaw,reveal,mist,strength,viewHeight;
uniform vec3 lightDir;
uniform vec4 probe;
varying vec3 A,P,N;
varying vec2 uv0;
flat varying float part;
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
`
const surface=`
void main(){
 vec3 V=normalize(-P),L=normalize(lightDir);
 vec3 n=normalize(N+.00001);
 if(dot(n,V)<0.)n=-n;
 vec3 grain=hideDetail(A*1.56);
 vec2 uv=uv0;
 vec3 normal0=normalize(cross(dFdx(P),dFdy(P))+.000001);
 if(dot(normal0,n)<0.)normal0=-normal0;
 n=normalize(mix(n,normal0,.21));
 float roughness=.00068*grain.x+.00063*grain.y+.00049*grain.z;
 n=relief(n,P,roughness);
 float rim=pow(max(0.,1.-dot(V,n)),2.12);
 float key=clamp(.43+.57*dot(n,L),0.,1.);
 float spec=wetHighlight(n,V,L,.32);
 float silver=pow(max(0.,dot(reflect(-V,n),normalize(vec3(.24,.89,-.41)))),13.);
 vec3 color=vec3(0.);
 float opacity=1.;
`
const finish=`
 color=mix(color,vec3(.005,.041,.086),mist);
 gl_FragColor=vec4(color,opacity*strength);
}`
function shade(s:Sculpture,name:string,bend:string,paint:string){
 const model=s.build(0,true)
 model.group.name=name
 for(const object of model.group.children){
  if(!(object instanceof T.Mesh))continue
  const m=object.material as T.ShaderMaterial
  const shared=uniforms+(name==='vampir'?arms:(name==='dragon'||name==='fang')?dragonPose:'')
  m.vertexShader=shared+`
   attribute vec4 info;
   void main(){
    vec3 p=position,axis=normal;
    part=info.z;uv0=info.xy;A=p;
    `+bend+`
    N=normalMatrix*axis;
    vec4 mv=modelViewMatrix*vec4(p,1.);
    P=mv.xyz;
    gl_Position=projectionMatrix*mv;
   }`
  m.fragmentShader=shared+dermisGLSL+surface+paint+finish
 }
 return model
}

export function bloodyBelly(){
 const s=new Sculpture()
 // The gastrovascular tract is hidden behind the dark red stomach.
 s.ball([0,-.078,0],[.217,.383,.234],dye(0,1),.035,38)
 for(const q of [-1,1]){
  s.ball([q*.129,.225,0],[.17,.279,.216],dye(0,2,.5),q*.17,32)
  s.tube([[q*.013,.628,0],[q*.044,.33,.01],[q*.17,.19,0],[q*.203,-.038,0],[q*.111,-.398,0],[q*.044,-.548,0]],u=>.017+.018*sin(PI*u),dye(0,2,.5),56,10)
 }
 const skin=(u:number,a:number,offset=0):V=>{
  const r=.574*Math.pow(Math.max(0,sin(PI*u)),.62)*(1.045-.238*u)
    *(1+.048*cos(8*a)+.042*cos(2*a)) +offset
  const lobe=u**3
  return [r*cos(a)*(1+.46*lobe),.798-1.502*u-.108*lobe*cos(2*a),r*sin(a)*.79]
 }
 s.patch(96,152,dye(0,3,.5),(u,v)=>skin(u,-TAU*v),true)
 // The oral lobes are separate, thin folds of the envelope.
 for(const q of [-1,1]){
  s.patch(56,64,dye(0,4,.4),(u,v)=>{
   const b=v*TAU
   const w=.207*Math.pow(Math.max(0,sin(u*PI)),.63)
   return [q*(.222+.099*sin(u*PI)-.103*u+w*cos(b)),.065-.89*u+.027*sin(3*b)*u,w*1.52*sin(b)]
  },true)
 }
 for(let row=0;row<8;row++){
  const a=row*PI/4
  const run=row%2?.728:.861
  const ridge=(u:number,b:number):V=>skin(.049+u*run,a+b+.035*sin(5*u),.008)
  s.patch(132,8,dye(0,5,.5),(u,v)=>ridge(u,(v-.5)*.135))
  // Each comb plate is a little curved ribbon. Its angle travels in a
  // wave down the row. Spectral highlights depend on the viewing angle.
  const count=row%2?56:67
  for(let k=0;k<count;k++){
   const u=(k+.5)/count
   s.patch(3,9,dye(0,6,.5),(v,w)=>{
    const arc=(w-.5)*.178
    const f=u+.008*(v-.5)+arc*arc*.47
    return skin(.049+run*f,a+arc+.035*sin(5*f),.014+.011*v)
   })
  }
 }
 return shade(s,'tarak',`
  if(part==6.){
   float beat=sin(31.*p.y+t*11.6+3.*p.x);
   p.y+=.006*beat*uv0.x;
   p.xz*=1.+.018*beat*uv0.x;
  }
  p.xz*=1.+.032*sin(2.*t+4.*p.y);
  p.y*=1.-.017*sin(2.*t);
  p.x+=.084*sin(1.41*t+3.*p.y)*smoothstep(.04,.87,-p.y);
 `,`
  vec2 delta=gl_FragCoord.xy/viewHeight-vec2(probe.x*probe.z,1.-probe.y);
  float light=probe.w*exp(-dot(delta,delta)*6.3);
  float red=.014+light*.903;
  float vein=sin(uv.y*50.2655+grain.x*2.+.9*sin(12.*uv.x));
  float fold=pow(.5+.5*vein,7.);
  vec3 tissue=vec3(.77*red,.034,.079)*(.59+.51*key+.29*grain.x+.18*grain.y);
  color=tissue+vec3(.048,.086,.17)*(.22+.87*key+rim);
  if(part==1.){
   float organ=dermNoise(A.xy*vec2(38.,19.)+3.*grain.x);
   color=tissue*(.27+.61*organ)+vec3(.16,.041,.024)*red*rim;
  }else if(part==2.){
   opacity=.34;
   color+=vec3(.129,.064,.031)*red*(.26+fold+.5*rim);
  }else if(part<4.5){
   float channels=pow(.5+.5*cos(uv.y*100.531+.67*sin(12.*uv.x)),8.);
   color+=vec3(.29,.69,.91)*(.52*rim+.49*silver+.49*spec);
   color+=vec3(.49,.174,.123)*red*(.42*fold+.24*channels+.61*rim);
   opacity=.167+.26*rim+.083*fold+.19*spec+.046*channels;
  }else{
   float angle=atan(A.z,A.x);
   float slope=dot(n,normalize(V+L));
   float wave=A.y*3.36+.41*t+.13*cos(angle*3.+.65*t)+.37*slope;
   vec3 spectrum=.51+.49*cos(6.28318*(wave+vec3(0.,-.34,.34)));
   float glint=.33+.67*pow(.5+.5*sin(A.y*32.+t*11.6+3.*A.x),2.);
   float line=pow(.5+.5*sin(uv.y*64.),4.);
   color=vec3(.12,.24,.37)+(.08+1.07*light)*spectrum*(.42+.84*glint);
   if(part==6.){
    color+=vec3(.36,.53,.58)*(.51*spec+.31*line+.34*glint)*light;
    opacity=.49+.407*light;
   }else opacity=.29;
  }
 `)
}

export function barreleye(){
 const s=new Sculpture()
 s.loft([[-1.028,-.082,.005,.008],[-.97,-.067,.066,.087],[-.84,-.067,.102,.204],[-.64,-.063,.131,.273],[-.436,-.052,.183,.298],[-.286,.022,.244,.293],[-.04,.025,.258,.239],[.34,0,.148,.142],[.678,-.006,.055,.059],[.798,0,.039,.038]],dye(0,1),108,64)
 // The shield meets the skull along a raised ridge. Eyes pivot inside
 // it as a single assembly, including the green lenses and their glints.
 const shield=(u:number,b:number):V=>{
  const a=PI*u,r=sin(a)
  const base=-.042+.148*(1+cos(a))*.5
  return [-.592+.426*cos(a),base+r*.397*cos(b),.323*r*sin(b)]
 }
 s.patch(92,112,dye(0,2,.5),(u,v)=>shield(u,PI*(v-.5)))
 for(const q of [-1,1]){
  const z=q*.126
  s.tube([[-.568,-.032,z],[-.571,.10,z],[-.573,.202,z]],u=>.089+.016*u,dye(0,3),42,48)
  s.ball([-.573,.236,z],[.118,.091,.116],dye(0,4),0,36)
  s.ball([-.573,.28,z],[.108,.068,.109],dye(0,5),0,28)
  s.ball([-.61,.34,z+q*.033],[.009,.006,.009],dye(0,6),0,12)
  const edge=(u:number)=>shield(u,PI*q*.5)
  s.tube(Array.from({length:66},(_,j)=>edge(j/65)),u=>.003+.007*sin(PI*u),dye(0,7),108,10)
  s.patch(86,21,dye(0,11),(u,v)=>{
   const p=edge(u)
   return [p[0],p[1]-.121*v,p[2]*(1-v*v*.48)]
  })
  s.ball([-.885,-.026,.204*q],[.043,.033,.021],dye(0,8),-.18,22)
  const lip:V[]=[[-1.029,-.075,0],[-1.013,-.074,q*.042],[-.994,-.069,q*.068],[-.97,-.064,q*.091]]
  s.tube(lip,u=>.0043*(1-u*.76),dye(0,8),22,8)
  s.tube(lip.map(([x,y,z]):V=>[x+.002,y-.009,z]),u=>.008*(1-u*.86),dye(0,11),22,9)
  for(let j=0;j<3;j++){
   const x=-.312+.02*j
   s.tube([[x-.032,.1,q*.272],[x,.006,q*.294],[x-.037,-.093,q*.253]],.006,dye(0,8))
  }
  // Pectorals and median fins have radial struts running to the free edge.
  s.patch(39,78,dye(0,9,.5),(u,v)=>{
   const a=v*1.52-.35,w=.543*u*(.8+.2*sin(v*PI))
   return [-.321+w*cos(a),-.052-w*sin(a)*.76,q*(.271+w*(.44+.069*sin(a*3.)))]
  })
  s.patch(30,54,dye(0,10,.5),(u,v)=>{
   const a=v*.67
   return [.71+u*(.329+.112*v)*cos(a),q*(.018*v+(.349+.029*v)*sin(a)*u),.012*sin(v*PI)]
  })
  s.patch(34,54,dye(0,10,.5),(u,v)=>[.272+.358*v+.115*u,q*(.081-.038*v+u*(.079+.136*sin(PI*v)**1.7)),.012*sin(v*PI)])
 }
 return shade(s,'kubbe',`
  if(part>=3.&&part<=6.){
   mat2 eye=rot(.103+jaw*1.12+.066*sin(1.58*t));
   vec2 base=vec2(-.568,.054);
   p.xy=base+eye*(p.xy-base);
   axis.xy=eye*axis.xy;
  }
  float tail=smoothstep(-.23,1.14,p.x);
  p.z+=.148*tail*sin(t*2.85-p.x*4.);
  if(part==9.)p.y+=uv0.x*uv0.x*.087*sin(t*2.7+uv0.y*2.+p.z);
 `,`
  float oil=.51+.42*grain.x+.25*grain.y+.37*grain.z;
  vec3 glint=vec3(.45,.82,.99)*(.59*spec+.29*silver+.44*rim);
  if(part==1.){
   vec2 scales=uv*vec2(69.,36.);
   scales.x+=.5*mod(floor(scales.y),2.);
   float cut=smoothstep(.29,.53,length(fract(scales)-.5));
   float line=exp(-abs(A.y-.021+.016*sin(A.x*6.))*206.);
   float coat=smoothstep(-.46,-.18,A.x);
   color=mix(vec3(.067,.053,.053),vec3(.116,.134,.132),key)*(.28+oil+.53*key);
   color*=.54+.46*smoothstep(-.192,.063,A.y);
   color+=vec3(.17,.224,.269)*coat*(.23*cut+.57*line+.42*grain.y);
   color+=glint*.57+vec3(.16,.183,.159)*key*key*oil;
   color+=vec3(.08,.126,.19)*pow(key,6.)*(.42+oil);
  }else if(part==2.){
   float stripe=pow(max(0.,dot(reflect(-V,n),normalize(vec3(-.47,.86,.19)))),19.);
   color=vec3(.089,.316,.417)*(.41+.57*key)+glint+vec3(.27,.57,.69)*stripe;
   color+=vec3(.38,.69,.68)*rim;
   opacity=.148+.46*rim+.34*stripe+.32*spec+.19*silver;
  }else if(part<6.5){
   float r=length(vec2(A.x+.573,abs(A.z)-.126));
   float a=atan(abs(A.z)-.126,A.x+.573);
   float fibers=.54+.46*dermNoise(vec2(a*37.,r*47.));
   color=mix(vec3(.029,.043,.051),vec3(.25,.36,.154),smoothstep(.044,.238,A.y))*(.21+.88*key+.21*oil);
   color+=vec3(.059,.144,.078)*fibers*key;
   if(part==4.)color=mix(vec3(.105,.326,.083),vec3(.596,.814,.245),key)*(.39+.39*fibers+.13*oil)*smoothstep(.09,.251,A.y);
   if(part==5.){
    float ring=smoothstep(.047,.103,r);
    color=mix(vec3(.019,.086,.038),vec3(.518,.781,.174),ring*(.54+.54*fibers));
    color+=vec3(.19,.37,.14)*(.249+.31*oil)*key;
   }
   if(part==6.)color=vec3(.82,1.,.75);
   color+=glint*.46+vec3(.48,.62,.29)*pow(max(0.,dot(n,normalize(V+L))),31.);
  }else if(part<8.5){
   color=part==8.?vec3(.003,.009,.018)+glint*.13:vec3(.129,.203,.199)*(.24+key+oil*.37);
  }else if(part==11.){
   color=mix(vec3(.08,.11,.124),vec3(.205,.216,.203),.24+.39*oil+.24*key);
   color+=glint*.38+vec3(.091,.063,.032)*grain.y;
  }else{
   float ray=pow(.5+.5*cos(uv.y*100.531),4.);
   color=vec3(.147,.299,.354)*(.53+.43*key+ray*.59)+glint*.47;
   opacity=.43+.35*ray+.14*rim;
  }
 `)
}

const arms=`
 vec3 flex(vec3 p){
  float free=1.-smoothstep(-.86,.06,p.y);
  float angle=atan(p.z,p.x+.00001);
  float beat=t*1.67+p.y*3.58+.41*sin(3.*angle);
  p.xz*=(1.+free*(.13*sin(beat)+.44*jaw));
  p.xz=rot(.28*free*sin(t*.79+p.y*2.7))*p.xz;
  p.y+=free*(.106*sin(beat+angle*2.)+.24*jaw);
  return p;
 }
 float flash(vec3 p){
  float pulse=pow(.5+.5*cos(t*6.-p.x*3.2+p.z*2.6),3.);
  return reveal*(.39+.77*pulse);
 }
`
export function vampireSquid(){
 const s=new Sculpture()
 s.patch(86,108,dye(0,1),(u,v)=>{
  const a=v*TAU
  const r=.438*Math.pow(Math.max(0,sin(PI*u)),.553)*(.73+.5*u)
  return [r*cos(a),1.011-1.216*u,.84*r*sin(a)-.103*(1-u)]
 },true)
 for(const q of [-1,1]){
  s.patch(48,46,dye(0,2),(u,v)=>{
   const w=.143*Math.pow(Math.max(0,sin(PI*u)),.62)
   return [q*(.256+.483*u),.609+.175*u+w*cos(TAU*v),-.093+w*1.77*sin(TAU*v)]
  },true)
  s.ball([q*.313,.209,.127],[.181,.187,.17],dye(0,1),0,29)
  s.ball([q*.337,.207,.159],[.164,.166,.182],dye(0,3),0,44)
  // Feeding filaments, distinct from the eight webbed arms.
  s.tube([[q*.347,.027,.016],[q*.512,.102,.198],[q*.728,.135,.24],[q*1.021,-.164,.192],[q*1.126,-.402,.058],[q*.958,-.798,-.023],[q*.966,-1.063,.046]],u=>.0046*(1.-u*.71),dye(0,4,.68),88,6)
 }
 function arm(j:number,u:number):V{
  const a=TAU*(j+.23)/8
  const r=.309+.37*u+.14*sin(u*PI)-.122*sin(u*6.4+2*a)*u*u
  return [r*cos(a),.127-1.059*u+.132*sin(a*3.1+u*5.1)*u+.114*u**5,r*sin(a)]
 }
 const width=(u:number)=>.114*(1-u)**1.27+.009
 for(let i=0;i<8;i++){
  const a=TAU*(i+.23)/8
  s.patch(53,20,dye(0,1),(u,v)=>{
   const p=arm(i,u),r=width(u)
   return [p[0]+r*cos(v*TAU),p[1],p[2]+r*sin(v*TAU)]
  },true)
  s.patch(68,37,dye(0,5),(u,v)=>{
   const h=u*(.745-.175*sin(PI*v))
   const p=mix(arm(i,h),arm((i+1)%8,h),v)
   const billow=.089*sin(PI*v)*sin(PI*u)+.017*sin(5*v*PI)*u
   return [p[0]+billow*cos(a+PI/8),p[1],p[2]+billow*sin(a+PI/8)]
  })
  for(let j=0;j<18;j++){
   const u=.169+.044*j,p=arm(i,u),r=width(u)*.92
   const center:V=[p[0]-r*cos(a),p[1],p[2]-r*sin(a)]
   for(const side of [-1,1]){
    const b=a+side*.41
    s.tube([center,[center[0]-.067*cos(b),p[1]+.008,center[2]-.067*sin(b)],[center[0]-.105*cos(b),p[1]+.036,center[2]-.105*sin(b)]],f=>.011*(1-f),dye(0,6),6,5)
   }
   if(j>=7)s.ball(center,[.016,.018,.016],dye(0,6),0,7)
  }
  const tip=arm(i,1)
  s.ball(tip,[.017,.036,.017],dye(0,7),0,12)
  s.glow(tip,.59,0x32bafa)
  s.glow(tip,.21,0x85fcff)
 }
 const m=shade(s,'vampir',`
  p=flex(p);
  if(part==2.){
   float flap=smoothstep(.289,.78,abs(p.x));
   p.y+=.162*flap*sin(t*2.6-p.z*4.-flap);
   p.z+=.069*flap*cos(t*2.6-flap);
  }
  if(part==4.)p.z+=uv0.x*.091*sin(t*1.82+p.x*4.+7.*p.y);
 `,`
  float dots=dermNoise(vec2(A.x+A.z*.54,A.y+A.z*.34)*157.);
  float speck=smoothstep(.66,.91,dots);
  vec3 hide=mix(vec3(.103,.018,.048),vec3(.663,.117,.076),.391+.31*grain.x+.27*grain.y+.28*speck+.11*grain.z);
  color=hide*(.16+.79*key+.17*grain.y);
  color+=vec3(.106,.073,.109)*pow(key,5.)*(.78+grain.z);
  color+=vec3(.24,.475,.79)*(.053+.52*rim+.21*spec+.18*silver);
  float pulse=flash(A);
  if(part==2.)color+=vec3(.19,.066,.018)*(.6+.32*sin(92.*uv.x+4.*uv.y));
  if(part==3.){
   vec3 local=normalize(A-vec3(sign(A.x)*.337,.207,.159));
   float r=length(vec2(.81*sign(A.x)*local.x-.59*local.z,local.y*.94));
   float a=atan(local.y,(sign(A.x)*local.x)-.45*local.z);
   float iris=dermNoise(vec2(a*72.,r*8.))*.64+.39;
   float ring=smoothstep(.65,.72,r)*(1.-smoothstep(.86,.965,r));
   color=mix(vec3(.003,.012,.024),vec3(.084,.278,.411)*iris,ring);
   float catchlight=pow(max(0.,dot(n,normalize(vec3(.12,.42,.88)+.29*V))),124.);
   color+=vec3(.43,.786,.951)*(.17*rim+.92*spec+.36*silver+.17*key*key+.76*catchlight);
  }
  if(part==4.){color=vec3(.51,.699,.791);opacity=.49;}
  if(part==5.){
   float pleat=pow(.5+.5*cos(uv.y*29.+2.*sin(uv.x*6.)+3.*grain.x),4.);
   color*=.69+.108*pleat;
   color+=vec3(.23,.044,.021)*uv.x*(.4+.25*pleat);
  }
  if(part==6.)color+=vec3(.246,.116,.057);
  color+=vec3(.019,.34,.78)*pulse*pow(smoothstep(.32,.91,-A.y),3.);
  if(part==7.)color+=vec3(.52,1.,1.)*pulse;
 `)
 const halo=m.group.children[2] as T.Points<T.BufferGeometry,T.ShaderMaterial>
 halo.material.vertexShader=`
  uniform float t,jaw,reveal,viewHeight;
  attribute vec4 halo; varying vec3 tint;
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 `+arms+`
  void main(){
   vec4 p=modelViewMatrix*vec4(flex(position),1.);
   gl_Position=projectionMatrix*p;
   gl_PointSize=clamp(viewHeight*length(modelViewMatrix[0].xyz)*halo.w/max(.25,-p.z),1.,280.);
   tint=halo.rgb*flash(position);
  }`
 return m
}

// Hinge the mandible, teeth and barbel together, including the light's
// additive halo. The tip drifts behind the jaw when the hunter turns.
const dragonPose=`
 vec3 bodyWave(vec3 p){
  float f=smoothstep(-.61,1.48,p.x);
  p.z+=.21*f*f*sin(3.76*t-4.2*p.x);
  p.y+=.044*f*sin(2.13*t-2.64*p.x);
  return p;
 }
 vec3 hinge(vec3 p){
  p.xy=rot(.16+.38*jaw+.032*sin(t*2.56))*(p.xy+vec2(.626,.039))-vec2(.626,.039);
  return p;
 }
 vec3 lure(vec3 p){
  float flex=smoothstep(.114,.544,-p.y);
  p.x+=flex*(.119*sin(t*1.94+2.8*p.y)-.144*jaw);
  p.z+=flex*.147*sin(t*1.27+2.9*p.y);
  p.y+=flex*.044*cos(t*1.84);
  return hinge(p);
 }
 float beatPhase(float x){return t*3.18-x*5.76;}
 float spark(){return .64+.27*sin(t*3.52)+.63*jaw;}
`
export function dragonfish(){
 const s=new Sculpture()
 const tag=(n:number)=>dye(0,n)
 // The upper head, lower jaw and tapering spine have separate sections.
 s.loft([[-1.22,.023,.007,.01],[-1.152,.073,.058,.071],[-1.01,.101,.093,.116],
  [-.871,.111,.113,.154],[-.74,.071,.151,.158],[-.61,.014,.182,.161],
  [-.376,.018,.167,.145],[-.08,.006,.143,.123],[.364,.009,.103,.09],
  [.724,.01,.079,.067],[1.11,.007,.042,.039],[1.247,.008,.018,.019],[1.31,.009,.005,.006]],tag(0),103,43)
 s.loft([[-1.239,-.038,.008,.019],[-1.152,-.057,.027,.079],[-.958,-.077,.041,.111],
  [-.75,-.086,.067,.136],[-.596,-.061,.072,.115],[-.544,-.044,.018,.043]],tag(1),56,26)
 for(const side of [-1,1]){
  s.fin([1.19,0,0],[1.384,.164*side,0],[1.351,.032*side,0],[1.55,.215*side,0],.015,tag(6))
  s.fin([.646,.051*side,0],[.88,.216*side,0],[.939,.069*side,0],[1.043,.198*side,0],.011,tag(6))
  s.fin([-.526,-.047,.127*side],[-.396,-.085,.34*side],[-.284,-.105,.165*side],[-.16,-.157,.278*side],.019,tag(6))
  s.ball([-.946,.109,.118*side],[.061,.061,.038],tag(4),0,20)
  s.ball([-.946,.108,.136*side],[.042,.042,.029],tag(5),0,18)
  s.tube([[-.682,.101,.131*side],[-.625,.045,.159*side],[-.632,-.043,.15*side],[-.692,-.101,.119*side]],.006,tag(9),17)
  for(let j=0;j<8;j++){
   const x=-1.166+.047*j,z=side*(.053+.007*j)
   const h=(j===1?.179:j===4?.131:.058+.036*s.roll())
   for(const lower of [false,true]){
    const root=x+(lower?.019:0),base=lower?-.069:.049,rise=(lower?1:-1)*h*(lower?.96:.77)
    s.tube([[root,base,z],[root+.003,base+.45*rise,z*.98],[root+.024,base+rise,z*.91]],
     u=>(.006+.044*h)*(1-u*.99),tag(lower?3:2),8,6)
   }
  }
  for(let j=0;j<25;j++){
   const f=j/25,x=-.531+f*1.552,r=.169-.118*f
   const spot:V=[x,.012-r*.66,side*r*.703]
   s.ball(spot,[.017,.012,.016],tag(7),0,6)
   s.glow(spot,.134,0x1a9bcc)
  }
 }
 const tip:V=[-.975,-.554,.052]
 s.tube([[-1.15,-.063,0],[-1.162,-.197,.006],[-1.077,-.344,.012],[-.979,-.478,.037],tip],u=>.012-.006*sin(PI*u),tag(8),48,9)
 s.ball(tip,[.045,.058,.044],tag(10),.21,15)
 s.glow(tip,.86,0x0789d6);s.glow(tip,.356,0x4afff3)
 const m=shade(s,'dragon',`
  if(part==1.||part==3.)p=hinge(p);
  else if(part==8.||part==10.)p=lure(p);
  else p=bodyWave(p);
  if(part==6.)p.y+=.064*sin(t*3.74+5.*p.z)*smoothstep(.154,.32,abs(p.z));
 `,`
  float edge=.31*rim+.118*silver+.29*spec;
  float textureScale=.048+.053*grain.x+.057*grain.y;
  float dots=pow(.5+.5*sin(A.x*124.+2.5*sin(126.*A.y)+grain.x*5.),4.);
  color=vec3(.32,.64,.84)*(textureScale*(.26+key)+edge+.025*dots);
  if(part==2.||part==3.){
   color=vec3(.57,.787,.83)*(.27+.54*key+.48*rim+.21*spec)*(.36+.64*smoothstep(.03,.56,uv.x));
  }
  if(part==4.||part==5.){
   color=part==4.?vec3(.165,.39,.43)*(.38+.67*grain.y):vec3(.001,.009,.018);
   color+=vec3(.74,.92,1.)*(.16*silver+.12*rim+pow(max(0.,dot(n,normalize(V+L))),112.));
  }
  if(part==6.)color*=.57+.26*cos(96.*uv.x);
  if(part==9.)color*=.26;
  if(part==7.)color=vec3(.121,.78,1.)*(.52+.4*cos(beatPhase(A.x))+.48*jaw);
  if(part==8.)color+=vec3(.028,.17,.22)*uv.x;
  color*=.06+.94*reveal;
  float glow=exp(-length(A.xy-vec2(-1.16,-.18))*4.1);
  color+=vec3(.029,.286,.34)*glow*spark()*(.46+.54*rim);
  if(part==10.)color=vec3(.43,1.,.976)*spark()+.38;
 `)
 const glow=m.group.children[1] as T.Points<T.BufferGeometry,T.ShaderMaterial>
 glow.material.vertexShader=uniforms+dragonPose+`
  attribute vec4 halo;
  varying vec3 tint;
  void main(){
   bool lamp=position.y<-.46;
   vec3 p=lamp?lure(position):bodyWave(position);
   vec4 at=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*at;
   gl_PointSize=clamp(viewHeight*length(modelViewMatrix[0].xyz)*halo.w/max(.25,-at.z),1.,324.);
   tint=halo.rgb*(lamp?spark():reveal*(.42+.26*cos(beatPhase(position.x))+.28*jaw));
  }`
 return m
}

// The canines are swept cones anchored to independent jaw surfaces. Stagger
// the two rows in depth so the longer teeth interlock on the closing stroke.
export function fangtooth(){
 const s=new Sculpture(),tag=(kind:number)=>dye(0,kind)
 s.loft([[-1.173,.032,.009,.018],[-1.128,.099,.078,.094],[-1.037,.193,.172,.153],
  [-.925,.234,.201,.206],[-.789,.239,.246,.239],[-.644,.136,.372,.257],
  [-.417,.039,.414,.234],[-.18,.026,.348,.202],[.151,.032,.252,.139],
  [.457,.054,.149,.096],[.708,.062,.072,.053],[.863,.05,.029,.032],[.936,.047,.004,.011]],tag(0),98,52)
 s.loft([[-1.24,-.009,.006,.015],[-1.174,-.061,.071,.097],[-1.05,-.131,.094,.156],
  [-.892,-.193,.125,.178],[-.714,-.168,.163,.195],[-.562,-.107,.154,.184],
  [-.397,-.131,.018,.04]],tag(1),47,36)
 for(const side of [-1,1]){
  s.fin([.805,.059,0],[.977,.218*side,0],[1.02,.059,0],[1.173,.05+.247*side,0],.017,tag(6))
  s.fin([-.49,.019,.197*side],[-.222,-.08,.354*side],[.08,-.18,.159*side],[.134,-.204,.291*side],.019,tag(6))
  s.ball([-.888,.231,.212*side],[.066,.067,.041],tag(4),0,21)
  s.ball([-.895,.232,.232*side],[.046,.048,.034],tag(5),0,19)
  for(let j=0;j<8;j++){
   for(const lower of [true,false]){
    const f=j/7,x=-1.132+.369*f+(lower?-.018:.011)
    const y=lower?-.062-.076*f:.097-.058*f
    const z=side*((lower?.068:.079)+.064*f)
    const h=lower?(j===1?.352:j===4?.218:.094+.044*s.roll()):(j===0?.273:j===3?.192:.096+.05*s.roll())
    const dy=lower?h:-h
    s.tube([[x,y,z],[x+.006,y+.49*dy,z*.99],[x+.092*h,y+.84*dy,z*.91],[x+.176*h,y+dy,z*.78]],
     u=>(.011+.032*h)*Math.pow(1.-u,.79),tag(lower?3:2),12,8)
   }
  }
  // Sensory channels criss-cross the brow and the cheek.
  for(let j=0;j<5;j++){
   const x=-.71+.061*j
   s.tube([[x,.277-j*.048,.236*side],[x+.094,.126-j*.034,.252*side],[x+.063,-.089-j*.018,.223*side]],.009,tag(7),11,5)
  }
  for(let j=0;j<5;j++)s.ball([-.994+.076*j,.343+.029*j,(.144+.008*j)*side],[.026,.021,.029],tag(7),.11,8)
 }
 s.patch(28,12,tag(6),(u,v)=>{
  const f=.5-.5*cos(TAU*v),crest=sin(PI*u)
  const x=-.203+.532*u+.098*crest*f
  return [x,.341-.169*u+.199*crest*f,.012*sin(TAU*v)*crest]
 },true)
 s.fin([.06,-.172,0],[.251,-.328,0],[.432,-.077,0],[.558,-.112,0],.018,tag(6))
 return shade(s,'fang',`
  if(part==1.||part==3.)p=hinge(p);
  else p=bodyWave(p);
  if(part==6.)p.y+=.055*smoothstep(.184,.33,abs(p.z))*sin(4.26*t-5.*p.z);
 `,`
  float coarse=dermNoise(A.xy*31.+grain.y*2.);
  float fleck=smoothstep(.61,.88,grain.z);
  vec3 hide=mix(vec3(.036,.032,.049),vec3(.306,.189,.146),.33*coarse+.72*grain.x);
  color=hide*(.39+key)+vec3(.033,.18,.256)*(.31*coarse+rim+.43*silver);
  color+=vec3(.36,.58,.67)*(.32*spec+.087*fleck*key+.29*rim);
  if(part==1.)color*=.72+.27*grain.x;
  if(part==2.||part==3.){
   color=mix(vec3(.137,.076,.094),vec3(.71,.77,.69),smoothstep(.03,.44,uv.x));
   color*=.43+.65*key+.22*grain.y;
   color+=vec3(.22,.59,.76)*(.2*silver+.42*rim+.22*spec);
  }
  if(part==4.||part==5.){
   color=part==4.?vec3(.41,.278,.116)*(.43+.76*grain.x):vec3(.006,.018,.022);
   color+=vec3(.631,.87,.937)*(.41*spec+.32*rim+pow(max(0.,dot(n,normalize(V+L))),102.));
  }
  if(part==6.)color*=.39+.26*cos(114.*uv.x)+.2*key;
  if(part==7.)color*=.32;
 `)
}
