import * as T from 'three'

// Only shade the small rectangles touched by spray. Coordinates are
// local to the glass, so a bead stays put while the background moves.
export function lensSpray(uniforms:Record<string,T.IUniform>,edge:string){
 const count=820,seed=new Float32Array(count*4)
 let state=817
 const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)>>>8)/16777216
 for(let i=0;i<count;i++){
  seed[i*4]=random()
  seed[i*4+1]=random()
  seed[i*4+2]=random()
  seed[i*4+3]=random()
 }
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
 geo.setIndex([0,2,1,2,3,1])
 geo.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
 geo.instanceCount=count
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:false,
  vertexShader:`
   attribute vec4 seed;
   uniform float impactAge,aspect,phase,seconds;
   uniform vec3 strike;
   varying vec2 local,glass;
   varying vec4 bead;
   void main(){
    float mass=pow(seed.z,9.);
    float scale=min(1.,sqrt(aspect));
    float radius=(.0011+.0029*seed.z+.0136*mass)*scale;
    vec2 origin=vec2((fract(seed.x+.54*(1.-strike.z))-.5)*aspect,seed.y);
    float distance=length(vec2(origin.x-strike.x,(1.-origin.y)*.89));
    float arrival=.024+.179*distance+.158*seed.w;
    float t=impactAge-arrival;
    // Pin small beads to the glass. Large ones stretch on impact,
    // then slide under gravity as the contact line releases.
    float flow=max(0.,t-.18-.39*(1.-mass));
    float slide=mass*flow*flow*(.053+.14*seed.w);
    float speed=smoothstep(.0,.35,flow)*mass;
    float kick=exp(-max(.0,t)*12.)*sin(t*22.);
    origin.y+=slide-.017*kick;
    origin.x+=.018*slide*sin(7.*slide+seed.x*39.)+.008*kick*(seed.x-.5);
    float sideFade=smoothstep(.04,.49,abs(seed.x-.5)+.34*seed.y);
    float reach=1.-smoothstep(.27,1.44,distance);
    float weight=smoothstep(.0,.053,t)*(1.-smoothstep(1.48,2.31+mass*.61,t));
    weight*=mix(.32,1.,reach)*mix(.45,1.,sideFade)*strike.y;
    weight*=1.-smoothstep(1.55,1.68,phase);
    float squash=1.+speed*.52+.41*kick;
    local=vec2(position.x*1.23,mix(-1.26-2.78*speed,1.26,position.y*.5+.5));
    vec2 shape=vec2(local.x/sqrt(squash),local.y*squash);
    shape.x+=shape.y*(seed.w-.5)*.36;
    glass=origin+shape*radius*(1.+.24*kick);
    gl_Position=vec4(2.*glass.x/aspect,1.-2.*glass.y,0.,1.);
    bead=vec4(radius,weight,speed,seed.w);
    if(weight<.005)gl_Position=vec4(3.,0.,0.,1.);
   }`,
  fragmentShader:edge+`
   uniform sampler2D frame;
   uniform vec2 sunInView;
   uniform float aspect,phase,seconds,frameHeight;
   varying vec2 local,glass;
   varying vec4 bead;
   void main(){
    float water=waterline(glass.x/aspect+.5,phase);
    float dry=1.-smoothstep(-.054,-.006,glass.y-water);
    if(dry<.005)discard;
    vec2 q=local;
    q.x+=.089*sin(3.4*q.y+bead.w*6.)+.067*bead.z*q.y;
    q.x*=1.-.19*min(.0,q.y)*bead.z;
    q.y+=.034*sin(4.4*q.x+bead.w*13.);
    float r=length(q);
    float pixel=clamp(1./(frameHeight*bead.x),.053,.6);
    float rim=1.-smoothstep(.94-pixel,1.+pixel,r);
    float trail=bead.z*exp(-q.x*q.x*21.)*smoothstep(.36,1.,-q.y)*(1.-smoothstep(1.08,3.88,-q.y));
    if(rim+trail<.012)discard;
    // Spherical cap, flattened at the contact line. Snell refraction
    // bends background detail towards the centre of the droplet.
    vec3 N=normalize(vec3(q,sqrt(max(.012,1.-r*r))+.18));
    vec3 ray=refract(vec3(0.,0.,-1.),N,.75);
    vec2 metric=vec2(1./aspect,-1.);
    vec2 uv=vec2(.5,1.)+glass*metric;
    vec2 offset=(ray.xy*(3.3+2.7*r)*rim+vec2(-q.x*2.4,0.)*trail)*bead.x;
    vec2 at=clamp(uv+offset*metric,.002,.998);
    vec2 blur=metric*(.00069+.104*bead.x)*(.37+r);
    vec3 image=texture2D(frame,at).rgb*.48+
        .26*(texture2D(frame,at+blur).rgb+texture2D(frame,at-blur).rgb);
    vec2 sun=sunInView-glass;
    vec2 L=normalize(sun+vec2(.001,-.19));
    float fresnel=.0204+.9796*pow(1.-max(0.,N.z),5.);
    float core=exp(-44.*dot(q-.49*L,q-.49*L));
    float caustic=exp(-abs(r-.795)*11.)*max(.0,-dot(L,N.xy));
    float gleam=exp(-abs(.92-r)*21.)*max(.0,dot(L,N.xy));
    vec3 sky=texture2D(frame,vec2(clamp(uv.x-.22*N.x,.01,.99),clamp(.88-.17*N.y,.07,.97))).rgb;
    vec3 col=mix(image,sky,.11+.74*fresnel);
    col*=1.-.34*exp(-abs(r-.72)*4.3)*rim;
    col+=vec3(1.,.941,.817)*(.95*core+.88*caustic+.36*gleam)*(.58+.51*exp(-length(sun)*2.6));
    gl_FragColor=vec4(col,clamp((rim+.29*trail)*dry*bead.y,0.,1.));
   }`
 })
 const mesh=new T.Mesh(geo,material)
 mesh.frustumCulled=false
 mesh.renderOrder=1
 return mesh
}
