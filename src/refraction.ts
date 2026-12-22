import * as T from 'three'
import {spectrumGLSL} from './swell'

// Project a patch of the animated surface onto a horizontal receiver.
// Several wave facets may illuminate the same spot. Add their energy,
// proportional to incident area divided by the refracted footprint.
const vertexShader=`
 uniform float seconds,receiverDepth;
 uniform vec2 lightCenter;
 varying vec2 source;
`+spectrumGLSL+`
 void main(){
  vec2 q=lightCenter+(uv-.5)*21.+vec2(-.18,.85)*receiverDepth;
  vec3 slope;
  vec3 world=seaSurface(q,4.,slope);
  vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
  vec3 bent=refract(normalize(vec3(.19,-.54,-.85)),normal,1./1.333);
  vec2 hit=world.xz+bent.xz*((-receiverDepth-world.y)/min(-.1,bent.y));
  source=(q-lightCenter)/16.;
  gl_Position=vec4((hit-lightCenter)/8.,0.,1.);
 }`
const fragmentShader=`
 varying vec2 source;
 uniform float pixels;
 void main(){
  vec2 x=dFdx(source)*pixels,y=dFdy(source)*pixels;
  float focus=abs(x.x*y.y-x.y*y.x);
  gl_FragColor=vec4(min(.82,.137*focus),0.,0.,1.);
 }`

// Approximate depths away from the receiver by following the mean ray
// back to the reference plane. Forward in the wave model is positive z.
export const poolGLSL=`
 uniform float receiverDepth;
 uniform sampler2D lightPool;
 uniform vec2 lightCenter;
 float irradiance(vec3 p,float lod){
  vec2 uv=(p.xz+vec2(.18,-.86)*(receiverDepth+p.y)-lightCenter)/16.+.5;
  vec2 d=abs(uv-.5);
  float fade=smoothstep(.398,.492,max(d.x,d.y));
  return mix(textureLod(lightPool,uv,lod).r*7.3,1.,fade);
 }`

export function refractedSun(software:boolean){
 const pixels=software?192:512
 const resolution=software?72:196
 const texture=new T.WebGLRenderTarget(pixels,pixels,{
  format:T.RedFormat,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
 })
 const scene=new T.Scene()
 scene.background=new T.Color(0)
 const center=new T.Vector2()
 const uniforms={receiverDepth:{value:2.56},lightCenter:{value:center},lightPool:{value:texture.texture}}
 const material=new T.ShaderMaterial({
  vertexShader,fragmentShader,
  uniforms:{receiverDepth:uniforms.receiverDepth,lightCenter:uniforms.lightCenter,seconds:{value:0},pixels:{value:pixels}},
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
  side:T.DoubleSide,forceSinglePass:true
 })
 const grid=new T.Mesh(new T.PlaneGeometry(1,1,resolution,resolution),material)
 grid.frustumCulled=false
 scene.add(grid)
 return {
  uniforms,
  prepare:(renderer:T.WebGLRenderer,camera:T.Camera)=>renderer.compileAsync(scene,camera),
  draw(renderer:T.WebGLRenderer,cam:T.PerspectiveCamera,p:number,t:number){
   const reef=p>2.62&&p<3.932
   if(!reef&&(p<=1.33||p>=2.516))return
   const dive=T.MathUtils.smoothstep(p,1.86,2.085)
   uniforms.receiverDepth.value=2.56+3.44*dive
   center.set(cam.position.x+1.6,-cam.position.z+10.3+1.69*dive-3.1*T.MathUtils.smoothstep(p,2.07,2.201))
   if(reef){
    uniforms.receiverDepth.value=-cam.position.y
    const close=T.MathUtils.smoothstep(p,3.1,3.41)
    center.set(cam.position.x-2.45*(1-close),-cam.position.z+9.6-3.1*close)
   }
   material.uniforms.seconds.value=t
   renderer.setRenderTarget(texture)
   renderer.render(scene,cam)
   renderer.setRenderTarget(null)
  }
 }
}
