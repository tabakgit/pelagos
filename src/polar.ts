import {cloudBank} from './clouds'
import {waterColumn} from './scattering'
import {refractedSun,poolGLSL} from './refraction'
import {floeMotion,spectrumGLSL} from './swell'
import {windField,sprayGLSL,spindrift} from './breakers'
import {immersion,waterlineGLSL,lensPort} from './immersion'
import * as THREE from 'three'
import {sunlitPass,type FieldKit} from './sunlitPass'
import {Sunlight} from './sunlight'
import {abyssGLSL} from './habitat'
import {submergedWhale} from './breach'
import {glacier} from './glacier'
import {surfaceAnimals} from './surface'
import {DeepDive} from './dive'
import {dawnGLSL,massifVertex,basaltGLSL,terrainAtlas,morningHeight,sunOffset} from './dawn'
import {makeShark} from './model'

// The waves and cliffs use positive Z for distance from the viewer.
const common=waterlineGLSL+`
uniform float phase,seconds,aspect;
uniform vec2 aim;
uniform float reflectionPass;
float sat(float a){return clamp(a,0.,1.);}
float hash(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.103,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
float noise(vec2 p){
 vec2 f=fract(p),i=floor(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float envelope(float a,float b){return smoothstep(a,b,phase);}
const float focal=1.12;
uniform vec3 eyeWorld;
uniform float centerY;
float travel(){return eyeWorld.z;}
vec3 camera(){return eyeWorld;}
float lens(){return centerY;}

`
const vertex=`precision highp float;
precision highp int;
uniform mat4 viewMatrix,projectionMatrix;
in vec2 uv;
const int kind=PASS_KIND;
out vec2 tex;
out vec3 position,surface;


`+common+spectrumGLSL+massifVertex+`
void main(){
 float a=uv.x,b=uv.y;
 vec3 p=vec3(0.);
 tex=uv;surface=vec3(0.);
 if(kind==15){gl_Position=vec4(uv*2.-1.,.9999,1.);position=vec3(0.);return;}
 if(kind==0){
   gl_Position=vec4(uv*2.-1.,.9999,1.);
   position=vec3((uv.x-.5)*aspect*130.,(uv.y-.5)*130.,160.);
   return;
 }else if(kind==16){
   p=cape(uv,surface);
 }else if(kind==1){
   // Grid density is highest near the camera. Every vertex is displaced in world space.
   float z=.65+124.*pow(b,2.72);
   float margin=1.18*smoothstep(.65,3.6,z);
   vec2 rest=camera().xz+vec2((a-.5)*(z*aspect*1.04/focal+margin*(1.+aspect)),z);
   p=seaSurface(rest,z,surface);
 }
 position=p;
 gl_Position=projectionMatrix*viewMatrix*vec4(p.xy,-p.z,1.);
}`
const fragment=`precision highp float;
precision highp int;
uniform sampler2D mirror,iceDepth;
uniform mat4 toSun;
uniform sampler2D shoreDepth;
uniform vec2 clipRange;

uniform vec3 ringOrigin;
const int kind=PASS_KIND;
uniform vec2 resolution;
in vec2 tex;
in vec3 position,surface;

out vec4 pixel;
`+common+poolGLSL+sprayGLSL+abyssGLSL+dawnGLSL+basaltGLSL+`
vec3 submerged(vec2 st,vec3 ray){
 float depth=max(0.,-camera().y);

 float x=(st.x-.5)*aspect-mix(sunX(),.04*aspect,envelope(1.47,1.8));
 float beam=x/(.39+st.y)+.034*sin(seconds*.4);
 float lines=noise(vec2(beam*31.,seconds*.16))*.73+noise(vec2(beam*118.,seconds*.21))*.27;
 float sun=exp(-length(vec2(x*.93,st.y+.01))*2.3-depth*.04);
 vec3 base=vec3(.003,.065,.122)+vec3(.009,.29,.4)*exp(-st.y*1.83);
 base=mix(base*vec3(.63,.82,1.09),base*vec3(1.12,1.24,1.),smoothstep(1.81,1.93,phase));
 float nearSurface=smoothstep(1.34,1.46,phase)*(1.-smoothstep(1.77,1.965,phase));
 float scattered=0.;
 if(nearSurface>.001){
  vec3 dir=vec3((st.x-.5)*aspect,lens()-st.y,1.12)/1.12;
  for(int i=0;i<5;i++){
   float range=5.5+float(i)*1.74;
   float energy=irradiance(camera()+range*dir,2.58);
   scattered+=clamp(energy,.0,3.)*.2;
  }
 }
 float flux=mix(1.,.51+.46*scattered,nearSurface);
 base+=vec3(.46,.83,.85)*sun*(.42+1.18*pow(lines,3.2))*flux;
 base+=vec3(.096,.321,.37)*nearSurface*max(.0,scattered-.61)*exp(-2.07*st.y);
 return base;
}
void main(){
 vec2 st=vec2(gl_FragCoord.x/resolution.x,1.-gl_FragCoord.y/resolution.y);
 float waterMix=kind==15?1.:0.;
 vec3 cam=camera();
 vec3 ray=normalize(position-cam);
 float h=cam.y;
 float across=(st.x-.5)*aspect;
 float lineY=waterline(st.x,phase);
 float side=st.y-lineY;

 bool wet=side>0.&&reflectionPass<.5;
 vec3 col=vec3(0.);
 if(kind==0){
   if(wet){
    col=submerged(st,ray);
   }else{
    col=dawn(st);
   }
 }else if(kind==16){
   if(position.y<0.||wet)discard;
   col=shore(position,ray,st);
 }else if(kind==1){
   if(wet&&phase<1.57)discard;
   vec2 p=position.xz;
   float distanceToEye=length(position-cam);
   vec2 slope=surface.xy;
   float compression=surface.z;
   // Capillary waves move across the larger gravity waves. Attenuate
   // high frequencies in the distance, preserving a sharp sun path.
   float footprint=max(length(dFdx(p)),length(dFdy(p)));
   float detail=1.-smoothstep(.023,.117,footprint);
   float froth,cells;
   vec2 ripples=shortWaves(p,seconds,slope,froth,cells);
   vec2 small=ripples*3.4;
   float age=seconds-ringOrigin.z;
   float rippleCrest=0.;
   if(age>=0.&&age<2.6){
    vec2 delta=p-ringOrigin.xy;
    float r=length(delta);
    float radius=2.87*age/(1.+.44*age);
    float front=exp(-abs(r-radius)*5.8)*(1.-smoothstep(.26,2.6,age));
    float ripple=sin(34.*(r-radius));
    slope+=.42*front*ripple*delta/max(r,.001);
    rippleCrest=front*(.48+.38*ripple);
   }
   vec3 normal=normalize(vec3(-slope.x-ripples.x,1.,-slope.y-ripples.y));
   float faraway=smoothstep(2.,46.,distanceToEye);
   // Stretch white water along the converging front. A porous trail
   // remains behind the sharp crest instead of a solid white mask.
   float fold=.49*position.y+.73*compression+.054*length(slope);
   float breaking=smoothstep(.158,.432,fold+.138*(froth-.49));
   float film=smoothstep(.139,.362,compression+.117*slope.y);
   float foam=max(breaking,.61*film)*smoothstep(.333,.669,froth+.186*cells);
   if(wet){
     // The same wave field is visible through the underside. Outside
     // the refracted window the surface reflects the darker water below.
     float incidence=sat(dot(ray,normal));
     float windowLight=smoothstep(.603,.735,incidence);
     float caustic=pow(sat(.45+.51*normal.z+.27*small.x+ray.y),3.);
     col=mix(vec3(.006,.097,.166),vec3(.027,.379,.484),.31+.69*froth);
     col+=vec3(.49,.792,.826)*(caustic*.56+windowLight*.52);
     col+=vec3(.35,.69,.74)*foam*(.22+.58*cells);
     col=mix(col,vec3(.024,.29,.431),smoothstep(7.,42.,distanceToEye));
     // Fade the underside into the scattering water column below the crest.
     float roof=(1.-smoothstep(.15,.37,st.y))*(1.-smoothstep(19.,66.,distanceToEye));
     col=mix(submerged(st,ray),col,roof*smoothstep(.02,.32,side)*envelope(1.57,1.68));
     if(phase>1.61)waterMix=envelope(1.57,2.)*mix(1.,smoothstep(.0,.146,st.y+.014*small.y),roof);
   }else{
     vec3 bounce=reflect(ray,normal);
     // Reflect the view ray through the moving normal and project the
     // reflected scene. Keep the solar disc separate for clean glints.
     float f=focal*magnification;
     vec2 flatUV=vec2(st.x,1.-2.*lens()+st.y);
     vec2 projected=vec2(.5,1.-lens())+f*bounce.xy/max(.23,bounce.z)/vec2(aspect,1.);
     vec2 mirrored=mix(flatUV,projected,.55-.22*faraway);
     vec3 reflected=textureLod(mirror,clamp(mirrored,.002,.998),0.).rgb;
     float facing=sat(abs(dot(normal,ray)));
     float fresnel=.022+.97*pow(1.-facing,4.83);
     float crest=sat(.28+normal.z*.89+.97*position.y+.48*compression);
     float path=exp(-abs(across-sunX())*4.);
     float translucent=smoothstep(.08,.69,crest)*(.61+.37*froth);
     float forwardScatter=sat(.26+normal.z*1.34+.95*position.y);
     vec3 water=vec3(.003,.067,.117)+vec3(.004,.151,.197)*crest;
     water+=vec3(.004,.142,.117)*forwardScatter*translucent;
     water+=vec3(.012,.149,.141)*translucent*(.54+.46*path);
     // Retain the cold sky between glints even when a steep wave
     // sends the reflected ray outside the planar colour buffer.
     vec3 skyTint=mix(vec3(.068,.177,.24),vec3(.379,.568,.684),sat(bounce.y));
     reflected=mix(skyTint,reflected,smoothstep(-.05,.16,bounce.y)*.78+.21);
     col=mix(water,reflected,clamp(.064+.83*fresnel,.08,.9));
     col+=vec3(.008,.065,.091)*sat(froth+.19*normal.z)*(1.-path);
     vec3 solarRay=normalize(vec3(sunX(),sunY(),1.12));
     float shine=sat(dot(bounce,solarRay));
     // Integrate the solar highlight over the pixel's range of slopes.
     vec3 sx=dFdx(normal),sy=dFdy(normal);
     float variance=min(.01,.164*(dot(sx,sx)+dot(sy,sy)));
     float glint=1./(mix(.00162,.00034,detail)+variance);
     float flash=.136*pow(shine,26.)+.435*pow(shine,212.)+
                 3.8*(glint/2830.)*pow(shine,glint);
     float shade=0.;
     if(p.y>15.){
      vec3 uvz=(toSun*vec4(position.xy,-position.z,1.)).xyz*.5+.5;
      vec2 edge=min(uvz.xy,1.-uvz.xy);
      float depth=textureLod(iceDepth,uvz.xy,0.).r;
      float occluded=smoothstep(.001,.013,uvz.z-depth);
      shade=occluded*smoothstep(.0,.044,min(edge.x,edge.y))*smoothstep(15.,23.,p.y);
      col=mix(col,col*vec3(.44,.68,.81)+vec3(.0,.015,.018),.76*shade);
     }
     flash*=1.-.93*shade;
     vec3 gold=vec3(1.,.779,.526)*flash*(.37+.76*path);
     col+=gold/(1.+.62*gold);
     col+=vec3(.61,.78,.88)*pow(sat(bounce.y),5.)*.083;
     col+=vec3(.018,.103,.139)*crest*crest*(1.-path)*(.54+foam);
     col+=vec3(.812,.519,.286)*path*exp(-abs(st.y-lens())*7.7)*.26;
     // Reconstruct separation in metres instead of using an ellipse
     // around each floe. Slope and compression break the lace into streaks.
     float contactFoam=0.;
     if(phase<1.56){
      float depth=textureLod(shoreDepth,vec2(st.x,1.-st.y),0.).r;
      float back=clipRange.x*clipRange.y/mix(clipRange.y,clipRange.x,depth);
      float gap=max(0.,back-(position.z-eyeWorld.z));
      float reach=.35+.64*froth+.43*breaking+.27*compression;
      reach*=1.+.61*smoothstep(9.,38.,distanceToEye);
      float edge=(1.-smoothstep(.04,reach,gap))*(1.-envelope(1.44,1.56));
      float scum=smoothstep(.32,.72,froth+.29*compression+.46*cells+.19*edge);
      float wash=abs(gap-.66*reach+.36*(froth-.48));
      float fringe=exp(-wash*8.)*(.1+.62*cells)*(.29+.62*scum);
      contactFoam=edge*(.22+.82*scum)+fringe*(1.-envelope(1.44,1.56));
      col+=exp(-gap*1.57)*vec3(.006,.156,.186)*(.45+.55*crest)*(1.-envelope(1.44,1.56));
     }
     float cover=sat(foam+rippleCrest*.92+.86*contactFoam);
     if(cover>.002){
      float network=smoothstep(.103,.57,cells+.24*cover);
      float density=smoothstep(.03,.79,cover*(.74+.89*network+.27*froth));
      float scatter=.59+.19*normal.y+.19*small.y+.22*network;
      vec3 foamLight=mix(vec3(.341,.57,.666),vec3(.926,.984,1.),.31*network+.64*froth)*scatter;
      foamLight+=vec3(.451,.325,.207)*(.39*path+.47*pow(shine,7.));
      col=mix(col,foamLight*(1.-.29*shade),density);
     }
     float through=pow(sat(1.-abs(dot(ray,normal))),2.)*breaking*(1.-cover);
     col+=vec3(.021,.196,.158)*through*(.51+.52*path);
     col=mix(col,vec3(.18,.273,.309)+vec3(.56,.393,.28)*path,smoothstep(61.,124.,distanceToEye)*.81);
   }
 }
 col+=(hash(gl_FragCoord.xy)-.5)*.013;
 if((kind==0||kind==16)&&phase>1.57)waterMix=envelope(1.57,2.);
 if(waterMix>0.)col=mix(col,pelagic(st),waterMix);
 pixel=vec4(col,1.);
}`

function particles(probe:THREE.Vector4,signal:THREE.Vector4){
 let seed=874
 const r=()=> (seed=(1664525*seed+1013904223)>>>0)/4294967296
 const seeds=Float32Array.from({length:3168},()=>r())
 const geometry=new THREE.BufferGeometry()
 geometry.setAttribute('position',new THREE.BufferAttribute(seeds,3))
 const uniforms={time:{value:0},progress:{value:0},size:{value:0},probe:{value:probe},signal:{value:signal}}
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms,
  vertexShader:`
   uniform float time,progress,size;
   uniform vec4 probe,signal;
   varying float strength,bubble,red;
   void main(){
    float dive=smoothstep(1.29,1.94,progress);
    float z=1.+position.z*11.;
    float x=(position.x-.5)*z*1.93+.039*sin(time*1.3+position.y*412.);
    float height=fract(position.y+time*mix(.051,-.012,smoothstep(2.,3.,progress))+progress*.48+dive*.62);
    float eddy=smoothstep(18.14,18.6,progress)*(1.-smoothstep(20.71,21.23,progress));
    float drift=smoothstep(19.82,20.75,progress);
    height=fract(height+eddy*(.024*cos(position.z*13.+time*.46)+drift*1.78/z));
    x+=eddy*(.21*sin(5.*height+position.z*23.+time*.39)+.61*sin(6.28*drift));
    float y=(height-.84+.34*smoothstep(2.43,3.54,progress))*z;
    gl_Position=projectionMatrix*vec4(x,y,-z,1.);
    bubble=1.-smoothstep(1.73,2.23,progress);
    strength=(.23+.27*bubble+.18*smoothstep(5.,9.,progress)*pow(position.x,2.))*smoothstep(1.59,1.75,progress)*sin(height*3.14159);
    strength*=1.-.89*smoothstep(13.31,13.52,progress)*(1.-smoothstep(13.77,13.97,progress));
    strength*=1.-.68*smoothstep(1.65,1.76,progress)*(1.-smoothstep(1.87,2.07,progress));
    float crossing=smoothstep(2.11,2.39,progress)*(1.-smoothstep(2.71,3.,progress));
    strength*=1.+1.4*crossing;
    float flurry=smoothstep(8.34,8.95,progress)*(1.-smoothstep(9.39,9.84,progress));
    float snow=eddy*(.18+.49*pow(position.y,3.))+flurry*(.19+.62*pow(position.y,4.));
    strength*=1.+flurry*(.27+.877*position.y);
    strength*=1.+.79*eddy;
    if(probe.w>.001){
     vec2 uv=gl_Position.xy/gl_Position.w*vec2(.5,-.5)+.5;
     vec2 d=(uv-probe.xy)*vec2(probe.z,1.);
     snow=probe.w*exp(-dot(d,d)*4.6);
     strength*=.83+snow*2.4;
    }
    red=0.;
    if(abs(signal.w)>.001){
     vec2 d=(.5+gl_Position.xy/gl_Position.w*vec2(.5,-.5)-signal.xy)*vec2(probe.z,1.);
     if(signal.w>0.){
      float r=length(vec3(d,.018*(z-5.)));
      float echo=exp(-47.*abs(r-1.21*signal.z))*signal.w*exp(-1.76*r);
      strength+=echo*2.87;
      snow+=echo*2.4;
     }else{
      float v=d.y+.123*d.x+.09*sin(time*.91)*d.x;
      red=-signal.w*exp(-abs(v)/(.018+.27*abs(d.x))+min(0.,d.x)*3.1)*(1.-smoothstep(.0,.024,d.x));
      strength+=red*1.87;
      snow+=red*2.;
     }
    }
    gl_PointSize=max(1.,(5.+crossing*6.+bubble*21.+snow*11.)*size/z);
   }`,
  fragmentShader:`
   varying float strength,bubble,red;
   void main(){
    vec2 q=(gl_PointCoord-.5)*2.;
    float r=length(q);
    if(r>1.)discard;
    float ring=exp(-abs(r-.79)*11.)*.64+(1.-smoothstep(.04,.42,length(q+vec2(.28,.42))));
    gl_FragColor=vec4(mix(vec3(.58,.90,1.),vec3(1.,.137,.054),smoothstep(.0,.23,red)),strength*mix(1.-r,ring,bubble));
   }`
 })
 const points=new THREE.Points(geometry,material)
 points.frustumCulled=false
 points.renderOrder=5
 return {points,uniforms}
}
export class PolarSea{
 private focus?:{host:HTMLElement,phase:number,paused:boolean}
 private monitor=new ResizeObserver(()=>{if(this.focus&&this.focus.host.isConnected)this.resize()})
 // Borrow the live ocean for the atlas. Keep route, scroll and audio
 // state independent, and never allocate a second WebGL context.
 inspect(host?:HTMLElement,phase=0,paused=true){
  const canvas=this.renderer?.domElement
  if(!canvas||!this.draw)return false
  this.monitor.disconnect()
  if(host){
   this.focus={host,phase,paused}
   host.append(canvas)
   this.monitor.observe(host)
   this.resize()
  }else if(this.focus){
   this.focus=undefined
   this.surface.prepend(canvas)
   this.resize()
  }
  this.wake()
  return true
 }
 private phase=0
 private target=0
 private time=0
 private last=0
 private raf=0
 private stopped=true
 private draw?:()=>void
 private pointer=[0,0]
 private look=[0,0]
 private pixelBudget=4_350_000
 private renderer?:THREE.WebGLRenderer
 private software=false
 private fence:WebGLSync|null=null
 private reflection=new THREE.WebGLRenderTarget(768,432)
 private surface=document.querySelector<HTMLElement>('.panorama')!
 constructor(onReady:()=>void,private onFrame:(phase:number)=>void,private onRipple:(pan:number,click?:boolean)=>void,
  private onFailure:()=>void,private kit:FieldKit){
  void this.init().then(onReady).catch(error=>{
   console.warn('3B okyanus başlatılamadı',error)
   this.draw=undefined
   this.renderer?.dispose()
   this.renderer=undefined
   onFailure()
  })
  window.addEventListener('resize',this.resize)
  document.addEventListener('visibilitychange',()=>this.wake())
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse')this.pointer=[e.clientX/innerWidth-.5,e.clientY/innerHeight-.5]
  },{passive:true})
 }
 private async init(){
  const paint=()=>new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
  await paint()
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
  if(!context)return
  await paint()
  const renderer=this.renderer=new THREE.WebGLRenderer({canvas,context,antialias:true})
  // The custom fragments already write display colours, without Three's
  // output conversion chunk. Use the same program key for the canvas and
  // linear lens buffers so moving out of the jelly doesn't relink the sea.
  renderer.outputColorSpace=THREE.LinearSRGBColorSpace
  // Limit the initial raster size for software-only WebGL on machines without a GPU.
  const diagnostic=context.getExtension('WEBGL_debug_renderer_info')
  if(diagnostic&&/SwiftShader|llvmpipe|Basic Render/i.test(context.getParameter(diagnostic.UNMASKED_RENDERER_WEBGL))){
   this.software=true
   this.pixelBudget=520000
  }
  renderer.setClearColor(0x082f48)
  const scene=new THREE.Scene()
  const lens=new THREE.PerspectiveCamera(2*Math.atan(.5/1.12)*180/Math.PI,1,.15,210)
  const port=lensPort()
  const heave=new Float32Array(5)
  const sunInView=new THREE.Vector2()
  const compose=immersion(port,sunInView)
  const clouds=cloudBank(this.software,common)
  const reflectedCamera=lens.clone()
  const humpback=submergedWhale(scene)
  const sun=new Sunlight(humpback)
  const pool=refractedSun(this.software)
  const volume=waterColumn(sun.uniforms,this.software)
  const shortWaves=windField(renderer,this.software)
  const uniforms={
   ...sun.uniforms,...pool.uniforms,contact:{value:port.texture},...clouds.sky,volume:{value:volume.texture},

   windMap:{value:shortWaves},magnification:{value:1},
   probe:{value:new THREE.Vector4()},signal:{value:new THREE.Vector4()},phase:{value:0},solar:{value:1},seconds:{value:0},aspect:{value:1},reflectionPass:{value:0},
   resolution:{value:new THREE.Vector2()},aim:{value:new THREE.Vector2()},
   ringOrigin:{value:new THREE.Vector3(0,0,-5)},centerY:{value:.5},eyeWorld:{value:new THREE.Vector3()}
  }
  const grid=(cols:number,rows:number)=>new THREE.PlaneGeometry(1,1,this.software?Math.ceil(cols*.59):cols,this.software?Math.ceil(rows*.64):rows)
  await paint()
  const ice=glacier(scene,uniforms,renderer,this.software)
  await paint()
  lens.layers.enable(1)
  function add(name:string,kind:number,geometry:THREE.BufferGeometry){
    const material=new THREE.RawShaderMaterial({
      glslVersion:THREE.GLSL3,defines:{PASS_KIND:kind},vertexShader:vertex,fragmentShader:fragment,side:THREE.DoubleSide,
      uniforms:{...uniforms,...ice.water,mirror:{value:null}}
    })
    const mesh=new THREE.Mesh(geometry,material)
    mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=kind===0||kind===15?3:kind===1?1:0
    scene.add(mesh)
    return mesh
  }
  // Link the programs before the first draw that needs them.
  const compile=(objects:THREE.Object3D[])=>Promise.all(objects.map(obj=>renderer.compileAsync(obj,lens,scene)))
  const offscreen=<T,>(fn:()=>T)=>{
   const before=renderer.getRenderTarget()
   renderer.setRenderTarget(this.reflection)
   try{return fn()}finally{renderer.setRenderTarget(before)}
  }
  const waves=add('Dalga yüzeyi',1,grid(296,370))
  waves.material.uniforms.mirror.value=this.reflection.texture
  const spray=this.software?undefined:spindrift(scene,uniforms,spectrumGLSL)
  const coast:THREE.Object3D[]=[waves,...ice.materials]
  if(spray)coast.push(spray)
  const coastReady=this.software?undefined:offscreen(()=>Promise.all([
   compile(coast),ice.prepare(lens),clouds.prepare(renderer,lens)
  ]))
  await paint()
  const animals=surfaceAnimals(scene,uniforms)
  await paint()
  const sky=add('Uzak dağlar',0,grid(2,2))
  const mountains=grid(624,192)
  const cliffs=add('Burunlar',16,mountains)
  cliffs.material.uniforms.terrain={value:terrainAtlas(renderer,mountains,common)}
  const deep=add('Açık su',15,grid(2,2))
  // Link the separate sky and terrain passes before the first real frame.
  const horizonReady=this.software?undefined:compile([sky,cliffs])
  await paint()
  const dive=new DeepDive(scene,canvas,()=>this.wake(),sun.uniforms.eclipse.value,uniforms.probe.value,renderer,pool.uniforms)
  await paint()
  const shark=makeShark(pool.uniforms),snow=particles(uniforms.probe.value,uniforms.signal.value)
  scene.add(shark.mesh,snow.points)
  await paint()
  const littoral=sunlitPass(scene,this.software,()=>this.wake(),this.kit,dive.touch)
  const eye=uniforms.eyeWorld.value
  // A click and its scattering front use the same event. Freeze the
  // projected origin at emission so the arc never follows the snout.
  const signal=uniforms.signal.value
  const clicks=[11.206,11.257,11.309,11.359,11.403,11.444,11.482]
  let previousPhase=-1,pulseAt=-20,redAt=-20
  const emit=()=>{
   const {x,y,z}=dive.emitter
   if(z<=.02||this.stopped||this.time-pulseAt<.15)return
   pulseAt=this.time
   signal.set(x,y,0,z)
   this.onRipple(THREE.MathUtils.clamp(x*2-1,-1,1),true)
  }
  // Intersect the click ray with the mean sea level. Store the epicentre
  // in metres, so it stays in the sea as the camera moves past.
  window.addEventListener('pointerdown',e=>{
   if(this.stopped||e.button!==0||(e.target as Element).closest('button,dialog,nav,a,input'))return
   if(this.phase>=1.79&&this.phase<5.96){
    dive.touch.set(e.clientX/innerWidth,e.clientY/innerHeight,this.time)
    this.onRipple(e.clientX/innerWidth*2-1)
    return
   }
   if(this.phase>=5.96&&this.phase<13.75||this.phase>=15){
    dive.excite(e.clientX/innerWidth,e.clientY/innerHeight,this.time)
    if(dive.emitter.z<0)redAt=this.time
    if(dive.emitter.z>.02)emit()
    else this.onRipple(e.clientX/innerWidth*2-1)
    return
   }
   if(this.phase>1.34)return
   const y=e.clientY/innerHeight-uniforms.centerY.value
   if(y<.017||eye.y<=0)return
   const distance=eye.y*1.12*lens.zoom/y
   if(distance>49)return
   const x=eye.x+(e.clientX/innerWidth-.5)*lens.aspect*eye.y/y
   uniforms.ringOrigin.value.set(x,eye.z+distance,this.time)
   this.onRipple(e.clientX/innerWidth*2-1)
  },{passive:true})
  let previousMirror=-5,lastMirror=-1
  const reef:THREE.Object3D[]=[]
  if(!this.software){
   // Shape the two larger models on separate ticks while the driver is
   // linking the coast programs. No underwater draw is needed at startup.
   await paint()
   reef.push(...dive.firstReef)
   await paint()
   reef.push(dive.mantaBody)
   await Promise.all([coastReady,horizonReady])
   await paint()
  }
  // Submit at most one new material group per animation tick. Keep the
  // lens and the pod ahead of the reef in the driver's compilation queue.
  const stageNext=async()=>{
   if(this.software)return
   // compileAsync links programs, but the first real draw also uploads
   // geometry and creates the pipeline for the lens target.
   // Prime one dolphin (all three share the geometry) and the marine snow.
   const scratch=new THREE.WebGLRenderTarget(8,8)
   const pod=scene.children.filter(obj=>obj.layers.isEnabled(1)&&obj!==spray&&!ice.materials.includes(obj))
   const lead=pod.find(obj=>obj instanceof THREE.Mesh)
   const prepare=async(obj:THREE.Object3D)=>{
    await renderer.compileAsync(obj,lens,scene)
    if(obj!==lead&&obj!==snow.points)return
    await paint()
    if(!this.renderer||this.phase>1.18)return
    const visible=obj.visible,cull=obj.frustumCulled,previous=renderer.getRenderTarget()
    try{
     obj.visible=true;obj.frustumCulled=false
     renderer.setRenderTarget(scratch)
     renderer.render(obj,lens)
    }finally{
     renderer.setRenderTarget(previous)
     obj.visible=visible;obj.frustumCulled=cull
    }
   }
   const jobs=[
    async()=>{
     await compose.compile(renderer,lens)
     if(!this.renderer||this.phase>1.)return
     // Create the non-MSAA pipeline before switching from the canvas
     // to the lens texture. Only the first small draw pays this setup.
     const previous=renderer.getRenderTarget()
     try{
      renderer.setRenderTarget(scratch)
      renderer.render(scene,lens)
      compose.prime(renderer,lens)
     }finally{renderer.setRenderTarget(previous)}
    },
    ()=>renderer.compileAsync(deep,lens,scene),
    async()=>{
     await offscreen(()=>pool.prepare(renderer,lens))
     if(this.renderer&&this.phase<1.18)pool.draw(renderer,lens,1.5,this.time)
    },
    async()=>{
     await offscreen(()=>volume.prepare(lens,renderer))
     if(this.renderer&&this.phase<1.18)volume.draw(renderer,lens,1.5,this.time)
    },
    ...[...pod,snow.points,littoral.warm[0],shark.mesh].map(obj=>()=>prepare(obj)),
    ()=>offscreen(()=>renderer.compileAsync(dive.reefCasters,lens,scene)),
    ...[humpback,...littoral.warm.slice(1),...reef].map(obj=>()=>renderer.compileAsync(obj,lens,scene))
   ]
   const active=new Set<Promise<void>>()
   for(const job of jobs){
    if(active.size>=2)await Promise.race(active)
    await paint()
    if(!this.renderer||this.phase>4.5)break
    const work=job().then(()=>{},err=>console.warn('Çizim programı hazırlanamadı',err))
    active.add(work)
    void work.then(()=>active.delete(work))
   }
   await Promise.all(active)
   scratch.dispose()
  }
  let bellPending=true,schoolPending=true
  this.draw=()=>{
   const p=this.focus?.phase??this.phase,t=this.time
   // Preload the deep shoal and plankton before the shark enters.
   if(schoolPending&&p>3.43&&p<5.16&&!this.software){
    schoolPending=false
    const prepare=async()=>{
     for(const mesh of [...dive.twilightWater,littoral.warm[0],littoral.warm[1]]){
      await paint()
      if(!this.renderer)return
      await renderer.compileAsync(mesh,lens,scene)
     }
    }
    void prepare().catch(err=>console.warn('Sürü görünürken hazırlanacak',err))
   }
   if(bellPending&&p>2.07&&p<4.52&&!this.software){
    bellPending=false
    const prepare=async()=>{
     do{
      await paint()
      if(!this.renderer||this.phase>=4.52)return
     }while(!dive.buildBellPart())
     await paint()
     const {bell,background}=dive.jellyPass
     await compose.prepareBell(renderer,lens,scene,bell,[...background,littoral.warm[1],deep,snow.points,dive.mantaBody],paint)
    }
    void prepare().catch(err=>console.warn('Denizanası görünürken hazırlanacak',err))
   }
   const step=(a:number,b:number)=>THREE.MathUtils.smoothstep(p,a,b)
   const aspect=canvas.width/canvas.height
   // One descending arc, with a level horizon and no automatic camera orbit.
   const tight=aspect<1.1
   const approach=step(0,1.31)
   const diveIn=step(1.08,1.58)
   let center=(tight?.508:.558)- (tight?.066:.116)*approach-.093*diveIn-.145*step(1.61,2.55)+.296*step(2.36,3.45)+this.look[1]*.012+.0016*Math.sin(t*.81)
   uniforms.solar.value=dive.daylight(p)
   uniforms.phase.value=p;uniforms.seconds.value=t
   uniforms.aspect.value=aspect;uniforms.centerY.value=center
   uniforms.resolution.value.set(canvas.width,canvas.height)
   uniforms.aim.value.fromArray(this.look)
   const drift=this.look[0]*(.58+1.02*step(1.53,2.))
   eye.set(drift-(tight?.62:1.75)*Math.sin(Math.PI*approach)+2.08*step(1.39,1.65)-6.38*step(1.65,3.24),
    2.84-1.35*approach-2.5*step(1.096,1.86)-5.4*step(1.55,2.25)-24*step(2.12,3.43)-Math.max(0,p-3.25)*7+.042*Math.sin(t*1.18),
    14.9*approach+11.1*step(1.04,2.65))
   // Keep the nearest grid row below the lens until its image is fully wet.
   const floatOnSwell=step(1.21,1.358)*(1-step(1.532,1.65))
   if(p>.8&&p<1.81){
    // Follow the long waves at the lens, not the short ripples that would
    // shake the entire view. The remaining height and slope move the wet edge.
    floeMotion(eye.x,eye.z+.52,t,.74,heave)
    const near=step(.8,1.27)*(1.-step(1.56,1.81))
    const bump=Math.exp(-(((p-1.257)/.044)**2))-.52*Math.exp(-(((p-1.335)/.066)**2))
    eye.y+=floatOnSwell*(.866-eye.y)+near*(.42*heave[1]+.073*bump)
    center+=near*(.021*heave[4]+.009*bump)
    if(p>=1.18&&p<1.73)port.update(eye.x,eye.z,t,aspect,heave[1],p)
   }
   sunInView.set(sunOffset(aspect,THREE.MathUtils.smoothstep(aspect,.55,1.35),eye.x),center-morningHeight-.023*step(.11,1))
   const shoalTurn=step(1.77,1.885)*(1-step(1.885,2.032))
   const reefApproach=step(2.66,2.8)*(1-step(2.8,3.016))
   lens.zoom=1+.066*Math.sin(Math.PI*approach)+.058*shoalTurn+.032*reefApproach
   uniforms.magnification.value=lens.zoom
   uniforms.centerY.value=center
   lens.aspect=aspect
   lens.position.set(eye.x,eye.y,-eye.z)
   lens.updateProjectionMatrix()
   lens.projectionMatrix.elements[9]=2*center-1
   lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
   clouds.draw(renderer,lens,t,aspect,p,eye.x)
   cliffs.visible=p<1.62;sky.visible=p<2.;deep.visible=!sky.visible
   dive.update(p,t,lens,this.look,center)
   const source=dive.emitter
   if(source.z<0){
    const flicker=.81+.18*Math.cos(t*2.63)+.74*Math.exp(-2.7*(t-redAt))
    signal.set(source.x,source.y,0,source.z*flicker)
   }else if(source.z>0){
    if(!this.focus&&clicks.some(key=>previousPhase<key&&p>=key)&&p<11.58)emit()
    signal.z=t-pulseAt
    if(signal.z>1.32||signal.w<0)signal.w=0
   }else signal.w=0
   if(!this.focus)previousPhase=p
   // Keep the krill and jack schools visible without the departing
   // dolphins crossing in front of the subject in the field guide.
   animals.update(this.focus&&p>1.68?2:p,t,lens,center)
   ice(p,t,aspect,lens)
   snow.points.visible=false;shark.mesh.visible=false;waves.visible=false
   // Update when the camera has moved or a floe has drifted. The
   // reflection is never sampled once the lens is fully submerged.
   if(p<1.604&&(Math.abs(previousMirror-p)>(this.software?.025:.011)||t-lastMirror>(this.software?.16:.032))){
    previousMirror=p;lastMirror=t
    reflectedCamera.copy(lens)
    reflectedCamera.layers.disable(1)
    reflectedCamera.position.y=-lens.position.y
    uniforms.resolution.value.set(this.reflection.width,this.reflection.height)
    uniforms.reflectionPass.value=1
    ice.mirror(true)
    try{offscreen(()=>renderer.render(scene,reflectedCamera))}
    finally{ice.mirror(false)}
    uniforms.reflectionPass.value=0
    uniforms.resolution.value.set(canvas.width,canvas.height)
   }
   snow.points.visible=p>1.59
   snow.uniforms.time.value=t;snow.uniforms.progress.value=p
   snow.uniforms.size.value=canvas.height/850
   shark.update(p,t,lens,this.look,center)
   littoral.update(p,t,aspect,center,this.look,uniforms.solar.value)
   sun.draw(renderer,lens,p,t,this.look,center,shark.mesh,dive.ray)
   pool.draw(renderer,lens,p,t)
   dive.reefShadows(renderer,lens)
   volume.draw(renderer,lens,p,t)
   if(spray)spray.visible=p<1.419
   waves.visible=p<2.
   compose(renderer,scene,lens,p,t,dive.bell)
   if(!this.focus)this.onFrame(p)
   const phase=p.toFixed(3)
   if(canvas.dataset.phase!==phase)canvas.dataset.phase=phase
  }
  canvas.addEventListener('webglcontextlost',()=>{
   this.draw=undefined;this.renderer=undefined;canvas.remove()
   this.surface.classList.remove('rendered')
   this.onFailure()
  })
  this.phase=this.target
  this.resize()
  if(this.phase===0&&!this.stopped)canvas.classList.add('arrival')
  this.surface.prepend(canvas)
  this.surface.classList.add('rendered')
  this.wake()
  await paint()
  await paint()
  void stageNext().catch(err=>console.warn('Sahne görünürken hazırlanacak',err))
 }
 private resize=()=>{
   if(!this.renderer)return
   const host=this.focus?.host
   const width=host?Math.max(1,host.clientWidth):innerWidth
   const height=host?Math.max(1,host.clientHeight):innerHeight
   const scale=Math.min(host?Math.max(1.35,devicePixelRatio):devicePixelRatio,Math.sqrt(this.pixelBudget/(width*height)))
   this.renderer.setSize(Math.round(width*scale),Math.round(height*scale),false)
   const w=Math.max(1,Math.min(1536,Math.round(width*scale*(this.software?.36:.67))))
   this.reflection.setSize(w,Math.max(1,Math.min(1440,Math.round(w*height/width))))
   this.draw?.()
 }
 private wake=()=>{
  if(!this.raf&&this.draw&&!document.hidden)this.raf=requestAnimationFrame(this.render)
 }
 private render=(now:number)=>{
  this.raf=0
  if(!this.draw)return
  const delta=now-this.last
  const gl=this.renderer!.getContext() as WebGL2RenderingContext
  if(this.fence){
    const state=gl.clientWaitSync(this.fence,0,0)
    if(state===gl.TIMEOUT_EXPIRED){this.wake();return}
    gl.deleteSync(this.fence)
    this.fence=null
  }
  const frozen=this.focus?.paused??this.stopped
  if(!this.software||delta>=76||frozen){
   if(!frozen){
    this.time+=Math.min(.08,delta*.001)
    const follow=1-Math.exp(-delta*.007)
    for(let i=0;i<2;i++)this.look[i]+=(this.pointer[i]-this.look[i])*follow
   }
   this.last=now
   this.draw()
   if(this.software){
    this.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    gl.flush()
   }
  }
  if(!frozen)this.wake()
 }
 update(phase:number,stopped:boolean){
   this.target=phase
   this.phase=phase
   this.stopped=stopped
   this.wake()
 }
}
