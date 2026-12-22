import * as T from 'three'
import {causticsGLSL} from './sunlight'
import {dermisGLSL} from './materials'
import {poolGLSL} from './refraction'
import type {SunPool} from './turtle'
import {coralBed} from './coralBed'
import {projectionGLSL,reefVertex,reefFragment} from './reefLight'
import {reefFish} from './reefFish'

// One low-resolution height map contains both the coral and the animated
// turtle. Reuse the original vertex deformation in the shadow pass.
export function nursery(pool:SunPool,tap:T.Vector3){
 const geo=coralBed()
 const map=new T.WebGLRenderTarget(768,768,{format:T.RedFormat})
 const uniforms={...pool,shoalTap:{value:tap},heights:{value:map.texture},t:{value:0},ratio:{value:1},center:{value:.5},track:{value:0},fade:{value:0},lookDown:{value:0},lower:{value:0},aim:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({uniforms,side:T.DoubleSide,transparent:true,forceSinglePass:true,
  vertexShader:reefVertex+`
   void main(){
    point=colony();
    gl_Position=projectionMatrix*vec4(point,1.);
   }`,
  fragmentShader:projectionGLSL+dermisGLSL+causticsGLSL+poolGLSL+reefFragment})
 const mesh=new T.Mesh(geo,mat)
 mesh.frustumCulled=false
 mesh.renderOrder=2.5
 const fish=reefFish(uniforms)
 const shadow=new T.Scene()
 shadow.background=new T.Color(0)
 function caster(g:T.BufferGeometry,u:Record<string,T.IUniform>,source:string){
  const proxy=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
   vertexShader:projectionGLSL+source,
   fragmentShader:`void main(){gl_FragColor=vec4(1.-gl_FragCoord.z,0.,0.,1.);}`}))
  proxy.frustumCulled=false
  proxy.matrixAutoUpdate=false
  shadow.add(proxy)
  return proxy
 }
 caster(geo,uniforms,reefVertex+`
  void main(){gl_Position=sunClip(colony());}
 `)
 let swimmer:ReturnType<typeof caster>|undefined
 function prepare(turtle:T.Mesh<T.BufferGeometry,T.ShaderMaterial>){
  const {vertexShader,uniforms:u}=turtle.material
  swimmer=caster(turtle.geometry,u,'#define REEF_SHADOW\n'+vertexShader)
  swimmer.visible=false

 }
 function draw(renderer:T.WebGLRenderer,cam:T.Camera,turtle?:T.Mesh<T.BufferGeometry,T.ShaderMaterial>){
  if(!mesh.visible)return
  if(swimmer){
   swimmer.visible=!!turtle
   if(turtle){
    turtle.updateWorldMatrix(true,false)
    swimmer.matrix.copy(turtle.matrixWorld)
    swimmer.matrixWorldNeedsUpdate=true
   }
  }
  renderer.setRenderTarget(map)
  renderer.render(shadow,cam)
  renderer.setRenderTarget(null)
 }
 function update(p:number,t:number,ratio:number,center:number,look:number[]){
  mesh.visible=fish.visible=p>2.74&&p<3.931
  if(!mesh.visible)return
  const step=(a:number,b:number)=>T.MathUtils.smoothstep(p,a,b)
  const dip=step(3.11,3.63)*(1-step(3.67,3.927))
  uniforms.t.value=t;uniforms.ratio.value=ratio;uniforms.center.value=center
  uniforms.aim.value.fromArray(look)
  uniforms.track.value=7.16*step(2.917,3.91)-1.07*(1-step(2.74,3.))
  uniforms.lookDown.value=dip
  uniforms.lower.value=.77*dip
  uniforms.fade.value=step(2.74,2.969)*(1-step(3.733,3.931))
 }
 return {mesh,fish,batches:[mesh,fish],shadow,update,prepare,draw}
}
