import * as T from 'three'

// A stationary rock face in (elevation, distance) coordinates. Advance the
// camera through the cleft without sliding the sediment across the rock.
const common=`
uniform float ratio,center,stage,fade,clock;
uniform vec2 gaze;
uniform vec3 ping;
uniform vec4 pools;
varying vec3 site;
varying vec2 stone;
varying float shelf;
float hash(vec2 p){
 vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
 a+=dot(a,a.yzx+33.33);
 return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
 vec2 a=floor(p),b=fract(p);
 b=b*b*(3.-2.*b);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),b.x),b.y);
}
// A short user pulse supersedes the two slow automatic sweeps.
float echo(vec2 xy,float offset){
 float age=clock-ping.z;
 bool manual=age<2.32;
 vec2 origin=manual?ping.xy:vec2(.59,.31);
 float r=manual?age*1.04:stage<.1?(stage+.28)*4.85:(stage-.19)*3.78;
 float d=length((xy-origin)*vec2(ratio,1.))+offset-r;
 float glow=exp(-abs(d)*12.)*.37+exp(-abs(d)*165.)+.16*exp(-abs(d+.082)*134.);
 return glow*smoothstep(.0,.115,r)*(1.-smoothstep(1.17,2.27,r));
}
`

const cliffVertex=common+`
uniform float side;
void main(){
 float dive=smoothstep(-.55,1.26,stage);
 float squeeze=smoothstep(.03,.48,stage)*(1.-smoothstep(.58,.99,stage));
 float y=mix(-53.,32.,uv.x);
 float z=mix(3.,61.,1.-uv.y);
 vec2 q=vec2(z+side*74.,y);
 float fault=3.6*noise(q*.121)+.37*noise(q*.77);
 q.y+=.189*q.x+fault;
 stone=q;
 float strata=noise(q*vec2(.29,1.28));
 float block=noise(q*vec2(.31,.17));
 float rift=abs(noise(q*vec2(.56,.25))-.49);
 shelf=.32*strata+.47*block+.21*noise(q*2.1);
 float ledge=.88*strata+2.69*smoothstep(.19,.84,block)+.91*rift+.33*noise(q*2.33);
 float ridge=sin(z*.53+side*1.48+y*.107+fault*.6);
 float gap=6.89+.94*ridge-ledge+1.28*noise(q*.083)-squeeze*1.06;
 float travel=z-15.*dive;
 float bend=(sin(z*.25+y*.13)+.52*cos(y*.31))*.57;
 float bank=.115*sin(dive*8.)+.048*gaze.x;
 float rise=y+22.*dive;
 float x=side*gap+bend+gaze.x*1.93+1.22*sin(dive*7.3);
 site=vec3((x+rise*bank)*ratio,rise+.74*gaze.y,-travel);
 gl_Position=projectionMatrix*vec4(site,1.);
}`

const cliffFragment=common+`
void main(){
 vec3 n=normalize(cross(dFdx(site),dFdy(site)));
 float z=-site.z;
 vec2 st=vec2(.5,center)+site.xy*vec2(1.12/ratio,-1.12)/z;
 vec2 bed=stone+noise(stone*6.2)*.097;
 float strata=noise(bed*vec2(1.85,8.6));
 float grit=noise(bed*32.)*.58+.42*noise(bed*87.);
 float dust=.48*strata+.52*grit;
 vec2 slope=vec2(dFdx(dust),dFdy(dust));
 n=normalize(n+vec3(clamp(slope*2.1,-.34,.34),0.));
 float line=stone.y+.11*noise(stone*3.)+.026*grit;
 float crack=pow(abs(cos(line*7.9)),17.);
 float fog=smoothstep(8.,39.,z);
 vec2 lamp=(st-vec2(.56+.19*sin(stage*5.)+.62*gaze.x,.51+.52*gaze.y))*vec2(ratio,1.);
 float torch=exp(-2.79*dot(lamp,lamp));
 // Both lamp axes are projected into the same view as the cliff faces.
 vec2 left=(st-pools.xy)*vec2(ratio,1.);
 vec2 right=(st-pools.zw)*vec2(ratio,1.);
 float sweep=(exp(-dot(left,left)*23.)+exp(-dot(right,right)*23.))
             *smoothstep(-.61,-.32,stage)*(1.-smoothstep(.192,.393,stage));
 float age=clock-ping.z;
 vec2 hit=(st-ping.xy)*vec2(ratio,1.);
 float scan=exp(-dot(hit,hit)*17.)*smoothstep(.0,.31,age)*(1.-smoothstep(.52,2.28,age));
 torch+=.61*sweep+1.35*scan;
 float diffuse=max(0.,dot(n,normalize(vec3(-site.x,6.5,.35*z))));
 float rim=max(0.,dot(n,normalize(vec3(-site.x,3.,-9.))));
 float valley=smoothstep(.12,.72,shelf);
 float mineral=(.21+1.08*dust)*(.67+.57*valley)*(1.-.236*crack);
 vec3 cliff=mix(vec3(.054,.132,.16),vec3(.43,.47,.43),smoothstep(.26,.86,shelf));
 vec3 col=vec3(.005,.021,.032)+cliff*mineral*(.088+diffuse*(.18+.88*torch));
 col+=vec3(.089,.27,.34)*rim*mineral*(.32+torch);
 col+=vec3(.087,.315,.41)*mineral*(.49*sweep+scan)*(.27+.73*diffuse);
 col=mix(col,vec3(.012,.121,.167)*(.43+.8*torch),fog);
 float signal=echo(st,.025*z);
 float contours=pow(.5+.5*cos(24.*site.y+1.25*site.z),8.);
 col+=vec3(.19,.91,.94)*signal*(.21+.77*contours+.52*diffuse)*(.42+.67*dust);
 gl_FragColor=vec4(col,fade*(1.-smoothstep(25.,41.,z)));
}`
export class Hadal {
 private u={
  ratio:{value:1},center:{value:.5},stage:{value:0},fade:{value:0},clock:{value:0},
  pools:{value:new T.Vector4()},gaze:{value:new T.Vector2()},ping:{value:new T.Vector3(.5,.5,-10)}
 }
 readonly group=new T.Group()
 private walls:T.Mesh[]=[]
 constructor(scene:T.Scene){
  scene.add(this.group)
  const grid=new T.PlaneGeometry(1,1,334,310)
  for(const side of [-1,1]){
   const wall=new T.Mesh(grid,new T.ShaderMaterial({
    uniforms:{...this.u,side:{value:side}},transparent:true,forceSinglePass:true,side:T.DoubleSide,
    vertexShader:cliffVertex,fragmentShader:cliffFragment
   }))
   wall.frustumCulled=false
   wall.renderOrder=1
   this.walls.push(wall)
   this.group.add(wall)
  }
  const wave=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:this.u,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
   vertexShader:'varying vec2 screen; void main(){ screen=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.); }',
   fragmentShader:common+`
    varying vec2 screen;
    void main(){
     float signal=echo(screen,0.);
     gl_FragColor=vec4(vec3(.13,.82,.94),fade*signal*.32);
    }`
  }))
  wave.frustumCulled=false
  wave.renderOrder=2
  this.group.add(wave)
  this.group.visible=false
 }
 ping(x:number,y:number,t:number){this.u.ping.value.set(x,y,t)}
 update(p:number,t:number,ratio:number,center:number,look:number[],pools:T.Vector4){
  const walls=p>19.39&&p<21.54
  const pulse=p>=21.54&&p<22.71&&t-this.u.ping.value.z<2.32
  this.group.visible=walls||pulse
  if(!this.group.visible)return
  for(const wall of this.walls)wall.visible=walls
  const u=this.u
  u.clock.value=t;u.stage.value=p-20;u.ratio.value=ratio;u.center.value=center
  u.pools.value.copy(pools)
  u.gaze.value.fromArray(look)
  u.fade.value=pulse?.63*(1-T.MathUtils.smoothstep(p,22.42,22.71)):T.MathUtils.smoothstep(p,19.39,19.78)*(1-T.MathUtils.smoothstep(p,20.79,21.54))
 }
}
