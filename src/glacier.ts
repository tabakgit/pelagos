import {iceSpray} from './breakers'
import {calve} from './calving'
import {floeMotion,spectrumGLSL} from './swell'
import * as T from 'three'
import {detailNoiseGLSL} from './materials'
import {waterlineGLSL} from './immersion'

// Each calved block has a different water-cut foot, fracture plane and cap.
// Widths are angular to preserve the pass for both portrait and landscape.
const vertexShader=`
 uniform vec4 shape,cut;
 uniform float motion[5];
 uniform float seconds,reflectionPass;
 attribute vec3 features;
 varying vec3 local,world,reliefMask;
 varying float tideOffset,runoff;
 #if !defined(LIGHT_PASS) && !defined(CONTACT_PASS)
 `+spectrumGLSL+`
 #endif
 void main(){
  vec3 p=position*vec3(shape.z,shape.w,cut.z);
  p.x+=.032*p.y;
  // Extend the underwater skirt of small floes below the troughs.
  p.y+=min(0.,position.y)*max(0.,8.-shape.w);
  local=p;
  #ifndef LIGHT_PASS
  vec2 tilt=vec2(motion[3],motion[4]);
  p.y+=dot(tilt,p.xz);
  p.xz-=tilt*local.y;
  p+=vec3(motion[0],motion[1],motion[2]);
  p.y-=.115*max(0.,1.-shape.w);
  #endif
  p.x+=shape.x;p.z-=shape.y;
  world=p;
  reliefMask=features;
  tideOffset=p.y;runoff=0.;
  #if !defined(LIGHT_PASS) && !defined(CONTACT_PASS)
  if(p.y<1.36 && reflectionPass<.5){
   // One inverse displacement step places the sample on the moving
   // trochoid at the ice face rather than at its rest coordinate.
   vec2 q=vec2(p.x,-p.z);
   vec3 tmp;
   float z=cameraPosition.z-p.z;
   vec2 rest=2.*q-seaSurface(q,z,tmp).xz;
   tideOffset-=seaSurface(rest,z,tmp).y;
   runoff=smoothstep(.01,.37,-tmp.y+.17*tmp.z)*(1.-smoothstep(.71,1.36,p.y));
  }
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`
const fragmentShader=detailNoiseGLSL+waterlineGLSL+`
 uniform vec4 shape,cut;
 uniform float phase,seconds,aspect,reflectionPass;
 uniform sampler2D iceDepth;
 uniform mat4 toSun;
 uniform vec3 sunDir;
 uniform vec2 resolution;
 varying vec3 world,local;
 varying vec3 reliefMask;
 varying float tideOffset,runoff;
 void main(){
  float cap=reliefMask.x;
  float cleft=reliefMask.y;
  float cutaway=reliefMask.z;
  vec3 n=normalize(cross(dFdx(world),dFdy(world)));
  vec3 view=normalize(cameraPosition-world);
  if(dot(view,n)<0.)n=-n;
  vec2 st=vec2(gl_FragCoord.x/resolution.x,1.-gl_FragCoord.y/resolution.y);
  if((reflectionPass>.5&&world.y<-.09)||(phase>1.27&&reflectionPass<.5&&st.y>waterline(st.x,phase)))discard;
  // Local coordinates anchor the fracture network while the floe rises.
  vec2 q=vec2(local.x-.49*local.z,local.y+.093*local.z)+cut.w;
  float head=clamp((local.y+.097*shape.w)/shape.w,0.,1.);
  float height=max(.1,shape.w);
  float extent=smoothstep(.58,4.7,height);
  // Reflection is already filtered by moving water. Retain large-scale
  // strata, snow and glacial colour without resolving microscopic cracks.
  if(reflectionPass>.5){
   float layer=dermNoise(q*vec2(.57,2.16));
   float snow=smoothstep(.52,.91,head+.31*n.y+.21*layer);
   float lit=max(0.,dot(n,sunDir));
   vec3 blue=mix(vec3(.041,.213,.331),vec3(.217,.524,.641),layer);
   vec3 shade=mix(blue,vec3(.763,.865,.928),snow)*(.68+.24*max(n.y,0.)+.16*lit);
   gl_FragColor=vec4(shade+vec3(.17,.118,.076)*lit,1.);
   return;
  }
  // Filter the smallest snow grains and hairline seams before they
  // become narrower than a pixel on the receding face.
  float footprint=max(length(dFdx(q)),length(dFdy(q)));
  float grain=mix(dermNoise(q*28.),.5,smoothstep(.027,.097,footprint));
  float broad=dermNoise(q*vec2(.39,.32));
  float flake=dermNoise(q*vec2(3.4,2.5)+broad);
  float chip=dermNoise(q*9.+.57*flake);
  vec2 stone=q+vec2(.54*broad-.22*q.y,.19*flake)+.064*chip;
  vec2 cell=stone*vec2(.83,.246);
  // Find the two nearest crystal plates. Their distance difference
  // controls the crevasse, the thin frosted lip and the shaded wall.
  float first=8.,second=8.,plate=0.;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec2 d=vec2(float(i),float(j));
   vec2 id=floor(cell)+d;
   vec2 seed=vec2(dermHash(id),dermHash(id+8.3));
   vec2 to=d+.15+.7*seed-fract(cell);
   float dist=dot(to,to);
   if(dist<first){second=first;first=dist;plate=seed.x;}
   else second=min(dist,second);
  }
  float seam=sqrt(second)-sqrt(first);
  float edge=max(.009,min(.081,fwidth(seam)*.67));
  float split=(1.-smoothstep(.0,.033+edge,seam))*
              smoothstep(.21,.72,broad+.21*flake)*extent;
  float rim=exp(-abs(seam-.059)*34.)*smoothstep(.39,.72,broad+.3*flake);
  float folded=q.y-.185*q.x+.67*broad+.146*flake+.043*chip;
  float layer=dermNoise(vec2(q.x*.22,folded*2.85));
  float band=dermNoise(vec2(q.x*.34,folded*10.4));
  float stria=smoothstep(.36,.68,layer+.07*band);
  float pocket=dermNoise(stone*vec2(1.32,.58));
  float pit=smoothstep(.34,.93,pocket+.14*chip);
  float relief=.072*flake+.021*chip+.026*layer+.005*band+.088*min(.38,seam);
  float rockLight=clamp(.51-.39*n.x+.34*n.y,.0,1.);
  vec3 dx=dFdx(world),dy=dFdy(world);
  vec3 a=cross(dy,n),b=cross(n,dx);
  float det=dot(dx,a);
  vec3 grad=(a*dFdx(relief)+b*dFdy(relief))*sign(det)/max(abs(det),1.e-8);
  n=normalize(n-grad*inversesqrt(1.+dot(grad,grad)*2.));
  vec3 sun=sunDir;
  float facing=max(.0,dot(n,sun));
  float slope=clamp(n.y*.79+.11,.0,1.);
  float foot=exp(-abs(tideOffset-.12)*2.4);
  float clear=smoothstep(.12,.75,.49*plate+.29*pit+.31*broad);
  float fracture=smoothstep(.19,.96,cleft);
  float ao=(.71+.29*pit)*(.83+.17*stria)*(1.-.45*split);
  ao*=(1.-.72*fracture)*(1.-.49*cutaway);
  float sky=smoothstep(-.29,.79,n.y+.28*head+.23*flake);
  // Sample the sun-facing depth from the same mesh in rest coordinates.
  // The difference estimates the optical path through the glacier envelope.
  vec4 litPoint=toSun*vec4(local+vec3(shape.x,0.,-shape.y),1.);
  vec3 mapPos=litPoint.xyz*.5+.5;
  vec2 texel=1./vec2(textureSize(iceDepth,0));
  float thickness=height*(.48+.36*clear);
  if(shape.y>=36.){
   float d=texture2D(iceDepth,mapPos.xy).r;
   float depth=0.;
   for(int i=0;i<4;i++){
    vec2 delta=vec2((i==0||i==2)?1.:-1.,i<2?1.:-1.);
    float tap=texture2D(iceDepth,mapPos.xy+delta*texel*1.4).r;
    depth+=max(.0,(mapPos.z-tap)*120.);
   }
   thickness=.59*max(.0,(mapPos.z-d)*120.)+.1025*depth;
  }
  float path=max(.0,thickness-.073)*(.68+.54*pit+.17*layer);
  vec3 attenuation=exp(-vec3(.97,.329,.16)*path);
  float occluded=1.-exp(-path*1.36);
  float thin=clamp(.48-local.x/shape.z*.46,0.,1.);
  float direct=facing*(1.-.89*occluded);
  float skyPath=height*max(.0,.98-head)*(.33+.48*stria);
  vec3 diffuseLight=exp(-skyPath*vec3(.71,.26,.18));
  vec3 through=attenuation*vec3(1.,.905,.808);
  vec3 blue=mix(vec3(.015,.113,.215),vec3(.067,.392,.537),clear);
  blue*=.68+.25*sky+.15*plate;
  blue+=vec3(.021,.148,.185)*(.44+.53*pit)*foot;
  blue+=vec3(.212,.323,.364)*(.19*stria+.09*band+.24*rim);
  float backlit=(.49+.51*thin)*(.28+.72*head);
  vec3 ice=blue*ao+diffuseLight*vec3(.149,.234,.296)*(.52+.41*sky);
  ice+=through*(.25+.23*backlit+.15*layer)*(.81+.19*pit);
  ice+=vec3(.013,.212,.286)*exp(-path*.147)*occluded*(.38+.37*clear);
  ice+=vec3(.022,.13,.161)*rim*(.55+.45*attenuation.b);
  float frost=smoothstep(.54,.79,.32*slope+.36*head+.19*pit+.14*flake+.155*chip-.13*split);
  float mantle=smoothstep(.72,1.03,head+.113*broad+.042*layer+.043*chip);
  float snow=max(.91*cap,max(frost,.8*mantle))*mix(.72,1.,extent);
  snow*=(.64+.36*sky)*(1.-.66*fracture)*smoothstep(.04,.47,tideOffset);
  vec3 powder=mix(vec3(.346,.543,.697),vec3(.832,.916,.974),.58*sky+.42*head);
  powder*=.81+.13*chip+.12*grain+.071*band;
  powder=mix(powder,vec3(1.,.947,.871),clamp(.85*direct+.24*backlit,.0,1.));
  ice=mix(ice,powder*(1.-.08*split),snow);
  ice+=vec3(1.,.81,.584)*(.18+.34*head)*pow(direct,1.68);
  ice+=vec3(.149,.074,.037)*backlit*(1.-occluded);
  float gleam=pow(max(dot(n,normalize(view+sun)),0.),42.);
  ice+=vec3(1.,.899,.789)*gleam*(1.-.78*snow)*(.34+.39*chip);
  ice+=vec3(.26,.46,.54)*(.075*grain+.086*rim);
  // Light passing through the thin lips of ice is strongly blue-shifted.
  float lipLight=exp(-.39*path)*(1.-snow)*(.12+.88*split);
  ice+=vec3(.021,.203,.244)*lipLight*(.39+.61*backlit);
  ice*=mix(vec3(.666,.781,.844),vec3(1.125,1.081,1.027),rockLight);
  ice+=vec3(.12,.149,.153)*max(.0,n.y)*(.46+grain)*sky;
  // Snow collects on the more horizontal, previously broken faces.
  float shelf=smoothstep(.34,.83,n.y+.18*flake-.1*band)*smoothstep(.09,.48,tideOffset);
  ice=mix(ice,powder,.64*shelf*(1.-fracture));
  // Frozen laminae terminate at open vertical faults. A worn hollow
  // absorbs skylight below the overhang, while thin edges transmit it.
  float vein=.5+.5*cos(folded*47.+chip*.76+.19*band);
  float lamina=pow(vein,11.)*(1.-smoothstep(.021,.089,fwidth(folded)))*smoothstep(.28,.65,pocket);
  float chipEdge=exp(-abs(cleft-.31)*16.)*(.46+.54*flake);
  ice*=1.-.48*fracture-.21*cutaway;
  ice+=vec3(.016,.082,.134)*fracture*(1.-snow);
  ice+=vec3(.23,.323,.354)*(chipEdge*.51+lamina*.27)*(1.-snow);
  // A falling wave leaves a ragged wet film above the instantaneous
  // waterline. Vary its reach with the local wave slope and drainage.
  float drainage=dermNoise(q*vec2(17.,2.3)+.73*chip);
  float wetBand=.19+runoff*(.19+.29*drainage)+.076*flake;
  float wet=1.-smoothstep(.012,wetBand,tideOffset+.036*chip);
  ice=mix(ice,vec3(.48,.637,.704)*(.69+.21*stria+.16*flake+.23*sky),.38*(1.-extent)*(1.-snow));
  float catchLight=pow(1.-clamp(dot(view,n),0.,1.),3.);
  vec3 film=ice*vec3(.41,.674,.77)+vec3(.012,.087,.113)*sky;
  film+=vec3(.27,.54,.63)*(.42*catchLight+gleam*.45)*(.53+.47*flake);
  ice=mix(ice,film,wet);
  float surge=runoff*drainage*flake;
  float wash=1.-smoothstep(.004,.039+.056*flake+.11*surge,abs(tideOffset-.017*grain));
  ice+=vec3(.32,.47,.51)*wet*surge*smoothstep(.37,.72,chip);
  ice+=wash*vec3(.38,.451,.459)*(.31+.69*chip);
  ice*=mix(.81,1.,extent);
  ice=ice/(1.+max(ice-.85,vec3(.0))*.98);
  float fog=smoothstep(26.,89.,length(cameraPosition-world));
  vec3 mist=vec3(.437,.609,.715)+vec3(.35,.093,.017)*max(0.,-n.x);
  ice=mix(ice,mist,.227*fog+.027*foot);
  gl_FragColor=vec4(ice,1.);
 }`
export function glacier(scene:T.Scene,shared:Record<string,T.IUniform>,renderer:T.WebGLRenderer,software:boolean){
 // The sun-facing depth atlas is independent of the viewer. It is only
 // regenerated when the art-directed proportions change on a resize.
 const size=software?512:1536
 const target=new T.WebGLRenderTarget(size,size/2,{
  depthTexture:new T.DepthTexture(size,size/2),format:T.RedFormat
 })
 const light=new T.OrthographicCamera(-43,43,22,-22,1,121)
 const atlas=new T.Scene()
 const toSun=new T.Matrix4()
 const direction=new T.Vector3(-.32,.236,-1).normalize()
 const iceLight={iceDepth:{value:target.depthTexture},toSun:{value:toSun},sunDir:{value:direction}}
 let bakedAspect=0

 // A depth-only view of the lower rings gives the water shader the
 // actual distance to the ice. It includes the moving foreground floes.
 const shore=new T.Scene()
 const clip=new T.Vector2()
 const contactMap=new T.WebGLRenderTarget(1,1,{
  depthTexture:new T.DepthTexture(1,1),format:T.RedFormat
 })
 const depthOnly='void main(){gl_FragColor=vec4(1.);}'
 // Three depth-separated strips of windblown sea mist. The water depth
 // buffer trims the lower edge, and the near strip moves faster by parallax.
 const veil=new T.PlaneGeometry(1,1)
 const banks=[24,35,52].map(distance=>{
  const fog=new T.Mesh(veil,new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
   uniforms:{...shared,distanceToBank:{value:distance}},
   vertexShader:`
    uniform float aspect,distanceToBank;
    varying vec2 q;
    void main(){
     vec3 v=vec3((uv.x-.5)*distanceToBank*aspect*1.48,uv.y*4.8-.42,-distanceToBank);
     q=v.xy;
     gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
   fragmentShader:detailNoiseGLSL+`
    uniform float seconds,aspect,distanceToBank,phase;
    varying vec2 q;
    void main(){
     float r=q.x/(aspect*distanceToBank);
     float puff=dermNoise(vec2(.28*q.x+.139*seconds,distanceToBank+.78*q.y));
     float wisp=dermNoise(vec2(.59*q.x+.22*seconds,q.y*2.8)+distanceToBank+puff*.69);
     float cutoff=(.74+.84*puff)*(1.-smoothstep(.0,3.8,q.y));
     float vapor=exp(-abs(q.y-.25-.45*puff)*1.28)*cutoff*(.17+.83*wisp);
     float coast=smoothstep(.036,.31,abs(r));
     vec3 lit=mix(vec3(1.,.878,.716),vec3(.536,.732,.81),coast);
     float amount=.24*(.28+.72*coast)*(1.-smoothstep(1.29,1.44,phase));
     gl_FragColor=vec4(lit,clamp(amount*vapor,0.,.29));
    }`
  }))
  fog.frustumCulled=false
  fog.renderOrder=2
  scene.add(fog)
  return fog
 })
 const blocks=[
 // centre, distance, half-width, height, lean, slope, half-depth
 [.764,46,.152,13.66,.04,.28,6.4],
 [.696,42,.091,7.2,.13,.25,4.3],
 [.857,41,.09,6.31,-.16,-.16,4.1],
 [.602,40,.034,3.31,.38,.45,2.1],
 [.95,49,.059,4.9,-.18,-.27,3.8],
 [.128,42,.059,1.94,-.28,-.31,4.2],
 [.027,37,.092,4.21,-.13,-.16,3.4],
 [.072,33,.056,2.14,.52,-.28,3.8],
 [.34,38,.031,1.3,-.31,-.12,1.3],
 [.694,29,.061,1.17,.25,.38,1.58],
 [.271,26,.043,.49,-.08,.27,1.78],
 [.879,20,.062,.64,-.08,-.23,1.31],
 [.145,18,.061,.61,.25,.11,1.4],
 [.741,13,.049,.45,-.13,.11,.57],
 [.271,11,.033,.46,.25,-.21,.67]
 ].map(([x,z,w,h,lean,slope,depth],index)=>{
  const shape=new T.Vector4(),motion=new Float32Array(5)
  const cut=new T.Vector4(lean,slope,depth,3.06*index+1.4)
  const model=calve(index,lean,slope,software)
  const base={motion:{value:motion},shape:{value:shape},cut:{value:cut}}
  const foot=new T.Mesh(model.foot,new T.ShaderMaterial({
   uniforms:base,defines:{CONTACT_PASS:1},vertexShader,fragmentShader:depthOnly,
   side:T.DoubleSide,colorWrite:false
  }))
  foot.frustumCulled=false
  shore.add(foot)
  const mesh=new T.Mesh(model.face,new T.ShaderMaterial({
    uniforms:{...shared,...iceLight,...base},vertexShader,fragmentShader,side:T.DoubleSide
  }))
  mesh.frustumCulled=false
  scene.add(mesh)
  if(z>=36){
   const shadow=new T.Mesh(mesh.geometry,new T.ShaderMaterial({
    uniforms:{shape:{value:shape},cut:{value:cut},seconds:{value:0},aspect:shared.aspect},
    vertexShader,defines:{LIGHT_PASS:1},
    fragmentShader:'void main(){gl_FragColor=vec4(1.);}',side:T.DoubleSide,colorWrite:false
   }))
   shadow.frustumCulled=false
   atlas.add(shadow)
  }
  return {mesh,model,foot,x,z,w,h,shape,cut,motion}
 })
 const burst=software?undefined:iceSpray(scene,shared,spectrumGLSL,blocks.slice(0,8))
 function update(p:number,t:number,aspect:number,camera:T.PerspectiveCamera){
  for(const fog of banks)fog.visible=p<1.44
  const portrait=1.-T.MathUtils.smoothstep(aspect,.56,1.32)
  const depthLimit=camera.projectionMatrix.elements[0]
  blocks.forEach(({mesh,foot,x,z,w,h,shape,cut,motion},i)=>{
   mesh.visible=foot.visible=false
   if(p>=1.65)return
   const hero=i<5
   const ax=hero?x-portrait*(i===0?.019:.038):x
   const depth=1.-(hero?.392:i<9?.32:.42)*portrait
   shape.set((ax-.5)*aspect*z/1.12,z,w*aspect*z/1.12*(1.+(i===0?.31:hero?.17:0.)*portrait),h*depth)
   if(i>=9)cut.z=Math.min(1.16,shape.z*1.3)
   // The shader positions the vertices in world space. Cull using a
   // conservative bound, also valid for the reflected camera.
   const far=z+camera.position.z+cut.z*1.52+.83
   const distance=Math.abs(shape.x-camera.position.x)-shape.z*(1.47+Math.abs(cut.x))-.96
   if(far<camera.near||distance*depthLimit>far)return
   mesh.visible=foot.visible=true
   if(i>=8)floeMotion(shape.x,z,t,Math.max(shape.z,cut.z),motion)
  })
  burst?.update(p)
  if(p<1.56){
   clip.set(camera.near,camera.far)
   const {width,height}=renderer.domElement
   const scale=Math.min(.75,Math.sqrt((software?92000:855000)/(width*height)))
   contactMap.setSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)))
   const previous=renderer.getRenderTarget()
   renderer.setRenderTarget(contactMap)
   renderer.render(shore,camera)
   renderer.setRenderTarget(previous)
  }
  if(p<1.65&&aspect!==bakedAspect){
   const span=aspect*22.4+5
   light.left=-span;light.right=span
   light.updateProjectionMatrix()
   const focus=new T.Vector3(0,7,-44)
   light.position.copy(focus).addScaledVector(direction,60)
   light.lookAt(focus)
   light.updateMatrixWorld()
   toSun.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
   renderer.setRenderTarget(target)
   renderer.render(atlas,light)
   renderer.setRenderTarget(null)
   bakedAspect=aspect
  }
 }
 // The specular reflection is already blurred by water normals. Keep the
 // full silhouette and the shadow atlas at their original resolution.
 update.mirror=(active:boolean)=>{
  for(const {mesh,model} of blocks)mesh.geometry=active?model.mirror:model.face
 }
 update.water={clipRange:{value:clip},shoreDepth:{value:contactMap.depthTexture},iceDepth:iceLight.iceDepth,toSun:iceLight.toSun}
 update.materials=[banks[0],blocks[0].mesh] as T.Object3D[]
 if(burst)update.materials.push(burst.spray)
 update.prepare=(cam:T.Camera)=>Promise.all([renderer.compileAsync(atlas,cam),renderer.compileAsync(shore,cam)])
 return update
}
