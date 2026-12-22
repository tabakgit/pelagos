import * as T from 'three'

// Each radial wedge carries one lappet, tentacle and a local halo.
// The wave phase is measured along the rim so it stays attached as the bell pulses.
export function crown(impact:T.Vector3){
 const geo=new T.InstancedBufferGeometry()
 const data:number[]=[],indices:number[]=[]
 function strip(n:number,m:number,kind:number){
  const start=data.length/3
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   data.push(i/n,j/m,kind)
   if(i===n||j===m)continue
   const a=start+i*(m+1)+j
   indices.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1)
  }
 }
 strip(20,6,0)
 strip(52,5,1)
 strip(1,1,2)
 geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
 geo.setIndex(indices)
 geo.instanceCount=28
 const uniforms={time:{value:0},stepAt:{value:0},aspect:{value:1},center:{value:.5},impact:{value:impact},aim:{value:new T.Vector2()}}
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`
 uniform float time,stepAt,aspect,center;
 uniform vec3 impact;
 uniform vec2 aim;
 varying vec3 uvk;
 varying float spark,alpha,angle;
 const float tau=6.283185;
 void main(){
  float s=position.x,v=position.y,k=position.z;
  uvk=position;
  float id=float(gl_InstanceID);
  float a=tau*(id+mix(v,.5,step(.5,k)))/28.;
  angle=a;
  float t=time,beat=sin(t*2.36+sin(.76*t));
  float tilt=.49+.18*cos(.74*t)+.31*stepAt;
  float rim=.84+.075*beat;
  float u=k<.5?s:1.;
  float r=rim*sin(u*1.69)+.024*cos(a*28.)*pow(u,5.);
  vec3 b=vec3(r*cos(a),.51*cos(u*1.78)-.05*beat,r*sin(a));
  if(k==1.){
   float strand=id==17.?3.72:.84+.34*sin(16.1*id);
   float d=s*strand;
   b+=vec3(.21*d*cos(a)+.12*d*sin(t+a-2.5*d),-d,.14*d*sin(a+t));
   b.xz+=.009*(1.-.9*s)*vec2(cos(tau*v),sin(tau*v));
  }
  b.yz=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*b.yz;
  float bank=.17*sin(.69*t)+stepAt*.35;
  b.xy=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*b.xy;
  float age=t-impact.z;
  float start=atan(impact.y-.48,impact.x-.5+.00001);
  float flash=(1.-smoothstep(1.3,3.52,age))*smoothstep(0.,.14,age);
  float wave=pow(max(0.,cos(3.*(a-start)-age*10.)),6.);
  spark=.11+.06*sin(4.*a+t*2.)+flash*wave;
  if(k==2.)b.xy+=(position.xy-.5)*(.27+.43*spark);
  float d=stepAt;
  float z=3.55+2.23*d*d;
  vec2 positionOnFilm=vec2(.5+.081*sin(t*.34)+.18*d, .43+.032*beat-.81*d*d*d);
  vec3 at=vec3((positionOnFilm.x-.5)*aspect,center-positionOnFilm.y,-1.12)*z/1.12;
  at.xy+=aim*.32;
  alpha=1.-smoothstep(.59,1.,abs(d));
  gl_Position=projectionMatrix*vec4(at+b*min(1.,aspect*1.22),1.);
 }`,fragmentShader:`
 varying vec3 uvk;
 varying float spark,alpha,angle;
 void main(){
  float u=uvk.x,k=uvk.z;
  vec3 color=vec3(.37,.048,.078);
  float a=.68;
  if(k<.5){
   float comb=pow(.5+.5*cos(angle*28.),5.);
   float ridge=exp(-abs(u-.64)*80.)+.46*exp(-abs(u-.83)*94.);
   color+=vec3(.41,.108,.082)*(ridge+comb*smoothstep(.24,.71,u));
   color+=vec3(.13,.61,.91)*spark*smoothstep(.81,.99,u);
   a=.57+.23*ridge;
  }else if(k<1.5){
   color=vec3(.92,.33,.21)+spark*vec3(.03,.29,.61);
   a=.61*(1.-u);
  }else{
   float q=length(uvk.xy-.5);
   color=vec3(.28,.83,1.);
   a=spark*(exp(-q*10.)+.82*exp(-q*54.));
  }
  gl_FragColor=vec4(color,alpha*a);
 }`})
 const mesh=new T.Mesh(geo,mat)
 mesh.name='Taç denizanası';mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=12
 return {mesh,update(p:number,t:number,ratio:number,gaze:number[],center:number){
  const d=(p-9.69)/.242
  mesh.visible=Math.abs(d)<1
  if(!mesh.visible)return
  uniforms.stepAt.value=d;uniforms.time.value=t;uniforms.aspect.value=ratio
  uniforms.center.value=center;uniforms.aim.value.fromArray(gaze)
 }}
}
