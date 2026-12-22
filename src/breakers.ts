import * as T from 'three'

// Periodic slope field for the short waves. Integer wave vectors keep
// both derivatives continuous across every edge of the tile. The two
// other channels carry a warped foam network and its patch density.
const fragmentShader=`
varying vec2 st;
const float tau=6.283185307;
vec2 seed(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.xx+q.yz)*q.zy);
}
float field(vec2 p,float n){
 vec2 q=p*n,a=floor(q),b=fract(q);
 b=b*b*(3.-2.*b);
 return mix(mix(seed(mod(a,n)).x,seed(mod(a+vec2(1,0),n)).x,b.x),
            mix(seed(mod(a+vec2(0,1),n)).x,seed(mod(a+1.,n)).x,b.x),b.y);
}
void main(){
 vec2 grad=vec2(0.);
 for(int i=0;i<46;i++){
  float k=float(i);
  vec2 u=seed(vec2(k,21.));
  float az=(u.x-.5)*2.43;
  vec2 f=floor(vec2(sin(az),cos(az))*(7.+24.*u.y*u.y)+.5);
  grad+=normalize(f)*cos(tau*(dot(st,f)+seed(vec2(k,71.)).y));
 }
 vec2 flow=vec2(field(st,6.),field(st+vec2(.34,.68),8.));
 vec2 q=st+.094*flow+.018*vec2(field(st,22.),field(st,27.));
 vec2 cells=q*21.,base=floor(cells);
 float first=4.,second=4.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  vec2 d=vec2(float(i),float(j));
  vec2 v=d+.1+.8*seed(mod(base+d,21.))-fract(cells);
  float r=dot(v,v);
  second=min(second,max(first,r));
  first=min(first,r);
 }
 float gap=sqrt(second)-sqrt(first);
 float filaments=1.-smoothstep(.008,.147,gap);
 float density=.45*field(q,7.)+.32*field(q,16.)+.16*field(q,42.)+.07*field(q,97.);
 gl_FragColor=vec4(.5+grad*.049,filaments,density);
}`

export function windField(renderer:T.WebGLRenderer,small:boolean){
 const n=small?256:768
 const target=new T.WebGLRenderTarget(n,n,{
  depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
  wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:1
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader,depthTest:false,depthWrite:false
 }))
 mesh.frustumCulled=false
 const old=renderer.getRenderTarget()
 try{
  renderer.setRenderTarget(target)
  renderer.render(mesh,new T.Camera())
 }finally{
  renderer.setRenderTarget(old)
  mesh.geometry.dispose()
  mesh.material.dispose()
 }
 return target.texture
}

export const sprayGLSL=`
uniform sampler2D windMap;
uniform float magnification;
vec2 shortWaves(vec2 p,float time,vec2 slope,out float crest,out float cells){
 // Distinct phase speeds break up repetition. Transform slopes back
 // into the world frame before adding them to the longer swells.
 mat2 crossWind=mat2(.8,.6,-.6,.8);
 mat2 gust=mat2(.6,-.8,.8,.6);
 vec2 q=p-.081*slope;
 vec4 a=texture(windMap,q*vec2(.152,.203)+vec2(.022,.115)*time);
 vec4 b=texture(windMap,crossWind*q*.447+vec2(-.034,.198)*time);
 vec4 c=texture(windMap,gust*q*1.27+vec2(.056,.301)*time);
 vec4 d=texture(windMap,q*3.18+vec2(-.026,.477)*time);
 vec2 ripple=(a.rg-.5)*.229+transpose(crossWind)*(b.rg-.5)*.174
            +transpose(gust)*(c.rg-.5)*.115+(d.rg-.5)*.071;
 crest=.54*a.a+.31*b.a+.15*c.a;
 // Break up long filaments with fine scale bubbles and mix in the
 // smaller, more persistent froth left behind a passing whitecap.
 cells=.236*b.b+.39*c.b+.374*d.b+.42*(d.a-.48);
 return ripple;
}
`

// Salt spray is emitted at a fixed patch of the sea, not attached to
// the lens. Reconstruct the crest at emission time for each short arc.
export function spindrift(scene:T.Scene,shared:{seconds:T.IUniform,phase:T.IUniform,eyeWorld:T.IUniform,resolution:T.IUniform},spectrum:string){
 const mesh=new T.BufferGeometry()
 const side=124
 mesh.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(side*side*3),3))
 const material=new T.ShaderMaterial({
  uniforms:{seconds:shared.seconds,phase:shared.phase,eyeWorld:shared.eyeWorld,resolution:shared.resolution},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform vec3 eyeWorld;
   uniform float seconds,phase;
   uniform vec2 resolution;
   varying float amount;
   float emission;
   #define seconds emission
   `+spectrum+`
   #undef seconds
   vec3 grain(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.xxy+q.yzz)*q.zyx);
   }
   void main(){
    float id=float(gl_VertexID);
    vec2 index=vec2(mod(id,124.),floor(id/124.));
    vec2 cell=floor(eyeWorld.xz*7.)+index-vec2(62.,0.);
    vec3 rnd=grain(cell);
    vec2 anchor=(cell+rnd.xy)/7.;
    float life=.29+.24*rnd.x;
    float age=fract(seconds/life+rnd.z)*life;
    emission=seconds-age;
    float z=anchor.y-eyeWorld.z;
    vec3 swell;
    vec3 pos=seaSurface(anchor,z,swell);
    float strength=smoothstep(.255,.54,.54*pos.y+.76*swell.z);
    pos.y+=.012+age*(1.67+1.38*rnd.y-4.905*age);
    pos.xz+=age*vec2(.67*rnd.z-.49,-.83-.47*rnd.x);
    gl_Position=projectionMatrix*viewMatrix*vec4(pos.xy,-pos.z,1.);
    gl_PointSize=clamp(resolution.y*(.003+.007*rnd.z)/max(.5,z),1.,5.);
    amount=strength*smoothstep(1.1,2.,z)*(1.-smoothstep(12.,17.,z))
      *smoothstep(0.,.069,age)*(1.-smoothstep(life*.48,life,age))
      *(1.-smoothstep(1.26,1.419,phase));
    if(amount<.007)gl_Position.x=3.*gl_Position.w;
   }`,
  fragmentShader:`
   varying float amount;
   void main(){
    vec2 p=2.*gl_PointCoord-1.;
    float fog=max(0.,1.-dot(p,p));
    gl_FragColor=vec4(.88,.955,1.,amount*fog*fog*.68);
   }`
 })
 const points=new T.Points(mesh,material)
 points.frustumCulled=false
 points.layers.set(1)
 points.renderOrder=2
 scene.add(points)
 return points
}

// Sample the exposed lip once. Each spray arc starts at that contour,
// at the water height when it was emitted. All blocks share one draw.
export function iceSpray(scene:T.Scene,shared:Record<string,T.IUniform>,spectrum:string,
 blocks:{model:{lip:Float32Array},shape:T.Vector4,cut:T.Vector4}[]){
 const samples:number[]=[]
 const forms=blocks.map(({model,cut},i)=>{
  const lip=model.lip
  for(let j=0;j<lip.length-2;j+=2){
   for(let k=0;k<10;k++){
    samples.push(T.MathUtils.lerp(lip[j],lip[j+2],k*.1),
     T.MathUtils.lerp(lip[j+1],lip[j+3],k*.1)*cut.z,i)
   }
  }
  return new T.Vector3()
 })
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(samples,3))
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{seconds:shared.seconds,phase:shared.phase,resolution:shared.resolution,forms:{value:forms}},
  vertexShader:`
   uniform vec3 forms[${forms.length}];
   uniform float seconds,phase;
   uniform vec2 resolution;
   varying float opacity;
   float emission;
   #define seconds emission
   `+spectrum+`
   #undef seconds
   void main(){
    vec3 seed=fract((float(gl_VertexID)+.5)*vec3(.75487766,.56984029,.41421356));
    vec3 block=forms[int(position.z)];
    vec2 wall=vec2(block.x+position.x*block.z,block.y-position.y-.09);
    float z=wall.y+cameraPosition.z;
    float life=.39+.45*seed.y;
    float age=fract(seconds/life+seed.x)*life;
    emission=seconds-age;
    vec3 slope;
    vec2 rest=2.*wall-seaSurface(wall,z,slope).xz;
    float level=seaSurface(rest,z,slope).y;
    float hit=smoothstep(.135,.44,level*.59+slope.y*.64+slope.z*.53);
    float speed=(1.86+2.46*seed.y)*(.44+.56*hit);
    float lift=level+age*(speed-4.905*age);
    wall+=age*vec2(1.39*seed.z-.94,-.52-.86*seed.x);
    gl_Position=projectionMatrix*viewMatrix*vec4(wall.x,lift,-wall.y,1.);
    float mist=smoothstep(.69,.94,seed.z);
    float size=mix(.023+.067*seed.x,.19+.61*age,mist);
    gl_PointSize=clamp(resolution.y*size/max(1.,z),1.,38.);
    opacity=hit*mix(.88,.108,mist)*smoothstep(.0,.063,age)*
      (1.-smoothstep(life*.39,life,age))*(1.-smoothstep(1.29,1.47,phase));
    if(opacity<.008)gl_Position=vec4(3.,0.,0.,1.);
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){
    vec2 uv=gl_PointCoord*2.-1.;
    float falloff=max(0.,1.-dot(uv,uv));
    gl_FragColor=vec4(.884,.964,1.,opacity*falloff*falloff);
   }`
 })
 const spray=new T.Points(geometry,material)
 spray.layers.set(1)
 spray.frustumCulled=false
 spray.renderOrder=3
 scene.add(spray)
 return {spray,update(phase:number){
  spray.visible=phase<1.47
  if(spray.visible)blocks.forEach(({shape},i)=>forms[i].set(shape.x,shape.y,shape.z))
 }}
}
