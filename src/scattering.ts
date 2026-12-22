import * as T from 'three'
import {detailNoiseGLSL} from './materials'

// Integrate refracted illumination in a narrow water column along each view
// ray. The projected footprints are perpendicular to the incident light.
// Store the broad, low-frequency signal separately from the full-res scene.
const volumeFragment=detailNoiseGLSL+`
 varying vec2 uv0;
 uniform vec4 sunPose;
 uniform sampler2D eclipse;
 uniform float aspect,phase,seconds;
 void main(){
  vec2 st=vec2(uv0.x,1.-uv0.y);
  vec2 field=vec2(aspect,1.);
  vec2 sun=mix(vec2(.54,-.29),sunPose.xy,smoothstep(1.56,2.04,phase));
  vec3 view=normalize(vec3((st-.5)*field,1.12));
  vec3 light=normalize(vec3((sun-.5)*field,1.12));
  vec3 right=normalize(cross(vec3(0.,1.,0.),light));
  vec3 top=cross(light,right);
  vec2 slope=vec2(dot(view,right),dot(view,top));
  float mu=clamp(dot(view,light),0.,1.);
  float forward=.32/pow(1.+.56*.56-1.12*mu,1.5);
  vec2 drift=vec2(.085,-.041)*seconds+vec2(.64,.34)*phase;
  float jitter=dermHash(gl_FragCoord.xy);
  float sum=0.;
  float weight=0.;
  for(int j=0;j<14;j++){
   float u=(float(j)+.30+.4*fract(jitter+.618*float(j)))/14.;
   float z=1.4+u*14.;
   vec2 p=slope*z;
   float large=dermNoise(p*1.21+drift);
   float small=dermNoise(p*vec2(3.65,2.71)-drift*.63+large*.65);
   float filaments=dermNoise(p*7.3+.47*small+drift*1.8);
   float focus=pow(.50*large+.34*small+.16*filaments,3.);
   float lit=.048+1.92*focus;
   if(sunPose.w>.5){
    vec2 tap=mix(st,sun,u);
    lit*=1.-.94*textureLod(eclipse,vec2(tap.x,1.-tap.y),1.35).r;
   }
   float extinction=exp(-z*(.092+.112*max(view.y,0.)));
   sum+=lit*extinction;
   weight+=extinction;
  }
  float radiance=sum/weight;
  vec3 tint=mix(vec3(.11,.62,.86),vec3(.55,.81,.853),smoothstep(.77,1.,mu));
  float fade=exp(-1.61*max(st.y-.64*sunPose.z,0.));
  vec3 volume=tint*radiance*fade*(.35+.59*forward);
  gl_FragColor=vec4(volume,radiance);
 }`

export function waterColumn(sun:{sunPose:T.IUniform<T.Vector4>,eclipse:T.IUniform<T.Texture>},software:boolean){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const pass=new T.Scene()
 const u={sunPose:sun.sunPose,eclipse:sun.eclipse,aspect:{value:1},phase:{value:0},seconds:{value:0}}
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:u,depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:volumeFragment
 }))
 quad.frustumCulled=false
 pass.add(quad)
 function draw(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,p:number,t:number){
  if(p<=1.32||p>=7.72)return
  const {width,height}=renderer.domElement
  const scale=Math.min(.42,Math.sqrt((software?28000:182000)/(width*height)))
  target.setSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)))
  u.phase.value=p;u.seconds.value=t;u.aspect.value=camera.aspect
  renderer.setRenderTarget(target)
  renderer.render(pass,camera)
  renderer.setRenderTarget(null)
 }
 return {draw,texture:target.texture,prepare:(camera:T.PerspectiveCamera,renderer:T.WebGLRenderer)=>renderer.compileAsync(pass,camera)}
}
