import * as T from 'three'
import {moonJelly} from './aurelia'
import {makeSpecimen} from './specimens'
import {greenTurtle,type SunPool} from './turtle'
import {Midnight} from './midnight'
import {Habitat} from './habitat'
import {release,cos,sin,min,abs,PI} from './sculpture'
import type {Specimen} from './sculpture'

// Model-space envelope, pitch, yaw and trim in the neutral inspection pose.
const poses:Record<string,number[]>={
 kaplumbaga:[1.12,.88,.68,.31,-.11],manta:[1.48,1.28,.99,.21,-.12],
 ay:[.875,.877,.39,0,.12],tarak:[.71,.89,.18,.18,-.21],
 kubbe:[1.096,.55,.148,.21,.038],vampir:[1.1,1.,.083,-.31,-.14],
 engerek:[1.127,.62,.131,.23,-.098],yutucu:[1.32,.445,.08,.34,.131],
 kizil:[.773,.863,.28,0,-.13],fener:[1.2,.934,.131,.448,.019],
 ahtapot:[.97,1.018,.26,.42,-.17],morina:[1.208,.513,.176,.33,-.08],
 hiyar:[1.086,.774,.25,.41,.103],hayalet:[.713,1.131,.055,-.21,.165],
 salyangoz:[1.167,.557,.064,.297,-.115],amfipot:[1.22,.813,.17,.308,.207]
}
export class DeepDive{
 private midnight:Midnight
 private habitat:Habitat
 private models=new Map<number,Specimen>()
 private frames=Array.from(document.querySelectorAll<HTMLElement>('.frame'))
 private metres=this.frames.map(frame=>Number(frame.dataset.depth))
 // Follow the gauge between unevenly spaced stops. Keep a faint residual
 // wash at 840 m, with the last trace of surface light gone at 1000 m.
 daylight(p:number){
  const i=Math.floor(p)
  const m=T.MathUtils.lerp(this.metres[i],this.metres[i+1]??this.metres[i],p-i)
  const k=T.MathUtils.clamp((m-200)/800,0,1)
  const absorption=1-.59*T.MathUtils.smoothstep(m,42,208)
  return absorption*Math.exp(-2.75*k)*(1-T.MathUtils.smoothstep(k,.59,1))
 }
 excite(x:number,y:number,t:number){
  this.touch.set(x,y,t)
  this.midnight.aim(x,y,t)
  this.habitat.excite(x,y,t)
 }
 readonly touch=new T.Vector3(0,0,-20)
 private spin=new Map<number,number>()
 private inverse=new T.Quaternion()
 get emitter(){return this.midnight.bathyal.emitter}
 get ray(){
  const model=this.models.get(4)
  return model?.group.visible?model.group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>:undefined
 }
 get bell(){
  const model=this.models.get(5)
  return model?.group.visible?model.group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>:undefined
 }
 // Prepare the batches that enter during the long shark-to-reef shot.
 get reefCasters(){return this.habitat.garden.shadow}
 get firstReef(){
  return [this.habitat.escort.mesh,...this.habitat.reefBackground,this.ensure(3).group,...this.habitat.garden.batches]
 }
 get twilightWater(){return this.habitat.twilightWater}
 get jellyPass(){
  return {bell:this.ensure(5).group,background:this.habitat.jellyBackground}
 }
 get mantaBody(){
  return this.ensure(4).group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 }
 reefShadows(renderer:T.WebGLRenderer,cam:T.Camera){
  const turtle=this.models.get(3)?.group
  const mesh=turtle?.visible?turtle.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>:undefined
  this.habitat.garden.draw(renderer,cam,mesh)
 }
 private phase=0
 private pending=false
 // Three polls each material until the GPU finishes linking. A rapid
 // atlas jump must not dispose it while that poll is still in flight.
 private linking=new Set<number>()
 private evict(i:number,group:T.Group){
  if(i<=5||abs(this.phase-i)<=3.27||this.linking.has(i))return
  release(group)
  this.models.delete(i)
 }
 // Build just the next model during a quiet frame. Fast atlas jumps may
 // bypass a queue, so the visible frame can always load synchronously.
 private bellBuilder=moonJelly()
 // The idle queue and direct atlas navigation share this iterator. A jump
 // can finish a partly built model without allocating another copy.
 buildBellPart(){
  if(this.models.has(5))return true
  const part=this.bellBuilder.next()
  if(!part.done)return false
  part.value.group.visible=false
  this.models.set(5,part.value)
  this.scene.add(part.value.group)
  return true
 }
 private ensure(i:number){
  if(i===5){
   while(!this.buildBellPart()){ /* complete on demand */ }
   return this.models.get(5)!
  }
  let model=this.models.get(i)
  if(!model){
   model=this.frames[i].id==='kaplumbaga'?greenTurtle(this.pool):makeSpecimen(this.frames[i].id)
   model.group.visible=false
   this.models.set(i,model)
   if(i===3)this.habitat.garden.prepare(model.group.children[0] as T.Mesh<T.BufferGeometry,T.ShaderMaterial>)
   this.scene.add(model.group)
  }
  return model
 }
 private anticipate(p:number,camera:T.PerspectiveCamera){
  const backward=p<this.phase
  this.phase=p
  if(this.pending||p<1||!window.requestIdleCallback)return
  const next=backward?Math.ceil(p)-1:Math.floor(p)+1
  // Atlas shortcuts can bypass an entire chapter. Prepare the nearest
  // missing model first, then use the next idle frame for its successor.
  const pending=(i:number)=>i!==5&&!!poses[this.frames[i]?.id]&&!this.models.has(i)
  const i=next>=7&&next<=16&&pending(next)?next:next+(backward?-1:1)
  if(!pending(i))return
  this.pending=true
  window.requestIdleCallback(()=>{
   this.pending=false
   if(document.hidden||abs(this.phase-i)>=2.2)return
   const model=this.ensure(i)
   // Link skin, transparent fins and separate glow programs while the
   // preceding stop is still visible.
   if(i>=7&&i<=16&&!model.group.visible){
    this.linking.add(i)
    void this.renderer.compileAsync(model.group,camera,this.scene)
     .catch(error=>console.warn('Dalış modeli görünürken hazırlanacak',error))
     .finally(()=>{
      this.linking.delete(i)
      this.evict(i,model.group)
     })
   }
  })
 }
 private mobile=matchMedia('(max-aspect-ratio:11/10),(max-width:700px)')
 constructor(private scene:T.Scene,private canvas:HTMLCanvasElement,wake:()=>void,shadow:T.Texture,private probe:T.Vector4,private renderer:T.WebGLRenderer,private pool:SunPool){
  this.midnight=new Midnight(scene,probe)
  this.habitat=new Habitat(scene,shadow,renderer,this.pool,this.midnight.squidTrail,this.touch)
  this.frames.forEach((f,i)=>{
   const hit=f.querySelector<HTMLElement>('[data-art]')
   if(!hit||!poses[f.id])return
   let start=0,base=0
   hit.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    hit.setPointerCapture(e.pointerId)
    start=e.clientX;base=this.spin.get(i)||0
   })
   hit.addEventListener('pointermove',e=>{
    if(!hit.hasPointerCapture(e.pointerId))return
    this.spin.set(i,base+(e.clientX-start)*5.6/hit.clientWidth)
    wake()
   })
   hit.addEventListener('dblclick',()=>{this.spin.delete(i);wake()})
   hit.title='Yatay sürükleyerek döndür · Çift tıklayarak sıfırla'
  })
 }

 update(p:number,t:number,camera:T.PerspectiveCamera,look:number[],center:number){
  const {aspect}=camera,mobile=this.mobile.matches
  if(p!==this.phase)this.anticipate(p,camera)
  this.midnight.update(p,t,camera,look,center,this.canvas.height)
  if(p>21.14&&p<21.98){
   const pass=T.MathUtils.smoothstep(p,21.21,21.83)
   this.probe.set(.89-.66*pass+.37*look[0],.28+.38*pass+.34*look[1],aspect,
    T.MathUtils.smoothstep(p,21.19,21.51)*(1-T.MathUtils.smoothstep(p,21.57,21.98)))
  }
  const elapsed=t-this.touch.z
  const response=T.MathUtils.smoothstep(elapsed,0,.128)*(1-T.MathUtils.smoothstep(elapsed,.37,1.69))
  if(p>6.596&&p<7.62){
   const rise=(a:number,b:number)=>T.MathUtils.smoothstep(p,a,b)
   const close=rise(7.115,7.395)
   const x=(mobile?.5:.686-.115*close)+.51*look[0]+.055*sin(.92*t)
   const y=(mobile?.294+.208*close:.491)+.46*look[1]+.079*cos(t*.57)
   this.probe.set(T.MathUtils.lerp(x,this.touch.x,response),
    T.MathUtils.lerp(y,this.touch.y,response),aspect,rise(6.712,6.967)*(1-rise(7.263,7.488)))
  }
  if(p>18.76&&p<19.81){
   // Sweep down the oral arms. A tap temporarily overrides the lamp.
   const pass=T.MathUtils.smoothstep(p,19.04,19.55)
   const x=(mobile?.5:.681)-.22*pass+look[0]*.52
   const y=(mobile?.26:.37)+.21*pass+look[1]*.38
   this.probe.set(T.MathUtils.lerp(x,this.touch.x,response),T.MathUtils.lerp(y,this.touch.y,response),
    aspect,(.71+.43*response)*T.MathUtils.smoothstep(p,18.76,18.98)*(1-T.MathUtils.smoothstep(p,19.59,19.81)))
  }
  this.habitat.update(p,t,camera,look,center,this.canvas.height)
  this.models.forEach(({group},i)=>{
   group.visible=false
   this.evict(i,group)
  })
  for(let i=Math.floor(p);i<=Math.ceil(p);i++){
   const frame=this.frames[i],id=frame?.id
   const pose=poses[id]
   const behind=frame?.id==='ahtapot'&&p<i
   const turtle=frame?.id==='kaplumbaga'&&p<i
   const crossing=(id==='ahtapot'&&p>i)||id==='morina'||id==='hiyar'||id==='salyangoz'||id==='amfipot'||(id==='engerek'&&p>i)||id==='yutucu'
   // Clear the large red bell and the viperfish before the small, dim
   // subjects enter the same part of the frame.
   const cut=id==='kizil'&&p>i?3.28:id==='engerek'&&p<i?1.79:id==='yutucu'&&p>i?2.89:0
   const d=cut?(p-i)*cut:crossing?(p-i)*(1+1.05*T.MathUtils.smoothstep(abs(p-i),.081,.458)):turtle?(p-i)*(1+1.38*T.MathUtils.smoothstep(i-p,.064,.33)):behind?(p-i)*(1+.78*T.MathUtils.smoothstep(i-p,.118,.436)):p-i,k=abs(d)
   if(!pose||k>.898||i>=11&&i<=13&&k>=.84)continue
   const [width,height,pitch,yaw,bank]=pose
   const {group,uniforms:u}=this.ensure(i)
   const left=frame.classList.contains('reverse')
   const facing=left?-1:1
   // Let the camera pass close beside the animal while the caption clears.
   const flyby=frame.classList.contains('flyby')
   const sweep=flyby?T.MathUtils.smoothstep(d,.075,.485):0
   const approach=flyby?T.MathUtils.smoothstep(-d,.07,.612):0
   const dist=9.6+d*d*8.36-sweep*(mobile?3.86:5.49)+approach*2.71
   const time=t+i*1.716
   const drift=.009*sin(time*.81)+look[0]*.028
   const x=(mobile?.5:left?.282:.681)+drift-facing*(d*.113+sweep*(mobile?.071:.182)+approach*.126)+(id==='amfipot'?.032:0)
   const y=(mobile?.299:.488)+.013*cos(time*.778)+look[1]*.022-d*(.16+1.25*k)+sweep*.123
   const size=9.6/1.12*min(aspect*(mobile?.398:.217)/width,(mobile?.168:.317)/height)
   group.visible=true
   group.position.copy(camera.position)
   group.position.x+=(x-.5)*dist*aspect/1.12
   group.position.y+=(center-y)*dist/1.12
   group.position.z-=dist
   group.scale.set(size*facing,size,size)
   const turn=this.spin.get(i)??0
   group.rotation.set(pitch+.065*sin(time*.72)+look[1]*.35,
    facing*(yaw+.093*sin(time*.536)+d*.744+sweep*.71-approach*.379)+.53*look[0]+turn,
    facing*(bank+.079*cos(time*.702)+.17*d+.218*sweep),'YXZ')
   u.lightDir.value.set(-.45+.84*look[0],.78-.61*look[1],.65)
   u.probe.value.copy(this.probe)
   u.depth.value=.6*T.MathUtils.smoothstep(p,3,6)+.4*(1-this.daylight(p))
   u.dark.value=(1-this.daylight(p))*(1-T.MathUtils.smoothstep(p,11.46,12.5))
   u.t.value=time;u.viewHeight.value=this.canvas.height
   u.mist.value=.87*T.MathUtils.smoothstep(k,flyby&&d>0?.398:.245,.771)
   u.strength.value=1-T.MathUtils.smoothstep(k,.52,.84)
   if(id==='tarak'||id==='kubbe'||id==='vampir'){
    // Leave time for a close view between captions. Every transformation
    // is a function of scroll position and also works on the way back up.
    const comb=id==='tarak',barrel=id==='kubbe'
    // Finish the inspection turn before the next intermediate stop. The
    // return path uses the same curve, including the eye and arm gestures.
    const local=d<0?d*(comb?1.89:barrel?2.69:2.25):d*(comb?2.66:2.29)
    const step=(a:number,b:number)=>T.MathUtils.smoothstep(local,a,b)
    const enter=step(comb?-.389:-.474,-.052)
    const far=1-enter,close=step(.115,.395),leave=step(barrel?.508:.455,barrel?.733:.665)
    const distance=9.6+6.3*far-close*(mobile?(barrel?4.23:2.64):barrel?4.16:2.97)+leave*2.3
    const side=barrel?-.214:.186
    const px=(mobile?.5:.5+side*(1-close))+drift*.63+.127*far+(barrel?-.105:.016)*close*(mobile?.46:1)+(barrel?-.86:.72)*leave
    const py=(mobile?.293:.494)+.619*far+(mobile?.208:barrel?.103:.019)*close+.014*sin(time*.83)+.017*look[1]-.973*leave
    group.position.copy(camera.position)
    group.position.x+=(px-.5)*distance*aspect/1.12
    group.position.y+=(center-py)*distance/1.12
    group.position.z-=distance
    group.scale.multiplyScalar((comb?.987:barrel?.953:.94)*(1-.054*far))
    const spin=turn*(1-close)*enter+.28*look[0]
    if(comb){
     group.rotation.set(.198+.35*close-.4*leave+.087*cos(time*.69),
      -.21+.146*sin(time*.6)+1.39*close+spin,.39-.774*close+.37*leave+.071*sin(time*.67),'ZXY')
    }else if(barrel){
     group.rotation.set(.268+.157*close+.085*look[1],
      -.374-.751*close+spin+.055*cos(time*.73),-.118+.108*close+.042*sin(time*.81),'YXZ')
     u.jaw.value=step(.193,.424)*(1-step(.507,.687))
    }else{
     group.rotation.set(.164-1.13*close+.12*look[1],
      -.669+.124*sin(time*.65)+spin+.947*close,.198-.42*close+.069*sin(time*.87),'ZXY')
     u.jaw.value=step(.096,.385)*(1-step(.488,.673))
     u.reveal.value=Math.max(step(.2,.339)*(1-step(.474,.625)),response)
    }
    u.lightDir.value.set(.39+look[0]*.86,.89-.63*look[1],.62)
    u.strength.value=enter*(1-leave)
    u.mist.value=.92*far+.63*leave
    group.visible=u.strength.value>.001
   }
   if(id==='manta'){
    const step=(a:number,b:number)=>T.MathUtils.smoothstep(d,a,b)
    const far=1-step(-.51,-.044),align=step(.088,.374)
    const close=step(.139,.507),pass=step(.536,.842)
    const underside=step(.317,.626)
    const bank=step(.132,.343)*(1-step(.448,.693))
    u.reveal.value=bank
    const distance=9.6+6.4*far-(mobile?5.12:5.63)*close+1.39*pass
    const px=(mobile?.5:.682)+drift*.63-(mobile?0:.197)*align-.19*pass+.041*bank
    const py=(mobile?.28:.484)+.884*far+(mobile?.171:.043)*align-.027*close-1.66*pass+.014*sin(.67*time)+look[1]*.023
    group.position.copy(camera.position)
    group.position.x+=(px-.5)*distance*aspect/1.12
    group.position.y+=(center-py)*distance/1.12
    group.position.z-=distance
    group.scale.multiplyScalar((mobile?.828:1.064)*(1-.142*align+.097*close))
    group.rotation.set(.884-.655*align-1.19*underside+.059*sin(time*.67)+.21*look[1],
     .824+.719*align+.09*sin(time*.52)+.28*look[0]+turn*(1-align)*(1-far),
     -.127+.202*align-.31*underside-.162*bank+.045*cos(time*.79),'ZXY')
    u.lightDir.value.set(-.31+.68*look[0],.93-.32*look[1],.546-.95*underside)
    u.mist.value=far*.71
    u.jaw.value=step(.066,.301)*(1-step(.431,.598))
    group.visible=far<1&&pass<1
   }
   if(id==='ay'){
    const step=(a:number,b:number)=>T.MathUtils.smoothstep(d,a,b)
    const rise=step(-.466,-.03),close=step(.046,.182),floatAway=step(.145,.342)
    const distance=9.6+3.5*(1-rise)-(mobile?1.31:2.63)*close+1.09*floatAway
    const px=(mobile?.5:.282)+drift*.82+(mobile?0:.206)*close-.255*floatAway
    const py=(mobile?.313:.517)+.762*(1-rise)+(mobile?.178:.019)*close-1.29*floatAway+.018*sin(time*.73)+.016*look[1]
    group.position.copy(camera.position)
    group.position.x+=(px-.5)*distance*aspect/1.12
    group.position.y+=(center-py)*distance/1.12
    group.position.z-=distance
    group.scale.multiplyScalar(1.034)
    group.rotation.set(.797+.094*sin(time*.51)+.16*look[1]+.68*close-1.14*floatAway,
     .25*sin(time*.39)+.31*look[0]+turn*(1-close)+.52*close,.292-.57*close+.138*sin(.41*time),'ZXY')
    u.lightDir.value.set(.41+.58*look[0],.9-.44*look[1],.43)
    u.mist.value=.72*(1-rise)+.071*floatAway
    u.strength.value=rise*(1-step(.255,.308))
    group.visible=u.strength.value>.001
   }
   if(id==='kaplumbaga'){
    const step=(a:number,b:number)=>T.MathUtils.smoothstep(d,a,b)
    const arrive=step(-.73,-.035),close=step(.082,.378),pass=step(.419,.737)
    const stroke=1.53*time+.43*sin(.61*time)+.28*cos(.27*time)
    const glance=step(.105,.307)*(1-step(.332,.521))
    const far=1-arrive
    const distance=9.6+5.3*far-close*(mobile?4.15:4.91)+pass*1.57
    const px=(mobile?.5:.282)+drift*.84+(mobile?-.145:.104)*close+1.51*pass-.32*far
    const py=(mobile?.289:.452)+.012*cos(time*.778)+.011*sin(stroke-.3)+look[1]*.022+.69*far+(mobile?.139:-.01)*close-.465*pass
    group.position.copy(camera.position)
    group.position.x+=(px-.5)*distance*aspect/1.12
    group.position.y+=(center-py)*distance/1.12
    group.position.z-=distance
    group.scale.multiplyScalar(.924)
    group.rotation.set(.384+.077*sin(time*.91)+.136*look[1]+.16*close-.41*glance-.69*pass,
     -.44+.069*cos(time*.82)+.32*look[0]-.645*glance+.23*pass+turn*(1-close)*arrive,
     .128+.049*sin(time*.73)-.141*close+.364*pass+.023*cos(stroke),'ZXY')
    u.lightDir.value.set(-.31+.39*look[0],1.-.37*look[1],.59)
    u.mist.value=far*.89
    u.strength.value=step(-.748,-.644)*(1-step(.708,.739))
    group.visible=u.strength.value>.001
   }
   if(id==='salyangoz'||id==='amfipot'){
    u.echoAge.value=elapsed
    const kick=T.MathUtils.smoothstep(elapsed,.0,.26)*(1-T.MathUtils.smoothstep(elapsed,.33,1.64))
    if(id==='salyangoz'){
     group.rotation.y=.17+.17*sin(time*.79)+.39*d+.4*look[0]+turn+.29*kick
     group.position.x+=size*kick*.14
    }else{
     group.rotation.z-=.29*kick
     group.position.y+=.162*size*kick
    }
    // Leave the centre of the frame clear for the macro passes.
    u.strength.value*=1-T.MathUtils.smoothstep(abs(p-i),.127,.258)
    group.visible=u.strength.value>.001
   }
   if(id==='hiyar'){
    // Keep the sediment level, including during inspection.
    group.position.x+=mobile?0:.034*dist*aspect/1.12
    group.rotation.set(.31+.05*look[1],yaw+.41*look[0]+turn+.62*d,.012,'XYZ')
    u.echoAge.value=elapsed
    u.strength.value*=T.MathUtils.smoothstep(p,17.79,17.928)*(1-T.MathUtils.smoothstep(p,18.12,18.274))
    group.visible=u.strength.value>.001
   }
   if(id==='kizil'){
    u.lightDir.value.set(.46+1.71*(this.probe.x-.45),.79-.53*(this.probe.y-.5),.65)
   }
   if(id==='kizil'&&p<i){
    const approach=T.MathUtils.smoothstep(d,-.791,-.048)
    const near=1-approach
    const distance=9.6+3.83*near-3.85*sin(PI*approach)
    const px=T.MathUtils.lerp(.52,mobile?.5:.282,approach)+drift
    const py=T.MathUtils.lerp(.69,mobile?.299:.488,approach)+.013*cos(time*.778)+look[1]*.022
    group.position.copy(camera.position)
    group.position.x+=(px-.5)*distance*aspect/1.12
    group.position.y+=(center-py)*distance/1.12
    group.position.z-=distance
    group.rotation.x-=.88*near
    group.rotation.y+=.64*near
    u.strength.value=T.MathUtils.smoothstep(d,-.534,-.322)
    u.mist.value=.82*near
   }
   if(id==='hayalet'){
    // Track the bell first, then follow the folds to the tips of the arms.
    const step=(a:number,b:number)=>T.MathUtils.smoothstep(d,a,b)
    const arrive=step(-.423,-.05),close=step(mobile?.14:.034,.387),drop=step(.367,.749)
    const far=1-arrive
    const distance=9.6+far*11-close*(mobile?7.18:6.21)+drop*.92
    const px=T.MathUtils.lerp(.41,mobile?.5:.681,arrive)+drift-(mobile?.182:.24)*close+.067*drop
    const py=(mobile?.292:.468)+.012*sin(time*.79)+.09*far+(mobile?.445:.45)*close-1.85*drop
    group.scale.multiplyScalar((mobile?.819:.923)+.08*close)
    group.position.copy(camera.position)
    group.position.x+=(px-.5)*distance*aspect/1.12
    group.position.y+=(center-py)*distance/1.12
    group.position.z-=distance
    group.rotation.set(-.11-.26*close+.23*far+.06*sin(time),
     -.22+.49*look[0]+turn*(1-close)*arrive+close*1.32+drop*.41-.74*far,
     -.29+.089*sin(time*.82)-.53*far-.48*close+.64*drop,'ZXY')
    u.mist.value=.89*far
    u.strength.value=step(-.409,-.205)*(1-step(.619,.752))
    group.visible=u.strength.value>.001
    u.lightDir.value.set(-.63+look[0],.87-look[1],.32)
    const fish=group.children[0]
    u.echoAge.value=elapsed
    u.jaw.value=this.touch.x<px?1:-1
    const shelter=T.MathUtils.smoothstep(elapsed,.08,.46)*(1-T.MathUtils.smoothstep(elapsed,.67,2.28))
    fish.scale.setScalar(.72)
    const orbit=.79*sin(time*.63)-.29+.46*shelter
    this.inverse.copy(group.quaternion).invert()
    const escort=step(.05,.35)
    const dart=step(.32,.62)
    fish.position.set(T.MathUtils.lerp(.51*sin(orbit)*(1-.66*shelter),.11-dart*.72,escort),
     .27+.056*cos(time*1.42)-.46*drop-.139*escort+.14*shelter,.51*cos(orbit)+.18*escort-.18*shelter).applyQuaternion(this.inverse)
    fish.rotation.set(.08,orbit*(1-escort)+.25+.16*sin(time*5.2),.096*sin(time*1.47)-.29*shelter)
    fish.quaternion.premultiply(this.inverse)
   }
   if(id==='fener'){
    // Keep the light in frame as the body emerges, then pivot into a
    // frontal view. The normal inspection pose stays at exactly d=0.
    const step=(a:number,b:number)=>T.MathUtils.smoothstep(d,a,b)
    const light=step(-.352,-.196)
    const reveal=step(-.373,-.073)
    const turnIn=step(.057,.401)
    const strike=step(.214,.448)
    const pass=step(.49,.772)
    const fade=1-step(.546,.681)
    const lurk=1-reveal
    const distance=T.MathUtils.lerp(9.6+4.71*lurk,size*Math.max(2.59,1.09+1.23/aspect),strike)+pass*3.18
    const px=T.MathUtils.lerp(mobile?.5:.688,.5,turnIn)+drift*.54+lurk*(mobile?.014:-.151)-pass*.311
    const py=T.MathUtils.lerp(mobile?.309:.496,.473,turnIn)+(mobile?.018:.076)*strike+.011*cos(time*.97)+look[1]*.016+(mobile?.228:.021)*lurk-pass*.935
    group.position.copy(camera.position)
    group.position.x+=(px-.5)*distance*aspect/1.12
    group.position.y+=(center-py)*distance/1.12
    group.position.z-=distance
    group.rotation.set(.086-.21*strike+.026*sin(time),
     T.MathUtils.lerp(.583,1.562,turnIn)+.862*lurk+.027*cos(time)+.21*look[0]+turn*(1-turnIn)*(1-lurk)+.584*pass,
     -.021+.042*sin(time*.76)+.114*pass,'YXZ')
    u.jaw.value=-.607+.023*sin(time*2.08)+.115*reveal+.989*strike-1.077*step(.473,.572)
    u.strength.value=light*fade
    u.reveal.value=reveal*fade
    u.mist.value=0
    group.visible=light*fade>.001
   }
   if(k<.5&&frame.dataset.rotation!==turn.toFixed(3))frame.dataset.rotation=turn.toFixed(3)
  }
 }
}
