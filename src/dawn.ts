import * as T from 'three'

// Angular coordinates are measured from the horizon, shared by the sky,
// the wave glints and the solar image on the wet lens.
export const morningHeight=.123
export const sunOffset=(aspect:number,smooth:number,eyeX:number)=>aspect*(-.05+.063*smooth)-.004*eyeX
export const skyNoiseGLSL=`float skyNoise(vec2 p){
 mat2 turn=mat2(1.64,1.26,-1.26,1.64);
 float n=noise(p)*.486;
 p=turn*p;n+=noise(p)*.252;
 p=turn*p;n+=noise(p)*.139;
 p=turn*p;n+=noise(p)*.072;
 return n+.051*noise(turn*p);
}
`
export const dawnGLSL=`
uniform sampler2D cloudsMap,cloudsNext;
uniform float cloudBlend;
float sunX(){return aspect*mix(-.05,.013,smoothstep(.55,1.35,aspect))-.004*eyeWorld.x;}
float sunY(){return ${morningHeight}+.023*envelope(.11,1.);}
${skyNoiseGLSL}
vec4 weather(vec2 uv){
 return mix(textureLod(cloudsMap,uv,0.),textureLod(cloudsNext,uv,0.),cloudBlend);
}
vec3 airLight(float h,vec2 delta){
 // Exponential optical paths for molecules and marine haze. The two
 // forward lobes separate broad haze from the bright aureole of the sun.
 float r2=dot(delta,delta);
 float mu=inversesqrt(1.+r2*.8);
 float air=1./max(.082,h+.064);
 vec3 beta=vec3(.057,.114,.214);
 vec3 extinction=exp(-air*beta);
 vec3 rayleigh=vec3(.192,.533,.948)*(1.-extinction)*(.72+.28*mu*mu);
 float haze=exp(-h*5.68);
 float wide=.061/(.084+1.-mu);
 float narrow=.004/(.004+1.-mu);
 vec3 ambient=vec3(.062,.243,.423)+rayleigh*.49;
 vec3 horizon=mix(vec3(.588,.731,.807),vec3(1.,.718,.472),wide*1.19);
 vec3 scatter=mix(ambient,horizon,haze);
 scatter+=vec3(.866,.447,.129)*wide*wide+vec3(.85,.577,.226)*narrow;
 return scatter;
}
vec3 dawn(vec2 st){
 float alt=lens()-st.y;
 float x=(st.x-.5)*aspect;
 vec2 s=vec2(x-sunX(),alt-sunY());
 float radius=length(s);
 float hot=exp(-radius*3.45);
 float h=max(.0,alt);
 vec3 sky=airLight(h,s);
 vec2 uv=vec2(st.x,h/.64);
 vec4 bank=weather(uv);
 // Visibility along the line towards the sun damps light shafts under
 // opaque cloud cover. The veil and reflected sky use identical samples.
 vec2 axis=vec2(sunX()/aspect+.5,sunY()/.64);
 float blocked=weather(mix(axis,uv,.45)).a*.36+weather(mix(axis,uv,.75)).a*.64;
 float rays=pow(1.-blocked,3.)*smoothstep(.04,.235,radius)*exp(-1.79*radius);
 sky=sky*(1.-bank.a)+bank.rgb/0.693;
 sky+=vec3(.253,.158,.072)*rays*(1.-.89*bank.a);
 // Backlit fragments of cloud interrupt the light reaching the lower
 // mist. Integrate along a radius to keep the shafts tied to the sun.
 if(radius<.54&&h<.34){
  vec2 radial=s/max(.001,radius);
  vec2 spread=radial/vec2(aspect,.64);
  float stop=weather(axis+spread*.212).a*.29+
             weather(axis+spread*.288).a*.43+
             weather(axis+spread*.384).a*.28;
  float visibility=exp(-stop*3.18);
  float veil=smoothstep(.018,.13,radius)*(1.-smoothstep(.17,.54,radius));
  veil*=1.-smoothstep(.08,.34,h);
  sky+=vec3(.138,.093,.034)*(visibility-.47)*veil*(1.-bank.a);
 }
 sky+=vec3(.901,.5,.195)*exp(-radius*17.)*(1.-.86*bank.a);
 float disc=1.-smoothstep(.019,.0207,radius);
 sky+=vec3(.105,.059,.021)*exp(-abs(s.y)*148.)*exp(-abs(s.x)*4.6);
 sky=sky/(1.+max(vec3(.0),sky-.74)*.84);
 sky=mix(sky,min(sky,vec3(1.,.889,.637)),exp(-radius*5.45));
 sky=mix(sky,vec3(1.,.999,.953),disc*(1.-bank.a));
 // The most distant skyline dissolves into a thin inversion layer.
 if(alt<.22){
  float coast=abs(x-sunX())/(aspect+.12);
  float f=x*7.6+eyeWorld.x*.009;
  float ridge=skyNoise(vec2(f,1.78));
  float edge=(.073+.204*smoothstep(.018,.36,coast))*ridge-.009;
  vec3 farColour=vec3(.359,.504,.642)+vec3(.667,.381,.126)*hot;
  sky=mix(sky,farColour,(1.-smoothstep(edge-.0019,edge+.001,alt))*.64);
  float mist=skyNoise(vec2(x*3.5-seconds*.024,h*57.));
  sky=mix(sky,vec3(.693,.771,.824)+vec3(.499,.175,.03)*hot,.84*mist*exp(-abs(alt-.023)*26.));
 }
 return sky;
}
`

// Two physical ranges in one mesh. Both descend below sea level where
// they meet so the height field never bridges the open channel.
const ridgeField=`
float spur(vec2 q){
 return 1.-abs(2.*noise(q)-1.);
}
vec3 cape(vec2 uv){
 bool back=uv.y>.5;
 float v=back?uv.y*2.-1.:uv.y*2.;
 float z=back?mix(124.,199.,v):mix(44.,124.,v);
 float a=(uv.x-.5)*1.22;
 float x=a*z;
 vec2 q=vec2(x+.26*z,z-.25*x);
 float warp=noise(q*.047);
 vec2 fold=q+vec2(5.1*warp,2.4*noise(q*.075));
 float line=spur(fold*vec2(.074,.043));
 float detail=.53*spur(fold*.163)+.29*spur(fold*.391)+.18*spur(q*.976);
 float rock=.36*warp+.42*line+.22*detail;
 float height;
 if(back){
  float flank=smoothstep(.025,.31,abs(a-.015));
  float peaks=max(0.,1.-abs(a+.141)*10.6)+.63*max(0.,1.-abs(a-.077)*19.);
  float skyline=.029+.112*flank+.073*peaks;
  float spine=1.-abs(v-.51+.14*noise(q*.081)-.075)*1.96;
  height=skyline*(.38+.99*rock)*spine+.033*(detail-.41)-.007;
 }else{
  float flank=smoothstep(.176,.48,abs(a-.071));
  float east=1.-smoothstep(.0,.175,abs(a-.349)+abs(z-75.)*.004);
  float west=1.-smoothstep(.0,.238,abs(a+.314)+abs(z-82.)*.003);
  float peak=max(0.,1.-abs(a+.329)*11.-abs(z-78.)*.056);
  float gully=spur(q*vec2(.28,.086)+.65*warp);
  peak*=.78+.43*gully;
  float mountain=.151*flank+.109*east+.153*west+.043*peak;
  height=mountain*(.316+.76*rock+.23*gully)+.041*detail-.063;
 }
 height=height*smoothstep(.02,.35,v)*(1.-smoothstep(.54,.96,v))-.009;
 return vec3(x,height*z,z);
}`

// Bake view-independent elevations and slopes on the GPU. The two bytes
// of elevation keep the distant shoreline stable on RGBA8-only devices.
export function terrainAtlas(renderer:T.WebGLRenderer,grid:T.PlaneGeometry,common:string){
 const width=grid.parameters.widthSegments+1,height=grid.parameters.heightSegments+1
 const pass=new T.WebGLRenderTarget(width,height,{
  depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
 })
 const material=new T.RawShaderMaterial({
  glslVersion:T.GLSL3,depthTest:false,depthWrite:false,
  vertexShader:'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`precision highp float;
   out vec4 pixel;
   `+common+ridgeField+`
   void main(){
    vec2 uv=(gl_FragCoord.xy-.5)/vec2(${width-1}.,${height-1}.);
    vec3 p=cape(uv);
    vec3 dx=cape(uv+vec2(.00126,0.))-cape(uv-vec2(.00126,0.));
    vec3 dz=cape(uv+vec2(0.,.0047))-cape(uv-vec2(0.,.0047));
    vec3 n=normalize(cross(dz,dx));
    vec2 oct=n.xz/(abs(n.x)+n.y+abs(n.z));
    float h=clamp(p.y/p.z+.25,0.,1.)*255.;
    pixel=vec4(floor(h)/255.,fract(h),.5+.5*oct);
   }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),material)
 quad.frustumCulled=false
 const prev=renderer.getRenderTarget()
 try{
  renderer.setRenderTarget(pass)
  renderer.render(quad,new T.Camera())
 }finally{
  renderer.setRenderTarget(prev)
  quad.geometry.dispose()
  material.dispose()
 }
 return pass.texture
}

export const massifVertex=`
uniform sampler2D terrain;
vec3 cape(vec2 uv,out vec3 normal){
 vec4 rock=textureLod(terrain,uv,0.);
 float height=rock.r+rock.g/255.-.25;
 float z=uv.y>.5?124.+(uv.y-.5)*150.:44.+uv.y*160.;
 float x=(uv.x-.5)*1.22*z;
 float scale=mix(.636,1.,smoothstep(.51,1.39,aspect));
 vec2 oct=rock.ba*2.-1.;
 normal=normalize(vec3(oct.x,1.-abs(oct.x)-abs(oct.y),oct.y)/vec3(aspect,scale,1.));
 return vec3(x*aspect,height*z*scale,z);
}`

export const basaltGLSL=`
vec3 shore(vec3 p,vec3 ray,vec2 st){
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 if(dot(n,ray)>0.)n=-n;
 vec3 mean=normalize(surface);
 n=normalize(mix(n,mean,.61));
 float back=step(124.,p.z);
 vec2 q=vec2(p.x/max(.45,aspect)+.29*p.z,p.y-.23*p.z);
 float grit=skyNoise(q*vec2(.46,.213));
 float cut=noise(q*vec2(2.45,.614)+2.*grit);
 float sand=noise(q*9.4);
 float stone=.47*grit+.32*cut+.21*sand;
 float ledge=skyNoise(q*vec2(1.26,.62)+grit*1.78);
 float seam=noise(vec2(q.x*2.61,q.y*1.04-q.x*.97)+ledge*1.42);
 float vein=skyNoise(vec2(q.x*.38+q.y*.17,q.y*.28)+1.47*grit);
 n=normalize(n+vec3(ledge-.5,seam-.5,stone-.5)*vec3(.83,.73,.65));
 float folds=noise(vec2(q.x*.276+grit,q.y*.79+.28*stone));
 // Fine channels collect windblown snow even below the main snowline.
 float point=p.y/p.z;
 float altitude=smoothstep(.021,.189,point+.032*grit);
 float snowLine=.45*max(n.y,0.)+.23*stone+.125*folds+.357*altitude+.12*back+.34*(ledge-.5)+.17*(seam-.5)+.42*(vein-.48);
 float snow=smoothstep(.684,.893,snowLine)*smoothstep(.007,.047,point);
 vec3 light=normalize(vec3(-p.x/p.z+sunX(),sunY()+.092,.53));
 float incidence=max(0.,dot(n,light));
 float ridge=pow(incidence,1.68)*(.52+.62*stone);
 vec3 rock=vec3(.026,.064,.098)+vec3(.093,.161,.206)*stone*stone;
 rock+=vec3(.053,.069,.084)*ledge*max(n.y,0.);
 vec3 frost=vec3(.517,.651,.799)*(.23+.32*stone+.29*ledge+.39*max(n.y,0.));
 vec3 col=mix(rock,frost,snow);
 col+=vec3(.98,.686,.412)*ridge*(.27+.393*snow)*(.58+.63*altitude);
 vec2 off=vec2((st.x-.5)*aspect-sunX(),lens()-st.y-sunY());
 float scatter=exp(-length(off)*3.34);
 float drift=skyNoise(vec2(q.x*.077-seconds*.023,p.y*.448+q.x*.016));
 float mist=exp(-abs(p.y-1.74*drift)*.435)*(.24+.74*drift);
 float distance=length(p-camera());
 float extinction=1.-exp(-.0061*max(0.,distance-57.)-.86*mist-.23*back);
 vec3 air=vec3(.281,.428,.566)+vec3(.598,.326,.084)*scatter;
 col=mix(col,air,extinction);
 col+=vec3(.742,.418,.158)*scatter*(.26+.22*stone);
 col+=vec3(.239,.258,.27)*mist;
 col*=.81+.24*vein+.15*grit+.08*sand;
 col*=.85+.15*back+.15*altitude;
 return col;
}`
