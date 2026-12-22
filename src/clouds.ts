import * as T from 'three'
import {morningHeight,skyNoiseGLSL,sunOffset} from './dawn'

// Premultiplied cloud radiance, shared by the surface and reflection.
// Trace the wind field in angular space, with a lower deck of torn scud.
const fragmentShader=(common:string)=>`
precision highp float;
precision highp sampler3D;
uniform sampler3D field;
uniform float time;
${common}
${skyNoiseGLSL}
uniform vec2 sun;
varying vec2 uvSky;
float fb(vec3 p){return texture(field,p/64.).r;}
float shape(vec3 p,float detail){
 vec3 q=p+vec3(19.-time*.033,7.4,15.1);
 float large=fb(q*vec3(.51,.82,.64));
 float small=fb(q*1.71+large*.58);
 float curl=fb(q*4.82+small*.71+vec3(.0,time*.014,.0));
 float n=.443*large+.274*small+.177*curl;
 if(detail>.5){
  float ragged=fb(q*12.1+curl*.84);
  n+=.071*ragged+.035*fb(q*29.7+ragged*.64);
 }else n+=.053;
 float alt=p.y+.128*p.x+.74*large-.31;
 float hole=1.-smoothstep(.41,3.65,length(vec2(p.x,alt*.81-1.22)));
 float edge=1.-smoothstep(1.1,2.,abs(p.z));
 float floorH=1.44+.37*small-.31*large+.21*sin(p.x*1.53+.9*p.z);
 float base=smoothstep(floorH,floorH+.92,alt);
 float scud=.42*smoothstep(.78,1.31,alt)*(1.-smoothstep(1.38,1.77,alt));
 return edge*max(base,scud)*smoothstep(.466,.668,n+.034*base-.246*hole);
}
void main(){
 vec2 angle=vec2((uvSky.x-.5)*aspect,uvSky.y*.64);
 vec2 delta=angle-sun;
 float radius=length(delta);
 float forward=exp(-3.9*radius);
 vec3 dir=normalize(vec3(-delta.x*1.56,-delta.y*2.45,.74));
 vec3 radiance=vec3(0.);
 float transmission=1.;
 // Wind shear tears the lower deck into narrow streamers. This lateral
 // erosion is shared by all samples along a ray.
 vec3 wind=vec3(angle*vec2(9.7,23.7),2.64)+vec3(-.034*time,0.,.007*time);
 float drift=fb(wind);
 float body=fb(wind*2.14+drift*1.3);
 float wisp=fb(wind*5.75+body*1.16);
 float tuft=fb(wind*13.8+wisp*1.46);
 float edge=.47*drift+.287*body+.145*wisp+.071*tuft+.027*fb(wind*31.+tuft);
 float cover=smoothstep(.283,.597,edge);
 float erosion=.79*(edge-.5);
 float dz=4./float(STEPS);
 for(int i=0;i<STEPS;i++){
  float z=-2.+(float(i)+.5)*dz;
  vec3 p=vec3(angle*vec2(8.6,14.2)*(1.+.115*z),z);
  p.y+=erosion;
  float mass=shape(p,1.)*(.11+1.31*cover);
  if(mass<.003)continue;
  // Expanding shadow samples retain the fine sunlit edges of dense lobes.
  float depth=.25*shape(p+dir*.145,0.)+.54*shape(p+dir*.475,0.)
             +.88*shape(p+dir*1.09,0.)+1.26*shape(p+dir*2.07,0.);
  float direct=exp(-depth*4.18-.64*mass);
  float bounce=exp(-depth*.84-.29*mass);
  float skyLight=exp(-1.51*shape(p+vec3(.0,.61,.0),0.));
  float rim=exp(-abs(angle.y-.197)*5.9);
  vec3 ambient=mix(vec3(.086,.166,.271),vec3(.387,.536,.689),.43*skyLight+.57*bounce);
  vec3 sunLight=mix(vec3(.969,.895,.787),vec3(1.,.673,.395),rim);
  float silver=(1.-cover)*(.27+.73*skyLight);
  vec3 source=ambient+sunLight*(direct*(.63+1.42*forward+.32*rim)+.27*bounce+.61*silver)
             +vec3(.544,.224,.084)*forward*(.63+.54*bounce);
  float alpha=1.-exp(-mass*dz*3.08);
  radiance+=transmission*alpha*source;
  transmission*=1.-alpha;
  if(transmission<.012)break;
 }
 // Cirrus is behind the low deck. Composite it here once per sky
 // update instead of evaluating ten noise octaves per display pixel.
 vec2 highWind=vec2(angle.x*2.45+8.76-time*.004,angle.y*14.6+1.97*angle.x);
 float strand=skyNoise(highWind*.49);
 float cirrus=skyNoise(highWind+vec2(strand*.65,strand*2.9));
 float lace=.55*smoothstep(.39,.726,cirrus)*smoothstep(.03,.27,angle.y);
 vec3 wisps=vec3(.725,.807,.885)+vec3(.801,.44,.172)*exp(-radius*3.45);
 radiance+=transmission*lace*wisps;
 transmission*=1.-lace;
 gl_FragColor=vec4(radiance*.693,1.-transmission);
}`

export function cloudBank(software:boolean,common:string){
 const values=new Uint8Array(64**3)
 let state=498721
 for(let i=0;i<values.length;i++){
  state=(Math.imul(1664525,state)+1013904223)>>>0
  values[i]=state>>>24
 }
 const field=new T.Data3DTexture(values,64,64,64)
 field.format=T.RedFormat
 field.minFilter=field.magFilter=T.LinearFilter
 field.wrapS=field.wrapT=field.wrapR=T.RepeatWrapping
 field.needsUpdate=true
 // Keep two finished skies for display. The third one is rendered in
 // strips and can never be sampled midway through its update.
 const maps=Array.from({length:software?1:3},()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false}))
 const sky={
  cloudsMap:{value:maps[0].texture},cloudsNext:{value:maps[0].texture},cloudBlend:{value:0}
 }
 const scene=new T.Scene()
 const uniforms={field:{value:field},time:{value:0},aspect:{value:1},sun:{value:new T.Vector2()}}
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,defines:{STEPS:software?8:32},depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 uvSky;void main(){uvSky=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:fragmentShader(common)
 }))
 mesh.frustumCulled=false
 scene.add(mesh)
 // At 144 Hz, complete a new field in just over a fifth of a second.
 const slices=32
 let last=-10,cursor=0,part=0
 return {
  sky,
  prepare:(renderer:T.WebGLRenderer,camera:T.Camera)=>renderer.compileAsync(scene,camera),
  draw(renderer:T.WebGLRenderer,camera:T.Camera,t:number,aspect:number,phase:number,eyeX:number){
   if(phase>=1.65)return
   const size=Math.min(software?224:855,renderer.domElement.height*.94,1512/aspect)
   const w=Math.max(1,Math.round(size*aspect)),h=Math.max(1,Math.round(size*.64))
   const reset=w!==maps[0].width||h!==maps[0].height||aspect!==uniforms.aspect.value||t<last||t-last>1.5
   if(!reset&&(software?t-last<.32:t===last))return
   last=t
   if(reset){
    for(const map of maps)map.setSize(w,h)
    cursor=part=0
   }
   if(part===0){
    uniforms.aspect.value=aspect
    uniforms.time.value=t
    uniforms.sun.value.set(sunOffset(aspect,T.MathUtils.smoothstep(aspect,.55,1.35),eyeX),
     morningHeight+.023*T.MathUtils.smoothstep(phase,.11,1))
   }
   const whole=reset||software
   const dest=whole?maps[0]:maps[(cursor+1)%3]
   dest.scissorTest=!whole
   if(!whole){
    const y=Math.floor(h*part/slices)
    dest.scissor.set(0,y,w,Math.floor(h*(part+1)/slices)-y)
   }
   const previous=renderer.getRenderTarget()
   renderer.setRenderTarget(dest)
   renderer.render(scene,camera)
   renderer.setRenderTarget(previous)
   if(whole){
    sky.cloudsNext.value=sky.cloudsMap.value=dest.texture
   }else if(++part===slices){
    part=0
    cursor=(cursor+1)%3
    sky.cloudsMap.value=sky.cloudsNext.value
    sky.cloudsNext.value=dest.texture
   }
   sky.cloudBlend.value=part/slices
  }
 }
}
