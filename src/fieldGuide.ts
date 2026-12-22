import {animals,depthOrder,format,zones,zoneAt,limits} from './data'
import {draw} from './art'
import {archive} from './archive'

const icon=(path:string)=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const arrow=icon('M4 12h16m-7-7 7 7-7 7')
const search=icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6')
const check=icon('M5 12l4 4 10-10')
const at=(i:number)=>animals[i].depth?format(animals[i].depth)+' m':'Yüzey'
const region=(i:number)=>animals[i].depth?zoneAt(animals[i].depth):-1
const zone=(i:number)=>zones[region(i)]?.name??'Deniz yüzeyi'
const normalize=(s:string)=>s.trim().toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('ı','i')
const terms=animals.map((a,i)=>normalize([a.name,a.latin,at(i),a.depth,zone(i),zones[region(i)]?.latin].join(' ')))
const link=(url:string,text:string)=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${text} ↗</a>`
const toggle=icon('M8 5v14M16 5v14')
const play=icon('M7 4l12 8-12 8Z')
const zoom=icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M7 10h6m-3-3v6')
const compact=icon('M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6M7 10h6')
const pad=(v:number)=>String(v).padStart(2,'0')
type Present=(html:string,view?:string)=>void
type Project=(host?:HTMLElement,i?:number,frozen?:boolean)=>boolean

function directory(seen:Set<number>,stop:(i:number)=>number){
 return `<div class="library">
  <section class="catalogue">
   <div class="index-title"><h2 id="heading">Tür <em>atlası</em></h2><span id="total" role="status"></span></div>
   <div class="find">
    <label>${search}<input id="query" type="search" aria-label="Tür adı, bölge veya derinlik ara" placeholder="Tür ara" autocomplete="off"></label>
    <label class="filter"><select id="sea" aria-label="Derinliğe göre filtrele">
     <option value="all">Tüm bölgeler</option><option value="-1">Deniz yüzeyi</option>
     ${zones.map((z,i)=>`<option value="${i}">${z.name}</option>`).join('')}
    </select>${icon('M6 9l6 6 6-6')}</label>
   </div>
   <div class="guide-scroll">
    <ul class="gallery">${depthOrder.map(i=>`<li class="entry" data-index="${i}">
     <button class="inspect" data-open="${i}" aria-label="${animals[i].name}, ${at(i)}. Yakından incele">
      <span class="names"><b>${animals[i].name}</b><em>${animals[i].latin}</em></span>
      ${seen.has(i)?'<span class="observed" title="Görüldü">'+check+'</span>':''}
      <span class="stamp">${at(i)}</span>
     </button>
     <button class="bookrow descend" data-go="${stop(i)}" aria-label="${animals[i].name}, ${i<3?'yüzeye dön':'dalışta gör'}" title="${i<3?'Yüzeye dön':'Dalışta gör'}">${arrow}</button>
    </li>`).join('')}</ul>
    <div id="empty" hidden><p>Bu filtrelerle eşleşen canlı yok.</p><button id="reset">Filtreleri temizle</button></div>
    <div class="colophon">${limits}<br>İlham kaynakları · ${link('https://neal.fun/deep-sea/','The Deep Sea')} · ${link('https://www.igloo.inc/','Igloo')}</div>
   </div>
   <nav aria-label="Keşif araçları"><button data-zones>${icon('M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4')}Bölgeler</button><button data-log>${icon('M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 17h16M9 8h7M9 11h4')}Dalış günlüğü</button></nav>
  </section>
  <div class="gallery-stage"></div>
 </div>`
}
function portrait(i:number,feature:boolean){
 const a=animals[i]
 return `<section class="exhibit" data-id="${a.id}">
  <div class="viewport"><div class="live-frame" role="img" aria-label="${a.name}"></div></div>
  <div class="optics">
   <button id="magnify" aria-label="Görseli büyüt" aria-pressed="false">${zoom}</button>
   <button id="pause-model" aria-label="Hareketi durdur">${toggle}</button>
  </div>
  ${feature?`<button class="spotlight" data-feature="${i}" aria-label="${a.name}, yakından incele">
   <span><span class="kicker">${zone(i)}${a.depth?' &nbsp; / &nbsp; '+at(i):''}</span>
   <strong>${a.name}</strong><em>${a.latin}</em></span>
   <span class="round">${arrow}</span></button>`:''}
 </section>`
}
export function fieldGuide(dialog:HTMLDialogElement,seen:Set<number>,frameFor:(i:number)=>number,present:Present,project:Project,frozen:()=>boolean,position:()=>number){
 const get=<T extends HTMLElement=HTMLElement>(key:string)=>dialog.querySelector<T>(key)!
 let query='',sea='all',offset=0
 let matches:number[]=[]
 let timer=0
 let paused=false
 function clear(release=true){
  clearTimeout(timer)
  if(release)project()
 }
 dialog.addEventListener('close',()=>{if(!dialog.open){clear();get('#paper').replaceChildren()}})
 function mount(i:number){
  const pane=get('.live-frame'),box=get('.exhibit'),magnify=get('#magnify'),motion=get('#pause-model')
  const render=()=>project(pane,i,paused)
  const active=i>=3&&pane.clientWidth>0&&render()
  if(active)box.classList.add('in-water')
  if(!active){
   project()
   motion.hidden=true
   const art=draw(animals[i].id)
   pane.innerHTML=art?`<img alt="${animals[i].name}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(art)}">`:'<div class="shark-print"></div>'
   box.classList.add('plate')
  }
  function toggleMotion(){
   motion.innerHTML=paused?play:toggle
   motion.setAttribute('aria-label',paused?'Hareketi başlat':'Hareketi durdur')
  }
  toggleMotion()
  motion.onclick=()=>{paused=!paused;toggleMotion();render()}
  const inspect=(e:PointerEvent)=>{
   if(!box.classList.contains('enlarged'))return
   const r=get('.viewport').getBoundingClientRect()
   const percent=(v:number)=>Math.min(100,Math.max(0,100*v))+'%'
   pane.style.transformOrigin=percent((e.clientX-r.left)/r.width)+' '+percent((e.clientY-r.top)/r.height)
  }
  pane.onpointerdown=e=>{
   if(!box.classList.contains('enlarged'))return
   pane.setPointerCapture(e.pointerId);inspect(e)
  }
  pane.onpointermove=inspect
  magnify.onclick=()=>{
   const on=box.classList.toggle('enlarged')
   magnify.setAttribute('aria-pressed',String(on))
   magnify.setAttribute('aria-label',on?'Görseli küçült':'Görseli büyüt')
   magnify.innerHTML=on?compact:zoom
   if(!on)pane.style.removeProperty('transform-origin')
  }
 }
 function open(resume?:number){
  if(resume===undefined){query='';sea='all';offset=0;paused=frozen()}
  present(directory(seen,frameFor),'atlas')
  const input=get<HTMLInputElement>('#query'),filter=get<HTMLSelectElement>('#sea')
  const scroller=get('.guide-scroll'),stage=get('.gallery-stage')
  const cards=[...dialog.querySelectorAll<HTMLElement>('.entry')]
  input.value=query;filter.value=sea
  let selected=-1
  const choose=(i:number)=>{
   clearTimeout(timer)
   if(i===selected)return
   selected=i
   cards.forEach(card=>card.classList.toggle('selected',Number(card.dataset.index)===i))
   stage.innerHTML=portrait(i,true)
   get('.spotlight').onclick=()=>show(i)
   mount(i)
  }
  const plan=(i:number)=>{
   clearTimeout(timer)
   timer=window.setTimeout(()=>choose(i),155)
  }
  for(const card of cards){
   const i=Number(card.dataset.index)
   card.onpointerenter=e=>{if(e.pointerType==='mouse')plan(i)}
   card.onpointerleave=()=>clearTimeout(timer)
   card.addEventListener('focusin',()=>plan(i))
  }
  function refresh(prefer?:number){
   query=input.value;sea=filter.value
   const key=normalize(query).replace("abisopelajik","abissopelajik")
   matches=[]
   cards.forEach((card,j)=>{
    const i=depthOrder[j]
    card.hidden=!(sea==='all'||String(region(i))===sea)||!terms[i].includes(key)
    if(!card.hidden)matches.push(i)
   })
   get('#total').textContent=matches.length+' canlı'
   get('#empty').hidden=!!matches.length
   scroller.scrollTop=0
   if(matches.length)choose(prefer!==undefined&&matches.includes(prefer)?prefer:matches[0])
   else{clear();selected=-1;stage.innerHTML='<div class="lost">Sonuç bulunamadı</div>'}
  }
  input.oninput=filter.onchange=()=>refresh()
  input.onkeydown=e=>{
   if(e.key==='Enter'&&matches.length){e.preventDefault();show(matches.includes(selected)?selected:matches[0])}
  }
  get('#reset').onclick=()=>{input.value='';filter.value='all';refresh();input.focus()}
  const nearest=depthOrder.filter(i=>i>=3).reduce((a,b)=>Math.abs(frameFor(b)-position())<Math.abs(frameFor(a)-position())?b:a,3)
  refresh(resume??nearest)
  scroller.scrollTop=offset
  if(resume!==undefined)get(`.entry [data-open="${resume}"]`).focus({preventScroll:true})
  const row=get('.selected')
  const rect=row.getBoundingClientRect(),windowRect=scroller.getBoundingClientRect()
  if(rect.top<windowRect.top||rect.bottom>windowRect.bottom)scroller.scrollTop+=rect.top-windowRect.top-(windowRect.height-rect.height)/2
 }
 function show(i:number,fromList=dialog.open&&dialog.dataset.view==='atlas',origin=i){
  if(dialog.dataset.view==='atlas'&&dialog.open)offset=get('.guide-scroll').scrollTop
  if(!dialog.open||dialog.dataset.view==='log'){paused=frozen();query='';sea='all';offset=0}
  const a=animals[i],list=fromList?matches:depthOrder
  const n=list.indexOf(i)
  seen.add(i)
  const stop=frameFor(i)
  const resume=!fromList&&i===origin&&i>=3
  const target=resume?Math.floor(stop)+1:stop
  const cta=resume?'Keşfe devam et':i<3?'Yüzeye dön':'Dalışta gör'
  const photo=archive(i-4,a.name)
  present(`<div class="profile">
   <div class="leaf-nav">
    <button id="back">${arrow}Tür atlası</button>
    <div><button id="prev" aria-label="Önceki canlı" ${n===0?'disabled':''}>${arrow}</button>
    <span>${pad(n+1)} / ${pad(list.length)}</span>
    <button id="forward" aria-label="Sonraki canlı" ${n===list.length-1?'disabled':''}>${arrow}</button></div>
   </div>
   ${portrait(i,false)}
   <article>
    <div class="guide-info">
     <div class="kicker">${zone(i)}${i<3?'':' &nbsp; / &nbsp; '+at(i)}</div>
     <h2 id="heading">${a.name}</h2><em>${a.latin}</em>
     <p class="lead">${a.text}</p><p>${a.detail}</p>
     <button class="travel" data-go="${target}">${cta}${arrow}</button>
     <div class="citations">${link(a.url,'Bilgi kaynağı')}${photo?'<button id="swap" aria-expanded="false">Arşiv görseli +</button>':''}</div>
     ${photo?'<div class="archive" hidden>'+photo+'</div>':''}
     ${i>=3?'<p class="caveat">Derinlik, rotada bu canlıyla karşılaştığın noktayı gösterir.</p>':''}
    </div>
   </article>
  </div>`,'species')
  mount(i)
  get('#back').onclick=()=>open(i)
  get('#prev').onclick=()=>show(list[n-1],fromList,origin)
  get('#forward').onclick=()=>show(list[n+1],fromList,origin)
  if(photo)get('#swap').onclick=()=>{
   const archive=get('.archive'),button=get('#swap')
   archive.hidden=!archive.hidden
   button.textContent=archive.hidden?'Arşiv görseli +':'Arşivi kapat −'
   button.setAttribute('aria-expanded',String(!archive.hidden))
   if(!archive.hidden){const img=archive.querySelector('img')!;void img.decode().catch(()=>{}).then(()=>{if(archive.isConnected&&!archive.hidden)archive.scrollIntoView({block:'nearest'})})}
  }
 }
 dialog.addEventListener('keydown',e=>{
  if(dialog.dataset.view!=='species'||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   if(!e.repeat)get(e.key==='ArrowRight'?'#forward':'#prev').click()
  }
 })
 return {open,show,clear}
}
