// Each Wikimedia file keeps its own license. Web builds request the image on opening the entry.
const photos=[
  [
    "Abe Khao Lak",
    "by-sa/4.0",
    "Similan_Dive_Center_-_great_whale_shark.jpg",
    ""
  ],
  [
    "Charles J. Sharp / Sharp Photography",
    "by-sa/4.0",
    "Green_sea_turtle_(Chelonia_mydas)_Moorea.jpg",
    ""
  ],
  [
    "jon hanson",
    "by-sa/2.0",
    "Manta_birostris-Thailand4.jpg",
    ""
  ],
  [
    "Luc Viatour / https://Lucnix.be",
    "by-sa/3.0",
    "Aurelia_aurita_(Cnidaria)_Luc_Viatour.jpg",
    ""
  ],
  [
    "Ryan Schwark",
    "zero/1.0",
    "Lampocteis_at_the_Monterey_Bay_Aquarium.jpg",
    ""
  ],
  [
    "NOAA",
    null,
    "Barreleye-fish_GoK.jpg",
    "Aynı familyadan bir örnek · Opisthoproctidae"
  ],
  null,
  [
    "David Csepp, NMFS / NOAA",
    null,
    "Head_of_a_pacific_Viperfish_4037.jpg",
    "Baş ve dişler"
  ],
  null,
  null,
  [
    "Emőke Dénes",
    "by-sa/4.0",
    "Hal_-_Melanocetus_johnsonii_-_4.jpg",
    "Müze modeli · Melanocetus johnsonii"
  ],
  null,
  null,
  [
    "Lindberg",
    null,
    "Scotoplanes_globosa1.jpg",
    "Tarihî çizim · Scotoplanes globosa"
  ],
  null,
  [
    "M. E. Gerringer, T. D. Linley, A. J. Jamieson, E. Goetze, J. C. Drazen",
    "by/3.0",
    "Pseudoliparis_swirei.png",
    ""
  ],
  [
    "Daiju Azuma",
    "by-sa/2.5",
    "Hirondellea_gigas.jpg",
    ""
  ]
]
declare global{interface Window{pelagosPhotos?:string[]}}
export function archive(i:number,name:string){
 const row=photos[i]
 if(!row)return ''
 const [author,code,file,note]=row
 const url=window.pelagosPhotos?.[i]||'./species/'+i+'.webp'
 const link=(to:string,text:string)=>'<a target="_blank" rel="noopener noreferrer" href="'+to+'">'+text+'</a>'
 const rights=code?link('https://creativecommons.org/'+(code.startsWith('zero')?'publicdomain/':'licenses/')+code+'/',code.startsWith('zero')?'CC0':'CC '+code.toUpperCase().replace('/',' ')):'Kamu malı'
 return '<figure><div class="window"><img draggable="false" src="'+url+'" alt="'+(note||name)+'"></div><figcaption>'+(note?note+'<br>':'')+
 link('https://commons.wikimedia.org/wiki/File:'+file,author!)+' · '+rights+' · WebP, yeniden boyutlandırıldı</figcaption></figure>'
}
