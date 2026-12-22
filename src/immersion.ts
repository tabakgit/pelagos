import * as T from 'three'

import {portSamples,samplePort} from './swell'
import {lensSpray} from './lensSpray'

// A one-row, linearly filtered RG height map. All materials, including
// the animals, read exactly the same boundary at a given screen column.
export const waterlineGLSL=`
uniform sampler2D contact;
float waterline(float u,float progress){
 if(progress<=1.28)return 1.31;
 if(progress>=1.72)return -.31;
 vec2 packedHeight=textureLod(contact,vec2(u,.5),0.).rg;
 return 2.*dot(packedHeight,vec2(1.,1./255.))-.5;
}`

export function lensPort(){
 const count=512
 const data=new Uint8Array(count*2)
 const profile=new Float32Array(portSamples*3)
 const texture=new T.DataTexture(data,count,1,T.RGFormat)
 texture.minFilter=texture.magFilter=T.LinearFilter
 texture.needsUpdate=true
 const {sin,tanh,floor,round}=Math
 function update(x:number,z:number,t:number,aspect:number,heave:number,p:number){
  samplePort(profile,x,z,t,aspect,heave)
  if(p<=1.28||p>=1.72)return
  const descent=1.31-1.62*T.MathUtils.smoothstep(p,1.28,1.72)
  // Interpolate height and slope with a cubic Hermite curve before
  // adding the much smaller ripples at the contact line.
  const step=aspect/(portSamples-1)
  for(let i=0;i<count;i++){
   const u=(i+.5)/count
   const across=(u-.5)*aspect
   const index=u*(portSamples-1),bin=floor(index),k=bin*3
   const f=index-bin
   const h=profile[k]+(profile[k+3]-profile[k])*f*f*(3-2*f)
      +step*f*(1-f)*((1-f)*profile[k+1]-f*profile[k+4])
   const compression=profile[k+2]+f*(profile[k+5]-profile[k+2])
   const curl=.014*sin(10.8*across+t*2.51+3.6*h)+.006*sin(29*across-t*3.19)
   const chop=(.0035*sin(43*across+t*3.7+19*curl)+.0016*sin(79*across-t*5.1))*(1+compression)
   const value=(descent-.124*tanh(2.65*h)+curl+chop+.5)*127.5
   data[i*2]=floor(value)
   data[i*2+1]=round((value-floor(value))*255)
  }
  texture.needsUpdate=true
 }
 return {texture,profile,update}
}

const optics=waterlineGLSL+`
 uniform sampler2D frame;
 uniform vec2 sunInView;
 uniform vec3 strike;
 uniform float phase,seconds,aspect,impactAge,frameHeight;
 varying vec2 coord;
 float salt(vec2 a){
  vec3 p=fract(a.xyx*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
 }
 // Each cell tracks one refracting air pocket, with staggered ascent and size.
 vec4 bubbles(vec2 xy,float scale,float time,float wet){
  // Let turbulent plumes bend the paths without changing a bubble's ID.
  vec2 grid=xy*scale+vec2(.157*sin(7.*xy.y+time*.59+xy.x*4.),time);
  grid.y+=.21*sin(xy.x*8.+time*.62);
  vec2 cell=floor(grid);
  float seed=salt(cell);
  vec2 ctr=vec2(.28+.44*seed,.29+.42*salt(cell+9.));
  ctr.x+=.087*sin(4.*time+49.*seed);
  vec2 q=fract(grid)-ctr;
  q.y*=1.17+.14*sin(5.*time+seed*34.);
  float radius=.024+.136*pow(salt(cell+17.),3.6);
  float r=length(q)/radius;
  if(r>1.04||seed<.39)return vec4(0.);
  float coverage=(1.-smoothstep(.86,1.04,r))*wet;
  vec2 n=q/radius;
  vec2 source=normalize(sunInView-vec2((coord.x-.5)*aspect,1.-coord.y)+vec2(.0,-.28));
  vec2 spec=n-source*.58;
  float glint=exp(-39.*dot(spec,spec));
  float facing=dot(n,source);
  float silver=exp(-14.*abs(r-.79))*(.19+.77*max(-facing,.0));
  float reflectivity=.11+.57*smoothstep(.42,.86,r);
  return vec4(-q/scale*(1.17+.94*r),reflectivity,glint+silver)*coverage;
 }
 // Wind shears the leading edge of the incoming wave into smaller sheets.
 float surfaceNoise(vec2 p){
  vec2 f=fract(p),id=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(salt(id),salt(id+vec2(1,0)),f.x),mix(salt(id+vec2(0,1)),salt(id+1.),f.x),f.y);
 }
 void main(){
  vec2 xy=vec2((coord.x-.5)*aspect,1.-coord.y);
  float line=waterline(coord.x,phase);
  float side=xy.y-line;
  float slopeAtPort=clamp(-dFdx(side)*frameHeight,-1.5,1.5);
  float facingSun=exp(-abs(xy.x-sunInView.x)*4.6);
  float sunContact=exp(-abs(line-sunInView.y)*8.1)*facingSun;
  float ridge=exp(-abs(side)*30.);
  float wet=smoothstep(.003,.097,side)*(1.-smoothstep(1.59,1.91,phase));
  vec2 bend=vec2(.009*cos(21.*xy.x+seconds*1.9),-.013*tanh(side*72.))*ridge;
  // Compression through the port is strongest just under the water.
  float squeeze=wet*exp(-max(0.,side)*3.);
  bend+=squeeze*(vec2(-xy.x*.072,(.5-xy.y)*.093)+.006*vec2(sin(xy.y*31.+seconds*2.1),cos(xy.x*19.-seconds*2.)));
  vec4 drops=vec4(0.);
  if(wet>.001){
   float rise=seconds*.72+phase*13.;
   float air=wet*(1.-.74*smoothstep(1.56,1.687,phase));
   // The breaking crest entrains several sizes of air pockets. Most
   // follow the surface, only a few stay in front of the pod.
   float wake=surfaceNoise(vec2(xy.x*5.3+seconds*.31,xy.y*4.2+rise*.81));
   float cluster=smoothstep(.26,.73,wake);
   float front=exp(-max(.0,side)*4.5);
   drops=bubbles(xy,7.,rise,air*(.33+.65*cluster))
        +bubbles(xy+1.5,19.,rise*1.46,air*(.38+.5*cluster));
   float tiny=wet*front*(.24+cluster);
   if(tiny>.025){
    drops+=bubbles(xy+.19,46.,rise*2.07,tiny);
    if(tiny>.132)drops+=bubbles(xy-.34,102.,rise*3.81,tiny*.56);
   }
  }
  // The fastest part of the advancing crest reaches the port first.
  // Film stretches upward on impact and breaks into draining rivulets.
  float sheet=0.,pearl=0.;
  if(impactAge<.87&&strike.z>.0){
   float u=impactAge/.87;
   float reach=smoothstep(.0,.296,u)*(1.-smoothstep(.296,.99,u));
   float lane=xy.x-strike.x;
   vec2 flow=vec2(lane*4.3+.37*xy.y,xy.y*3.14+reach*1.25-u*.54);
   float patchiness=surfaceNoise(flow);
   vec2 current=vec2(surfaceNoise(flow*2.61+patchiness),surfaceNoise(flow*3.45-.86*patchiness))-.5;
   float froth=surfaceNoise(flow*10.6+1.8*current);
   float tongue=exp(-lane*lane*2.48);
   float lift=1.-xy.y+.145-reach*(.17+.335*tongue+.232*patchiness+.123*froth+.21*current.y)*strike.y;
   float dry=1.-smoothstep(-.043,.0,side);
   sheet=(1.-smoothstep(-.048,.026,lift))*dry;
   pearl=exp(-abs(lift)*54.)*dry*(.27+.73*froth);
   float drain=smoothstep(.29,.87,u);
   float film=surfaceNoise(flow*vec2(6.5,.9)+current*1.6);
   vec2 streaks=flow*vec2(12.4,3.1)+current*.9;
   vec2 rivulet=vec2(surfaceNoise(streaks),surfaceNoise(streaks*1.84))-.5;
   current+=rivulet*(.54+.23*drain);
   sheet*=.78+.22*smoothstep(.19,.71,film);
   pearl*=.57+.43*film;
   vec3 normal=normalize(vec3(current*.93+vec2((film-.5)*drain,.32*reach-.14),1.));
   vec3 filmRay=refract(vec3(.0,.0,-1.),normal,.75);
   bend+=sheet*(filmRay.xy*.149+vec2(.003,-.012))+.018*pearl*current;
   drops+=bubbles(xy+current*.031,42.,u*4.7,sheet*(.42+froth));
   drops+=bubbles(xy-current*.013,89.,u*6.8,pearl*.83);
   // Brief lens recoil, centred on the impact instead of a camera shake.
   bend+=vec2(.004*lane,.008)*sin(u*16.)*exp(-u*5.4);
  }
  float wash=0.,spark=0.,width=.018,streak=0.,fizz=0.;
  if(abs(side)<.218){
   vec2 front=vec2(xy.x*7.9+seconds*.61,side*11.-seconds*.63);
   float eddy=surfaceNoise(front);
   vec2 flow=vec2(surfaceNoise(front*3.+.87*eddy),surfaceNoise(front*4.3-.5*eddy))-.5;
   float chop=surfaceNoise(front*8.+flow);
   float trail=surfaceNoise(front*48.3+1.62*flow);
   float fringe=exp(-abs(side-.005)*34.);
   // Uneven meniscus: a narrow clear lip, then a folded reflection.
   width=.013+.033*eddy+.009*chop;
   streak=exp(-abs(side-width)*156.)*(.22+.78*trail);
   wash=fringe*(.27+.76*eddy);
   float comb=surfaceNoise(front*vec2(23.,9.)+flow*1.75);
   float lace=.25*chop+.49*trail+.26*comb;
   spark=fringe*smoothstep(.59,.93,lace+.165*eddy);
   fizz=fringe*smoothstep(.47,.83,comb+.18*chop)*smoothstep(.48,.79,trail);
   bend+=wash*(flow*.058+vec2(.0,.037*(eddy-.44)));
   bend+=spark*.014*vec2(chop-.5,trail-.5);
  }
  vec2 metric=vec2(1./aspect,-1.);
  vec2 uv=coord+(bend+drops.xy)*metric;
  vec3 color=texture2D(frame,clamp(uv,.001,.999)).rgb;
  float blur=min(.94,wash*.62+.72*sheet);
  if(blur>.002){
   vec2 d=vec2(.006,.004)*metric*blur;
   vec2 b=vec2(-.004,.006)*metric*blur;
   vec3 soft=(texture2D(frame,uv+d).rgb+texture2D(frame,uv-d).rgb+
              texture2D(frame,uv+b).rgb+texture2D(frame,uv-b).rgb)*.25;
   color=mix(color,soft,blur);
  }
  if(abs(side)<.166){
   // Local port normal and tangent in frame-height units. Opposite
   // sides see different paths through the curved sheet of water.
   vec2 normal=normalize(vec2(-slopeAtPort,1.));
   vec2 tangent=vec2(normal.y,-normal.x);
   float d=side*normal.y;
   float w=width*(1.+.43*wash);
   float curve=exp(-abs(d)/w)*(1.-smoothstep(.111,.166,abs(side)));
   float tilt=tanh((d-.15*w)/w);
   vec3 cap=normalize(vec3(normal*(1.87*tilt+.44)+tangent*(bend.x*14.),1.));
   vec3 refracted=refract(vec3(.0,.0,-1.),cap,.75);
   vec2 fold=normal*abs(dot(normal,refracted.xy))*.158;
   vec2 seam=coord-normal*d*metric;
   vec2 wrinkle=vec2(bend.x,bend.y*.44)+tangent*bend.y*.58;
   vec2 span=normal*(.007+abs(d)*.65)+fold;
   vec2 uvAir=seam+(wrinkle-span)*metric;
   vec2 uvSea=seam+(.5*wrinkle+span*1.16)*metric;
   vec3 airColor=texture2D(frame,clamp(uvAir,.001,.999)).rgb;
   vec3 seaColor=texture2D(frame,clamp(uvSea,.001,.999)).rgb;
   // Water-to-air reflection becomes total past the critical angle.
   float sin2=1.-cap.z*cap.z;
   float internal=smoothstep(.51,.603,sin2)*smoothstep(0.,w,d);
   float fresnel=.0204+.9796*pow(1.-cap.z,5.);
   float incidence=smoothstep(-w*.57,w*.68,d);
   vec3 transmitted=mix(airColor,seaColor,incidence);
   vec3 inverted=mix(seaColor,airColor,incidence);
   vec3 glass=mix(transmitted,inverted,.21+.64*internal+.14*fresnel);
   glass*=exp(-vec3(1.83,.48,.21)*(.31+.61*wash)*curve);
   color=mix(color,glass,min(1.,curve*1.39));
   color+=streak*vec3(.19,.47,.51)*(.19+.88*facingSun);
   color+=vec3(1.,.83,.57)*sunContact*curve*(.21+.64*spark);
  }
  color*=max(.11,1.-drops.z);
  color+=vec3(.68,.92,1.)*drops.w;
  color=mix(color,vec3(.39,.72,.78),wash*.15+.105*sheet);
  color+=vec3(.86,.967,1.)*(spark*.24+pearl*.36+fizz*.28);
  float lip=exp(-abs(side+.003)*590.)+.25*exp(-abs(side-.005)*291.);
  color=mix(color,vec3(.006,.122,.153),.56*exp(-abs(side)*139.));
  color+=lip*vec3(.59,.83,.91)*(.143+.16*facingSun+.27*wash)*(.34+.62*wash);
  color*=mix(vec3(1.),vec3(.83,.976,1.),sheet);
  // Warm light focuses briefly on contact and disperses into blue.
  vec2 glow=xy-sunInView;
  float halo=exp(-length(glow)*8.)*sunContact;
  color+=vec3(1.,.848,.635)*halo*(.31+.12*wash);
  gl_FragColor=vec4(color,1.);
 }`

export function immersion(port:ReturnType<typeof lensPort>,sunInView:T.Vector2){
 // The full-resolution lens already integrates neighbouring rays at
 // the waterline. Avoid a second, full-screen multisample resolve here.
 const target=new T.WebGLRenderTarget(1,1)
 let lastPhase=0,impact=-10
 const strike=new T.Vector3()
 const uniforms={strike:{value:strike},frameHeight:{value:1},sunInView:{value:sunInView},contact:{value:port.texture},impactAge:{value:10},frame:{value:target.texture},phase:{value:0},seconds:{value:0},aspect:{value:1}}
 const screen=new T.Scene()
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:optics,depthWrite:false,depthTest:false
 }))
 quad.frustumCulled=false
 const spray=lensSpray(uniforms,waterlineGLSL)
 screen.add(quad,spray)
 const transfer=new T.ShaderMaterial({
  uniforms:{frame:uniforms.frame},vertexShader:quad.material.vertexShader,
  fragmentShader:`uniform sampler2D frame;varying vec2 coord;void main(){gl_FragColor=texture2D(frame,coord);}`,
  depthWrite:false,depthTest:false
 })
 const lens=quad.material
 function compose(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,p:number,t:number,bell?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>){
  // Latch position and strength when the leading crest arrives. A
  // reverse crossing leaves draining beads but no second impact.
  const forward=lastPhase<1.232&&p>=1.232&&p<1.55
  const reverse=lastPhase>1.534&&p<=1.534&&p>1.19
  if(forward||reverse){
   let best=-Infinity,at=0
   for(let i=0;i<portSamples;i++){
    const u=i/(portSamples-1)-.5
    const force=port.profile[i*3]+.41*port.profile[i*3+2]-.77*u*u
    if(force>best){best=force;at=u}
   }
   strike.set(at*camera.aspect,forward?T.MathUtils.clamp(.94+.31*best,.83,1.14):.83,forward?1:0)
   impact=t
  }
  if(lastPhase<1.422&&p>=1.422&&p<1.55&&t-impact>2.92){
   impact=t
   strike.z=0
  }
  if(p<=1.19||p>=1.72)impact=-10
  lastPhase=p
  // Reserve the lens buffer on approach, away from the spray burst
  // and the first frame that draws the submerged animals.
  if(p>1.044&&p<=1.19&&target.width===1){
   target.setSize(renderer.domElement.width,renderer.domElement.height)
   renderer.initRenderTarget(target)
  }
  uniforms.impactAge.value=t-impact
  if(!bell&&(p<=1.19||p>=1.91)){
   // Retain the lens buffer over a short reversal at either boundary.
   const nearby=p>1.02&&p<2.06||p>4.32&&p<5.94
   if(target.width>1&&!nearby)target.setSize(1,1)
   renderer.render(scene,camera)
   return
  }
  const {width,height}=renderer.domElement
  target.setSize(width,height)
  uniforms.frameHeight.value=height
  uniforms.phase.value=p;uniforms.seconds.value=t;uniforms.aspect.value=camera.aspect
  renderer.setRenderTarget(target)
  renderer.render(scene,camera)
  renderer.setRenderTarget(null)
  spray.visible=!bell&&uniforms.impactAge.value<2.95&&p<1.68
  quad.material=bell?transfer:lens
  renderer.render(screen,camera)
  if(bell){
   // Use the completed background as the refracted colour behind the bell.
   const u=bell.material.uniforms
   u.behind.value=target.texture
   u.resolution.value.set(width,height)
   const mask=camera.layers.mask,clear=renderer.autoClear
   camera.layers.set(2)
   renderer.autoClear=false
   try{renderer.render(scene,camera)}
   finally{camera.layers.mask=mask;renderer.autoClear=clear}
  }
 }
 // In the jellyfish shot the background is first rendered to a linear
 // texture and then refracted through the bell on the canvas.
 compose.prepareBell=async(renderer:T.WebGLRenderer,camera:T.Camera,scene:T.Scene,bell:T.Group,background:T.Object3D[],nextFrame:()=>Promise<void>)=>{
  const blit=new T.Mesh(quad.geometry,transfer)
  await renderer.compileAsync(bell,camera,scene)
  await nextFrame()
  await renderer.compileAsync(blit,camera,screen)
  for(const obj of background){
   await nextFrame()
   await renderer.compileAsync(obj,camera,scene)
  }
 }
 compose.prime=(renderer:T.WebGLRenderer,camera:T.Camera)=>{
  renderer.initRenderTarget(target)
  quad.material=lens
  renderer.render(screen,camera)
 }
 compose.compile=(renderer:T.WebGLRenderer,camera:T.Camera)=>renderer.compileAsync(screen,camera)
 return compose
}
