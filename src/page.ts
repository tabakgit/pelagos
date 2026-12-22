import {chapters as animals,format,zones,maxDepth} from './data'

import {sightings} from './sunlit'
import {panorama} from './horizon'

const icon=(path:string,cls='')=>'<svg aria-hidden="true" class="'+cls+'" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
const down=icon('M12 3v18m-7-7 7 7 7-7')
const plus=icon('M5 12h14m-7-7v14')
const logo='<svg width="44" height="44" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><path d="M2 20C16 22 21 6 32 8Q41 9 45 18C30 4 20 30 2 20ZM2 25C22 36 31 5 46 23C33 17 26 45 2 25ZM6 33C24 46 33 18 45 28Q41 40 24 42Q12 41 6 33Z"/></svg>'
const tag=(i:number)=>'<button class="detail" data-open="'+i+'"><span>'+plus+'</span> Yakından incele</button>'
// The scale follows encounters, not distance. Each long tick is a stop.
function instruments(stops:number){
 const book=icon('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14')
 const eye=icon('M1.8 12Q12-3 22.2 12Q12 27 1.8 12ZM15.1 12a3.1 3.1 0 1 1-6.2 0 3.1 3.1 0 1 1 6.2 0')
 const chevron=icon('M6 15l6-6 6 6')
 const marks=Array.from({length:stops*4+1},(_,i)=>{
  const h=i%4===0?16:i%2===0?8:4
  return 'M'+(i*10)+' '+(12-h/2)+'v'+h
 }).join('')
 return `<header class="instruments">
  <button id="home" aria-label="Pelagos, yüzeye dön" title="Yüzeye dön">${logo}PELAGOS</button>
  <nav aria-label="Görünüm ve keşif">
   <button id="atlas" aria-label="Tür atlası" aria-haspopup="dialog" title="Tür atlası">${book}<span>Tür atlası</span></button>
   <div class="mixer">
    <button id="sound" aria-label="Okyanus sesi" title="Sesi aç" aria-pressed="false" aria-controls="volume">
     <span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>
    </button>
    <div class="level"><input type="range" id="volume" min="0" max="100" value="68" aria-label="Ses düzeyi" aria-valuetext="%68"></div>
   </div>
   <button id="pause" aria-label="Hareketi durdur" title="Hareketi durdur">${icon('M8 5v14m8-14v14')}</button>
   <button id="view" aria-label="Arayüzü gizle" aria-keyshortcuts="H" title="Arayüzü gizle (H)">${eye}</button>
  </nav>
 </header>
 <footer class="instruments">
  <button id="zone" aria-description="Derinlik bölgelerini aç" aria-haspopup="dialog" title="Derinlik bölgeleri">
   <output aria-live="off">0 m</output>
   <span><b>Deniz yüzeyi</b>${chevron}</span>
  </button>
  <div class="track">
   <svg aria-hidden="true" viewBox="0 0 ${stops*40} 24" preserveAspectRatio="none" fill="none">
    <path id="ticks" d="${marks}" vector-effect="non-scaling-stroke"/>
    <use href="#ticks"/>
   </svg>
   <i aria-hidden="true"></i>
   <span aria-hidden="true"></span>
   <input type="range" id="route" min="0" max="${stops}" step="1" value="0" aria-label="Dalış rotası" aria-valuetext="Deniz yüzeyi, 0 m">
  </div>
  <button id="next"><b>Dalışa başla</b><span>${down}</span></button>
 </footer>`
}
function chapter(a:typeof animals[number],i:number){
 if(i===0){
  return '<section id="ufuk" tabindex="-1" class="frame opening active" data-depth="0"><div class="copy"><h1 data-enter>Derin <em>Mavi</em></h1><p>Yüzeyden 10.935 metre derine</p></div></section>'
 }
 if(i<3)return ''
 const hero=a.id==='benek'
 const art='<div class="visual"><div class="swimmer"><div class="ink" '+(hero?'':'data-art="'+a.id+'"')+'></div></div></div>'
 const copy='<small>'+(i===3?'Güney Okyanusu · 1 m':hero?'Tropik sular · 5 m':format(a.depth)+' m')+' <i></i> <em>'+a.latin+'</em></small><h2>'+a.name+'</h2><p>'+a.text+'</p>'+tag(i)
 return '<section id="'+a.id+'" data-index="'+i+'" data-depth="'+a.depth+'" class="frame '+(hero?'hero':i===3?'bottlenose':i%2===1?'reverse':'')+'"><div class="copy">'+copy+'</div>'+art+'</section>'
}
function threshold(z:number){
 const a=zones[z]
 return '<section class="frame crossing" data-depth="'+a.start+'" id="katman'+z+'"><div class="echo"><i></i><i></i><i></i><i></i></div><div class="copy"><small>0'+(z+1)+' / 05　 ·　'+format(a.start)+' m</small><h2><em>'+a.name+'</em></h2><p>'+a.text+'</p></div></section>'
}
export function page(){
 return markup().replace(/(<section [^>]+>)([\s\S]*?)<\/section>/g,'$1<div class="stage">$2</div></section>')
}
function markup(){
 let chapters=''
 animals.forEach((animal,i)=>{
   const z=zones.findIndex(a=>animal.depth>a.start&&animals[i-1]?.depth<a.start)
   if(z>0)chapters+=threshold(z)
   chapters+=chapter(animal,i)
 })
 return '<div id="first-light"><div class="rays"></div><div class="signal"></div><canvas aria-hidden="true"></canvas>'+
 '<div class="identity">'+logo+'PELAGOS</div>'+
 '<div class="soundings"><div class="legend"><span role="status">Okyanus yükleniyor</span><small aria-hidden="true"><b>01</b><span> / 04</span></small></div><div class="line"><i></i></div></div>'+
 '<button>Açılışı geç'+icon('M3 12h17m-6-6 6 6-6 6')+'</button></div>'+
 '<div class="ocean" aria-hidden="true"></div>'+
 instruments((chapters.match(/<section /g)??[]).length+sightings.length)+
 '<div id="sighting" hidden><div class="alternate"></div><button><span></span><b></b>'+plus+'</button></div>'+
 '<div id="relocation" hidden>Güney Okyanusu <i></i> Tropik Pasifik</div>'+
 panorama()+'<main>'+chapters+
 '<section class="frame crossing finish" data-depth="'+maxDepth+'" id="dip"><div class="echo"><i></i><i></i><i></i><i></i></div><div class="copy"><small>Mariana Çukuru　 /　 Pasifik Okyanusu</small><h2>10.935 <em>m</em></h2><h3>Challenger Derinliği</h3><p>Okyanusun bilinen en derin noktasındasın.</p><div class="endactions"><button id="return">'+down+'Yüzeye dön</button><button id="journal">Dalış günlüğü '+plus+'</button></div></div></section></main>'+
 '<dialog aria-labelledby="heading"><button class="close" aria-label="Kapat">'+icon('M5 5l14 14M5 19 19 5')+'</button><div id="paper"></div></dialog>'
}
