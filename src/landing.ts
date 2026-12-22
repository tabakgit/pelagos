import * as T from 'three'
import {basin} from './basin'
import {Sculpture} from './sculpture'

// The final approach follows the lander. Scroll controls the landing, while
// suspended particles keep drifting when the viewer stops to study the scene.
export class Landing{
 readonly group=new T.Group()
 private dust:T.Points
 private u={
  center:{value:.5},range:{value:0},ground:{value:0},lamps:{value:new T.Vector4()},
  t:{value:0},phase:{value:0},aspect:{value:1},height:{value:1},
  foot:{value:new T.Vector2()},touch:{value:new T.Vector3(.5,.5,-30)}
 }
 constructor(scene:T.Scene){
  this.group.add(basin(this.u))
  const random=new Sculpture()
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(
   Float32Array.from({length:4200*3},()=>random.roll()),3))
  const dust=new T.Points(geometry,new T.ShaderMaterial({
   uniforms:this.u,transparent:true,depthWrite:false,
   vertexShader:`
    uniform float phase,t,aspect,height;
    uniform vec2 foot;
    uniform vec3 touch;
    varying float opacity,mote;
    void main(){
     float a=position.x*6.2832;
     float speed=position.y;
     float seed=position.z;
     float age=t-touch.z;
     float manual=step(.56,seed);
     float start=22.704+.017*speed;
     float f=mix(smoothstep(start,start+.236+.038*seed,phase),clamp(age*.39,0.,1.),manual);
     float h=sin(f*3.14159);
     float r=(.012+f*.39)*sqrt(speed);
     float leg=floor(fract(seed*18.)*3.)*2.0944+.61;
     vec2 d=vec2(cos(leg),.27*sin(leg))*(1.-manual)*(.149-.084*f)*min(1.,aspect*1.068);
     float roll=sin(6.28*f+3.*a+t*.5);
     d+=vec2(r*cos(a)+.026*h*roll+.066*f,r*sin(a)*.18-h*(.031+.093*speed*speed));
     d+=.028*h*vec2(sin(t*.83+seed*135.),cos(29.*speed+t*.72));
     vec2 p=mix(foot,touch.xy,manual)+d/vec2(aspect,1.);
     mote=step(.06,fract(seed*9.));
     gl_Position=vec4(p*vec2(2.,-2.)+vec2(-1.,1.),-.85,1.);
     gl_PointSize=height*mix(.067+.106*speed,.0014+.0032*speed,mote);
     opacity=h*mix(.092,.72,mote)*smoothstep(22.56,22.68,phase);
     if(opacity<.001)gl_Position.x=2.;
    }`,
   fragmentShader:`
    varying float opacity,mote;
    void main(){
     float r=length(gl_PointCoord-.5)*2.;
     float alpha=pow(max(0.,1.-r),2.)*opacity;
     gl_FragColor=vec4(mix(vec3(.29,.42,.45),vec3(.91,.81,.63),mote),alpha);
    }`
  }))
  dust.frustumCulled=false;dust.renderOrder=9
  this.dust=dust
  this.group.add(dust)
  scene.add(this.group)
 }
 touch(x:number,y:number,t:number){
  if(this.u.phase.value>22.58&&y>.62)this.u.touch.value.set(x,y,t)
 }
 update(p:number,t:number,ratio:number,height:number,x:number,y:number,center:number,range:number,lamps:T.Vector4){
  const u=this.u
  u.phase.value=p
  this.group.visible=p>22.42
  if(!this.group.visible)return
  this.dust.visible=p>22.704&&p<22.996||t-u.touch.value.z<2.57
  u.t.value=t;u.aspect.value=ratio;u.height.value=height
  u.center.value=center;u.range.value=range;u.lamps.value.copy(lamps)
  u.ground.value=Math.max(y,.789+.34*(1-T.MathUtils.smoothstep(p,22.465,22.711)))
  u.foot.value.set(x,y)
 }
}
