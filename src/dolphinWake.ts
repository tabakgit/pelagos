import * as T from 'three'

// The two fluke tips and the nearest pectoral are sampled directly from
// the skinned mesh. Keep the last second in the camera's moving water frame.
const samples=28
const interval=1/30
const tips=[7,8,5]
const perTip=480

export function dolphinWake(scene:T.Scene,geometry:T.BufferGeometry){
 const xyz=geometry.getAttribute('position')
 const joints=geometry.getAttribute('joint')
 const anchors=tips.map((bone,i)=>{
  let far=0,index=0
  for(let j=0;j<xyz.count;j++){
   if(joints.getY(j)!==bone)continue
   const score=(i===1?-1:1)*xyz.getZ(j)
   if(score>far){index=j;far=score}
  }
  return new T.Vector3().fromBufferAttribute(xyz,index)
 })
 const history=Array.from({length:tips.length*samples},()=>new T.Vector4())
 const tip=new T.Vector3(),flow=new T.Vector3()
 let last=-1,lastPhase=-1,started=0,advance=0
 let seed=439
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const coords=new Float32Array(tips.length*perTip*3)
 for(let i=0;i<coords.length/3;i++){
  coords[3*i]=Math.floor(i/perTip)
  coords[3*i+1]=random()
  coords[3*i+2]=random()
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(coords,3))
 const uniforms={path:{value:history},time:{value:0},spread:{value:0},strength:{value:0},resolution:{value:1},age:{value:0},flow:{value:flow}}
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform vec4 path[${samples*tips.length}];
   uniform float time,spread,strength,resolution,age;
   uniform vec3 flow;
   varying float power,ring;
   void main(){
    if(strength<.0001){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;ring=0.;power=0.;return;}
    int fin=int(position.x);
    float seed=position.z;
    float life=fract(time*(1.24+.41*seed)+position.y);
    float lag=life*(fin==2?.45:.79);
    float frame=max(0.,lag*30.-spread);
    int j=int(frame)+fin*${samples};
    vec4 base=mix(path[j],path[j+1],fract(frame));
    float direction=fin==1?-1.:1.;
    float theta=direction*life*12.+seed*38.;
    float radius=(.009+.245*lag)*(.26+fract(seed*47.));
    float spin=sin(theta);
    // Bubbles move rearward along the previous swimming direction. The
    // vertical impulse reverses between downstroke and recovery.
    vec3 p=base.xyz+flow*lag;
    p.y+=radius*spin+lag*(.105-.37*base.w);
    p.z+=radius*cos(theta);
    p.x+=lag*(seed-.5)*.39;
    gl_Position=projectionMatrix*vec4(p,1.);
    gl_Position.z*=.32;
    float size=fract(seed*23.);
    float shimmer=.68+.32*cos(seed*141.+time*7.);
    power=strength*smoothstep(lag,lag+.1,age)*smoothstep(0.,.084,life)*(1.-smoothstep(.21,1.,life));
    power*=shimmer*(fin==2?.35:.78)*(.21+.54*size+.49*abs(base.w));
    ring=smoothstep(.88,.999,size);
    gl_PointSize=clamp((.72+2.*size+4.8*ring)*resolution*4.8/max(1.,-p.z),1.,16.);
   }`,
  fragmentShader:`
   varying float power,ring;
   void main(){
    vec2 q=gl_PointCoord*2.-1.;
    float r=length(q);
    if(r>=1.)discard;
    float bead=.51*exp(-abs(r-.72)*10.)+exp(-14.*dot(q+vec2(.2,.34),q+vec2(.2,.34)));
    gl_FragColor=vec4(.52,.89,1.,power*mix(1.-r,bead,ring));
   }`
 })
 const mist=new T.Points(geo,mat)
 mist.name='Yunusun su izi'
 mist.frustumCulled=false
 mist.layers.set(1)
 mist.renderOrder=6
 scene.add(mist)
 function update(p:number,t:number,cam:T.PerspectiveCamera,body:T.Mesh,bones:T.Matrix4[],height:number){
  const show=p>1.603&&p<1.948
  // Keep the object visible for the one offscreen warm-up pass.
  mist.visible=show||t===0
  if(!show){last=-1;uniforms.strength.value=0;return}
  const reset=last<0||Math.abs(p-lastPhase)>.023||t-last>.15||t<last
  if(reset){started=t;last=t;advance=0}
  if(!reset&&t-last>=interval){
   const n=Math.floor((t-last)/interval)
   advance=Math.min(n,4)
   last+=n*interval
  }else advance=0
  lastPhase=p
  body.updateMatrix()
  const scale=body.scale.x
  for(let i=0;i<tips.length;i++){
   const k=i*samples
   tip.copy(anchors[i]).applyMatrix4(bones[tips[i]]).applyMatrix4(body.matrix).sub(cam.position)
   if(reset){
    for(let j=0;j<samples;j++)history[k+j].set(tip.x,tip.y,tip.z,0)
   }else if(advance){
    for(let j=samples-1;j>=advance;j--)history[k+j].copy(history[k+j-advance])
    const old=history[k+advance]
    const elapsed=advance+(t-last)/interval
    const kick=T.MathUtils.clamp((tip.y-old.y)/(.14*elapsed),-1,1)
    for(let j=0;j<advance;j++)history[k+j].set(tip.x,tip.y,tip.z,kick).lerp(old,1-(advance-j)/elapsed)
   }
  }
  flow.set(1,0,0).applyQuaternion(body.quaternion).multiplyScalar(1.53*scale)
  uniforms.time.value=t
  uniforms.age.value=t-started
  uniforms.spread.value=(t-last)/interval
  uniforms.resolution.value=height/860*Math.min(1,.58+.35*cam.aspect)
  uniforms.strength.value=Math.min(1,.48+.39*cam.aspect)*T.MathUtils.smoothstep(p,1.603,1.676)*(1-T.MathUtils.smoothstep(p,1.86,1.946))
 }
 return update
}
