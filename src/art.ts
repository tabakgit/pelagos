import {p,line,oval,seq,random,n,paint as c,mask,frame,grad,motion,move,eye,glow,g} from './paint'
import {illustration} from './fieldShapes'
import {sightings} from './sunlit'
import {surfaceDrawing} from './horizon'


function turtle(){
 const r=random(7)
 const shell='M292 317Q378 162 563 175Q749 177 858 314Q693 421 386 382Z'
 const head='M143 353Q113 381 87 354Q64 304 116 265Q186 214 268 276L345 302L286 380Q227 335 143 353Z'
 const fin='M386 327C331 337 325 409 219 540Q187 594 262 558C345 523 452 433 466 362Z'
 const far='M377 287C263 246 249 123 105 92Q160 189 159 211L273 323Z'
 const tile='<pattern id="_tile" width="65" height="52" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">'+p('M1 5L19 1L31 21Q22 37 3 30ZM23 1L57 3L49 21L35 21ZM60 4L64 30L52 23ZM2 34L30 29L22 51L2 48ZM35 25L62 32L61 47L26 51Z','#193938','opacity=".78"')+'</pattern>'
 const flipper=(d:string)=>p(d,c('f'))+p(d,c('tile'))
 return grad('f','f2d49a b49b62 519e8b 156378','d')+grad('s','cfdc76 988541 654831 1e4039 042435')+grad('belly','f8d5a5 76a995 25697b')+tile+
 motion(flipper(far),'flap',346,273,-2)+flipper('M684 330Q855 350 937 418Q801 423 687 366Z')+
 p('M235 309Q309 495 674 405L828 318Z',c('belly'))+
 p(head,c('f'))+p(head,c('tile'),'opacity=".86"')+
 p('M83 323Q147 317 163 324L238 351Q178 343 137 358Q79 392 83 323Z',c('belly'))+
 line('M83 333Q126 344 170 325','#153033',5)+eye(140,287,15,'dfb054')+oval(87,306,4,6,'#0a2a32')+
 p(shell,c('s'))+mask('scutes',shell,seq(130,i=>line('M'+n(300+r()*530)+' '+n(175+r()*178)+'l'+n(5+r()*20)+' '+n(r()*39),'#edd381',i%7,.19))+
 line('M388 163L392 245L476 281L581 252L575 163M581 252L667 275L726 236L714 188M373 420L379 367L475 326L492 418M475 326L476 281M598 410L610 342L667 275M610 342L728 353L773 306L726 236M312 319L392 245M772 306L863 320','#eed492',5,.7))+
 line('M298 316Q521 462 855 316','#e2c580',12)+
 motion(flipper(fin)+line('M388 335C329 372 323 425 220 541','#ead9b6',4),'flap',411,354)
}
function manta(){
 const wing='M275 310C420 186 664 46 857 39C695 151 739 303 631 341L514 370Z'
 const near='M323 352C411 396 492 567 873 603Q764 560 701 422Q652 356 620 326Z'
 return grad('w','85dfdf 3681ab 112c4b 0b1b39 126597')+grad('b','57b4ce 0a3457 04142b 020e22 35799a')+
 line('M582 327Q825 307 986 362','#185276',5)+
 motion(p(wing,c('w'))+line('M291 301Q670 38 856 39','#88dbf6',6),'flap',497,295)+
 p('M93 241C138 245 153 291 220 252Q360 194 472 244Q578 273 670 326Q544 361 418 393Q246 439 173 362Q152 347 115 399Q114 330 151 320Q160 280 93 241',c('b'))+
 p('M173 357Q261 429 398 352Q496 324 621 337Q254 507 173 357','#98cbd2')+
 p('M167 321Q140 286 96 243Q161 265 183 287Q195 343 154 365Z','#04152d')+
 line('M149 337Q206 346 197 289','#67bed0',6)+eye(237,323,9)+
 seq(5,i=>line('M'+(250+i*17)+' 362q2 15 16 24','#061c32',5))+
 motion(p(near,c('b'))+p('M374 380Q571 467 777 578Q551 562 374 380','#4084a3','opacity=".5"')+line('M324 353C412 397 493 568 873 603','#bbebe4',6),'flap',495,363,-2)
}
function jelly(kind:string){
 const moon=kind==='ay', ghost=kind==='hayalet'
 const palette=moon?'c5fffb.8 7ebaea.7 4482d8.38 b7a2ff.62':ghost?'b49ea0 74455c 402b47 140e29':'ffb880 f03f32 a91729 540720'
 const bright=moon?'#99f1ff':ghost?'#c38998':'#ff6547'
 const top='M246 274C244 -37 748 -35 756 274Q751 339 489 336Q264 333 246 274Z'
 const arms=ghost?seq(4,i=>motion(move(
  p('M-40 0Q-84 63 53 126C187 191 -30 208 36 295Q61 331 93 314Q69 322 53 283C24 220 222 182 74 104Q-15 53 28 0Z',c('ribbon'))+
  line('M-36 0Q-80 63 55 126C188 191 -29 209 37 294','#cf807c',3,.65),'translate('+(311+i*112)+' 284) scale('+[1,-.65,1,1][i]+' '+[.86,1.04,.95,.71][i]+')'),'trail',311+i*112,284,-i)):
 seq(moon?28:12,i=>{
 const x=305+i*(moon?14:34),h=moon?183+Math.cos(i*23)*65:93+39*Math.sin(i*15)
 const d='M'+x+' 291q-60 43 1 '+n(h*.45)+'t-6 '+n(h*.55)
 return motion(line(d,bright,moon?1.6:25,.67)+line(d,'#ffccc5',moon?.5:7,.53,'stroke-dasharray="4 9"'),'trail',x,290,-i*.72)
 })
 const center=moon?seq(4,i=>move(line('M479 195Q396 133 501 117Q600 131 520 195','#fad8ff',16,.77),'rotate('+i*90+' 500 214)')):''
 return grad('cap',palette)+grad('ribbon','371631 cf7466 511d30 140f22','d')+
 motion(oval(500,275,255,64,'#360d40',.45)+arms+
 p(top,c('cap'))+seq(17,i=>line('M498 43Q'+(144+i*44)+' 92 '+(247+i*31)+' '+n(271+62*Math.sin(i*Math.PI/16)),bright,3,.34))+
 line('M247 265Q258 328 495 334T755 269',bright,8,.84)+
 center+line('M295 141Q387 11 554 47','#ffede9',6,.54)+seq(55,i=>oval(500+Math.sin(i*32)*191,100+i%8*27,2+i%5,2+i%5,'#f6cdff',.25)),'pulse',500,42)
}
function comb(){
 const col=['#fd636b','#ffbd60','#fcf492','#2bffba','#17ecff','#6996ff','#df76ff']
 const d='M495 52Q733 -3 740 225Q746 392 571 573Q506 654 409 551Q196 269 285 127Q343 24 495 52Z'
 return grad('ruby','ff8846 9b0a20 480625 871d45.7','r')+
 p(d,c('ruby'))+oval(495,343,92,146,'#d8222d',.6)+
 seq(8,i=>{const f=(i-3.5)*62
 return g(seq(38,j=>{
 const t=j/37, x=505+f*Math.sin(.31+3*t)*(1.25-.47*t), y=60+533*t
 return line('M'+n(x-8)+' '+n(y)+'l16 -5',col[(j+i*3)%7],7)
 }),'class="flicker" style="animation-delay:-'+i*.38+'s"')})+
 line(d,'#ff9973',4,.6)
}
function vampire(){
 const rays=seq(8,i=>motion(move(p('M0 0Q-52 76 -20 169Q-10 210 1 229Q21 181 30 0Z',c('arm'))+line('M0 15Q-42 124 1 229','#ffae75',5,.8)+glow(1,229,42),'translate('+(401+i*28)+' 333) rotate('+((i-3.5)*17)+')'),'trail',401+i*28,333,-i))
 return grad('arm','64112a d8322f 6f0b26 250e2c')+grad('head','ffb96b d73627 670c21 280f2e','d')+
 line('M421 344C76 296 319 545 29 588M579 344C946 262 633 520 976 573','#ffa89c',2)+
 motion(p('M418 200Q312 212 301 97Q395 48 435 127ZM565 201Q709 178 706 78Q625 69 563 131Z',c('head')),'flap',477,150)+
 p('M388 272Q333 86 472 38Q670 47 608 278L611 363L390 365Z',c('head'))+rays+
 oval(495,319,136,65,c('head'))+eye(406,291,39,'48dfff')+eye(585,284,37,'48dfff')+
 seq(13,i=>oval(406+i*14,210+34*Math.sin(i*56),4,4,'#ff9673',.67))
}
function fish(id:string){
 const dome=id==='kubbe', eel=id==='yutucu', pale=id==='salyangoz', snake=id==='engerek', lure=id==='fener'
 const r=random(5443)
 const shape=dome?'M158 338Q210 207 376 175Q528 146 732 277L822 266L822 348Q635 406 456 462Q221 479 158 338Z':
  snake?'M127 242Q362 144 745 286L848 303L830 342Q595 339 406 410Q195 459 127 242Z':
  eel?'M74 193Q201 126 362 243C548 377 773 71 925 354Q790 210 643 307Q539 388 345 384Q263 411 74 193Z':
  pale?'M85 328Q68 139 271 134Q473 123 584 249C738 353 861 322 930 275C920 370 820 524 527 404Q151 549 85 328Z':
  lure?'M157 275C248 64 550 74 654 265Q697 308 773 287L794 342Q736 338 659 428Q364 644 157 275Z':
  'M78 303Q184 102 501 241Q700 339 943 273Q800 415 534 419Q131 509 78 303Z'
 const skin=dome?'9bc5ce 41657a 192736 15264a 354e62':snake?'526280 193753 3c7097 70b4cb 0c1e3a':pale?'fff1df f0baca ca8199 fdbab9 fff6d9':lure?'897377 4d3145 271932 140d1d 56314b':eel?'906281 432041 271539 110c26':'e8c9a7 a68578 735a62 957585 f3cea7'
 const fin=motion(p('M728 306Q825 256 907 197Q926 272 889 318Q927 359 919 416Q839 369 745 333Z',c('skin'))+
 seq(12,i=>line('M774 318L900 '+(223+i*15),'#e8fafa',1.5,.3)),'rudder',756,309)
 const frill=p('M294 224Q381 96 575 202Q790 287 959 202Q933 381 716 425Q591 445 440 428L538 391L782 331L536 285Z',c('skin'),'opacity=".76"')+
 seq(34,i=>line('M'+(366+i*17)+' 272l38 '+n(-90+60*Math.sin(i/11)),'#e8ffff',1.3,.35))
 const markings=mask('spots',shape,seq(130,()=>oval(r()*735+107,r()*332+123,2+r()*6,2+r()*5,pale?'#fff5e2':'#040924',n(r()*.35))))
 const mouth=snake||lure||eel
 const openJaw=move(p('M124 218Q209 288 344 298Q257 465 92 456Q198 379 124 218Z','#07081a')+
 line('M131 221Q201 274 337 303Q218 479 87 454','#bc8393',13)+
 (eel?'':seq(13,i=>p('M'+(134+i*14)+' '+n(230+7*i-i*i*.13)+'l'+(8-i*2)+' '+n(r()*48+27)+'l6 -'+n(r()*45+25)+'Z','#ffe4c9')+p('M'+(111+i*14)+' '+n(452-i*i*.54)+'l'+(16-i)+' -'+n(28+r()*61)+'l-3 '+n(34+r()*32)+'Z','#b4deeb'))),
 eel?'translate(-76 -56) scale(1.28 1.12)':lure?'translate(19 56) scale(1 .92)':'translate(0 20)')
 const optic=dome?p('M145 329Q74 73 378 137Q448 205 386 314L309 371Z',c('glass'),'stroke="#80ebfa" stroke-width="4"')+
 seq(2,i=>move(p('M-44 0Q-47 132 3 138Q56 108 45 0Z',c('green'))+oval(0,0,44,36,'#9aff56')+oval(-6,-6,32,27,'#35a741')+oval(-13,-13,14,6,'#ddffbe'),'translate('+(222+i*107)+' '+(207-i*12)+') rotate(-8)'))+
 line('M156 210Q192 125 325 137','#d7fcff',9,.7)+oval(163,308,16,12,'#04111f'):
 eye(lure?268:eel?168:212,lure?204:eel?200:246,lure?24:eel?12:pale?15:28,lure?'ffaa6c':'b6e2dc')
 const lamp=motion(line('M418 148C345 -5 83 -25 85 204','#a6798a',9)+line('M410 140C340 -6 88 -20 88 204','#bbf7ff',2)+motion(glow(85,198,144),'flicker',85,198),'trail',414,145)
 return grad('skin',skin)+grad('glass','72ffff.06 88fcff.22 97eaff.55','r')+grad('green','446843 1c3140 163240','h')+
 (pale?p('M337 173Q555 119 652 212T957 216Q951 358 875 356L621 359Z',c('skin'),'opacity=".52"'):id==='morina'?frill:eel?'':fin)+(lure?lamp:'')+
 (snake?line('M435 219Q401 23 288 60','#91bed0',4)+glow(288,60,38):'')+
 p(shape,c('skin'))+markings+
 (mouth?openJaw:line(dome?'M157 335Q177 345 226 339':'M85 328Q129 337 194 321','#341432',6))+
 (snake?seq(19,i=>glow(377+i*22,402-65*Math.sin(i/12),19)):'')+
 optic+motion(p('M408 301Q525 245 622 368Q546 455 408 301Z',c('skin'),'opacity=".87"')+seq(12,i=>line('M415 303L'+(504+i*10)+' '+(302+i*7),'#fff',2,.23)),'flap',411,302)
}
function octopus(){
 const r=random(39)
 const arms=['M394 333C336 567 24 180 67 429Q85 504 171 452','M410 326C267 523 250 218 121 353Q48 419 180 431','M425 368C369 683 62 439 209 396','M511 360C523 588 251 429 389 588','M542 363C673 596 540 542 464 594','M557 337C746 694 947 355 775 416','M560 323C866 364 865 622 938 431','M571 328C744 453 915 163 938 305Q949 411 822 369']
 return grad('rust','ffd19e e77747 902538 47112d','d')+
 arms.map((d,i)=>motion(line(d,'#56132f',56)+line(d,c('rust'),49)+line(d,'#ffbd8a',14,.86,'stroke-dasharray="1 22"')+line(d,'#993637',6,.86,'stroke-dasharray="1 22"'),'trail',470,342,-i)).join('')+
 p('M388 245Q302 33 509 32Q699 47 611 245Q687 362 541 409Q427 446 362 338Z',c('rust'))+
 seq(81,()=>oval(412+r()*175,73+r()*172,3+r()*6,3+r()*6,'#ffce89',n(r()*.6)))+
 seq(2,i=>move(oval(0,0,48,46,c('rust'))+oval(0,0,38,26,'#f2aa47')+oval(0,0,31,9,'#1a0e1b')+oval(-12,-6,8,3,'#fff'),'translate('+(386+i*218)+' 271)'))
}
function pig(){
 return grad('rose','fcd4bc ef93a3 ca647f 683658','d')+
 motion(p('M325 274Q208 37 349 104Q288 110 371 232',c('rose')),'trail',350,255)+
 p('M607 198Q702 29 774 122Q699 96 675 259Z',c('rose'))+
 seq(7,i=>move(p('M0 0Q25 77 -19 122Q-31 140 22 134Q82 85 58 -16',c('rose')),'translate('+(210+i*91)+' '+n(339+42*Math.sin(i*.54))+')'))+
 oval(503,300,324,149,c('rose'))+seq(39,i=>oval(296+(i*123)%397,195+(i*79)%192,7,4,'#ffe4c7',.29))+
 seq(9,i=>motion(line('M204 333Q78 '+(226+i*28)+' '+(85+i*11)+' '+(316+i*23),'#ffa9ae',13),'trail',204,333,-i))
}
function amphipod(){
 return grad('armor','fff2cf f8be96 b4605c 643d57','d')+
 line('M236 197Q14 48 47 378T186 520M258 226Q47 54 39 278','#ffd6a9',5)+
 seq(9,i=>move(motion(line('M41 192L'+(98-i*12)+' 288L-25 357L-32 407','#da8b78',12)+line('M41 192L'+(98-i*12)+' 288L-25 357L-32 407','#ffdbac',4),'trail',42,197,-i),'translate('+(226+i*59)+' '+n(60-30*Math.sin(i*.5))+')'))+
 seq(12,i=>move(p('M0 0Q75 -48 127 17L90 167Q36 208 2 169Z',c('armor'),'stroke="#8c5557" stroke-width="3"')+line('M12 16Q64 -24 105 12','#ffefd6',6),'translate('+n(209+i*54)+' '+n(164+Math.pow(i-4,2)*3.5)+') rotate('+(-28+i*7)+') scale('+n(1.25-i*.045)+')'))+
 p('M277 147Q114 147 169 316L225 368L310 307Z',c('armor'))+eye(213,225,22,'ffce77')+
 motion(p('M807 390Q974 412 926 559L852 456L837 587L767 409Z',c('armor')),'rudder',812,400)
}
export function draw(id:string):string{
 if(sightings.some(a=>a.id===id))return illustration(id)
 if(['kambur','albatros','fok','yunus'].includes(id))return surfaceDrawing(id,'plate')
 if(id==='benek')return ''
 const art=id==='kaplumbaga'?turtle():id==='manta'?manta():['ay','kizil','hayalet'].includes(id)?jelly(id):id==='tarak'?comb():id==='vampir'?vampire():id==='ahtapot'?octopus():id==='hiyar'?pig():id==='amfipot'?amphipod():fish(id)
 return frame(id,art)
}
