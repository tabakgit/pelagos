<h1 align="center">PELAGOS · Derin Mavi</h1>

<p align="center">
  <strong>Yusuf Tabak</strong> · Final Ödevi<br>
  Etkileşimli üç boyutlu okyanus keşfi
</p>

<p align="center">
  <a href="https://yusuftabak.com.tr/"><strong>Canlı site · yusuftabak.com.tr</strong></a>
  &nbsp; · &nbsp;
  <a href="https://pelagos-yusuftabak.pages.dev/">Yedek site · pelagos-yusuftabak.pages.dev</a>
</p>

---

## Projenin amacı

Okyanusta güneş ışığı azaldıkça canlıların dünyası nasıl değişir? Final ödevim için hazırladığım PELAGOS’ta bu soruyu, ziyaretçinin hızını kendisinin belirlediği bir dalışla anlatmak istedim.

Sayfayı kaydırdıkça kamera dalgaların arasından suya giriyor. Derine indikçe renkler soluyor, yüzeyden gelen sesler uzaklaşıyor ve bazı canlıların kendi ürettiği ışık görünür hâle geliyor. Yolculuk, Mariana Çukuru’ndaki Challenger Derinliği’nde **10.935 metreye** ulaşıyor.

## Dalış rotası

**Dalışa başla** düğmesine basarak veya sayfayı aşağı kaydırarak keşfe başlayabilirsiniz. Belirli bir derinliğe geçmek için ekranın altındaki derinlik çizgisini kullanabilirsiniz.

| Derinlik | Dalışta neler görebilirsiniz? |
| ---: | --- |
| 0 m | Dalgaların arasından suya girerken ışığın nasıl kırıldığını izleyin. |
| 24 m | Mercan resifinde yeşil deniz kaplumbağasını takip edin. Balık sürüsüne dokunarak nasıl dağıldığını gözlemleyin. |
| 200 m | Alacakaranlık kuşağına girerken yüzeyden gelen ışığın giderek azaldığını fark edin. |
| 2.210 m | Derin deniz fener balığının avını çekmek için kullandığı ışıklı uzantıyı inceleyin. |
| 10.935 m | Dalışın son durağı olan Challenger Derinliği’ne ulaşın. |

**Tür atlası** beş derinlik kuşağından 59 canlı kaydını bir araya getirir. Canlıları Türkçe veya bilimsel adlarıyla arayabilir, yakından inceleyebilir ve bilgi kaynaklarına ulaşabilirsiniz. **Dalış günlüğü** ise yol boyunca karşılaştığınız canlıların listesini indirmenizi sağlar.

Ses başlangıçta kapalıdır. Derinlikle birlikte değişen ortam seslerini duymak için üst menüden sesi açabilirsiniz.

## Nasıl geliştirdim?

Kaydırma konumunu bir derinlik değerine dönüştürdüm. Kamera hareketini, sahnedeki ışığı, ortam seslerini ve canlıların ne zaman görüneceğini bu değere bağladım. Böylece kullanıcı durduğunda dalış da duruyor, fakat dalgalar ve canlılar hareket etmeye devam ediyor.

| Teknoloji | Projedeki kullanımı |
| --- | --- |
| HTML ve CSS | Farklı ekran boyutlarına uyum sağlayan arayüz, derinlik göstergesi ve tür atlası |
| TypeScript | Dalış rotası, kamera kontrolü ve kullanıcı etkileşimleri |
| Three.js ve WebGL 2 | Deniz yüzeyinin, buz kütlelerinin ve su altı sahnelerinin gerçek zamanlı çizimi |
| GLSL | Dalgalar, ışığın su içinde saçılması, kırılma ve biyolüminesans efektleri |
| Web Audio API | Derinliğe göre değişen ortam sesleri ve sonar efektleri |
| Vite | Yerel geliştirme sunucusu ve yayın sürümünün oluşturulması |

## Yerel kurulum

Node.js 22 veya üzeri ve npm ile proje klasöründe aşağıdaki komutları çalıştırın.

```sh
npm ci
npm run dev
```

Terminalde gösterilen yerel adresi tarayıcınızda açın. Üç boyutlu sahneler için WebGL 2 destekleyen bir tarayıcı ve donanım hızlandırması önerilir.

Yayın sürümünü oluşturmak ve yerel olarak önizlemek için sırasıyla `npm run build` ve `npm run preview` komutlarını kullanın.

## Kaynak kod ve referanslar

- [Dalış rotası ve etkileşimler](src/main.ts) · [Kamera ve sahne yönetimi](src/polar.ts)
- [Dalga hareketi](src/swell.ts) · [Suya giriş](src/immersion.ts) · [Su altı sahneleri](src/dive.ts)
- [Tür atlası](src/fieldGuide.ts) · [Canlı kayıtları](src/data.ts) · [Yüzeye yakın canlılar](src/sunlit.ts)

Rota, farklı okyanuslarda yaşayan canlıları tek bir dalışta buluşturur. Gösterilen derinlikler, her canlıyla karşılaşılan noktayı belirtir. Türlerin doğal yaşam aralıkları daha geniş olabilir. Canlıların ekrandaki boyutları incelemeyi kolaylaştırmak için ölçeklendirilmiştir.

Kaydırarak keşif fikrinde [The Deep Sea](https://neal.fun/deep-sea/) ve sahne geçişlerinde [Igloo](https://www.igloo.inc/) projelerinden esinlendim. Bilimsel referansları, görsellerin sahiplerini ve lisans bilgilerini [Kaynaklar](KAYNAKLAR.md) dosyasında derledim.
