import type {SunPool} from './turtle'
import {nursery} from './nursery'
import {Fall} from './whalefall'
import {Hadal} from './hadal'
import {Landing} from './landing'
import {Expeditions} from './expeditions'
import {Passages,coastalShoal as shoal} from './passages'
import {sunlightGLSL,causticsGLSL} from './sunlight'
import * as T from 'three'
import {Sculpture,beam,dye,cos,sin,TAU} from './sculpture'
import type {V} from './sculpture'

// Shared with the last stretch of the surface, so there is no cut from
// refracted daylight to the open ocean. st.y grows toward the ocean floor.
export const abyssGLSL=sunlightGLSL+`
uniform float solar;
uniform sampler2D volume;
// Reconstruct the integrated signal between neighbouring rays. The high
// frequency shafts and the silhouette stay at the original canvas resolution.
vec4 scatterAt(vec2 st){
 vec2 uv=vec2(st.x,1.-st.y);
 vec2 r=vec2(.78,.78)/vec2(textureSize(volume,0));
 return .25*(texture(volume,uv+r)+texture(volume,uv-r)+texture(volume,uv+vec2(r.x,-r.y))+texture(volume,uv+vec2(-r.x,r.y)));
}
uniform vec4 probe,signal;
vec3 pelagic(vec2 st){
 float twilight=envelope(3.2,8.);
 float night=1.-solar;
 float abyss=envelope(14.3,18.);
 float trench=envelope(19.,22.9);
 float t=seconds*.12;
 vec2 q=(st-vec2(.50,.0))*vec2(aspect,1.);
 float x=q.x-.28*aim.x+.22*cos(phase*.88+t*.15);
 float h=q.y;
 vec2 drift=vec2(q.x+.24*aim.x,h+phase*.69);
 float haze=noise(drift*3.1+vec2(t*.34,0.))*.57+noise(drift*8.9+t*.18)*.28+noise(drift*21.-t*.12)*.15;
 float beam=(x-.145)/(.53+h)+.015*sin(seconds*.47+phase);
 float ray=noise(vec2(beam*24.,t))*.56+noise(vec2(beam*78.,t*1.5))*.32+noise(vec2(beam*215.,t*2.2))*.12;
 float top=exp(-length(vec2(x,h+.056))*2.48);
 vec3 day=mix(vec3(.004,.234,.318),vec3(.009,.058,.161),twilight)*exp(-h*1.22);
 day+=mix(vec3(.043,.51,.6),vec3(.035,.18,.42),twilight)*(.45+.87*haze)*exp(-h*1.79);
 // Narrow high-frequency streaks disappear first. The diffuse blue
 // wash persists, while the last rays retreat towards the upper edge.
 float falloff=exp(-h*night*5.6);
 float filament=pow(ray,3.)*(1.03+1.46*envelope(4.44,5.91))*solar*(1.-envelope(6.29,7.61));
 day+=mix(vec3(.6,1.,.98),vec3(.31,.61,.91),twilight)*top*(.32+filament)*falloff;
 float fan=pow(noise(vec2(beam*47.+t*.23,t*.69)),5.);
 day+=vec3(.11,.55,.92)*exp(-h*1.87-x*x*2.7)*falloff*fan*envelope(4.61,5.88)*solar*(1.-envelope(6.12,7.39));
 vec3 black=mix(vec3(.005,.018,.053),vec3(.004,.052,.082),abyss);
 black=mix(black,vec3(.009,.043,.061),trench);
 float dusk=envelope(6.,7.68)*(1.-envelope(11.12,12.98));
 black=mix(black,vec3(.001,.009,.033),dusk);
 // Narrow blue window overhead as direct shafts give way to diffuse light.
 float residual=envelope(6.,7.43)*(1.-envelope(8.18,9.95));
 vec3 water=mix(day,black*(.73+.57*haze),night);
 float windowLight=exp(-3.91*h-2.41*x*x);
 water+=residual*windowLight*vec3(.016,.126,.228)*(.53+.59*haze);
 // Backscatter of the observation light. It follows the diver's gaze.
 vec2 target=vec2(.22*sin(phase*1.64)+aim.x*.46,.29+aim.y*.51);
 vec2 d=q-target;
 float spill=exp(-dot(d,d)*3.65);
 float lamp=exp(-pow(abs(d.x-.38*d.y)/(.32+.29*h),2.))*exp(-1.04*h);
 vec3 hue=mix(vec3(.072,.23,.348),vec3(.164,.107,.34),.45+.4*sin(phase*1.81));
 hue=mix(hue,vec3(.09,.282,.31),trench);
 water+=hue*(spill*.29+lamp*(.098+.46*haze)+.13*top)*smoothstep(4.,10.,phase)*(1.-.89*dusk);
 // Soft blue backscatter, lit from within the water column.
 float current=.43+.24*sin(q.x*3.3+phase*2.3+t)+.081*sin(q.x*7.8-t*1.7);
 water+=vec3(.006,.106,.22)*dusk*exp(-abs(h-current)*5.)*haze*haze;
 // The shoal conceals a change of location. Fade the cold-blue cast
 // through the silver reflections, then open up the sunlit tropical shelf.
 float fronts=smoothstep(1.81,1.92,phase);
 water*=mix(vec3(.71,.76,1.07),vec3(1.),fronts);
 float lagoon=smoothstep(1.84,2.17,phase)*(1.-smoothstep(3.46,4.41,phase));
 water+=vec3(.012,.092,.052)*lagoon*exp(-h*1.48)*(.61+haze);
 if(phase>1.8&&phase<5.8){
  float direct=smoothstep(1.8,1.976,phase)*(1.-smoothstep(4.97,5.8,phase));
  water=mix(water,sunlight(st,water,haze),direct);
 }
 if(phase<7.72){
  vec4 scatter=scatterAt(st);
  float transmission=solar*(1.-envelope(6.29,7.72));
  float glow=1.-.63*sunPose.z;
  water*=1.-transmission*(.27-.31*scatter.a);
  vec3 energy=scatter.rgb*transmission*glow*(.62+.27*haze);
  water+=energy*(1.-.58*min(water,vec3(1.)));
  // Compress the brightest shafts without clipping to saturated cyan.
  vec3 excess=max(water-.73,vec3(.0));
  water-=excess*excess/(.29+excess);
 }
 float vortex=1.-smoothstep(.13,1.21,abs(phase-6.));
 float midnight=1.-smoothstep(.13,1.54,abs(phase-10.));
 float radius=length(vec2(q.x/aspect,h-.5));
 water+=vec3(.062,.24,.316)*vortex*exp(-abs(radius-.447)*11.);
 water*=1.-.67*vortex*(1.-smoothstep(.065,.398,radius));
 water+=vec3(.018,.028,.071)*midnight*exp(-abs(radius-.43)*5.);
 if(residual>.001){
  float particles=smoothstep(.792,.963,noise(drift*27.-t*.35));
  water+=vec3(.027,.063,.104)*particles*residual*windowLight;
 }
 if(probe.w>.001){
  // Light suspended matter along a cone cast towards the point of interest.
  vec2 light=vec2(.94*aspect,-.14);
  vec2 focus=probe.xy*vec2(aspect,1.);
  vec2 axis=normalize(focus-light+vec2(.001,0.));
  vec2 travel=st*vec2(aspect,1.)-light;
  float along=dot(axis,travel);
  float side=dot(vec2(-axis.y,axis.x),travel)/(.09+.318*max(0.,along));
  float band=.8+.2*noise(vec2(side*17.,t*2.4));
  float column=exp(-2.6*side*side)*exp(-.81*max(.0,along))*smoothstep(-.03,.29,along);
  float foggy=exp(-3.46*dot(focus-travel-light,focus-travel-light));
  float cone=column*band*(.47+1.38*haze);
  vec3 hue=mix(vec3(.055,.351,.48),vec3(.184,.34,.57),envelope(11.8,12.22));
  water*=1.-.4*probe.w;
  float exposure=mix(.58,1.,smoothstep(.6,1.52,aspect));
  water+=hue*probe.w*(foggy*.48+cone*.87)*exposure;
  water+=vec3(.17,.022,.019)*exposure*envelope(12.3,12.76)*probe.w*foggy*(.67+.49*haze);
 }
 float fall=envelope(15.14,15.48)*(1.-envelope(15.91,16.41));
 float beamSpot=length((st-vec2(.39+.16*envelope(15.33,15.76),.49)-aim*.22)*vec2(aspect,1.));
 water+=vec3(.016,.249,.321)*exp(-beamSpot*2.51)*fall*(.34+haze);
 float vents=1.-smoothstep(.2,1.44,abs(phase-17.));
 float plume=envelope(16.17,16.47)*(1.-envelope(16.62,16.89));
 float shaft=exp(-abs((st.x-.91+.81*h-.39*aim.x)*aspect)*5.);
 water+=vec3(.073,.311,.34)*plume*(.36+.57*haze)*shaft;
 water+=vents*(vec3(.06,.273,.315)*(.33+1.5*haze)*(.71+.23*haze)*exp(-h*1.65)+vec3(.22,.118,.033)*exp(-abs(h-.83)*6.));
 water+=vec3(.026,.127,.172)*trench*(.23+.78*haze)*(.26+.45*haze);
 float phantom=envelope(18.11,18.5)*(1.-envelope(19.4,19.81));
 float veil=exp(-length(vec2(q.x-.21*aspect*envelope(18.54,18.96)+.26*envelope(19.07,19.39),h-.39))*3.);
 water*=1.-.68*phantom;
 water+=vec3(.124,.237,.423)*phantom*veil*(.21+haze);
 water+=vec3(.151,.032,.076)*veil*phantom*envelope(18.67,19.)*(1.-envelope(19.38,19.61));
 float vignette=sat(.64*dot(vec2(q.x*.87,h-.37),vec2(q.x*.87,h-.37)));
 water*=1.-.57*vignette;
 water*=1.-.39*envelope(4.,5.)*(1.-envelope(7.5,8.4))*(1.-smoothstep(.018,.184,h));
 float blackout=envelope(13.3,13.54)*(1.-envelope(13.72,13.98));
 float charge=envelope(14.11,14.43)*(1.-envelope(14.54,14.86));
 water*=1.-.948*blackout-.83*charge;
 // A narrow arc of suspended marine snow catches each acoustic pulse.
 // The visible pressure wave is an illustration, not emitted light.
 if(abs(signal.w)>.001){
  vec2 v=(st-signal.xy)*vec2(aspect,1.);
  float r=length(v);
  if(signal.w>0.){
   float gap=r-1.21*signal.z;
   float ring=exp(-abs(gap)*112.)+.27*exp(-abs(gap+.058)*73.);
   float density=signal.w*(1.-smoothstep(.58,1.31,signal.z))*exp(-1.31*r);
   float spread=.13+.87*smoothstep(-.44,.29,-v.x/max(r,.001));
   water+=vec3(.094,.41,.58)*density*spread*(.25+.74*haze)*(ring+.19*exp(-14.*abs(gap)));
  }else{
   float side=v.y+.123*v.x+.09*sin(seconds*.91)*v.x;
   float forward=(1.-smoothstep(.0,.023,v.x))*exp(3.1*min(0.,v.x));
   float k=side/(.018+.27*abs(v.x));
   float plume=forward*exp(-k*k)*(.39+.62*haze);
   water+=vec3(.55,.022,.009)*(-signal.w)*(plume+.77*exp(-r*14.));
  }
 }
 if(phase>21.){
  float dim=envelope(21.08,21.37)*(1.-envelope(21.57,21.94));
  float landing=envelope(22.12,22.38);
  water*=1.-.81*dim-.77*landing;
  water+=dim*vec3(.05,.24,.31)*exp(-length((st-probe.xy)*vec2(aspect,1.))*5.)*(.4+haze);
  float pool=length(vec2(q.x-.08*aspect+.427*aspect*envelope(22.731,22.979),h-.69));
  water+=vec3(.073,.306,.341)*landing*exp(-pool*3.)*(.38+.96*haze);
  // A distant opposing escarpment moves more slowly than the foreground.
  if(landing>.0){
   float pan=st.x+.008*aim.x+.137*envelope(22.731,22.979);
   float gap=abs(pan-.65);
   float rock=.12*noise(vec2(pan*9.,6.))+.049*noise(vec2(pan*31.,11.))+.017*noise(vec2(pan*117.,19.));
   float lip=.694-rock-.51*gap-.07*envelope(22.48,22.71);
   float shelf=smoothstep(lip,lip+.012,h);
   float depthFog=exp(-abs(h-lip)*5.);
   water+=landing*vec3(.021,.105,.148)*depthFog*(.24+.76*haze)*(1.-.74*shelf);
  }
 }
 return water+(hash(gl_FragCoord.xy)-.5)*.014;
}
`

// Three staggered ledges and ravine walls. Relief is sampled in the vertex
// shader, smaller sediment and strata in the fragment shader.
const basalt=`
 float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){
  vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
 }
 float strata(vec2 v){
  return noise(v)*.59+noise(v*2.21)*.25+noise(v*5.6)*.116+noise(v*13.9)*.044;
 }
 uniform float phase,seconds,ratio,opacity,shelf,wall,screenY;
 uniform vec2 gaze;
 varying vec3 xyz;
 varying vec2 rock;
`
function terrain(side:number,shadow:T.Texture){
 const uniforms={shadowMapSun:{value:shadow},phase:{value:0},seconds:{value:0},ratio:{value:1},opacity:{value:0},shelf:{value:0},wall:{value:side},screenY:{value:0},gaze:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,transparent:true,depthWrite:false,
  vertexShader:basalt+`
  void main(){
   float z=9.5+24.4*uv.y;
   float x=(uv.x-.5)*z*ratio*1.32;
   vec2 p=vec2(x+gaze.x*1.7,z+shelf*18.);
   if(wall!=0.){
    p.x=uv.x*z*1.6+wall*189.+phase*6.8;
    p.y=z+phase*1.48;
   }
   float h=strata(p*vec2(.31,.23));
   float outcrop=pow(abs(strata(p*.089)-.44)*1.9,2.);
   float ledge=1.52*h+3.46*outcrop+.47*strata(p*1.15);
   float ridge=pow(abs(uv.x-.5)*1.76,3.)*(2.+4.*h);
   vec3 v;
   if(wall==0.){
    float slope=(screenY-.798)*.89*z;
    v=vec3(x,slope+ledge-2.26+ridge+.135*(z-18.)+.42*gaze.y-7.8*(1.-smoothstep(0.,.148,uv.y)),-z);
   }else{
    float hadal=smoothstep(18.6,20.,phase);
    float cliff=z*ratio*(.493+.054*sin(phase*1.63+wall)-hadal*.094)+.92;
    v=vec3(wall*(cliff-ledge*min(1.42,ratio*1.25))+gaze.x*1.55,(uv.x-.5)*z*1.6,-z);
   }
   rock=p;xyz=v;gl_Position=projectionMatrix*vec4(v,1.);
  }`,
  fragmentShader:basalt+causticsGLSL+`
  uniform sampler2D shadowMapSun;
  void main(){
   vec3 n=normalize(cross(dFdx(xyz),dFdy(xyz)));
   float sand=noise(rock*73.);
   float g=strata(rock*2.63);
   float vein=sin(rock.y*12.+g*4.+rock.x*1.34);
   float day=1.-smoothstep(4.,8.,phase);
   vec3 clay=mix(vec3(.168,.269,.304),vec3(.375,.433,.412),smoothstep(17.,23.,phase));
   vec3 teal=mix(clay,vec3(.087,.395,.399),day);
   vec3 basalt=mix(vec3(.004,.018,.031),vec3(.006,.117,.157),day);
   vec3 l=normalize(vec3(-.44+gaze.x,1.,.36));
   float key=max(0.,dot(n,l));
   float edge=1.-smoothstep(20.,34.,-xyz.z);
   float shade=(.182+.816*key)*(.38+.97*g+.39*(sand-.5));
   shade*=.914+.086*vein;
   vec2 a=xyz.xy/-xyz.z;
   float torch=exp(-length((a-vec2(.48*gaze.x,-.31-.35*gaze.y))*vec2(2.12,3.2)));
   vec3 col=mix(basalt,teal,shade*(day*.58+.24+1.49*torch+.31*smoothstep(18.,20.,phase)));
   if(day>.001){
    float glints=caustics(rock*.94+g*.34,seconds*.61);
    col+=day*glints*(.22+.78*key)*vec3(.119,.492,.413);
    if(phase>2.72&&phase<3.81&&wall==0.){
     float pass=smoothstep(3.108,3.409,phase);
     float leave=smoothstep(3.424,3.741,phase);
     float x=.5+a.x*1.12/ratio;
     float cx=mix(ratio<1.1?.5:.282,.489,pass)+leave;
     vec2 d=vec2((x-cx)*4.2,(xyz.z+15.)*.22);
     float shade=exp(-dot(d,d))*.56;
     col*=1.-(.17+shade)*smoothstep(2.72,2.98,phase)*(1.-smoothstep(3.56,3.81,phase));
    }
    if(phase>2.45&&phase<2.94){
     // Project the whale onto the reef. Offset the sample by rock height
     // and soften the resulting shadow with a small circular kernel.
     vec2 uv=vec2(.5+a.x*1.12/ratio,.52+.026*(xyz.z+15.))+.018*g;
     float shade=0.;
     for(int i=0;i<12;i++){
      float angle=float(i)*2.39996;
      vec2 dp=vec2(cos(angle)/ratio,sin(angle))*sqrt(float(i)+.5)*.033;
      shade+=texture(shadowMapSun,clamp(uv+dp,.001,.999)).r;
     }
     col*=1.-.066*shade;
    }
   }
   float fog=smoothstep(27.,34.,-xyz.z);
   if(phase>21.){
    float pool=length(vec2(a.x+.318*ratio*smoothstep(22.731,22.979,phase),a.y+.266));
    float torch=exp(-pool*3.92);
    col*=.33+1.19*torch;
    col+=vec3(.064,.151,.157)*torch;
   }
   gl_FragColor=vec4(col,opacity*(1.-fog)*(.57+.43*edge));
  }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1,side?80:127,70),mat)
 mesh.renderOrder=side?1:2
 mesh.frustumCulled=false
 return {mesh,uniforms}
}

// Details on the ledges are real meshes placed behind the swimming animal.
// Small groups are only built once the camera reaches the relevant region.
function landmark(kind:number){
 const s=new Sculpture()
 if(kind===18){
  for(let i=0;i<25;i++){
   const x=(s.roll()-.5)*2,z=s.roll()*.49,h=.22+.65*s.roll()
   const stalk:V=[x+.16*sin(i),h,z]
   s.tube([[x,-.34,z],[x,.16,z],stalk],u=>.026-.013*u,0xddc09e,9,6)
    for(let j=0;j<7;j++){
     const a=TAU*j/7
     s.tube([stalk,[stalk[0]+.055*cos(a),h+.085,z+.051*sin(a)],[stalk[0]+.083*cos(a),h+.15,z+.079*sin(a)]],u=>.012*(1-u),0xdb5642,5,4)
    }
  }
 }else if(kind===23){
  // A free-falling benthic lander with a strobe, sample rack and tripod.
  for(let i=0;i<3;i++){
   const a=TAU*i/3
   const at:V=[.6*cos(a),-.05,.6*sin(a)]
   s.tube([at,[0,.832,0]],.034,0x8b9b9a)
   const b=a+TAU/3
   s.tube([[.409*cos(a),.23,.409*sin(a)],[.409*cos(b),.23,.409*sin(b)]],.016,0x58696d)
   s.tube([[.244*cos(a),.474,.244*sin(a)],[.244*cos(b),.474,.244*sin(b)]],.016,0xbed6d7)
   s.ball([.409*cos(a),.23,.409*sin(a)],[.052,.041,.051],0xd18b3c,0,8)
   s.ball(at,[.154,.031,.154],0x343d4a)
   const radial=(r:number,h:number):V=>[r*cos(a),h,r*sin(a)]
   s.tube([radial(.60,-.034),radial(.536,.042)],.052,0x445968,4,12)
   s.tube([radial(.525,.06),radial(.458,.153)],.041,0xf49628,4,12)
   s.tube([radial(.378,.271),radial(.324,.354)],.04,0x152634,4,12)
   s.tube([radial(.405,.234),radial(.32,.488),radial(.063,.636)],.012,0x20282b,13)
   const hoop:V[]=Array.from({length:29},(_,j)=>[
    at[0]+.137*cos(TAU*j/28),-.037,at[2]+.137*sin(TAU*j/28)])
   s.tube(hoop,.012,0x8e9c99,28,6)
   const equator:V[]=Array.from({length:31},(_,j)=>[
    .201*cos(a)+.172*cos(TAU*j/30),.768,.201*sin(a)+.172*sin(TAU*j/30)])
   s.tube(equator,.012,0x463c2a,30,6)
   s.ball([.201*cos(a),.769,.201*sin(a)],[.173,.173,.173],0xfba125)
  }
  s.tube([[0,.129,0],[0,1.58,0]],.034,0xe6e6c9)
  s.tube([[0,1.06,0],[0,1.21,0]],.037,0xe79c41)
  for(let j=0;j<5;j++){
   const a=TAU*j/5
   s.tube([[.128*cos(a),.092,.128*sin(a)],[.128*cos(a),.344,.128*sin(a)]],.057,0x879ea3,6,12)
  }
  s.tube([[0,.338,0],[0,.53,0]],.284,0x38627a,4,32)
  for(const y of [.347,.52]){
   s.tube([[0,y-.012,0],[0,y+.012,0]],.294,0x94a5a6,2,32)
   for(let j=0;j<14;j++){
    const a=TAU*j/14
    s.ball([.293*cos(a),y,.293*sin(a)],[.012,.012,.012],0x263443,0,5)
   }
  }
  // Pressure housing, optical port, instrumentation leads and mast bands.
  const port=(d:number):V=>[.57*d,.434,.822*d]
  s.tube([port(.25),port(.367)],.093,0x101d22,4,24)
  s.tube([port(.361),port(.378)],.087,0xa4babb,3,24)
  s.ball(port(.372),[.071,.071,.071],0x071d2c,0,16)
  s.ball([.236,.461,.345],[.012,.012,.012],beam(0x85edff,.91),0,6)
  for(const y of [1.23,1.36,1.49])s.tube([[0,y,0],[0,y+.045,0]],.035,0x1c2e37,3,12)
  for(const q of [-1,1]){
   s.tube([[.018,1.48,0],[.062*q,1.295,.018],[.058*q,1.11,.022],[.021*q,.964,0]],.009,0x192530,16)
   s.tube([[0,.58,.04],[q*.27,.496,.13],[q*.33,.512,.173],[q*.38,.571,.19]],.011,0x172931,12)
   s.tube([[q*.312,.576,.172],[q*.379,.576,.19]],.075,0x142737,3,12)
  }
  s.ball([0,1.6,0],[.047,.056,.047],beam(0xffb055,1.8))
  s.glow([0,1.6,0],.73,0xff6a2a)
  for(const q of [-1,1]){
   s.tube([[0,.583,0],[q*.383,.572,.19]],.028,0x9ea39f)
   s.ball([q*.388,.576,.194],[.073,.048,.06],beam(0x94efff))
   s.glow([q*.388,.576,.194],1.14,0x81dcff)
  }
 }else{
  // A small group of comb jellies, each with its own translucent bell.
  for(let i=0;i<6;i++){
   const x=s.roll()*2-1,y=s.roll()*.9,z=s.roll()*1.6
   const r=s.roll()*.115+.058
   s.ball([x,y,z],[r,r*.87,r],dye(0x83bed5,4,.46,.21),0,9)
   for(let j=0;j<5;j++){
    const d=r*.4*(j-2)
    s.tube([[x+d,y,z],[x+d,y-r,z],[x+d*1.44,y-r*1.7,z],[x+d+.038,y-r*2.38,z]],u=>.007*(1-u),dye(0xa1d8df,0,.57,.32),9,4)
   }
   s.glow([x,y,z],.64,0x208ecf)
  }
 }
 return s.build(0,kind===23)
}
export class Habitat{
 private formations:ReturnType<typeof terrain>[]
 readonly garden:ReturnType<typeof nursery>
 private school=shoal()
 readonly escort=shoal(true)
 private passages:Passages
 private expeditions:Expeditions
 private fall:Fall
 private hadal?:Hadal
 private landing?:Landing
 private marks=new Map<number,ReturnType<typeof landmark>>()
 private marker(i:number){
  let mark=this.marks.get(i)
  if(!mark){
   mark=landmark(i)
   mark.group.visible=false
   this.marks.set(i,mark)
   this.scene.add(mark.group)
  }
  return mark
 }
 get reefBackground(){return [this.school.mesh,this.formations[0].mesh]}
 get twilightWater(){return [this.passages.shoal,this.passages.plankton]}
 get jellyBackground(){
  return [this.marker(5).group,this.school.mesh,this.passages.rays,this.formations[0].mesh]
 }
 constructor(private scene:T.Scene,shadow:T.Texture,private renderer:T.WebGLRenderer,pool:SunPool,squidTrail:T.Vector4,tap:T.Vector3){
  this.garden=nursery(pool,tap)
  this.escort.mesh.material.uniforms.shoalTap.value=tap
  this.school.mesh.material.uniforms.shoalTap.value=tap
  this.formations=[-1,1,0].map(side=>terrain(side,shadow))
  for(const {mesh} of this.formations)scene.add(mesh)
  scene.add(this.school.mesh,this.escort.mesh,this.garden.mesh,this.garden.fish)
  this.passages=new Passages(scene,squidTrail)
  this.expeditions=new Expeditions(scene)
  this.fall=new Fall(scene)
 }

 excite(x:number,y:number,t:number){
  this.hadal?.ping(x,y,t)
  this.landing?.touch(x,y,t)
  this.fall.aim(x,y,t)
  this.expeditions.aim(x,y,t)
  this.passages.excite(x,y,t)
 }
 update(p:number,t:number,camera:T.PerspectiveCamera,look:number[],center:number,height:number){
  const ratio=camera.aspect
  this.garden.update(p,t,ratio,center,look)
  this.passages.update(p,t,ratio,look,height,center)
  this.fall.update(p,t,camera,look,center,height)
  if(!this.hadal&&p>17.8){
   this.hadal=new Hadal(this.scene)
   // Compile both wall and echo programs while the preceding stop is visible.
   void this.renderer.compileAsync(this.hadal.group,camera,this.scene)
  }
  this.expeditions.update(p,t,camera,look,center,height)
  this.hadal?.update(p,t,ratio,center,look,this.expeditions.pools)
  const ramp=(a:number,b:number)=>T.MathUtils.smoothstep(p,a,b)
  if(!this.landing&&p>20.4){
   this.landing=new Landing(this.scene)
   void this.renderer.compileAsync(this.landing.group,camera,this.scene)
  }
  const pull=ramp(22.731,22.979)
  const landingX=.516-(ratio<1.12?.312:.344)*pull+.019*look[0]
  const landingY=.192+.597*ramp(22.468,22.711)+.054*pull
  const range=14.9-8.6*ramp(22.441,22.684)*(1-pull)
  this.landing?.update(p,t,ratio,height,landingX,landingY,center,range,this.expeditions.pools)
  const escort=this.escort
  escort.mesh.visible=p>1.93&&p<2.85
  if(escort.mesh.visible){
   const u=escort.uniforms
   u.clock.value=t;u.stage.value=p;u.ratio.value=ratio;u.screenY.value=center
   u.fade.value=.91*ramp(1.93,2.044)*(1-ramp(2.67,2.85))
  }
  const swim=this.school
  swim.mesh.visible=p>2.51&&p<6.55
  if(swim.mesh.visible){
   swim.uniforms.screenY.value=center;swim.uniforms.clock.value=t;swim.uniforms.stage.value=p;swim.uniforms.ratio.value=ratio
   swim.uniforms.fade.value=(.63-.26*ramp(2.67,2.97)*(1-ramp(3.47,4.)))*ramp(2.51,2.98)*(1-ramp(4.17,6.55))*(1-.61*ramp(3.53,4.18)*(1-ramp(4.6,5.18)))
  }
  for(const {mesh,uniforms:u} of this.formations){
   const shelf=p<8?3:p<14?11:p<20?15.75:23
   const platform=shelf===15.75
   const d=p-(platform?T.MathUtils.clamp(p,15.75,18):shelf)
   const alpha=u.wall.value
    ?(.54*ramp(2.29,3.43)*(1-ramp(3.45,5.02))+.62*ramp(9.73,11.18)*(1-ramp(11.7,12.92))+.91*ramp(14.33,15.76)*(1-ramp(16.15,17.6))+.97*ramp(20.92,21.53))
    :(shelf===11?0:1-T.MathUtils.smoothstep(Math.abs(d),shelf===23?.3:.48,shelf===23?2.4:1.06))
   mesh.visible=alpha>.001
   if(!mesh.visible)continue
   u.phase.value=p;u.seconds.value=t;u.ratio.value=ratio;u.opacity.value=alpha*ramp(2.519,2.768)*(platform?1-ramp(18.15,18.58):1);u.gaze.value.fromArray(look)
   if(p<4.2){
    u.opacity.value*=1-ramp(2.804,2.96)*(1-ramp(3.736,3.957))*(u.wall.value?.75:1)
    mesh.visible=u.opacity.value>.001
   }
   if(p>21)u.opacity.value*=u.wall.value?1-ramp(21.07,21.5):1-ramp(21.06,21.41)+ramp(21.63,22.44)
   if(p>22.38){u.opacity.value*=1-ramp(22.38,22.563);mesh.visible=u.opacity.value>.001}
   u.screenY.value=center+Math.min(.11,d*(shelf===23?.108:.145))
   u.shelf.value=platform?15.75+(p-15.75)*.128:shelf+d*.128
  }
  for(const i of [5,18,23]){
   const d=p-i
   if(Math.abs(d)>1.03||i===5&&p<=4.49){
    const hidden=this.marks.get(i)
    if(hidden)hidden.group.visible=false
    continue
   }
   const mark=this.marker(i)
   const jelly=i===5
   const side=i===23||i===18?-1:1
   const y=i===23?landingY:(jelly?.614:.93)-d*(jelly?.79:.155)+.022*sin(t*.45)
   const x=i===23?landingX-.5:side*(jelly?.346:.357)+.018*look[0]+.012*sin(t*.5)
   const dist=i===23?range:14.9+1.7*d*d
   mark.group.visible=true
   mark.group.position.set(x*ratio*dist/1.12,(center-y)*dist/1.12,-dist).add(camera.position)
   mark.group.scale.setScalar(Math.min(ratio*2.06,i===23?1.93:jelly?1.96:3.35))
   if(i===23)mark.group.position.y+=.057*mark.group.scale.y
   mark.group.rotation.set(i===23?.043:.1,(jelly?.33:-.61)+.31*d+look[0]*.29,0)
   const u=mark.uniforms
   u.mist.value=(jelly?.63:i===23?.14:.61)+.25*T.MathUtils.smoothstep(Math.abs(d),.38,.91)
   u.strength.value=1-T.MathUtils.smoothstep(Math.abs(d),.58,.98)
   if(i===5)u.strength.value*=.42*ramp(4.49,4.931)
   if(i===18)u.strength.value*=1-ramp(18.15,18.48)
   if(i===23)u.strength.value=ramp(22.455,22.565)
   u.depth.value=ramp(3,9)
   u.viewHeight.value=height;u.t.value=t*3.
  }
 }
}
