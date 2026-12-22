// Direction, wavelength, amplitude, steepness and phase. Keep one source
// of truth for the rendered water and the slowly responding floating ice.
const modes=[
 [-.35,-1,13.72,.216,.86,1.7],[.62,-1,8.63,.164,.94,2.2],
 [-.95,-.42,5.97,.092,.92,.41],[.17,-1,4.41,.079,.91,4.26],
 [-.53,-1,2.69,.046,.91,.62],[.7,-.82,1.72,.027,.84,2.95],
 [-.26,-1,1.13,.015,.8,3.18],[-.81,-.49,.71,.008,.76,5.43]
]
export function floeMotion(x:number,z:number,t:number,width:number,drift:Float32Array){
 drift.fill(0)
 for(const [dx,dz,length,h,steep,phase] of modes){
  const scale=1/Math.hypot(dx,dz),k=2*Math.PI/length
  const angle=k*scale*(dx*x+dz*z)-Math.sqrt(9.81*k)*t+phase
  // A wide floe averages short waves across its footprint.
  const amplitude=h/(1+.37*(width*k)**2)
  const u=amplitude*Math.cos(angle)*scale
  drift[0]+=steep*u*dx
  drift[1]+=amplitude*Math.sin(angle)
  drift[2]-=steep*u*dz
  drift[3]+=k*dx*u
  drift[4]-=k*dz*u
 }
}
// Deep water trochoids in metres. Position, tangents and the surface
// compression all come from the same particles, including their lateral drift.
export const spectrumGLSL=`
void train(vec2 q,vec2 direction,float wavelength,float amplitude,float steepness,float shift,
           inout vec3 motion,inout vec3 tx,inout vec3 tz){
 float k=6.283185/wavelength;
 vec2 d=normalize(direction);
 float a=k*dot(d,q)-sqrt(9.81*k)*seconds+shift;
 float h=amplitude*sin(a),speed=amplitude*cos(a);
 vec2 lateral=d*steepness;
 motion+=vec3(lateral.x*speed,h,lateral.y*speed);
 vec3 gradient=k*vec3(-lateral.x*h,speed,-lateral.y*h);
 tx+=gradient*d.x;
 tz+=gradient*d.y;
}
vec3 seaSurface(vec2 q,float z,out vec3 surface){
 vec3 motion=vec3(0.);
 vec3 tx=vec3(1.,0.,0.),tz=vec3(0.,0.,1.);
 ${modes.map(([x,z,length,h,steep,phase])=>
  `train(q,vec2(${x.toFixed(3)},${z.toFixed(3)}),${length},${h},${steep},${phase},motion,tx,tz);`).join('\n ')}
 // Shorter gravity waves change the nearby silhouette. Fade the
 // displacement before its wavelength drops below the projected grid.
 float nearBand=1.-smoothstep(4.,15.,z);
 float closeBand=1.-smoothstep(2.2,7.6,z);
 train(q,vec2(.48,-1.),.528,.0059*nearBand,.74,2.19,motion,tx,tz);
 train(q,vec2(-.61,-1.),.386,.0041*nearBand,.65,3.87,motion,tx,tz);
 train(q,vec2(.16,-1.),.249,.0023*closeBand,.59,1.57,motion,tx,tz);
 // Keep the outer edge of the projected grid outside the camera frustum.
 float gain=smoothstep(.65,3.6,z);
 motion.xz*=gain;
 tx.xz=mix(vec2(1.,0.),tx.xz,gain);
 tz.xz=mix(vec2(0.,1.),tz.xz,gain);
 vec3 n=cross(tz,tx);
 surface=vec3(-n.xz/max(n.y,.13),1.-n.y);
 return vec3(q.x,0.,q.y)+motion;
}
`

// Cross section of the same trochoids used by the projected sea grid.
// x = elevation relative to the moving camera, y = horizontal slope,
// z = local convergence.
export const portSamples=33
const portModes=[...modes,
 [.48,-1,.528,.0059,.74,2.19],[-.61,-1,.386,.0041,.65,3.87],
 [.16,-1,.249,.0023,.59,1.57]
].map(([dx,dz,length,h,steep,phase])=>{
 const k=2*Math.PI/length,scale=k/Math.hypot(dx,dz)
 return {kx:scale*dx,kz:scale*dz,omega:Math.sqrt(9.81*k),h,phase,steepness:steep*h*k}
})
export function samplePort(profile:Float32Array,x:number,z:number,t:number,aspect:number,heave:number){
 const offset=1.62
 for(let i=0;i<portSamples;i++){
  const u=(i/(portSamples-1)-.5)*aspect
  const across=x+u*offset/1.12
  let height=0,gradient=0,compression=0
  for(const mode of portModes){
   const a=mode.kx*across+mode.kz*(z+offset)-mode.omega*t+mode.phase
   const sin=Math.sin(a)
   height+=mode.h*sin
   gradient+=mode.kx*mode.h*Math.cos(a)
   compression+=mode.steepness*sin
  }
  const j=i*3
  profile[j]=height-.42*heave
  profile[j+1]=gradient*offset/1.12
  profile[j+2]=compression
 }
}
