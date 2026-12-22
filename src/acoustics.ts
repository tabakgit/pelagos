// The same graph is used online and in the self-contained presentation.
// One noise table supplies independent, offset streams. The two reflection
// paths are shared across the scene, including overlapping water droplets.
export type Space='air'|'sea'|'near'
type Shot={
 after?:number,attack?:number,pan?:number,to?:number,echo?:number,
 sweep?:number,space?:Space,q?:number,warble?:boolean,mid?:number
}
export class Acoustics{
 private room:GainNode
 private out:GainNode
 private mix:GainNode
 private bus:Record<Space,GainNode>
 private noise:AudioBuffer
 private voices=new Set<AudioScheduledSourceNode>()
 private flow:GainNode
 private rumble:BiquadFilterNode
 private high:GainNode
 private pitch:OscillatorNode[]=[]
 private ceiling:BiquadFilterNode
 constructor(readonly c:AudioContext){
  this.out=c.createGain()
  this.out.gain.value=0
  const limiter=c.createDynamicsCompressor()
  limiter.threshold.value=-12
  limiter.knee.value=9
  limiter.ratio.value=8
  limiter.attack.value=.003
  limiter.release.value=.21
  this.mix=c.createGain()
  const trim=c.createBiquadFilter()
  trim.type='highpass';trim.frequency.value=29;trim.Q.value=.57
  this.mix.connect(trim).connect(limiter).connect(this.out).connect(c.destination)
  this.bus={air:c.createGain(),sea:c.createGain(),near:c.createGain()}
  this.ceiling=c.createBiquadFilter()
  this.ceiling.frequency.value=14500
  this.bus.air.connect(this.ceiling).connect(this.mix)
  this.bus.sea.connect(this.mix)
  this.bus.near.connect(this.mix)
  this.room=c.createGain()
  for(const side of [-1,1]){
   const tap=c.createDelay(.5), damp=c.createBiquadFilter(),back=c.createGain()
   tap.delayTime.value=side<0?.173:.269
   damp.frequency.value=side<0?1360:1920
   back.gain.value=.38
   this.room.connect(tap).connect(damp).connect(back).connect(tap)
   damp.connect(this.pan(side*.66)).connect(this.mix)
  }
  this.noise=c.createBuffer(1,6*c.sampleRate,c.sampleRate)
  const x=this.noise.getChannelData(0)
  for(let j=0;j<x.length;j++)x[j]=Math.random()*2-1
  // Intersecting swells and wind fronts at different rates on each side.
  for(const side of [-1,1]){
   const f=side<0?1:.81
   const wave=this.layer('air',265,1.13,.19,side*.71,.137*f)
   this.modulate(wave.filter.frequency,.151*f,160)
   const hiss=this.layer('air',1290,.93,.052,-side*.83,.189*f)
   this.modulate(hiss.filter.frequency,.088*f,865)
   const wind=this.layer('air',510,2.43,.076,side*.48,.047*f)
   this.modulate(wind.filter.frequency,.032*f,106)
   this.layer('sea',126,1.75,.32,side*.82,.074*f)
  }
  this.rumble=this.layer('sea',79,1.16,.54,.07,.041).filter
  this.high=this.layer('sea',486,1.9,.09,-.18,.071).amp
  this.flow=this.layer('sea',342,.69,0,.17,0).amp
  // Closely related partials drift against one another below the surface.
  for(const [i,hz] of [55,82.4,110.16,164.76,220.4].entries()){
   const osc=c.createOscillator(),amp=c.createGain()
   osc.frequency.value=hz
   amp.gain.value=[.034,.026,.015,.007,.004][i]
   this.modulate(amp.gain,.026+i*.009,amp.gain.value*.75)
   this.modulate(osc.detune,.035+i*.013,6.7)
   osc.connect(amp).connect(this.pan(.63*Math.sin(i*2))).connect(this.bus.sea)
   this.pitch.push(osc)
   osc.start()
  }
 }
 private pan(v:number){
  const n=this.c.createStereoPanner()
  n.pan.value=v
  return n
 }
 private modulate(param:AudioParam,hz:number,value:number){
  const lfo=this.c.createOscillator(),depth=this.c.createGain()
  lfo.frequency.value=hz
  depth.gain.value=value
  lfo.connect(depth).connect(param)
  lfo.start()
 }
 private layer(space:Space,hz:number,q:number,gain:number,pan:number,rate:number){
  const c=this.c,src=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain()
  src.buffer=this.noise;src.loop=true;src.playbackRate.value=.78+Math.random()*.22
  filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q
  amp.gain.value=gain
  if(rate)this.modulate(amp.gain,rate,gain*.67)
  src.connect(filter).connect(amp).connect(this.pan(pan)).connect(this.bus[space])
  src.start(0,Math.random()*5)
  return {amp,filter}
 }
 volume(level:number){
  const gain=this.out.gain,t=this.c.currentTime
  gain.cancelScheduledValues(t)
  gain.setTargetAtTime(level*(1.15-.15*level),t,.015)
  if(!level)gain.setValueAtTime(0,t+.105)
 }
 focus(reading:boolean){
  this.mix.gain.setTargetAtTime(reading?.33:1,this.c.currentTime,.12)
 }
 blend(wet:number,depth:number,velocity:number,immediate:boolean){
  const t=this.c.currentTime
  const set=(a:AudioParam,v:number,time:number)=>{
   if(immediate){a.cancelScheduledValues(t);a.setValueAtTime(v,t)}
   else a.setTargetAtTime(v,t,time)
  }
  const d=Math.log1p(depth)/9.3
  set(this.bus.air.gain,Math.cos(wet*Math.PI*.5),.047)
  set(this.ceiling.frequency,290+14210*(1-wet)**3,.032)
  set(this.bus.sea.gain,Math.sin(wet*Math.PI*.5)*(1.08-.24*d),.067)
  set(this.rumble.frequency,114-52*d,.28)
  set(this.high.gain,.134-.111*d,.26)
  this.flow.gain.cancelScheduledValues(t)
  set(this.flow.gain,Math.min(.32,velocity*.089),.083)
  this.flow.gain.setTargetAtTime(0,t+.09,.205)
  const ratios=[1,1.498,2.003,2.996,4.009]
  for(let i=0;i<this.pitch.length;i++)set(this.pitch[i].frequency,(65.4-24.2*d)*ratios[i],.61)
 }
 stopShots(){
  for(const s of this.voices)s.stop(this.c.currentTime+.07)
  this.voices.clear()
 }
 // Noise bursts and tonal glides share an exponential envelope, spatial
 // trajectory and a bounded pool of short-lived sources.
 shot(type:'wash'|'tone',from:number,to:number,duration:number,gain:number,o:Shot={}){
  if(this.voices.size>=112)return
  const c=this.c,t=c.currentTime+.006+(o.after??0),end=t+duration
  const amp=c.createGain(),pan=this.pan(o.pan??0)
  const peak=t+Math.min(duration*.78,o.attack??duration*.12)
  amp.gain.setValueAtTime(0,t)
  amp.gain.linearRampToValueAtTime(gain,peak)
  // A passing animal should remain audible until it crosses the stereo field.
  const arrival=o.sweep===undefined?end:Math.min(end,t+o.sweep)
  if(arrival>peak&&arrival<end)amp.gain.linearRampToValueAtTime(gain*.52,arrival)
  amp.gain.exponentialRampToValueAtTime(.00008,end)
  if(o.to!==undefined)pan.pan.setValueAtTime(o.pan??0,t).linearRampToValueAtTime(o.to,arrival)
  amp.connect(pan).connect(this.bus[o.space??'near'])
  if(o.echo){
   const send=c.createGain()
   send.gain.value=o.echo
   amp.connect(send).connect(this.room)
  }
  const glide=(p:AudioParam)=>{
   p.setValueAtTime(from,t)
   if(o.mid)p.exponentialRampToValueAtTime(o.mid,t+duration*.43)
   p.exponentialRampToValueAtTime(to,end)
  }
  let source:AudioScheduledSourceNode
  if(type==='wash'){
   const s=c.createBufferSource(),filter=c.createBiquadFilter()
   filter.type='bandpass';filter.Q.value=o.q??.8
   glide(filter.frequency)
   s.buffer=this.noise;s.loop=true
   s.connect(filter).connect(amp)
   s.start(t,Math.random()*5)
   source=s
  }else{
   const s=c.createOscillator()
   if(o.warble){
    const drift=new Float32Array(90)
    for(let i=0;i<drift.length;i++)drift[i]=13*Math.sin(i*.42)+7*Math.sin(i*.77)+4*Math.cos(i*1.48)
    s.detune.setValueCurveAtTime(drift,t,duration)
   }
   glide(s.frequency)
   s.connect(amp)
   s.start(t)
   source=s
  }
  this.voices.add(source)
  source.onended=()=>this.voices.delete(source)
  source.stop(end+.005)
 }
}
