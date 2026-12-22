import * as T from 'three'

// Coordinates are local to the tripod. The camera retreats along the
// trench after contact, so sediment, lights and contact stay registered.
const common=`
uniform float t,phase,aspect,center,range,ground;
uniform vec2 foot;
uniform vec3 touch;
uniform vec4 lamps;
varying vec3 site,view;
float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 i=floor(p),b=fract(p);
 b=b*b*(3.-2.*b);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),b.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),b.x),b.y);
}
`
const vertexShader=common+`
void main(){
 // Concentrate vertices in the pool of light around the instrument.
 vec2 grid=uv*2.-1.;
 float x=grid.x*(10.+55.*abs(grid.x));
 float z=grid.y*(12.+(grid.y<0.?4.:45.)*abs(grid.y));
 vec2 p=vec2(x,z);
 float roll=noise(p*.32)+.38*noise(p*.84)+.12*noise(p*2.7);
 float fault=abs(noise(p*.19)-.48);
 float grit=noise(p*3.1)-.5;
 float roughnessMask=smoothstep(1.3,6.,length(p));
 float rock=roll*.62+fault*.91+.057*grit-.69;
 float relief=mix(.014*grit,rock,roughnessMask);
 // Broken terraces frame the basin, opening into a darker ravine.
 float lateral=(foot.x-.5)*range*aspect/1.12;
 float bank=abs(x+lateral*.69+1.4*sin(.22*z)+.76*roll)/clamp(aspect,.66,2.1);
 float rim=smoothstep(3.2,14.,bank)*smoothstep(-3.,16.,z)*roughnessMask;
 float ridge=1.21*max(0.,roll-.2)+3.1*fault+.36*noise(p*1.26);
 relief+=rim*(.74+ridge*ridge)+.023*z;
 site=vec3(x,relief,z);
 view=vec3(x+lateral,relief-(ground-center)*range/1.12,-(range+z));
 gl_Position=projectionMatrix*vec4(view,1.);
}`
const fragmentShader=common+`
float spot(vec2 delta,float size){
 delta*=vec2(aspect,2.38)/size;
 return exp(-dot(delta,delta));
}
void main(){
 vec2 uv=vec2(.5,center)+view.xy/(-view.z)*vec2(1.12/aspect,-1.12);
 vec2 bed=site.xz;
 float m=noise(bed*1.32);
 float vein=noise(bed*vec2(1.4,7.1)+2.4*m);
 float grain=noise(bed*41.)*.55+.45*noise(bed*91.);
 vec3 n=normalize(cross(dFdx(view),dFdy(view)));
 float crust=vein*.47+grain*.53;
 vec2 slope=vec2(dFdx(crust),dFdy(crust));
 n=normalize(n+vec3(slope*.66,0.));
 float facing=max(0.,dot(n,normalize(vec3(.35,.87,.34))));
 float touchDown=smoothstep(22.54,22.711,phase);
 float dist=length(bed);
 float beacon=exp(-dist*.387)*touchDown;
 float lens=spot(uv-lamps.xy,.147)+spot(uv-lamps.zw,.174);
 float glow=.26*spot(uv-lamps.xy,.38)+.24*spot(uv-lamps.zw,.34);
 float light=(.109+.37*beacon+.32*lens+.25*glow)*(.24+.95*facing);
 vec3 clay=mix(vec3(.23,.336,.377),vec3(.67,.622,.51),.43*m+.39*vein);
 float chips=smoothstep(.69,.83,grain)*smoothstep(.38,.72,m);
 vec3 col=clay*(.54+.79*grain+.6*chips)*light;
 col+=vec3(.057,.24,.323)*(glow+.37*lens+.62*beacon)*(.37+.63*facing);
 // The automatic sonar leaves transient elevation contours in its wake.
 float age=t-touch.z;
 bool manual=age<2.66;
 vec2 delta=(uv-touch.xy)*vec2(aspect,2.32);
 float r=manual?length(delta):dist*.079;
 float travel=manual?.88*age:(phase-22.711)*8.5;
 float gap=r-travel+.012*(vein-.5);
 float crest=exp(-abs(gap)*97.)+.28*exp(-abs(gap+.063)*157.);
 float tail=exp(-abs(gap+.16)*5.3)*smoothstep(.012,.17,-gap);
 float level=site.y*31.+1.53*m+.33*vein;
 float lines=pow(.5+.5*cos(level),9.)*(1.-smoothstep(.46,3.1,fwidth(level)));
 float fade=smoothstep(0.,.12,travel)*(1.-smoothstep(1.31,2.28,travel));
 col+=vec3(.18,.81,.92)*fade*(crest*(.36+.43*facing)+tail*(.086+.56*lines))*(.45+.84*grain);
 float occlusion=exp(-dot(bed,bed)*.91);
 for(int i=0;i<3;i++){
  float angle=2.094395*float(i)+.61;
  vec2 delta=bed-vec2(cos(angle),-sin(angle))*(.6*min(1.93,2.06*aspect));
  occlusion=max(occlusion,exp(-dot(delta,delta)*9.));
 }
 col*=1.-.83*occlusion*touchDown;
 float fog=smoothstep(11.,48.,-view.z);
 col=mix(col,vec3(.016,.106,.148)*(.75+.4*vein),fog);
 float alpha=smoothstep(22.42,22.624,phase)*(1.-smoothstep(38.,55.,site.z));
 gl_FragColor=vec4(col,alpha);
}`

export function basin(uniforms:Record<string,T.IUniform>){
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1,286,192),new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,forceSinglePass:true
 }))
 mesh.renderOrder=2
 mesh.frustumCulled=false
 return mesh
}
