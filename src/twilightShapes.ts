// Loft profiles and field-guide markings for the twilight zone.
import type {Ring,Fin} from './fieldShapes'
const many=(n:number,fn:(k:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const lamp=(x:number,y:number,r:number,color='95fff5')=>`<circle cx="${x}" cy="${y}" r="${r*2.7}" fill="#${color}" opacity=".16"/><circle cx="${x}" cy="${y}" r="${r}" fill="#${color}"/>`
export function colonyPlate(id:string){
 const wrap=(s:string)=>'<svg xmlns="http://www.w3.org/2000/svg" width="700" height="448" viewBox="0 0 1000 640">'+s+'</svg>'
 if(id==='sifon')return wrap(many(41,j=>{
  const x=82+j*21,y=272+99*Math.sin(j*.161)
  return `<g transform="translate(${x} ${y})"><path d="M0 0q-41 83 17 131t-12 82" stroke="#91e9ff" stroke-width="2" opacity=".53" fill="none"/><ellipse cx="0" cy="0" rx="18" ry="31" fill="#73ccef" fill-opacity=".31" stroke="#b2edfa" stroke-width="2"/>${lamp(0,-7,6)}</g>`
 }))
 if(id==='tac')return wrap(many(26,j=>{
  const x=500+259*Math.cos(j*2*Math.PI/26)
  return `<path d="M${x} 262q-48 89 -5 154t-27 ${j===15?196:90}" stroke="#f37a62" stroke-width="3" opacity=".65" fill="none"/>`
 })+'<path d="M225 248C240 4 760 4 775 248Q513 474 225 248Z" fill="#b63231"/><ellipse cx="500" cy="241" rx="238" ry="91" fill="#551b33" stroke="#ec8167" stroke-width="23"/>'+many(29,j=>lamp(500+260*Math.cos(j*.217),241+101*Math.sin(j*.217),j%8<4?9:5,j%8<4?'60eaff':'ffac8d')))
}
export function twilightShape(id:string){
 const fins:Fin[]=[]
 const fan=(rows:Ring[],color:string)=>fins.push({rows,color})
 let body:Ring[]=[],pattern=''
 let eyeX=193,eyeY=282,eye=23,back='142636',side='456281',belly='aec8d8'
 if(id==='tomopteris'){
  back='5f96b1';side='bce6e6';belly='5893b1';eyeX=156;eyeY=316;eye=5
  for(let k=0;k<27;k++){
   const x=120+k*30,z=k/26,h=40*(1-z*z)+3
   body.push([x,320,h,h*.69])
   if(k===26)continue
   for(const s of [-1,1]){
    const d=(1-z*.66)*s
    fan([[x,320+15*d,10,0],[x+26,320+75*d,45*Math.abs(d),16],[x+68,320+134*d,19*Math.abs(d),29],[x+91,320+142*d,1,33]],'9adfe6')
    pattern+=lamp(x+12,320+d*24,4,'fff092')
   }
  }
  for(const s of [-1,1])fan([[149,313,6,0],[85,320+36*s,4,31],[30,320+91*s,2,63]],'ebfdff')
 }else if(id==='cilek'){
  back='8b1e36';side='db4d54';belly='ff9976';eyeX=356;eyeY=264;eye=68
  body=[[213,320,23,21],[302,312,100,87],[365,305,119,105],[455,314,107,102],[501,312,153,111],[634,314,164,125],[772,317,117,89],[885,320,7,8]]
  for(let j=0;j<10;j++){
   const d=(j-4.5)*21
   fan([[313,319+d*.81,22,42*Math.sin(j*2)],[226,322+d,24,62*Math.sin(j*2)],[141,311+1.14*d,12,67*Math.sin(j*2)],[j===2||j===7?11:77,320+1.58*d,2,51*Math.sin(j)]],'d55566')
  }
  for(const sign of [-1,1])fan([[633,319+sign*76,36,0],[746,317+sign*155,87,0],[840,316+sign*94,81,0],[887,313,2,0]],'b13d5c')
  pattern=many(7,j=>many(13,k=>lamp(448+33*k+(j%2)*16,193+j*39+8*Math.cos(k),5,'fdd8ad')))
 }else{
  const axe=id==='balta',dragon=id==='ejder',fang=id==='disli',tiny=id==='kil'
  const h=axe?162:dragon||tiny?56:fang?147:110
  eye=axe?45:fang?19:tiny?13:dragon?14:40
  eyeX=axe?210:fang?270:149;eyeY=axe?211:fang?247:dragon||tiny?297:279
  if(axe){back='2d4b64';side='caf2fc';belly='637995'}
  if(dragon||fang||tiny){back='182230';side=fang?'625058':'272c41';belly='50627a'}
  body=[[64,axe?282:325,9,5],[135,312,.61*h,.38*h],[232,305,h,.49*h],[350,312,h,.51*h],
   [460,313,h*.89,h*.42],[axe?497:600,310,h*(axe?.26:.66),.31*h],[726,310,.26*h,.22*h],[802,312,15,12],[830,312,6,5]]
  for(const d of [-1,1]){
   fan([[795,312+5*d,13,0],[853,312+36*d,36,0],[910,312+67*d,32,0],[956,312+110*d,2,0]],back)
   fan([[339,330,12,.39*h*d],[394,359,22,.77*h*d],[499,422,1,1.03*h*d]],side)
  }
  const fx=dragon?586:386
  fan([[fx,306-h*.63,15,0],[fx+39,254-h*.82,47,0],[fx+145,310-h*.42,5,0]],side)
  if(dragon||fang){
   pattern='<path d="M52 319Q181 295 321 346Q161 421 55 356Z" fill="#090f21"/>'
   for(let i=0;i<8;i++){
    const x=89+i*24
    const y=fang&&i===1?242:298+9*(i%3)
    pattern+=`<path d="M${x} 367l12 3L${x+13} ${y}Z" fill="#e1e5c4"/>`
   }
   if(dragon)fan([[119,353,3,0],[163,446,4,15],[240,511,4,31],[323,497,5,40],[344,491,17,41],[363,492,2,41]],'79dce8')
  }
  if(!fang)pattern+=many(18,j=>lamp(197+30*j,310+h*.68*(axe&&j>9?.17:1-j*j/366),6))
 }
 return {body,fins,pattern,eyeX,eyeY,eye,back,side,belly}
}
