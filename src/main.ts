import {anatomy,illustration} from './fieldShapes'
import {sightings} from './sunlit'
import {firstLight} from './firstLight'
import {animals,chapters,depthOrder,format,zones,zoneAt,zoneRange,zoneNote,noaa,endSource,limits,maxDepth} from './data'
import {draw} from './art'
import {OceanSound} from './sound'
import {Current} from './current'
import {fieldGuide} from './fieldGuide'
import {reef as reefArt,school as schoolArt,dust as dustArt,trench as trenchArt} from './scene'
let currentField:Current|undefined

const el=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!
const $all=<T extends HTMLElement=HTMLElement>(selector:string)=>[...document.querySelectorAll<T>(selector)]
const root=document.documentElement
const frames=$all('.frame')
const depths=frames.map(f=>Number(f.dataset.depth))
for(const f of frames)if(['manta','fener','hayalet','kubbe','ahtapot'].includes(f.id))f.classList.add('flyby')
// The first leg now travels through the waterline before the pod arrives.
// Match the slope on either side of the first stop, even when reversing.
function cameraPhase(p:number){
 if(p>=2)return p
 if(p>=1)return 1.65+.35*(p-1)
 return p*(2.3-.65*p*p)
}
const frameFor=(index:number)=>index>=chapters.length?sightings[index-chapters.length].phase:index<=2?0:frames.findIndex(f=>Number(f.dataset.index)===index)
const sky=el('.panorama')
const dive=frames.findIndex(f=>f.id==='benek')
import type {PolarSea} from './polar'
const migration=el('.migration')
let polar:PolarSea|undefined
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const opening=firstLight(reduced)
let requested=false
let moduleReady:Promise<typeof import('./polar')>|undefined
const loadScene=()=>moduleReady??=import('./polar')
function still(){
 root.classList.add('no-gl')
 opening.remove()
 measure()
}
function enterSea(){
 if(requested)return
 requested=true
 opening.sweep.then(loadScene).then(({PolarSea})=>{
  polar=new PolarSea(()=>{
   if(!sky.classList.contains('rendered'))return still()
   opening.surfaceReady()
   root.classList.remove('no-gl')
   measure()
  },p=>audio.move(p,depth,paused,true),(pan,click)=>click?audio.clickPulse(pan):audio.ripple(pan),still,{sightings,anatomy,illustration})
  schedule()
 }).catch(()=>{requested=false;moduleReady=undefined;still()})
}
for(const event of ['pointermove','pointerdown','keydown','wheel','touchstart','scroll']){
 window.addEventListener(event,enterSea,{passive:true,once:true})
}
if(scrollY>0)enterSea()
const ocean=el('.ocean')
// Build the alternate SVG ocean only when the camera reaches it without WebGL.
function fallbackSea(){
 ocean.innerHTML='<div class="surface"></div><div class="shafts"></div>'+schoolArt()+trenchArt()+reefArt()+dustArt()+'<div class="shade"></div>'
 currentField=new Current()
 return {surface:el('.surface'),shafts:el('.shafts'),reef:el('.reef'),trench:el('.trench'),school:el('.school'),dust:el('.dust')}
}
let fallback:ReturnType<typeof fallbackSea>|undefined
const gauge=el('output'), zoneButton=el('#zone'), nextText=el('#next b')
const pause=el('#pause'),sound=el('#sound'),audio=new OceanSound()
const dialog=el<HTMLDialogElement>('dialog'),paper=el('#paper')
// Keep the static fallback decoded in case GPU setup outlasts the intro.
let preparing=false
async function prepare(){
 if(document.hidden||reduced.matches||preparing)return
 preparing=true
 await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
 const frame=new Image()
 frame.src=getComputedStyle(sky).backgroundImage.slice(5,-2)
 opening.stage(1)
 await Promise.allSettled([document.fonts.ready,frame.decode()])
 opening.stage(2)
 opening.reveal()
 // Let a motion-enabled, idle homepage come to life even without input.
 if(!reduced.matches)enterSea()
}
prepare()
document.addEventListener('visibilitychange',prepare)
const seen=new Set<number>()
const clamp=(x:number)=>Math.max(0,Math.min(1,x))

// Keep the native range for touch and keyboard support. Only the fine
// indicator moves continuously while the camera travels between stops.
const route=el<HTMLInputElement>('#route')
const track=el('.track'),hint=el('.track span')
// Additional encounters share continuous camera moves with the main scenes.
// The timeline and the depth meter interpolate between the same anchors.
const routePoints=[
 ...frames.map((f,phase)=>({phase,depth:depths[phase],name:phase===0?'Deniz yüzeyi':f.querySelector(phase===frames.length-1?'h3':'h2')?.textContent??''})),
 ...sightings
].sort((a,b)=>a.phase-b.phase)
const stops=routePoints.map(a=>a.name+' · '+format(a.depth)+' m')
const lastStop=stops.length-1
function offsetAt(phase:number){
 const i=Math.min(offsets.length-2,Math.floor(phase))
 return offsets[i]+(phase-i)*(offsets[i+1]-offsets[i])
}
function seek(phase:number){
 cancelPlayback()
 previous=phase
 window.scrollTo({top:offsetAt(phase),behavior:'instant'})
 schedule()
}
function indicate(position:number){
 const j=Math.min(lastStop-1,routePoints.findLastIndex(a=>a.phase<=position))
 const a=routePoints[j],b=routePoints[j+1]
 const w=clamp((position-a.phase)/(b.phase-a.phase))
 const index=j+Math.round(w)
 track.style.setProperty('--travel',(j+w)/lastStop*100+'%')
 if(route.valueAsNumber!==index)route.valueAsNumber=index
 if(route.getAttribute('aria-valuetext')!==stops[index])route.setAttribute('aria-valuetext',stops[index])
 // The last part is a pullback at constant depth. The depth readout
 // reaches the bottom at tripod contact, before the final title enters.
 const progress=b.depth===maxDepth?clamp((position-a.phase)/(22.711-a.phase)):w
 return position<1?Number(position>=.87):Math.round(a.depth+(b.depth-a.depth)*progress)
}
const meeting=el('#sighting'),badge=el('#sighting button'),crossingNote=el('#relocation')
const speciesLabel=el('#sighting b'),placeLabel=el('#sighting span'),alternative=el('#sighting .alternate')
let inView=-1
function encounter(position:number){
 const transition=clamp((.105-Math.abs(position-1.574))/.05)
 crossingNote.hidden=!transition
 if(transition)crossingNote.style.opacity=String(transition)
 const j=position>1.12&&position<22.49?sightings.findIndex(a=>Math.abs(position-a.phase)<(a.phase<2?.118:.079)):-1
 const show=j!==-1
 meeting.hidden=!show
 if(j!==inView){
  inView=j
  if(show){
   const a=sightings[j]
   const index=chapters.length+j
   speciesLabel.textContent=a.name
   badge.dataset.open=String(index)
   badge.setAttribute('aria-label',a.name+' hakkında bilgi')
   alternative.replaceChildren()
  }
 }
 if(!show)return 0
 const a=sightings[j],d=Math.abs(position-a.phase)
 const prompt=!paused&&sky.classList.contains('rendered')&&['istavrit','palya','mavi','sifon','isik','ejder','disli','kil','tac','devkalamar','kasalot','pelikan','erenna','kirmizifener','camsungeri','yilanyildizi','sincap','farekuyruk','hendekkaridesi','atakama','hendekanemonu','ksenofiyofor'].includes(a.id)
 const caption=(prompt?'Suya dokun':a.habitat)+' · '+format(a.depth)+' m'
 if(placeLabel.textContent!==caption)placeLabel.textContent=caption
 const u=clamp(((a.phase<2?.118:.079)-d)/.038)
 meeting.style.opacity=String(u*u*(3-2*u))
 meeting.inert=u<.16
 if(u>.65)seen.add(chapters.length+j)
 if(root.classList.contains('no-gl')&&!alternative.firstChild)alternative.innerHTML=draw(a.id)
 return u*u*(3-2*u)
}
function preview(index:number){
 hint.textContent=stops[index]
 hint.style.left=index/lastStop*100+'%'
}
route.onpointermove=e=>{
 const rect=route.getBoundingClientRect()
 preview(Math.round(lastStop*clamp((e.clientX-rect.left)/rect.width)))
}
route.onfocus=()=>preview(route.valueAsNumber)
route.oninput=()=>{
 cancelPlayback()
 const index=route.valueAsNumber
 preview(index)
 // Jump directly, avoiding traversal of every scene on long seeks.
 seek(routePoints[index].phase)
}
const view=el('#view')
function toggleView(){
 const hidden=root.classList.toggle('clean')
 const label=hidden?'Arayüzü göster':'Arayüzü gizle'
 view.title=label+' (H)'
 view.setAttribute('aria-label',label)
 if(hidden&&document.activeElement!==view)view.focus({preventScroll:true})
}
view.onclick=toggleView

const icons={play:'M7 5v14l11-7z',pause:'M8 5v14m8-14v14'}
let paused=reduced.matches, current=0, depth=0, zone=-1, raf=0
let offsets:number[]=[],previous=0
let lastTick=0
let pointerX=0,pointerY=0
function motion(){
 root.classList.toggle('paused',paused)
 const label=paused?'Hareketi başlat':'Hareketi durdur'
 pause.setAttribute('aria-label',label)
 pause.title=label
 pause.querySelector('path')!.setAttribute('d',paused?icons.play:icons.pause)
 schedule()
}
pause.onclick=()=>{
 root.classList.add('manual')
 paused=!paused
 motion()
}
reduced.addEventListener('change',()=>{paused=reduced.matches;motion()})
const volume=el<HTMLInputElement>('#volume')
const mixer=el('.mixer')
let mixTimer=0
function showLevel(){
 clearTimeout(mixTimer)
 mixer.classList.add('adjust')
 mixTimer=window.setTimeout(()=>mixer.classList.remove('adjust'),2800)
}
volume.oninput=()=>{
 audio.volume(volume.valueAsNumber/100)
 volume.setAttribute('aria-valuetext','%'+volume.value)
 showLevel()
}
volume.addEventListener('keydown',e=>{
 e.stopPropagation()
 if(e.key==='Escape'){
  sound.focus()
  mixer.classList.remove('adjust')
 }
})
function unavailable(){
 sound.title='Bu tarayıcıda ses başlatılamadı'
 sound.setAttribute('aria-label',sound.title)
 sound.setAttribute('aria-pressed','false')
}
sound.onclick=()=>{
 try{
  const enabled=audio.toggle(unavailable)
  sound.setAttribute('aria-label','Okyanus sesi')
  sound.setAttribute('aria-pressed',String(enabled))
  sound.title=enabled?'Sesi kapat':'Sesi aç'
  if(enabled){
   showLevel()
   audio.move(cameraPhase(previous),depth,paused,sky.classList.contains('rendered'))
  }else mixer.classList.remove('adjust')
 }catch{unavailable()}
}
const colors=[[3,57,84],[8,63,103],[10,38,81],[12,28,63],[12,10,42],[6,16,36],[8,33,57],[11,26,50],[5,47,64],[16,64,80]]
const depthsOfColor=[0,200,615,1100,1900,2600,4000,6000,8400,maxDepth]
function horizon(position:number){
 sky.hidden=position>=3.25&&!sky.classList.contains('rendered')
 const above=position<.87
 root.classList.toggle('intro',position<.91)
 root.classList.toggle('above',above)
 polar?.update(cameraPhase(position),paused||dialog.open)
 if(sky.hidden)return
 const f=clamp(position)
 const air=clamp((1.7-cameraPhase(position))*3.8)
 const fade=sky.querySelector('canvas')?1:clamp((.93-position)*6.8)
 sky.style.opacity=String(fade)
 if(!sky.classList.contains('rendered'))sky.style.setProperty('--surface-move',position*29+'%')
 sky.style.setProperty('--weather',String(air*(1-.65*clamp((position-.15)*6)*clamp((.875-position)*10))))
 sky.style.setProperty('--under',String(.005+clamp((position-.86)*8)*.884*clamp((2.97-position)*1.34)))

 migration.style.opacity=String(clamp(1-position*1.41))
}
function water(t:number){
 if(sky.classList.contains('rendered')){
  currentField?.update(depth,0,true)
  return
 }
 if(t<-.7&&previous<.75){
  currentField?.update(depth,0,true)
  audio.move(cameraPhase(previous),depth,paused,false)
  return
 }
 const {surface,shafts,reef,trench,school,dust}=fallback??=fallbackSea()
 let i=Math.max(0,depthsOfColor.findLastIndex(d=>d<depth))
 const frac=clamp((depth-depthsOfColor[i])/(depthsOfColor[i+1]-depthsOfColor[i]))
 const color=colors[i].map((c,k)=>Math.round(c+(colors[i+1][k]-c)*frac))
 ocean.style.setProperty('--sea','rgb('+color.join(',')+')')
 const light=Math.exp(-depth/238)*clamp((1000-depth)/240)
 const amount=paused?0:1
 surface.style.opacity=String(light)
 surface.style.transform='scaleY('+(1+amount*clamp(t/5)*.51)+')'
 shafts.style.opacity=String(light)
 reef.style.opacity=String(clamp(1-t*.39)*.88)
 reef.style.transform='scaleY('+(1+amount*clamp(t/3)*.93)+')'
 school.style.opacity=String(.55*clamp(1-t*.16))
 school.style.transform='translateY('+(-amount*t*9)+'%)'
 trench.style.opacity=String(clamp((depth-6200)/4600))
 trench.style.transform='scaleY('+(1+amount*clamp((maxDepth-depth)/2000)*.45)+')'
 dust.style.transform='translateY('+(-amount*Math.sin(t*.54)*2.8)+'%)'
 dust.style.color=depth<300?'#d0f6ff':depth<4000?'#60cdff':'#c1fbff'
 dust.style.opacity=String(.48+.14*Math.sin(t*.93))
 const onDeck=t<-.55
 currentField?.update(depth,Math.max(0,t+.48),paused||dialog.open||onDeck||sky.classList.contains('rendered'))
 audio.move(cameraPhase(previous),depth,paused,false)
}
function update(now:number){
 raf=0
 const guided=advance(now)
 const y=scrollY
 const last=frames.length-1
 const anchor=Math.min(last-1,Math.max(0,offsets.findLastIndex(v=>v<=y)))
 const target=guided??(anchor+clamp((y-offsets[anchor])/(offsets[anchor+1]-offsets[anchor])))
 // Wheel notches, touch and keyboard all drive the same camera and captions.
 // Long atlas jumps, motion reduction and idle tabs don't need catch-up.
 const dt=now-lastTick>80?16:Math.min(40,now-lastTick||16)
 lastTick=now
 const gap=target-previous
 const settle=guided!==undefined||paused||dialog.open||Math.abs(gap)>1.2||Math.abs(gap)<.00018
 const position=settle?target:previous+gap*(1-Math.exp(-dt/67))
 if(playback||!settle)schedule()
 const index=Math.min(last-1,Math.floor(position)),progress=position-index
 depth=indicate(position)
 const companion=encounter(position)
 const inPassage=(index===1||index>=5&&index<23)&&progress<.795
 const approaching=(index===3||index===4)&&progress<.88
 current=position<.923?0:position>2&&position<2.814?2:inPassage||approaching?index:Math.round(position)
 previous=position
 const reading=format(depth)+' m'
 if(gauge.textContent!==reading)gauge.textContent=reading
 if(companion<.15&&Math.abs(current-position)<.152&&frames[current].dataset.index) seen.add(Number(frames[current].dataset.index))

 if(position>=2.607&&position<=2.70&&sky.classList.contains('rendered'))seen.add(0)
 const region=position<.87?-1:zoneAt(depth)
 if(region!==zone||!zoneButton.dataset.ready){
  zone=region
  zoneButton.dataset.ready='true'
  el('#zone b').textContent=zone<0?'Deniz yüzeyi':zones[zone].name
 }
 const canSkipDive=current===0&&position>.14&&sky.classList.contains('rendered')
 const label=root.classList.contains('launching')?'Dalış hazırlanıyor':canSkipDive?'Yunuslara geç':current===0?'Dalışa başla':'Devam et'
 if(nextText.textContent!==label)nextText.textContent=label
 root.classList.toggle('end',current===last)
 if(position>last-.5){
  const note=frames[last].querySelector('p')!
  const count=seen.size
  const summary=count?'Dalış boyunca '+count+' canlı gördün.':'Okyanusun bilinen en derin noktasındasın.'
  const hint=paused||!sky.classList.contains('rendered')?'':' Tabana dokunarak sonar gönder.'
  if(note.textContent!==summary+hint)note.textContent=summary+hint
 }
 horizon(position)
 water(Math.max(-1,position-dive))
 const stop=position<.91?0:Math.round(position)
 frames.forEach((f,i)=>{
  const delta=position-i,d=Math.abs(delta)
  const active=d<.995
  if(i===6&&active){
   const note=f.querySelector('p')!
   const text=!paused&&sky.classList.contains('rendered')
    ?'Bir balığa dokun. Sürü dağılırken planktonların parıltısını izle.'
    :zones[1].text
   if(note.textContent!==text)note.textContent=text
  }
  if(i===17&&active){
   const note=f.querySelector('p')!
   const text=!paused&&sky.classList.contains('rendered')
    ?'Bacaların arasından geç. Kırmızı tüp kurtları belirdiğinde onlara dokun.'
    :zones[3].text
   if(note.textContent!==text)note.textContent=text
  }
  if(i===20&&active){
   const note=f.querySelector('p')!
   const text=!paused&&sky.classList.contains('rendered')
    ?'Aracın ışıklarını yönlendirmek için aşağıda bir noktaya dokun. Sonarın kayalıklarda bıraktığı izi takip et.'
    :zones[4].text
   if(note.textContent!==text)note.textContent=text
  }
  const crossing=delta>0?(i===1||i>=6&&i<13||i>=15&&i<23):delta<0&&(i===2||i>6&&i<=13||i>15&&i<=23)
  const passage=(crossing||f.id==='benek'&&delta>0||f.id==='kaplumbaga'||i===4||i===5)&&!paused
  const waiting=(f.id==='fener'||f.id==='ahtapot')&&delta<0&&!paused
  const leaving=f.classList.contains('flyby')&&delta>0
  const inert=(!paused&&i===last&&d>.075)||companion>.15|| (paused?i!==stop:d>(i===0?.118:i===1&&delta<0?.059:passage?(crossing?(i===2?.12:.226):i===2?.12:.169):waiting?.217:leaving?(f.id==='fener'?.26:.311):.5))
  if(inert!==f.inert)f.inert=inert
  f.classList.toggle('active',active)
  if(!active)return
  const img=f.querySelector<HTMLElement>('[data-art]')
  if(img&&!img.hasChildNodes()&&!sky.classList.contains('rendered'))img.innerHTML=draw(img.dataset.art!)
  const k=paused?0:delta
  const x=f.classList.contains('reverse')?1:-1
  f.style.setProperty('--shift',(x*k*16)+'vw')
  f.style.setProperty('--artY',(-k*(innerWidth<=700?54:38))+'svh')
  // Hold the text still for reading and move it only during the dissolve.
  const focus=passage&&i>=2&&i<=5
  const fade=clamp((d-.057)/((i===2&&delta<0?.134:.182)-.057))
  const dissolve=fade*fade*(3-2*fade)
  if(i===last&&!paused){
   const reveal=clamp((position-22.864)/.114)
   const smooth=reveal*reveal*(3-2*reveal)
   f.style.setProperty('--copyY',((1-smooth)*2.3)+'svh')
   f.style.setProperty('--artOp',String(smooth))
   f.style.setProperty('--opacity',String(smooth))
   return
  }
  f.style.setProperty('--copyY',(focus?-Math.sign(k)*1.45*dissolve:-k*(i<2?5:15))+'svh')
  f.style.setProperty('--scale',String(1-k*k*.14))
  f.style.setProperty('--opacity',String((1-companion)*(paused?Number(i===stop&&(i!==0||d<.25)):focus?1-dissolve:i===0?clamp((.25-d)*6.3):i===1&&delta<0?clamp((.089-d)*13):passage?clamp(((crossing?(i===2?.148:.254):i===2?.134:.182)-d)*9.5):waiting?clamp((.242-d)*7.48):leaving?clamp(((f.id==='fener'?.273:.334)-d)*6.3):clamp((.49-d)*4.1))))

  f.style.setProperty('--artOp',String((1-companion)*(paused?Number(i===Math.round(position)):clamp((.68-d)*3.4))))
  f.style.setProperty('--dx',(paused?0:x*pointerX*18)+'px')
  f.style.setProperty('--dy',(paused?0:pointerY*12)+'px')
 })
}
function schedule(){if(!raf)raf=requestAnimationFrame(update)}
function measure(){
 offsets=frames.map(f=>f.offsetTop)
 offsets[offsets.length-1]=Math.min(offsets.at(-1)!,document.documentElement.scrollHeight-innerHeight)
 schedule()
}
window.addEventListener('resize',measure)
window.addEventListener('scroll',schedule,{passive:true})
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||paused||dialog.open)return
 pointerX=e.clientX/innerWidth-.5
 pointerY=e.clientY/innerHeight-.5
 const f=frames[current]
 f.style.setProperty('--dx',(f.classList.contains('reverse')?1:-1)*pointerX*18+'px')
 f.style.setProperty('--dy',pointerY*12+'px')
},{passive:true})
let playback:{index:number,start:number,length:number,elapsed:number,last:number}|undefined
function launching(active:boolean){
 if(root.classList.contains('launching')===active)return
 root.classList.toggle('launching',active)
 nextText.parentElement!.setAttribute('aria-busy',String(active))
 schedule()
}
function cancelPlayback(){
 launching(false)
 playback=undefined
}
function interrupt(e:Event){
 // Change the overlay without interrupting a guided shot.
 if(e instanceof KeyboardEvent&&(e.key.toLowerCase()==='h'||e.key==='Escape'&&root.classList.contains('clean')))return
 if(e.target instanceof Element&&e.target.closest('#view')&&(
   e.type==='pointerdown'||e.type==='touchstart'||e instanceof KeyboardEvent&&['Enter',' '].includes(e.key)))return
 // Taps animate the water and shoals during a guided shot. Dragging still stops it.
 if((e.type==='pointerdown'||e.type==='touchstart')&&(cameraPhase(previous)<=1.34||cameraPhase(previous)>=1.79&&previous<13.75||previous>=15)&&
    e.target instanceof Element&&!e.target.closest('button,dialog,input,a,nav'))return
 cancelPlayback()
}
for(const event of ['pointerdown','wheel','touchstart','touchmove','keydown']){
 window.addEventListener(event,interrupt,{passive:true,capture:true})
}
window.addEventListener('pointermove',e=>{
 if(playback&&e.buttons&&Math.abs(e.movementX)+Math.abs(e.movementY)>2)cancelPlayback()
},{passive:true})
function playSequence(index:number,length:number){
 enterSea()
 playback={index,start:previous,length,elapsed:0,last:0}
 schedule()
}
// One clock for camera, captions and scroll. The browser may round scrollY
// to whole pixels, so use the unrounded phase until the user takes over.
function advance(now:number){
 const run=playback
 if(!run)return
 if(paused||dialog.open||document.hidden){cancelPlayback();return}
 const {index,start,length}=run
 if(root.classList.contains('no-gl')){
  cancelPlayback()
  window.scrollTo({top:offsets[index],behavior:'smooth'})
  return
 }
 // Start the guided clock on a real frame. A failed context or import
 // takes the fallback above, and a manual scroll always cancels the wait.
 if(!sky.classList.contains('rendered')){
  launching(true)
  return
 }
 launching(false)
 if(run.last)run.elapsed+=Math.min(42,Math.max(0,now-run.last))
 run.last=now
 const u=clamp(run.elapsed/(length*Math.max(.21,index-start)))
 // Ease over the first and last 9% while keeping the long middle steady.
 const edge=.09
 const v=(u<edge?u*u/(2*edge):u>1-edge?1-edge-(1-u)**2/(2*edge):u-edge/2)/(1-edge)
 const bias=index===3?.025:index===2?.052:index===1||index>=5&&index<=13||index>=16&&index<=23?-.025:-.063
 const progress=v+bias*Math.sin(v*Math.PI*2)
 const phase=u===1?index:start+(index-start)*progress
 const i=Math.min(Math.floor(phase),offsets.length-2)
 window.scrollTo({top:offsets[i]+(phase-i)*(offsets[i+1]-offsets[i]),behavior:'instant'})
 if(u===1)playback=undefined
 return phase
}
function go(i:number){
 cancelPlayback()
 if(dialog.open)dialog.close()
 measure()
 if(!Number.isInteger(i))return seek(i)
 if(i===current+1&&!paused){
  if(i===1)return playSequence(i,8700)
  if(i===2)return playSequence(i,14500)
  // A caption may already identify the next stop just before its anchor.
  // Continue from the displayed phase even in that last part of the glide.
  if(i===3)return playSequence(i,18900)
  if(i===4)return playSequence(i,21200)
  if(i===5)return playSequence(i,15600)
  if(i>=6&&i<=15)return playSequence(i,[14700,13800,18200,15800,15500,13400,15700,12900,15300,15400][i-6])
  if(i>=16&&i<=23)return playSequence(i,[13600,11700,19800,19200,13100,15600,20100,18300][i-16])
 }
 window.scrollTo({top:offsets[Math.min(frames.length-1,Math.max(0,i))],behavior:paused?'instant':'smooth'})
}
el('#home').onclick=el('#return').onclick=()=>go(0)
el('#next').onclick=()=>{
 if(current===0&&previous>.14&&sky.classList.contains('rendered')){
  cancelPlayback()
  window.scrollTo({top:offsets[1],behavior:paused?'instant':'smooth'})
 }else go(current+1)
}
document.addEventListener('keydown',e=>{
 if(dialog.open||e.metaKey||e.ctrlKey||e.altKey||root.classList.contains('booting'))return
 if(e.key.toLowerCase()==='h'||(e.key==='Escape'&&root.classList.contains('clean'))){
  if(!e.repeat)toggleView()
  return
 }
 if(e.target===volume||e.target===route)return
 if(['ArrowDown','ArrowUp','PageDown','PageUp'].includes(e.key)){
  e.preventDefault()
  if(!e.repeat)go(/Up/.test(e.key)?Math.max(0,Math.floor(previous-.035)):current+1)
 }
})
const guide=fieldGuide(dialog,seen,frameFor,present,
 (host,i,freeze)=>polar?.inspect(host,i===undefined?0:cameraPhase(frameFor(i)),freeze)??false,
 ()=>paused||reduced.matches,()=>previous)
function present(content:string,view='log'){
 guide.clear(view==='log')
 dialog.dataset.view=view
 audio.page(true)
 paper.innerHTML=content
 if(!dialog.open)dialog.showModal()
 currentField?.update(depth,current,true)
 polar?.update(cameraPhase(previous),true)
 dialog.scrollTop=0
 el('#heading').tabIndex=-1
 el('#heading').focus({preventScroll:true})
}
function title(tag:string,name:string){
 return '<small>'+tag+'</small><h2 id="heading">'+name+'</h2>'
}
const link=(url:string,label:string)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+label+' ↗</a>'
const jump=(m:number,name:string,sub:string,mark:string,to=depths.indexOf(m),sheet?:number,range?:string)=>'<button class="bookrow'+(range?' layer':'')+'" '+(sheet!==undefined&&sheet<=2?'data-open="'+sheet:'data-go="'+to)+'"><span>'+(range??(m===0?'Yüzey':format(m)+' m'))+'</span><b>'+name+'</b> <em>'+sub+'</em><i>'+mark+'</i></button>'
const atlasSwitch='<button class="switch" data-book>Tür atlası</button>'
function atlas(){guide.open()}
function regions(){
 present(title('Yüzeyden tabana','Derinlik bölgeleri')+atlasSwitch+jump(0,'Deniz yüzeyi','',zone<0?'●':'↘')+zones.map((z,i)=>jump(z.start,z.name,z.latin,i===zone?'●':'↘',i===0?1:depths.indexOf(z.start),undefined,zoneRange(i))).join('')+jump(maxDepth,'Challenger Derinliği','Mariana Çukuru','↘',depths.indexOf(maxDepth),undefined,format(maxDepth)+' m')+
 '<p class="mini">'+zoneNote+' Dalışımız Mariana Çukuru’nda, yaklaşık '+format(maxDepth)+' metrede sona eriyor.</p><p class="mini">'+limits+'</p>'+link(noaa,'NOAA · Okyanus katmanları')+'<br>'+link(endSource,'NOAA · En derin nokta'))
}
function journal(){
 present(title(zone<0?'Deniz yüzeyi':format(depth)+' m　/　'+zones[zone].name,'Dalış günlüğü')+
 '<p class="papertext">Bu dalışta '+animals.length+' canlıdan '+seen.size+' tanesini gördün.</p>'+
 '<button id="save" class="action">Günlüğü kaydet ↓</button> '+atlasSwitch+
 depthOrder.map(i=>jump(animals[i].depth,animals[i].name,animals[i].latin,seen.has(i)?'✓':'–',frameFor(i),i)).join('')+
 '<p class="mini">Görülen canlılar bu sayfa açık olduğu sürece saklanır.</p>'+link(endSource,'NOAA · Challenger Derinliği'))
 el('#save').onclick=()=>{
  const log='PELAGOS  /  Derin Mavi\nDalış günlüğüm · '+new Date().toLocaleDateString('tr-TR')+'\n\n'+
    depthOrder.map(i=>{const a=animals[i];return seen.has(i)?format(a.depth)+' m · '+a.name+' ('+a.latin+')\n'+a.text+' '+a.detail+'\n'+a.url+'\n':''}).filter(Boolean).join('\n')+
    '\n'+zoneNote+'\n'+zones.map((z,i)=>zoneRange(i)+' · '+z.name+' ('+z.latin+')').join('\n')+'\n\n'+limits+'\n'+noaa+'\n'+endSource
  const url=URL.createObjectURL(new Blob(['\ufeff'+log],{type:'text/plain;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url;a.download='Pelagos-dalis-gunlugum.txt';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),4000)
 }
}
el('#atlas').onclick=atlas
zoneButton.onclick=regions
el('#journal').onclick=journal
dialog.addEventListener('close',()=>{audio.page(false);schedule()})
el('dialog .close').onclick=()=>dialog.close()
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
document.addEventListener('click',e=>{
 const b=(e.target as Element).closest('button')
 if(!b)return
 const data=b.dataset
 if(data.open!==undefined)guide.show(Number(data.open))
 if(data.go!==undefined)go(Number(data.go))
 if(data.book!==undefined)atlas()
 if(data.zones!==undefined)regions()
 if(data.log!==undefined)journal()
})
measure()
motion()
