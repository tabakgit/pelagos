import {zoneAt} from './data'
import {Acoustics} from './acoustics'

const random=(a:number,b:number)=>a+Math.random()*(b-a)
const blend=(n:number)=>Math.max(0,Math.min(1,n))
export class OceanSound{
 private rig?:Acoustics
 private active=false
 private level=.68
 private last=NaN
 private region=0
 private onError=()=>{}
 private clock=0
 private reading=false
 private paused=false
 private timer=0
 private suspend=0
 private due=0
 private cooldown=new Map<string,number>()
 private get live(){return this.active&&!document.hidden&&this.rig?.c.state==='running'}
 private allow(key:string,seconds:number){
  if(!this.live)return false
  const now=this.rig!.c.currentTime
  if((this.cooldown.get(key)??-1)>now)return false
  this.cooldown.set(key,now+seconds)
  return true
 }
 private sync=()=>{
  const r=this.rig!
  clearInterval(this.timer)
  clearTimeout(this.suspend)
  this.last=NaN
  if(!this.active||document.hidden){
   r.volume(0)
   r.stopShots()
   if(document.hidden)void r.c.suspend()
   else this.suspend=window.setTimeout(()=>void r.c.suspend(),110)
   return
  }
  void r.c.resume().catch(()=>{
   if(!this.active||document.hidden)return
   this.active=false
   this.sync()
   this.onError()
  })
  r.volume(this.level)
  this.due=r.c.currentTime+.45
  this.timer=window.setInterval(()=>this.atmosphere(),520)
 }
 toggle(unavailable:()=>void){
  this.onError=unavailable
  if(!this.rig){
   this.rig=new Acoustics(new AudioContext())
   document.addEventListener('visibilitychange',this.sync)
   window.addEventListener('pagehide',()=>{void this.rig?.c.suspend()})
   window.addEventListener('pageshow',this.sync)
  }
  this.active=!this.active
  this.sync()
  return this.active
 }
 volume(amount:number){
  this.level=blend(amount)
  if(this.active)this.rig?.volume(this.level)
 }
 focus(reading:boolean){
  this.reading=reading
  this.rig?.focus(reading)
 }
 // Called with the rendered camera position. Jumping through the atlas,
 // reversing at a threshold or resuming a tab must not replay every cue.
 move(p:number,depth:number,paused:boolean,rendered:boolean){
  if(!this.active||document.hidden||!this.rig)return
  const r=this.rig,t=r.c.currentTime,prev=this.last
  if(p===prev&&paused===this.paused)return
  const dp=p-prev,first=!Number.isFinite(prev),skip=first||Math.abs(dp)>.81||paused||this.paused||this.reading
  const wet=blend((p-1.376)/.226)
  const speed=skip?0:Math.abs(dp)/Math.max(.014,t-this.clock)
  r.blend(wet*wet*(3-2*wet),depth,speed,first)
  const region=zoneAt(depth),entering=region>this.region
  this.region=region
  this.last=p;this.clock=t;this.paused=paused
  if(skip||!this.live)return
  const crosses=(n:number)=>prev<n&&p>=n
  if(rendered&&crosses(.51)&&p<.86&&this.allow('swell',3)){
   r.shot('wash',524,169,3.86,.37,{pan:.6,to:-.32,attack:1.29,space:'air'})
   r.shot('wash',1720,743,2.75,.094,{pan:.65,to:.1,attack:.94,space:'air'})
  }
  if(rendered&&crosses(1.214)&&p<1.48&&this.allow('spray',2.2)){
   r.shot('wash',1130,285,.83,.28,{attack:.074,pan:-.58,to:.34,space:'air'})
   r.shot('wash',3760,1220,.52,.097,{attack:.061,after:.042,pan:.34,to:-.26,space:'air'})
  }
  if(crosses(1.518)&&p<1.73&&this.allow('pod',4.5))this.pod()
  if(crosses(1.495)&&this.allow('dive',1.1))this.crossing(true)
  if(prev>1.505&&p<=1.505&&this.allow('rise',1.1))this.crossing(false)
  if(rendered&&crosses(1.765)&&p<1.85&&this.allow('overtake',3)){
   r.shot('wash',485,108,1.68,.51,{pan:.84,to:-.82,sweep:.94,space:'sea',attack:.48,q:.79})
   r.shot('wash',1186,328,1.36,.135,{pan:.28,to:-.77,sweep:.68,space:'sea',attack:.39,after:.29})
   this.bubbles(8,.37,.96,.019)
  }
  if(rendered&&crosses(1.819)&&p<1.91&&this.allow('silver',5)){
   r.shot('wash',1680,296,2.8,.153,{pan:-.83,to:.79,attack:.72,sweep:1.3,space:'sea'})
   r.shot('wash',590,154,2.4,.24,{pan:.66,to:-.73,after:.32,attack:.9,space:'sea'})
  }
  if(crosses(1.84)&&this.allow('song',14))this.song(-.47)
  if(rendered&&crosses(2.154)&&p<2.31&&this.allow('filter-feed',5)){
   r.shot('wash',360,93,3.14,.45,{attack:1.07,sweep:1.94,space:'sea',pan:.73,to:-.58,q:.91})
   r.shot('wash',129,58,3.45,.68,{attack:1.41,sweep:2.38,space:'sea',pan:.32,to:-.39,after:.93})
   this.bubbles(7,.43,.68,.018)
  }
  if(rendered&&crosses(2.425)&&p<2.51&&this.allow('caudal',3)){
   r.shot('wash',427,112,1.66,.31,{attack:.34,sweep:.88,space:'sea',pan:.46,to:-.75})
  }
  if(rendered&&crosses(2.547)&&p<2.704&&this.allow('overhead',5)){
   r.shot('wash',187,57,3.57,.474,{attack:1.14,space:'sea',pan:.84,to:-.91,echo:.12})
   r.shot('tone',64,38,3.03,.108,{mid:47,attack:1.06,space:'sea',pan:.62,to:-.8})
   if(this.allow('song',9))this.song(.71)
  }
  if(rendered&&crosses(2.727)&&this.allow('wake',3)){
   r.shot('wash',527,125,1.51,.246,{attack:.19,space:'sea',pan:-.41,to:-.79})
   this.bubbles(9,-.53,.79,.037)
  }
  if(p>3&&dp>0&&Math.floor(prev+.27)!==Math.floor(p+.27)&&this.allow('pass',1.34)){
   const n=Math.round(p),side=n%2?.6:-.6
   r.shot('wash',254,69,1.89,.48,{attack:.43,space:'sea',pan:side,to:-side,q:1.21})
   if(depth<160)this.bubbles(5,side,.55,.036)
  }
  if(rendered&&crosses(3.177)&&p<3.38&&this.allow('flipper',3)){
   r.shot('wash',279,86,2.3,.348,{attack:.64,sweep:1.39,space:'sea',pan:-.61,to:.47,q:.77})
   r.shot('wash',857,366,1.14,.072,{attack:.36,space:'sea',pan:-.52,to:.48,after:.48})
  }
  if(rendered&&crosses(3.484)&&p<3.72&&this.allow('coral',3)){
   r.shot('wash',390,148,1.91,.286,{attack:.4,sweep:.92,space:'sea',pan:.15,to:.83})
   for(let i=0;i<13;i++){
    const pan=random(-.88,.88)
    r.shot('wash',random(1580,3510),830,random(.037,.11),random(.036,.083),{attack:.003,pan,space:'sea',after:random(.09,2.37),echo:.14})
   }
  }
  if(rendered&&crosses(4.332)&&p<4.61&&this.allow('ray',4)){
   r.shot('wash',194,65,3.91,.43,{attack:1.62,space:'sea',pan:.55,to:-.63,q:1.32})
   r.shot('wash',96,53,2.46,.34,{attack:.85,after:.97,space:'sea',pan:-.54,to:.43})
  }
  if(entering&&p>3&&dp>0&&this.allow('zone',3.6))this.chime([196,164.81,130.81,98,73.42][region],.055)
  if(rendered&&crosses(5.225)&&p<5.36&&this.allow('blue-shark',3)){
   r.shot('wash',461,77,2.96,.35,{attack:1.12,sweep:1.78,space:'sea',pan:-.83,to:.93,q:.87})
   for(const s of [-1,1])r.shot('wash',1340,379,1.34,.126,{attack:.19,after:.41+s*.17,pan:s*.13,to:s*.84,space:'sea'})
  }
  if(rendered&&crosses(5.65)&&this.allow('swarm',5)){
   for(const s of [-1,1])r.shot('wash',920,162,2.12,.318,{attack:.48,pan:s*.74,to:-s*.8,space:'sea',after:s>0?.18:0})
  }
  if(rendered&&crosses(6.226)&&p<6.57&&this.allow('chain',4.2)){
   r.shot('wash',347,82,3.39,.235,{attack:1.17,pan:.65,to:-.69,space:'sea'})
   for(const [i,hz] of [329.63,493.88,659.26,987.77].entries()){
    r.shot('tone',hz,hz*.994,2.66,.034/(1+.43*i),{attack:.28,after:i*.29,pan:-.69+i*.41,to:.52,space:'sea',echo:.42})
   }
  }
  if(rendered&&crosses(7.176)&&p<7.33&&this.allow('shadow',3.6)){
   r.shot('wash',157,49,3.96,.391,{attack:1.53,pan:.83,to:-.82,sweep:2.37,space:'sea'})
  }
  if(rendered&&crosses(7.653)&&p<7.8&&this.allow('barbel',3)){
   r.shot('wash',298,83,2.16,.294,{attack:.76,pan:.72,to:-.67,space:'sea'})
   r.shot('wash',1254,233,.52,.16,{attack:.064,after:1.55,pan:.17,to:-.72,space:'sea'})
  }
  if(rendered&&crosses(8.672)&&p<8.8&&this.allow('fang',2)){
   r.shot('wash',410,81,1.73,.229,{attack:.49,pan:.41,to:-.69,space:'sea'})
   r.shot('wash',1470,317,.34,.103,{attack:.021,after:1.28,pan:-.21,space:'sea'})
  }
  if(rendered&&crosses(7.32)&&p<7.7&&this.allow('lanterns',3.2)){
   r.shot('wash',493,138,2.6,.316,{attack:.55,pan:.83,to:-.91,space:'sea',q:1.45})
  }
  if(rendered&&crosses(11.197)&&p<11.61&&this.allow('cachalot',4)){
   // Synthesized pulse trains follow the whale from right to left.
   r.shot('wash',136,49,5.46,.26,{attack:2.08,space:'sea',pan:.83,to:-.65})
  }
  if(rendered&&crosses(10.192)&&p<10.55&&this.allow('mantle',4.7)){
   r.shot('wash',92,42,3.94,.61,{attack:1.41,pan:.83,to:-.84,space:'sea',q:1.28})
   r.shot('tone',53,34,3.57,.099,{mid:62,attack:1.23,pan:.57,to:-.74,space:'sea'})
   r.shot('wash',177,712,2.12,.179,{attack:.61,after:1.54,pan:-.17,to:.91,space:'sea',echo:.21})
  }
  if(rendered&&crosses(12.303)&&p<12.64&&this.allow('sweep',4)){
   r.shot('tone',292,289,3.18,.044,{attack:.44,space:'sea',pan:.52,to:-.43,echo:.28})
   r.shot('tone',439,431,2.21,.027,{attack:.31,space:'sea',after:.71,pan:.19,to:-.57,echo:.37})
   r.shot('wash',123,68,3.92,.32,{attack:1.48,space:'sea',pan:.74,to:-.64})
  }
  if(rendered&&crosses(13.43)&&p<13.93&&this.allow('lure',3)){
   r.shot('tone',544,366,2.26,.037,{attack:.19,pan:.016,space:'sea',echo:.38})
   r.shot('tone',272,193,2.57,.063,{attack:.34,pan:.12,space:'sea',echo:.22})
  }
  if(rendered&&crosses(14.283)&&this.allow('rush',2)){
   r.shot('wash',128,428,1.28,.79,{attack:.245,space:'sea',pan:.32,to:-.38})
   r.shot('tone',73,38,1.1,.106,{attack:.24,space:'sea'})
  }
  if(rendered&&crosses(14.514)&&this.allow('bite',2)){
   r.shot('wash',606,76,.56,.93,{attack:.014,echo:.19,space:'sea'})
   r.shot('tone',108,43,.58,.15,{attack:.009,space:'sea'})
   this.bubbles(11,-.22,.54,.038)
  }
  if(rendered&&crosses(15.264)&&p<15.6&&this.allow('bones',5)){
   r.shot('wash',173,48,4.24,.434,{attack:1.14,space:'sea',pan:.69,to:-.64})
   r.shot('tone',87.3,58.26,3.95,.061,{attack:1.18,space:'sea',pan:-.44,to:.45,echo:.21})
   r.shot('tone',130.81,116.54,2.47,.027,{attack:.81,after:1.34,space:'sea',pan:.32,to:-.25,echo:.36})
  }
  if(rendered&&crosses(16.22)&&p<16.61&&this.allow('plume',4)){
   r.shot('wash',692,179,4.08,.31,{attack:1.08,space:'sea',pan:-.81,to:.36,q:1.39})
   r.shot('wash',1721,788,2.77,.11,{attack:1.23,space:'sea',pan:-.45,to:-.89,echo:.21})
  }
  if(rendered&&crosses(17.16)&&p<17.61&&this.allow('garden',4)){
   r.shot('wash',143,76,3.28,.42,{attack:.96,space:'sea',pan:.74,to:-.84})
  }
  if(rendered&&crosses(16.53)&&this.allow('smoke',5)){
   r.shot('wash',53,137,3.34,.62,{attack:.77,space:'sea',pan:-.48,to:.51})
   r.shot('wash',471,116,2.7,.161,{attack:.92,space:'sea',pan:.5})
  }
  if(rendered&&crosses(17.368)&&p<17.62&&this.allow('silica',4)){
   r.shot('wash',811,159,3.08,.18,{attack:.82,space:'sea',pan:-.64,to:.45})
   for(const [i,hz] of [392,587.3,784].entries()){
    r.shot('tone',hz,hz*.996,2.51,.019/(1+i*.32),{after:.21*i,attack:.073,echo:.35,pan:.52-.44*i,space:'sea'})
   }
  }
  if(rendered&&crosses(18.431)&&p<18.68&&this.allow('abyssal-fish',4)){
   r.shot('wash',234,58,3.29,.34,{attack:.87,space:'sea',pan:.83,to:-.81})
  }
  if(rendered&&crosses(18.692)&&p<18.98&&this.allow('phantom',4.8)){
   r.shot('wash',196,63,4.23,.39,{attack:1.46,space:'sea',pan:-.75,to:.68,echo:.26})
   r.shot('tone',146.83,110,4.73,.048,{attack:1.94,space:'sea',pan:-.46,to:.52,echo:.37})
   r.shot('tone',221,220,3.48,.023,{attack:1.63,space:'sea',pan:.37,to:-.41,after:.9,echo:.33})
  }
  if(rendered&&crosses(19.16)&&p<19.46&&this.allow('silk',4)){
   r.shot('wash',492,121,3.44,.46,{attack:1.36,space:'sea',pan:.67,to:-.8,echo:.28})
   r.shot('wash',1516,426,2.65,.13,{attack:.91,space:'sea',pan:-.55,to:.38,after:.87,echo:.18})
  }
  if(rendered&&(crosses(19.72)||crosses(20.19))&&this.allow('scan',2.4)){
   r.shot('tone',682,643,1.47,.052,{attack:.032,space:'sea',pan:.46,to:-.22,echo:.59})
   r.shot('tone',656,644,.9,.019,{attack:.047,space:'sea',pan:-.42,after:.43,echo:.33})
  }
  if(rendered&&crosses(20.26)&&p<20.61&&this.allow('rift',4)){
   r.shot('wash',119,49,3.3,.81,{attack:.91,space:'sea',pan:.62,to:-.51,echo:.22})
   r.shot('wash',635,178,2.91,.22,{attack:1.09,space:'sea',pan:-.72,to:.66,echo:.18})
  }
  if(rendered&&crosses(21.19)&&this.allow('silence',4)){
   r.shot('wash',166,39,3.14,.55,{attack:.91,space:'sea',pan:.78,to:-.72,echo:.16})
   r.shot('tone',87.3,55,3.47,.058,{attack:.79,space:'sea',pan:.32,to:-.49,echo:.27})
  }
  if(rendered&&crosses(21.528)&&p<21.733&&this.allow('trench-current',4)){
   r.shot('wash',402,109,3.18,.207,{attack:1.11,space:'sea',pan:-.58,to:.79})
   r.shot('tone',110,82.41,2.91,.034,{attack:1.41,space:'sea',echo:.31})
  }
  if(rendered&&crosses(22.47)&&p<22.67&&this.allow('descent',3)){
   r.shot('wash',203,67,3.29,.28,{attack:1.28,pan:.59,to:.06,space:'sea'})
  }
  if(rendered&&crosses(22.711)&&this.allow('floor',6)){
   r.shot('wash',139,48,1.8,.87,{attack:.024,space:'sea',pan:-.15,to:-.64,echo:.27})
   r.shot('wash',769,97,2.46,.32,{attack:.13,space:'sea',pan:-.54,to:.58})
   this.chime(82.41,.076)
   r.shot('tone',658,642,1.75,.038,{attack:.041,pan:-.12,after:.18,echo:.46,space:'sea'})
   r.shot('tone',329.63,329.63,2.72,.021,{attack:.27,pan:.47,after:1.17,echo:.43,space:'sea'})
  }
 }
 private crossing(down:boolean){
  const r=this.rig!
  r.shot('wash',down?1630:317,down?85:2460,1.12,.78,{attack:.087,pan:-.41,to:.45,echo:.12})
  r.shot('wash',down?394:146,down?54:840,1.78,1.26,{attack:.15,pan:.48,to:-.54})
  r.shot('tone',down?95:54,down?38:107,.8,.15,{attack:.11})
  this.bubbles(down?34:15,0,down?1.63:.63,.115)
 }
 private bubbles(count:number,side:number,length:number,gain:number){
  for(let i=0;i<count;i++){
   const f=185*2**random(0,3.52),after=length*(i+Math.random())/count
   this.rig!.shot('tone',f,f*random(1.17,1.86),random(.04,.16),gain*random(.29,1)*(1-.58*after/length),{
    after,attack:.003,pan:Math.max(-1,Math.min(1,side+random(-.54,.54))),echo:.09
   })
  }
 }
 clickPulse(pan:number){
  if(!this.allow('click-pulse',.135))return
  const r=this.rig!
  r.shot('wash',2230,361,.073,.108,{attack:.004,space:'sea',pan,echo:.12})
  r.shot('tone',852,214,.103,.036,{attack:.003,space:'sea',pan,after:.017,echo:.22})
  r.shot('wash',1620,510,.097,.043,{attack:.009,space:'sea',pan:-.61*pan,after:.201,echo:.09})
 }
 ripple(pan:number){
  if(this.last>=1.79&&this.last<5.96){
   if(!this.allow('scatter',.24))return
   for(const s of [-1,1])this.rig!.shot('wash',s>0?1060:740,163,.69,.16,{pan,to:.52*pan+.44*s,after:s>0?.08:0,attack:.052,space:'sea'})
   return
  }
  if(this.last>=9.52&&this.last<9.89){
   if(!this.allow('crown',.45))return
   for(const [j,f] of [493.88,659.26,987.77].entries())
    this.rig!.shot('tone',f,f*.97,1.71,.038/(1+j*.46),{attack:.09,after:j*.21,pan:j===1?-.71:pan,to:j===1?.71:-pan,echo:.42,space:'sea'})
   return
  }
  if(this.last>=19.62){
   if(!this.allow('ping',.31))return
   this.rig!.shot('tone',767,735,1.06,.059,{attack:.012,space:'sea',pan,echo:.42})
   this.rig!.shot('tone',369,361,1.53,.034,{attack:.061,space:'sea',pan:-pan,after:.28+.17*Math.abs(pan),echo:.37})
   return
  }
  if(this.last>=15){
   if(!this.allow('survey',.46))return
   this.rig!.shot('wash',670,135,.51,.17,{attack:.044,space:'sea',pan,echo:.29})
   this.rig!.shot('tone',395,389,1.18,.036,{attack:.012,space:'sea',pan,to:-pan*.23,echo:.47})
   return
  }
  if(this.last>5.8){
   if(!this.allow('light',.38))return
   this.rig!.shot('tone',739,659,.86,.041,{attack:.024,pan,to:pan*.16,echo:.35,space:'sea'})
   this.rig!.shot('tone',988,986,1.28,.026,{attack:.09,after:.093,pan:-pan*.4,echo:.29,space:'sea'})
   return
  }
  if(!this.allow('drop',.14))return
  this.rig!.shot('wash',1270,240,.41,.26,{pan,attack:.007})
  this.rig!.shot('tone',376,860,.188,.109,{mid:468,pan,attack:.005,after:.045,echo:.09})
  this.bubbles(3,pan,.26,.047)
 }
 private pod(){
  const r=this.rig!
  for(let i=0;i<9;i++)r.shot('wash',2900,1230,.046,.16,{q:3,attack:.001,after:.21+i*.048,pan:.57-.084*i})
  r.shot('tone',1360,1130,.53,.031,{mid:2150,pan:.32,to:.05,attack:.173,echo:.17})
  r.shot('wash',1640,317,.76,.36,{pan:.61,to:.23,space:'air'})
 }
 private song(side:number){
  // A distant, stylized call. Harmonics trace a shared rising contour.
  for(const [n,a] of [[1,.075],[2,.031],[3,.009],[4,.004]]){
   this.rig!.shot('tone',111*n,156*n,3.72,a,{mid:191*n,pan:side,to:side*.34,attack:1.18,warble:true,echo:.28,space:'sea'})
   this.rig!.shot('tone',165*n,85*n,2.89,a*.79,{mid:119*n,pan:side*.44,to:-side*.62,attack:.71,warble:true,after:2.21,echo:.3,space:'sea'})
  }
 }
 private chime(hz:number,amp:number){
  for(const [i,k] of [1,1.501,2.004,3.015].entries()){
   this.rig!.shot('tone',hz*k,hz*k*.992,4.1-i*.35,amp/(1+i),{
    attack:.04+.29*i,after:.142*i,echo:.26,pan:.46*Math.sin(i*2),space:'sea'
   })
  }
 }
 private atmosphere(){
  const r=this.rig!,p=this.last,t=r.c.currentTime
  if(!this.live||this.reading||!Number.isFinite(p)||t<this.due)return
  const side=random(-.76,.76)
  this.due=t+random(4.5,8.8)
  if(p<1.45){
   r.shot('wash',398,126,5.22,.39,{pan:side,to:-side,attack:1.32,space:'air'})
   r.shot('wash',1076,2720,4.8,.081,{pan:-side,to:side,attack:1.91,after:.27,space:'air'})
   if(Math.random()<.42){
    r.shot('wash',810,112,1.45,.28,{pan:side,attack:.011,after:1.72,echo:.24,space:'air'})
    r.shot('tone',306,123,1.84,.032,{pan:side,after:1.74,attack:.021,echo:.37,space:'air'})
   }
  }else if(p<5.7){
   this.bubbles(7,side,1.68,.033)
   if(this.allow('song',24))this.song(side)
  }else{
   const hz=[196,146.83,110,82.41,65.4][this.region]
   r.shot('wash',hz*1.5,hz*.71,6.1,.32,{attack:2.1,space:'sea',pan:side,to:-side,q:2.1})
   if(this.allow('resonance',14))this.chime(hz,.027)
  }
 }
 page(open:boolean){
  this.focus(open)
  if(!this.allow('ui',.12))return
  this.rig!.shot('tone',open?490:659,open?659:490,.24,.041,{attack:.012,echo:.11})
  this.rig!.shot('wash',1480,400,.16,.072,{attack:.012})
 }
}
