import * as T from 'three'

// Project the swimming mesh into a small screen-space visibility map.
// The sun, light shafts and illuminated seabed all sample this same pass.
export class Sunlight{
 private target=new T.WebGLRenderTarget(400,300,{depthBuffer:false,format:T.RedFormat,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 private occluders=new T.Scene()
 private shadow:T.Mesh
 readonly uniforms={sunPose:{value:new T.Vector4()},eclipse:{value:this.target.texture}}
 constructor(private whale:T.Mesh<T.BufferGeometry,T.ShaderMaterial>){
  this.shadow=new T.Mesh(whale.geometry,whale.material)
  this.shadow.frustumCulled=false
  this.shadow.matrixAutoUpdate=false
  this.occluders.background=new T.Color(0)
  this.occluders.add(this.shadow)
 }
 draw(renderer:T.WebGLRenderer,cam:T.PerspectiveCamera,p:number,t:number,aim:number[],center:number,shark:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,ray?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>){
  const whale=this.whale,shader=whale.material.uniforms
  const step=(a:number,b:number)=>T.MathUtils.smoothstep(p,a,b)
  const a=cam.aspect
  const lift=step(2.036,2.305)-step(2.745,2.97)
  const sunX=.575+.064*aim[0]-.126*lift+.044*Math.sin((p-2)*3.04)
  const sunY=-.144+.56*lift+.076*aim[1]+.01*Math.cos(.433*t)
  const active=p>=2.516&&p<2.961
  this.uniforms.sunPose.value.set(sunX,sunY,lift,active?1:0)
  whale.visible=active
  shader.seconds.value=t
  if(ray){
   const overhead=step(4.116,4.49)*(1-step(4.609,4.827))
   this.uniforms.sunPose.value.set(sunX-.069*overhead,sunY+.489*overhead,.687*overhead,1)
   ray.updateWorldMatrix(true,false)
   this.project(renderer,cam,ray,ray.matrixWorld)
   return
  }
  if(shark.visible&&p>=2.105){
   this.uniforms.sunPose.value.w=1
   shark.updateMatrix()
   this.project(renderer,cam,shark,shark.matrix)
   return
  }
  if(!active)return
  const compact=1-T.MathUtils.smoothstep(a,.54,1.47)
  const q=(p-2.657)/.188
  const crossing=(.81*q+.19*q*q*q)
  const bank=.183+.864*compact-.097*q+.052*Math.sin(.48*t)
  const depth=11.4+3.25*q*q-1.48*q
  const size=Math.min(1.08,.558*a+.212*compact)
  const x=.541-crossing*(1.38-.25*compact)+.039*aim[0]+.014*Math.cos(t*.51)
  const y=.464+.036*(1-compact)+crossing*(.33+.74*compact)+.012*Math.sin(.88*t)+aim[1]*.042
  whale.visible=true
  whale.scale.setScalar(size)
  whale.position.set(cam.position.x+(x-.5)*depth*a/1.12,
    cam.position.y+(center-y)*depth/1.12,cam.position.z-depth)
  whale.rotation.set(-.89+.262*q+.104*Math.cos(.68*t),.221+.189*q,bank,'ZYX')
  shader.sprint.value=p*2.3+.176*t
  whale.updateMatrix()
  this.project(renderer,cam,whale,whale.matrix)
 }
 private project(renderer:T.WebGLRenderer,cam:T.PerspectiveCamera,animal:T.Mesh<T.BufferGeometry,T.ShaderMaterial>,matrix:T.Matrix4){
  const h=240,shader=animal.material.uniforms
  this.target.setSize(Math.max(120,Math.round(cam.aspect*h)),h)
  this.shadow.geometry=animal.geometry
  this.shadow.material=animal.material
  this.shadow.matrix.copy(matrix)
  this.shadow.matrixWorldNeedsUpdate=true
  shader.mask.value=1
  renderer.setRenderTarget(this.target)
  renderer.render(this.occluders,cam)
  renderer.setRenderTarget(null)
  shader.mask.value=0
 }
}

// Interface ripples are sampled in the plane of the water. Projecting them
// through a tilted view ray opens the surface above the diver on ascent.
export const sunlightGLSL=`
 uniform vec4 sunPose;
 uniform sampler2D eclipse;
 float blocked(vec2 at){
  return textureLod(eclipse,vec2(at.x,1.-at.y),0.).r;
 }
 float rippleHeight(vec2 p,float t){
  mat2 m=mat2(.8,.6,-.6,.8);
  float a=noise(p+vec2(.21,-.17)*t);
  float b=noise(m*p*2.36+vec2(-.46,.28)*t+a*.81);
  float c=noise(m*m*p*5.4+vec2(.68,.52)*t+b*.74);
  float d=noise(m*p*13.7-vec2(.68,.52)*t+c*.85);
  return a*.61+b*.243+c*.111+d*.036;
 }
 vec3 sunlight(vec2 st,vec3 original,float haze){
  vec2 sun=sunPose.xy;
  float tilt=sunPose.z;
  float now=seconds*.69;
  vec2 field=vec2(aspect,1.);
  vec2 d=(st-sun)*field;
  float r=length(d);
  vec2 axis=d/max(.001,r);
  float depth=smoothstep(3.03,5.8,phase);
  float visibility=1.;
  float corona=1.;
  if(sunPose.w>.5){
   float blur=.011+.013*r;
   vec2 spread=vec2(-axis.y,axis.x)/field;
   float shadow=0.;
   float jitter=hash(gl_FragCoord.xy);
   // Integrate the visible path from this pixel towards the sun.
   for(int j=0;j<14;j++){
    float f=(float(j)+jitter)/14.;
    vec2 uv=mix(st,sun,f)+spread*blur*(fract(float(j)*.618+jitter)-.5);
    shadow+=blocked(uv)*(.72+f*.56);
   }
   visibility=1.-smoothstep(.0,.58,shadow/14.);
   // Average sunlight over a disc-sized footprint as the fluke passes.
   corona=1.-textureLod(eclipse,vec2(sun.x,1.-sun.y),3.62).r;
  }
  // Direction-space noise avoids a seam where the beam fan wraps.
  float a=noise(axis*11.+now*.091);
  float b=noise(axis*43.-now*.141+a*.42);
  float c=noise(axis*137.+now*.23);
  float shafts=pow(.48*a+.34*b+.18*c,3.)*(.56+.42*tilt);
  float spread=exp(-r*2.69);
  float veil=(.36+.64*visibility)*(.53+.47*corona);
  vec3 color=mix(vec3(.002,.052,.127),vec3(.012,.369,.496),(.61+.36*haze)*exp(-r*.98));
  color*=mix(.51,1.,veil);
  color+=vec3(.06,.48,.58)*spread*(.37+1.83*shafts)*veil;
  color+=vec3(.31,.81,.95)*shafts*exp(-r*1.23)*(.46+.91*haze)*veil;
  if(tilt>.001){
   vec2 q=(st-.5)*field;
   float slope=.184+tilt*.797-q.y*(1.-.752*tilt);
   vec2 pos=vec2(q.x,q.y-.15*tilt)/max(.11,slope);
   pos=mat2(.906,.423,-.423,.906)*pos;
   pos+=vec2(.05*now+phase*.88,phase*1.9)+aim*.16;
   vec2 p=pos*vec2(8.3,13.3)*mix(1.42,1.,smoothstep(.5,1.43,aspect));
   float n=rippleHeight(p,now);
   vec2 N=vec2(rippleHeight(p+vec2(.072,0),now)-n,rippleHeight(p+vec2(0,.072),now)-n)*6.;
   float spec=length(d+N*.49);
   float openWater=1.-smoothstep(.19,.83,r+N.x*.19+N.y*.19);
   float glint=exp(-spec*17.)+1.1*exp(-spec*46.);
   float film=.57+.44*n+.19*N.y;
   vec3 ceiling=mix(vec3(.0,.09,.149),vec3(.049,.605,.678),openWater*film);
   ceiling+=vec3(.11,.388,.47)*(.13+abs(N.y)*.77)*(.27+.73*openWater);
   ceiling+=vec3(.49,.74,.838)*pow(max(.0,.64-abs(N.y+.62*N.x)),4.);
   ceiling+=vec3(1.,.987,.911)*glint*(1.11+openWater);
   float surface=tilt*smoothstep(.11,.69,slope)*(1.-smoothstep(.28,.93,st.y-.165*tilt));
   color=mix(color,ceiling*(.63+.37*corona),surface*.86);
   color+=vec3(.34,.91,1.)*shafts*spread*veil*1.34;
   color+=vec3(.97,.984,.89)*exp(-r*13.)*(.23+.71*corona);
   color+=vec3(1.,.99,.86)*(1.-smoothstep(.018,.062,r+dot(N,axis)*.05));
  }
  color+=vec3(.25,.65,.75)*spread*veil*(.2+.65*haze);
  // A small directional ghost on the opposite side of the optical axis.
  vec2 ghost=(st-(.5+(.5-sun)*.96))*field;
  float glare=exp(-length(ghost)*19.)+.21*exp(-abs(length(ghost)-.068)*131.);
  color+=vec3(.086,.26,.16)*glare*corona*tilt;
  color*=1.-.21*tilt*(1.-smoothstep(0.,.2,st.y));
  color*=1.-.24*tilt*smoothstep(.43,.95,r);
  color=mix(color,1.-exp(-color*vec3(1.12,1.05,1.13)),.46*tilt);
  return mix(original,color,(1.-depth)*(.485+.515*tilt)*smoothstep(1.8,2.18,phase));
 }
`

export const causticsGLSL=`
 float caustics(vec2 p,float t){
  vec2 s=p;
  s+=.28*vec2(sin(2.42*p.y+t)+sin(1.72*p.x-t*.7),cos(p.x*2.71-t*.57)+sin(2.7*p.y+t*.65));
  vec2 u=vec2(sin(s.x*3.1+t*.79)+cos(s.y*2.73-t),cos(s.x*3.63-t*.51)-sin(s.y*3.21+t*.45));
  float lens=abs(u.x+u.y*.61);
  float footprint=clamp(length(fwidth(p))*1.32,0.,1.);
  float fine=exp(-abs(u.y+.24*cos(4.7*s.x+t))*24.);
  float penumbra=exp(-lens*4.7)*.16+.086*exp(-abs(u.y)*4.8);
  return penumbra+(1.-footprint)*(.62*exp(-lens*14.)+.37*exp(-abs(u.y)*16.)+.34*fine);
 }
`
