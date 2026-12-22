# PELAGOS · Derin Mavi

**PELAGOS**, deniz yüzeyinden Mariana Çukuru’ndaki Challenger Derinliği’ne kadar uzanan etkileşimli bir okyanus keşfi. Sayfayı aşağı kaydırdıkça kamera suya dalar. Gün ışığı azalır, mercan resifleri yerini açık denize bırakır ve karanlıkta kendi ışığını üreten canlılar görünür.

Final projemde amacım, derinlik ile ışık arasındaki ilişkiyi ve farklı canlıların bu koşullara nasıl uyum sağladığını tek bir dalış boyunca göstermekti.

**10.935 metre** · **5 derinlik bölgesi** · **59 canlı kaydı**

## Nasıl keşfedilir?

1. **Dalışa başla** düğmesine bas veya sayfayı kaydır. Alttaki derinlik çizgisinden istediğin durağa geçebilirsin.
2. **24 metrede** yeşil deniz kaplumbağasını izle. Resifteki balıklara dokunduğunda sürünün nasıl dağıldığına bak.
3. **200 metreden sonra** ışığın azalışını takip et. **2.210 metrede** fener balığının avını nasıl çektiğini incele.
4. **Tür atlası** üzerinden bir canlıyı Türkçe veya bilimsel adıyla ara. **Yakından incele** ekranında görüntüyü büyütebilir, hareketi durdurabilir ve bilgi kaynağına ulaşabilirsin.
5. **Dalış günlüğü** ile karşılaştığın canlıların listesini metin dosyası olarak indirebilirsin.

Ses başlangıçta kapalıdır. Üst menüden açabilir, hareketi durdurabilir veya arayüzü gizleyebilirsin.

## Nasıl çalışıyor?

| Teknoloji | Projedeki görevi |
| --- | --- |
| HTML ve CSS | Sayfa düzeni, tür atlası ve farklı ekran boyutlarına uyum |
| TypeScript | Kaydırma konumunu kamera hareketine, derinliğe ve canlı karşılaşmalarına bağlama |
| Three.js ve WebGL 2 | Deniz yüzeyini, buz kütlelerini ve su altı sahnelerini gerçek zamanlı çizme |
| GLSL | Dalga hareketi, ışığın su içinde saçılması, mercekte kırılma ve biyolüminesans |
| Web Audio API | Derinliğe göre değişen ortam sesleri, su ve sonar efektleri |
| Vite | Geliştirme sunucusu ve dağıtım dosyalarının oluşturulması |

Dalış ve tür atlası aynı 3B sahneyi paylaşır. Üç yüzey canlısı çizimle gösterilir. Bazı kayıtlarda ayrıca kaynak ve lisans bilgisiyle birlikte bir arşiv görseli bulunur.

## Bilgisayarda çalıştırma

Teslim paketini kullanıyorsan ZIP dosyasını bir klasöre çıkar ve **PELAGOS.html** dosyasını güncel bir tarayıcıda aç. Bu sürüm internet bağlantısı olmadan çalışır. Kaynak bağlantılarını ziyaret etmek için internet gerekir.

GitHub’dan indirdiğin kaynak kodu çalıştırmak için Node.js 22 veya üzeri ve npm kullan. Proje klasöründe şu komutları çalıştır.

```sh
npm ci
npm run dev
```

Terminalde gösterilen yerel adresi aç. 3B sahneler için WebGL 2 ve donanım hızlandırması önerilir. WebGL 2 desteklenmediğinde daha sade bir görünüm sunulur.

### Derleme ve kontrol

```sh
npm run build
npm run preview
```

Derleme sırasında TypeScript denetlenir. Web sürümü `dist/` klasörüne, çevrimdışı sürüm ise hem proje köküne hem de `dist/` içine `PELAGOS.html` adıyla yazılır. Bu çıktılar depoya eklenmez. İsteğe bağlı olarak derlemeden sonra `npm run audit` ile yerel Chrome üzerinden Lighthouse raporları oluşturulabilir.

## Kod nerede?

| Dosya veya klasör | İçerik |
| --- | --- |
| [src/main.ts](src/main.ts) | Dalış rotası, kaydırma ve kullanıcı etkileşimleri |
| [src/polar.ts](src/polar.ts) | Kamera, çizim döngüsü ve 3B sahnelerin yönetimi |
| [src/swell.ts](src/swell.ts) ve [src/immersion.ts](src/immersion.ts) | Dalgalar ve kameranın suya girişi |
| [src/dive.ts](src/dive.ts) | Su altı sahneleri ve canlıların hareketleri |
| [src/data.ts](src/data.ts) ve [src/sunlit.ts](src/sunlit.ts) | Canlı bilgileri, derinlikler ve bilimsel kaynaklar |
| [src/fieldGuide.ts](src/fieldGuide.ts) | Tür atlası ve yakın inceleme ekranı |
| [public/species/](public/species/) | Arşiv görselleri |
| [scripts/](scripts/) | Çevrimdışı paketleme, test ve model hazırlama araçları |

## Bilimsel kapsam ve kaynaklar

Rota, farklı okyanuslardaki karşılaşmaları tek bir anlatıda birleştirir. Metreler, canlıların bu rotada görüldüğü derinlikleri gösterir. Bir türün yaşayabileceği derinlik aralığı daha geniş olabilir. Canlıların büyüklükleri ve duraklar arasındaki mesafeler ekranda incelemeyi kolaylaştırmak için ölçeklendirilmiştir.

Kaydırarak keşif fikrinde [The Deep Sea](https://neal.fun/deep-sea/), sahne geçişlerinde [Igloo](https://www.igloo.inc/) ilham verdi. Bilimsel referanslar, arşiv görsellerinin sahipleri ve kullanım koşulları [KAYNAKLAR.md](KAYNAKLAR.md) dosyasında yer alır. Three.js ve yazı tipi lisansları derlenen sürüme eklenir.

**Hazırlayan** · Yusuf Tabak

