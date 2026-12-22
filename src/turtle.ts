import * as T from 'three'
import {Sculpture,dye,TAU,sin,cos,cubic,mix} from './sculpture'
import {poolGLSL,type refractedSun} from './refraction'
import {causticsGLSL} from './sunlight'
import {dermisGLSL} from './materials'

export type SunPool=ReturnType<typeof refractedSun>['uniforms']

export function greenTurtle(pool:SunPool){
 const s=new Sculpture()
 // The carapace and plastron share an outline. Taper the hind end and
 // recess the nuchal edge just above the neck.
 for(const top of [true,false]){
  s.patch(top?52:26,112,dye(0,top?1:2),(u,v)=>{
   const a=TAU*v,r=sin(1.570796*u),x=r*cos(a),z=r*sin(a)
   const notch=.037*Math.exp(-44*z*z)*Math.max(0,-x)**4
   const rim=.015-.058*x-.026*x*x+.006*cos(a*24)*r**8
   const h=top?.334*cos(u*1.570796)**1.28:-.213*(1-r**3)**.55
   return [.05+.76*x+notch,rim+h,.562*z*(1-.165*x-.105*x*x)]
  },true)
 }
 // The bill, cheeks and jaw meet on one surface. The crease between
 // the mandibles is cut into that surface before the neck moves.
 s.loft([[-.918,.061,.082,.109],[-.785,.044,.112,.126],[-.68,.018,.109,.134],
  [-.55,-.021,.132,.188],[-.33,-.052,.089,.209]],dye(0,3),34,44)
 s.loft([[-1.119,.062,.001,.001],[-1.114,.07,.029,.043],[-1.093,.078,.064,.084],
  [-1.059,.08,.093,.115],[-1.018,.083,.114,.138],[-.943,.086,.135,.161],
  [-.865,.087,.131,.163],[-.789,.068,.111,.142],[-.717,.056,.081,.104],
  [-.701,.049,.001,.001]],dye(0,4),92,96)
 for(const q of [-1,1]){
  s.ball([-.987,.122,.132*q],[.054,.043,.018],dye(0,7),-.08,22)
  s.ball([-.991,.121,.142*q],[.037,.029,.017],dye(0,8),-.08,24)
  // Rounded upper and lower orbital folds around the cornea.
  for(const side of [-1,1]){
   s.patch(22,8,dye(0,7),(u,v)=>{
    const a=(.04+.92*u)*Math.PI
    const thick=.0057*sin(a)**.52
    return [-.991+(.037+thick*cos(TAU*v))*cos(a),
     .121+side*(.029+thick*cos(TAU*v))*sin(a)-.003*cos(a),
     (.145+.002*sin(a)+thick*sin(TAU*v))*q]
   },true)
  }
  // Cambered blades with thick shoulders, an elbow and narrow distal tips.
  s.patch(62,32,dye(0,10),(u,v)=>{
   const a=cubic([-.537,-.038,.251],[-.719,.013,.621],[-.615,-.043,1.038],[.056,-.119,1.199],u)
   const b=cubic([-.301,-.061,.24],[-.251,-.091,.566],[-.173,-.164,1.032],[.056,-.119,1.199],u)
   const p=mix(a,b,.5+.5*cos(TAU*v))
   return [p[0],p[1]+(.057+.034*Math.exp(-65*(u-.18)**2))*(1-u)**.57*sin(TAU*v),q*p[2]]
  },true)
  s.patch(33,24,dye(0,11),(u,v)=>{
   const a=cubic([.373,-.06,.218],[.478,-.102,.483],[.689,-.087,.664],[.901,-.11,.463],u)
   const b=cubic([.505,-.103,.122],[.602,-.11,.274],[.856,-.147,.206],[.901,-.11,.463],u)
   const p=mix(a,b,.5+.5*cos(TAU*v))
   return [p[0],p[1]+.062*(1-u)*sin(TAU*v),q*p[2]]
  },true)
 }
 s.loft([[.52,-.103,.062,.082],[.722,-.105,.057,.052],[.869,-.124,.001,.001]],dye(0,3),14,16)
 const model=s.build(1)
 const mesh=model.group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 Object.assign(mesh.material.uniforms,pool)
 mesh.material.vertexShader=vertexShader
 mesh.material.fragmentShader=fragmentShader
 model.group.name='kaplumbaga'
 return model
}

const shared=`
 uniform float t;
 varying vec3 rest,P,N,world;
 float jawLine(vec3 q){
  return q.y-(.026+.031*smoothstep(.913,1.112,-q.x)+.006*sin(24.*q.x)+.009*smoothstep(.1,.131,abs(q.z)));
 }
 flat varying float part;
`
const vertexShader=shared+`
 attribute vec4 info;
 mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
  vec3 p=position,n=normal;
  part=info.z;
  rest=p;
  if(part==4.){
   float groove=exp(-abs(jawLine(p))*119.)*smoothstep(.89,.957,-p.x);
   p.z*=1.-.027*groove;
   p.x+=groove*.004;
  }
  float side=sign(p.z);
  float stroke=1.53*t+.43*sin(.61*t)+.28*cos(.27*t);
  if(part==10.){
   // Shoulder rotation, forearm twist and a lag at the tip. Keep the
   // attachment fixed, and sweep aft during the fast downstroke.
   float span=info.x;
   float w=smoothstep(.0,.28,span);
   float cycle=stroke-.72*span*span+.108*side;
   float phase=cycle-.46*cos(cycle);
   float drive=.59+.41*smoothstep(-.78,.58,sin(.56*t));
   float lift=(.824*sin(phase)*drive+.024*side-.067)*w;
   float sweep=-.31*cos(phase)*w*drive;
   float twist=(.41*cos(phase+.32)+.086)*span;
   vec3 hinge=vec3(-.39,-.054,.294*side);
   p-=hinge;
   p.xy=rot(twist)*p.xy;n.xy=rot(twist)*n.xy;
   p.xz=rot(side*sweep)*p.xz;n.xz=rot(side*sweep)*n.xz;
   p.yz=rot(-side*lift)*p.yz;n.yz=rot(-side*lift)*n.yz;
   p+=hinge;
  }else if(part==11.){
   float rudder=.202*sin(.94*t+side)*info.x;
   p.xy=vec2(.44,-.093)+rot(rudder)*(p.xy-vec2(.44,-.093));
   n.xy=rot(rudder)*n.xy;
  }else if(part>=3.&&part<=9.){
   float flex=1.-smoothstep(-.805,-.562,p.x);
   float yaw=(.18*sin(.794*t+.41)-.082)*flex;
   float pitch=(.093*cos(1.14*t)-.029*cos(stroke-.44))*flex;
   p.x+=.61;
   p.xz=rot(yaw)*p.xz;n.xz=rot(yaw)*n.xz;
   p.xy=rot(pitch)*p.xy;n.xy=rot(pitch)*n.xy;
   p.x-=.61;
  }
  world=(modelMatrix*vec4(p,1.)).xyz;
  P=(viewMatrix*vec4(world,1.)).xyz;
  N=normalMatrix*n;
  #ifdef REEF_SHADOW
   gl_Position=sunClip(P);
  #else
   gl_Position=projectionMatrix*vec4(P,1.);
  #endif
 }`

const fragmentShader=shared+poolGLSL+causticsGLSL+dermisGLSL+`
 uniform float strength,mist;
 uniform mat4 modelMatrix;
 uniform vec3 lightDir;
 // Compare five vertebral and four costal centres on each half-shell.
 // The difference between the two closest distances gives a bevel mask.
 vec3 plates(vec2 p){
  float a=9.,b=9.;
  vec2 local=vec2(0.);
  for(int i=0;i<9;i++){
   float x=(float(i)-4.)*.186;
   float z=(i%2==0)?0.:.585-.53*x*x;
   vec2 d=(p-vec2(x,z))*vec2(1.,.81);
   float r=dot(d,d);
   if(r<a){b=a;a=r;local=d;}
   else b=min(b,r);
  }
  return vec3(local,sqrt(b)-sqrt(a));
 }
 vec2 scales(vec2 uv){
  vec2 tile=floor(uv),f=fract(uv);
  float a=8.,b=8.,seed=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 q=vec2(float(i),float(j));
   float h=dermHash(tile+q);
   vec2 d=q+.5+.58*(vec2(h,dermHash(tile+q+4.8))-.5)-f;
   float r=dot(d,d);
   if(r<a){b=a;a=r;seed=h;}
   else b=min(b,r);
  }
  return vec2(sqrt(b)-sqrt(a),seed);
 }
 void main(){
  vec3 v=normalize(-P),n=normalize(N+vec3(.00001));
  if(dot(n,v)<0.)n=-n;
  vec3 p=rest;
  p.z=abs(p.z);
  vec3 g=hideDetail(p*2.64);
  float h=.0024*g.x+.00092*g.y+.00028*g.z;
  float freckle=dermNoise(vec2(p.x-.32*p.z,p.y+.51*p.z)*187.+g.xy);
  float gloss=.42;
  vec3 pigment=vec3(.93,.805,.559);
  if(part<2.5){
   float x=(p.x-.05)/.76;
   vec2 q=vec2(x,p.z/(.562*(1.-.165*x-.105*x*x)));
   float r=length(q);
   if(part<1.5){
    vec3 tile=plates(q+.014*g.xy);
    float seam=tile.z;
    float theta=atan(q.y,q.x+.000001);
    if(r>.881){
     float margin=abs(fract(theta*3.81972+.5+.014*g.y)-.5);
     seam=margin*.27;
    }
    seam=min(seam,abs(r-.881)*1.68);
    float aa=min(.019,.54*fwidth(seam));
    float bevel=smoothstep(.0,.025,seam);
    float join=1.-smoothstep(.0005,.005+aa,seam);
    float edge=exp(-abs(seam-.011)*126.);
    vec2 d=tile.xy+vec2(.11,.018);
    float angle=atan(d.y,d.x+.00001);
    float flow=mix(.5,dermNoise(vec2(angle*13.+1.49*g.x,length(d)*17.)),smoothstep(.039,.17,length(d)));
    // Amber fibres radiate from the growth centre of each scute.
    vec2 ray=d/max(.009,length(d));
    float fibre=dermNoise(34.*ray+.49*g.xy+length(d)*2.);
    float rings=sin(206.*length(d)+11.*g.x+3.16*fibre);
    float fleck=dermNoise(95.*q+2.*g.y);
    float edgeWear=smoothstep(.65,.851,r);
    float amber=smoothstep(.22,.82,.42+.68*g.x+.29*g.y+.237*(flow-.5)+.19*(fleck-.5));
    pigment=mix(vec3(.142,.095,.061),vec3(.714,.517,.266),amber);
    pigment+=vec3(.058,.076,.026)*(.5+g.x);
    pigment+=vec3(.29,.215,.058)*(fibre-.46)*(.46+smoothstep(.02,.16,length(d)));
    pigment*=1.+.086*rings+.19*(freckle-.5);
    pigment=mix(pigment,vec3(.117,.218,.099),.24*edgeWear*smoothstep(.31,.78,fleck));
    pigment*=.83+.17*bevel+.11*g.z;
    pigment+=vec3(.323,.257,.152)*edge;
    pigment=mix(pigment,vec3(.106,.085,.049),.88*join);
    pigment=mix(pigment,vec3(.977,.794,.443),smoothstep(.977,1.,r)*.76);
    h+=.0048*bevel+.00024*flow+.00067*fibre+.00019*rings;
   }else{
    float seam=min(abs(q.y-.025),abs(fract(3.1*x+.34*q.y)-.5));
    pigment*=.88+.18*g.x+.12*smoothstep(.0,.019,seam);
   }
  }else if(part<3.5){
   float fold=sin(129.*p.x+12.*p.y+14.*g.x);
   h+=.0016*fold;
   pigment*=.60+.118*fold+.26*g.y;
  }else if(part<5.5||part>9.5){
   bool head=part<5.5;
   vec2 cheek=vec2(p.x-.28*p.z,.91*p.y-.68*p.z);
   vec2 uv=head?cheek*vec2(20.,22.):vec2(p.x+.31*p.z,p.z-.16*p.x)*vec2(19.,24.);
   vec2 sc=scales(uv+.109*g.xy);
   float gap=sc.x;
   float forehead=smoothstep(.128,.174,p.y)*(1.-smoothstep(-.963,-.913,p.x));
   if(head){
    float cranial=min(p.z,abs(p.x+.97+.46*p.z*p.z+.002*g.x))*20.;
    gap=mix(gap,cranial,forehead*.58);
    sc.y=mix(sc.y,.42,forehead);
   }
   float aa=min(.16,fwidth(gap)*.43);
   float tile=smoothstep(.012,.105+aa,gap);
   float pale=head?1.-smoothstep(.041,.103,p.y-.05*(p.x+1.)):1.-smoothstep(.293,.56,p.z);
   if(head){
    pale=1.-smoothstep(-.009,.031,jawLine(p)+.006*g.x+.009*(freckle-.5));
    pale=mix(pale,.71,.43*smoothstep(1.016,1.11,-p.x));
   }
   vec3 scale=mix(vec3(.117,.061,.047),vec3(.481,.325,.164),sc.y+.36*g.x);
   scale*=.91+.23*freckle+.079*sin(78.*gap+.61*g.y);
   if(head)scale*=1.-.5*exp(-length((p.xy-vec2(-.991,.121))*vec2(14.,19.)));
   else scale*=.91+.14*smoothstep(.01,.29,gap);
   pigment=mix(vec3(.821,.726,.509),scale,tile*(1.-.89*pale));
   pigment*=.94+.22*g.y+.134*g.z+.11*(freckle-.5);
   if(!head)pigment*=.62+.38*smoothstep(.28,.67,p.z);
   else pigment*=.76+.24*smoothstep(.74,.935,-p.x);
   h+=.0027*tile;
   if(head){
    float crease=jawLine(p);
    float lip=smoothstep(.892,.954,-p.x);
    float gapWidth=.0017+min(.002,.69*fwidth(crease));
    pigment*=1.-.46*lip*exp(-132.*abs(crease));
    pigment=mix(pigment,vec3(.021,.017,.012),lip*(1.-smoothstep(.001,gapWidth,abs(crease))));
    float nose=length((p.xz-vec2(-1.092,.037))*vec2(174.,119.));
    float nostril=(1.-smoothstep(.57,1.01,nose))*smoothstep(.084,.119,p.y);
    pigment*=1.-.93*nostril;
    h-=.0045*lip*exp(-abs(crease)*129.)+.003*nostril;
   }
  }else if(part<6.5)pigment=vec3(.048,.024,.012);
  else if(part<7.5)pigment=vec3(.19,.117,.059)*(.87+.46*g.y);
  else{
   vec2 eye=(p.xy-vec2(-.991,.121))*vec2(27.,34.);
   float iris=smoothstep(.61,.74,length(eye))*(1.-smoothstep(.79,.97,length(eye)));
   pigment=vec3(.009,.016,.018)+iris*vec3(.294,.168,.059)*(.84+.21*sin(49.*atan(eye.y,eye.x+.00001)));
   gloss=.213;h=0.;
  }
  n=relief(n,P,h*length(modelMatrix[0].xyz));
  vec3 L=normalize(lightDir);
  float key=clamp(.36+.64*dot(n,L),0.,1.);
  vec3 sampleAt=vec3(world.xy,-world.z);
  float field=clamp(irradiance(sampleAt,1.27),.38,3.9);
  float stripe=caustics((sampleAt.xz+.39*sampleAt.y)*.78,t*.61);
  float glint=max(0.,field-1.)+.85*stripe;
  float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
  vec3 col=pigment*(vec3(.138,.311,.414)+key*vec3(.683,.726,.684))*(.723+.277*field);
  col+=vec3(.116,.327,.367)*glint*key*key;
  col+=vec3(.092,.147,.119)*max(n.y,0.)*key;
  col+=vec3(.097,.29,.34)*edge*(.47+.53*key);
  col+=vec3(.43,.771,.83)*wetHighlight(n,v,L,gloss)*(.51+.32*field);
  if(part==8.){
   vec3 reflected=reflect(-v,n);
   float ripple=dermNoise(7.67*reflected.xz+t*.33)+.46*dermNoise(21.*reflected.xz-t*.41);
   float sky=smoothstep(.28,.91,reflected.y+.2*ripple);
   float glint=pow(max(0.,dot(reflected,normalize(vec3(.32,.74,.59)))),68.);
   col=pigment*(.68+.29*key)+vec3(.134,.315,.391)*sky*(.31+.74*ripple)+vec3(.88,.987,1.)*glint;
  }
  vec3 fog=vec3(.021,.259,.332);
  col=mix(col,fog,.062+.077*smoothstep(3.7,10.,length(P))+.75*mist);
  if(strength<.999&&dermHash(floor(gl_FragCoord.xy))>strength)discard;
  gl_FragColor=vec4(col,1.);
 }`
