export const maxDepth = 10935
export const format = (depth:number) => Math.round(depth).toLocaleString('tr-TR')
export const zones = [
  {start:0, name:'Güneş ışığı', latin:'Epipelajik', text:'Yüzeye yakın sularda fitoplanktonlar güneş ışığıyla besin üretir. Derine indikçe ışık azalır.'},
  {start:200, name:'Alacakaranlık', latin:'Mezopelajik', text:'Gün ışığı hâlâ seçiliyor. Ama burada fotosentez için çok az ışık kalıyor.'},
  {start:1000, name:'Gece yarısı', latin:'Batipelajik', text:'Güneş ışığının ulaşamadığı bu suda, bir anlığına parlayan bir nokta canlı bir avcı olabilir.'},
  {start:4000, name:'Abisal bölge', latin:'Abissopelajik', text:'Yüzeyden kopan organik parçacıklar, kar taneleri gibi bu soğuk ve karanlık sulara çöker.'},
  {start:6000, name:'Hadal bölge', latin:'Hadopelajik', text:'Okyanus tabanındaki derin hendeklere iniyoruz. Buradaki basınç yüzeydekinin yüzlerce katı.'}
]
export const zoneAt = (m:number) => zones.findLastIndex(z=>m>=z.start)
export function zoneRange(i:number){
 const from=format(zones[i].start),next=zones[i+1]
 return next?from+'–'+format(next.start)+' m':from+' m ve ötesi'
}
export const zoneNote = 'Bu beş katman, su sütunundaki yaklaşık derinlik aralıklarını gösterir. Işığın ulaştığı derinlik suyun berraklığına göre değişir.'
export const noaa = 'https://oceanexplorer.noaa.gov/ocean-fact/light-distributed/'
export const endSource = 'https://oceanservice.noaa.gov/facts/oceandepth.html'
const mb = (slug:string) => 'https://www.mbari.org/animal/'+slug+'/'
const aq = (slug:string) => 'https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/'+slug
function animal(depth:number, id:string, name:string, latin:string, text:string, detail:string, url:string){
  return {depth,id,name,latin,text,detail,url}
}
import {sightings} from './sunlit'
export const chapters = [
  animal(0,'kambur','Kambur balina','Megaptera novaeangliae',
    'Kocaman gövdesi bir anlığına bütünüyle sudan çıkabiliyor. Ardından kilometrelerce öteden duyulabilen bir şapırtı geliyor.',
    'Göğüs yüzgeçleri vücut uzunluğunun yaklaşık üçte birine ulaşabiliyor. Araştırmacılar kuyruk yüzgecinin altındaki desenlerden bireyleri ayırt edebiliyor.',
    'https://www.fisheries.noaa.gov/species/humpback-whale'),
  animal(0,'albatros','Gezgin albatros','Diomedea exulans',
    'İki kanadının ucu arasındaki mesafe ortalama üç metreyi geçiyor.',
    'Uzun ve dar kanatlarıyla açık denizin üzerinde süzülüyor. Pembe gagası ve beyaz kanat altları, onu yakından tanımak için iki ipucu.',
    'https://animaldiversity.org/accounts/Diomedea_exulans/'),
  animal(0,'fok','Yengeç yiyen fok','Lobodon carcinophagus',
    'Bu fok, Antarktika çevresindeki deniz buzlarının üzerinde dinleniyor.',
    'Adı yanıltıcı. Başlıca besini kril denen küçük kabuklular. Girintili çıkıntılı dişlerini bir süzgeç gibi kullanarak onları sudan ayırıyor.',
    'https://www.antarctica.gov.au/about-antarctica/animals/seals/crabeater-seal/'),
  animal(1,'yunus','Kum saati yunusu','Lagenorhynchus cruciger',
    'Güney Okyanusu’nun soğuk sularında, sırt yüzgecinin altında birleşen iki beyaz leke görürsen bir kum saati yunusuna rastlamış olabilirsin.',
    'Yan tarafındaki beyaz desenler uzaktan bir kum saatini andırıyor. Bu tür, Antarktika’ya kadar uzanan sularda yaşıyor.',
    'https://utmsi.utexas.edu/science-and-the-sea/radio-program/hourglass-dolphins/'),
  animal(5,'benek','Balina köpekbalığı','Rhincodon typus',
    'Rotamız tropik sulara uzanıyor. Dünyanın en büyük balığı, sudan süzdüğü planktonlarla besleniyor.',
    'Geniş ağzından aldığı suyu solungaçlarından dışarı verirken planktonu süzüyor. Başının hemen arkasındaki beneklere bak. Araştırmacılar her bireyi kendine özgü bu desenle tanıyabiliyor.',
    'https://www.georgiaaquarium.org/animal/whale-shark/'),
  animal(24,'kaplumbaga','Yeşil deniz kaplumbağası','Chelonia mydas',
    'Tek nefesle deniz çayırlarına iniyor. Soluk almak için her seferinde yüzeye dönmesi gerek.',
    'Yeşil adını kabuğundan almıyor. Bu renk kabuğunun altındaki yağ dokusunda saklı. Yetişkinlerin beslenmesinde deniz çayırları ve algler önemli bir yer tutuyor.',aq('green-turtle')),
  animal(68,'manta','Dev manta','Mobula birostris',
    'Başının iki yanındaki küçük yüzgeçler açılıyor. Planktonla dolu su doğrudan ağzına akıyor.',
    'Dev mantanın kanat gibi kullandığı göğüs yüzgeçlerinin açıklığı yedi metreye yaklaşabiliyor. Onu bir kez daha görürsen karnındaki koyu lekelerden tanıyabilirsin.',
    'https://www.fisheries.noaa.gov/species/giant-manta-ray'),
  animal(146,'ay','Ay denizanası','Aurelia spp.',
    'Saydam çanın içindeki dört at nalını seçebiliyor musun? Bunlar denizanasının üreme organları.',
    'Çanını ritmik biçimde kasarak ilerliyor. Kenarındaki ince dokunaçlar küçük avları yakalıyor. Ağız kolları da bunları çanın ortasındaki ağza taşıyor.',aq('moon-jelly')),
  animal(310,'tarak','Kızıl karınlı taraklı','Lampocteis cruentiventer',
    'Gözlem ışığı hareketli kirpik sıralarına vurunca gökkuşağı renkleri beliriyor. Işığı yönlendirmek için suya dokun.',
    'Kırmızı ışık bu derinliğe neredeyse hiç ulaşmıyor. Karnı burada siyah görünüyor. Böylece yuttuğu ışık saçan avlar, içeriden onu ele veremiyor.',mb('bloody-belly-comb-jelly')),
  animal(615,'kubbe','Fıçı gözlü balık','Macropinna microstoma',
    'Burnunun üstündeki iki koyu nokta koku alma organı. Gerçek gözleri saydam kubbenin içinde, yeşil.',
    'Tüp biçimindeki gözlerini yukarı çevirip avının siluetini arıyor. Yaklaşınca gözlerini öne doğru döndürerek yemeğini ağzına kadar izleyebiliyor.',mb('barreleye-fish')),
  animal(840,'vampir','Vampir kalamar','Vampyroteuthis infernalis',
    'İnce iplikleriyle deniz karını topluyor. Suya dokun ve kollarının uçlarındaki mavi ışığı izle.',
    'Bu besin yağışına deniz karı deniyor. Vampir kalamar, topladığı parçaları mukusla bir araya getirip ağzına taşıyor. Kollarını tersine çevirdiğinde aralarındaki zar onu bir pelerin gibi sarıyor.',mb('vampire-squid')),
  animal(1130,'engerek','Pasifik engerek balığı','Chauliodus macouni',
    'Çenesi kapandığında bile uzun dişleri dışarıda kalıyor. Alt çenedeki en büyük dişler gözlerine kadar uzanıyor.',
    'Karnı boyunca sıralanan ışık organlarına fotofor deniyor. Bu küçük ışıklar yukarıdan süzülen zayıf ışıkla eşleştiğinde, alttan bakan bir avcı balığın siluetini seçmekte zorlanıyor.',mb('pacific-viperfish')),
  animal(1460,'yutucu','Kamçı kuyruklu yılan balığı','Saccopharynx lavenbergi',
    'Kuyruğu bir ip gibi inceliyor. Gövdesinin diğer ucunda olağanüstü geniş açılan bir ağız var.',
    'Burada bir sonraki öğünün ne zaman geleceği belirsiz. Genişleyebilen çeneleri ve midesi, karşılaştığı iri bir avı bütün olarak yutmasına olanak tanıyor.',mb('whiptail-gulper-eel')),
  animal(1900,'kizil','Büyük kırmızı denizanası','Tiburonia granrojo',
    'Koyu kırmızı çanın altında kalın, kısa kollar var. Bildiğimiz uzun, ince dokunaçların hiçbiri görünmüyor.',
    'Bir metreye varan genişliğiyle karanlıkta dolaşıyor. Denizaltı robotlarının görüntüleri, kırılgan gövdesini doğal biçimiyle inceleme fırsatı veriyor.',mb('big-red-jelly')),
  animal(2210,'fener','Derin deniz fener balığı','Lophiiformes',
    'Karanlıkta küçük bir ışık sallanıyor. Hemen gerisinde sıra sıra sivri dişler bekliyor.',
    'Pek çok derin deniz fener balığı türünde dişilerin başından bir olta uzanıyor. Ucundaki ışık organında yaşayan bakteriler, avı yakına çeken parıltıyı üretiyor.',mb('deep-sea-anglerfish')),
  animal(2800,'ahtapot','Siğilli ahtapot','Graneledone spp.',
    'Bir dişi, aynı kaya çıkıntısında yumurtalarını dört buçuk yıl boyunca korurken gözlendi.',
    'Monterey Kanyonu’nda takip edilen anne, yumurtalara taze su ulaştırdı ve onları avcılardan korudu. Araştırmacılar ziyaretlerinde onun yemek yediğini hiç görmedi.',mb('warty-deep-sea-octopus')),
  animal(3770,'morina','Dev gelincik balığı','Spectrunculus grandis',
    'Dibe ulaşan bir balina leşi, çevredeki canlılar için dev bir besin kaynağına dönüşüyor.',
    'Bu iri dip balığı, balina kalıntılarının çevresinde gözlenen ziyaretçilerden biri. Sırtı boyunca uzanan yüzgeci ve sivrilen kuyruğu, dipteki siluetini ele veriyor.',mb('giant-cusk-eel')),
  animal(4810,'hiyar','Deniz domuzu','Scotoplanes spp.',
    'Pembe tüp ayaklarıyla yumuşak çamurun üzerinde ilerleyen bu canlı, bir deniz hıyarı.',
    'Ağzının etrafındaki küçük uzantılarla zemini tarıyor. Yüzeyden binlerce metre aşağıya çöken organik parçaları topluyor. Besinin bol olduğu noktalarda kalabalık gruplar oluşturabiliyor.',mb('sea-pig')),
  animal(5850,'hayalet','Dev hayalet denizanası','Stygiomedusa gigantea',
    'Dört geniş şerit karanlıkta geriye doğru süzülüyor. Bu ağız kolları on metreyi aşabiliyor.',
    'Çanı bir metreden daha geniş olabiliyor. Bir araştırma robotu, bu devin kolları arasında yüzen küçük bir balığı da görüntüledi. Açık suda bu, nadir bir sığınak olabilir.',mb('giant-phantom-jelly')),
  animal(7500,'salyangoz','Mariana salyangoz balığı','Pseudoliparis swirei',
    'İnce derisinin altından iç organları seçiliyor. Bu derinlikte hâlâ bir balıkla karşılaşabiliyoruz.',
    'Mariana Çukuru’nda yaklaşık sekiz kilometre derinliğe kadar örnekleri toplandı. Yumuşak görünümlü bu balık, burada bol bulunan küçük kabuklularla besleniyor.',
    'https://www.hawaii.edu/news/article.php?aId=8954'),
  animal(9750,'amfipot','Hendek amfipodu','Hirondellea gigas',
    'Balıkların izini çok geride bıraktık. Bu küçük kabuklu, çukurun en derin noktalarına kadar inebiliyor.',
    'Challenger Derinliği’nden toplanan örneklerde bitkisel selülozu parçalayabilen bir enzim bulundu. Karadan buraya kadar taşınan bitki kalıntıları bile bir öğüne dönüşebiliyor.',
    'https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0042727')
]
// Preserve photo and scene identifiers while the atlas is ordered by depth.
export const animals=[...chapters,...sightings]
export const depthOrder=animals.map((_,i)=>i).sort((a,b)=>animals[a].depth-animals[b].depth)
export const limits = 'Dalış, farklı okyanuslardaki canlıları tek bir rotada buluşturuyor. Durak derinlikleri temsilî, çizimlerin boyutları ölçekli değil. Duraklar arasındaki mesafeler okunabilirlik için değişiyor.'
