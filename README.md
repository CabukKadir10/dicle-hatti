# Dicle Hattı

Karacadağ buğdaylarından Diyarbakır surlarına, tarayıcıda bitmeyen bir buharlı tren yolculuğu.

**Bin: https://cabukkadir10.github.io/dicle-hatti/** (Chrome ya da Edge, masaüstü ekran kartı)
three.js (WebGPU) ile yazıldı; tren, arazi, ağaçlar, su, gökyüzü, buhar, ses ve arayüz tamamen kodla
üretiliyor. Hiçbir görsel dosya, 3B model ya da ses kaydı yok.

Bu proje, Prasenjit Nayak'ın MIT lisanslı [The Golden Line](https://github.com/StarKnightt/golden-line)
projesinin Diyarbakır'a uyarlanmış bir çatalıdır. Motor (arazi akışı, GPU bitki örtüsü, buhar, ışık,
kameralar, ses) orijinal projeden gelir. Bu çatal dünyayı, yapıları ve dili değiştirir.

![On Gözlü Köprü, Dicle ve Hevsel'in kavakları](media/dicle/01-ongozlu.jpg)

## Güzergâh: her durak kendi yeri gibi

Hat gerçek değil (Lice'ye ya da Kulp'a tren gitmiyor), ama her durak trenden tanınsın diye kuruldu: dağın
biçimi, ağaç türü, otun rengi, ev tipi ve herkesin bildiği simge yapı o yere göre. Duraklar sırayla gelir,
14 duraktan sonra hat yeniden Diyarbakır'a döner. İki durak arasında manzara yolun ortasında değişir; HUD
sonraki durağın adının altında ne ile tanındığını yazar.

| Durak | Manzara | Simge yapı |
|---|---|---|
| **Diyarbakır** | Geniş Dicle, kavaklar, alçak tepeler | Surlar ve burçlar, ablak kemerli kapı, On Gözlü Köprü (10 bazalt kemer), Dört Ayaklı Minare, Ulu Cami'nin kare minaresi, St. Giragos'un çan kulesi |
| **Bismil** | Dümdüz Dicle ovası, kuru ot, kerpiç evler | Ziyaret Tepe höyüğü ve kazı çatısı |
| **Silvan** | Tepeler, meşe ve kavak | Malabadi Köprüsü (34 m'lik tek sivri kemer), büyük kubbeli cami |
| **Hazro** | Engebeli, kayalık | Ayn Dar'ın yarlığa oyulmuş sıra sıra kaya mezarları |
| **Kulp** | En yüksek ve sivri Toros duvarı, sık meşe ormanı | Dar vadide tek kemerli Taşköprü, kayalık üstünde Kefrun Kalesi |
| **Lice** | Ormanlı dik dağlar | Birkleyn: kayalığa açılan mağaralar ve Asur kralı kabartması |
| **Hani** | Dağ köyleri, bahçeler | Taş evler, yamaçlar |
| **Dicle** | Baraj gölü, dağlar | Dicle Baraj Gölü |
| **Eğil** | Göl kıyısında kayalık | Göl ardında kaya üstünde Eğil Kalesi ve kral kaya mezarları; tepede peygamber türbeleri ve minare |
| **Ergani** | Ovadan dev gibi yükselen Makam Dağı | Zirvede Hz. Zülküf türbesi, mescit ve kale kalıntısı; Çayönü höyüğü |
| **Çermik** | Tepeler, dere | Haburman Köprüsü, kubbeli kaplıca hamamı |
| **Çüngüş** | Sarp, kayalık dağlar | Kayalık üstünde Çüngüş Kalesi, yıkık Surp Garabed Kilisesi |
| **Karacadağ** | Ağaçsız bazalt yayla, ufukta kalkan volkanı | Kıl çadırlar, koyun sürüsü, taş ağıl, yüzlerce kara kaya |
| **Çınar** | Taşlı ova | Tepede Zerzevan Kalesi ve gözetleme kulesi |

| | |
|---|---|
| ![Malabadi Köprüsü](media/dicle/03-malabadi.jpg) | ![Kulp, Kefrun Kalesi](media/dicle/05b-kulp-kefrun.jpg) |
| ![Lice, Birkleyn mağaraları](media/dicle/06b-lice-caves.jpg) | ![Hazro, Ayn Dar kaya mezarları](media/dicle/04b-hazro-tombs.jpg) |
| ![Ergani, Makam Dağı](media/dicle/10-ergani-makam.jpg) | ![Karacadağ, kıl çadırlar](media/dicle/13-karacadag.jpg) |
| ![Çüngüş Kalesi](media/dicle/12-cungus-kale.jpg) | ![Eğil Kalesi](media/dicle/09-egil-kale.jpg) |

Nasıl çalışıyor: [src/world/route.js](src/world/route.js) her durağın profilini tutar (dağ yüksekliği,
tepeler, orman, ağaç türleri, bazalt taş, kuruluk, ufuk çizgisi, ev karışımı, yanında olması gereken nehir ya
da göl, araziye eklenen dağ/kayalık/höyük). Arazi, ağaç dikimi ve uzak dağ silüeti bu profili okur.
Simge yapılar [src/structures/landmarks.js](src/structures/landmarks.js) dosyasında.

## Diyarbakır'a özgü olanlar

| Ne | Nasıl |
|---|---|
| **Surlar** | Diyarbakır durağının arkasında mazgallı karataş (bazalt) sur, 64 m arayla yuvarlak burçlar, iki burç arasında ablak kemerli bir kapı ve kitabe taşı |
| **Eski şehir** | Surların üzerinden görünen düz damlar, kurşun kubbeli bir cami, Dört Ayaklı Minare'den esinlenen, dört sütun üstünde duran kare minare, Ulu Cami'nin kare minaresi, St. Giragos'un çan kulesi |
| **Mahalle camisi** | Kilisenin yerine: siyah-beyaz bantlı duvarlar, kasnaklı kurşun kubbe, üç kubbeli son cemaat yeri, çizgili minare ve akşam yanan şerefe kandilleri |
| **Evler** | Altı tip: karataş ev, sıvalı tek katlı ev (damında yaz çardağı), ablak cepheli ev, avlulu ev, cumbalı konak, kerpiç ambar. Hepsi düz toprak damlı ve korkuluklu |
| **Taş** | Köprüler, tünel ağızları ve duvarlar karataş; kemer taşları ve harpuştalar kireç taşı. Kuru iklim, az yosun |
| **İstasyon** | 1930'ların TCDD istasyonları gibi: kesme taş, bazalt köşe taşları, kırmızı kiremit, demir parmaklık |
| **Tren** | Siyah TCDD buharlısı, kırmızı tekerlekler, "1935" plakası (demiryolunun Diyarbakır'a vardığı yıl), "KARACADAĞ" isim plakası. Vagonlar: Hevsel, Dicle, Karacadağ, Mardin Kapı, On Gözlü |
| **İç mekân** | Yemekli vagonda Lebeni çorbası, kaburga dolması, meftune ve Diyarbakır karpuzu; imdat freni levhası Türkçe |
| **Bitki örtüsü** | Avrupa çam ormanı yerine meşe ve kavak; temmuz harmanında sonbahar rengi yok, ovada ot sarı ve kuru |
| **Saat** | Temmuzda 38° kuzey enleminde gün batımına göre ayarlandı (18:51 → 20:36) |
| **Arayüz** | Yükleme ekranı, HUD, tuş ipuçları ve kamera adları Türkçe; afişte minare ve sur silueti |

## Çalıştırma

`index.html` dosyasını Chrome ya da Edge ile açın (WebGPU gerekir, masaüstü ekran kartı önerilir).
Tek başına çalışan, yaklaşık 1,8 MB'lık tek bir dosyadır.

Geliştirmek için:

```
pnpm install
pnpm dev        # canlı geliştirme sunucusu
pnpm build      # index.html'i yeniden üretir
```

## Kontroller

| Tuş | Ne yapar |
|---|---|
| **C** | Makinist kabini |
| **D** | Yönetmen modu: kameralar arasında kendisi geçiş yapar, arayüz yok |
| **1–5** | Drone, ray kenarı, köprü, cam kenarı, tünel çıkışı |
| Sürükleme | Etrafa bakma |
| **W / S** | Hızlan / yavaşla |
| **H** | Fotoğraf modu |
| **M** | Ses |

URL seçenekleri: `?director=1` (yönetmen modu), `?hud=0` (arayüzsüz), `?cam=hero`, `?time=0..1`,
`?dayspeed=2`.

## Değişen dosyalar

- `src/world/route.js`: yeni. 14 durak, her birinin arazi, ağaç, ufuk ve ev profili.
- `src/structures/landmarks.js`: yeni. Köprüler, kaleler, türbeler, mağaralar, höyükler, çadırlar.
- `src/structures/diyarbakir.js`: yeni. Evler, cami, minareler, surlar ve eski şehir.
- `src/render/ridges.js`: uzak dağ silüeti duraklara göre değişir (Kulp'ta sivri Toroslar, Karacadağ'da kubbe).
- `src/structures/materials.js`, `station.js`, `town.js`, `houses.js`: bazalt taş, istasyon, mezarlık, bahçe duvarları.
- `src/world/layout.js`, `town.js`, `chunk.js`: istasyon adları, sur hattı, ağaç türleri ve yoğunluğu.
- `src/train/*`: TCDD boyası ve Türkçe yazılar.
- `src/ui/*`, `src/index.html`, `src/camera/shots.js`: Türkçe arayüz.

Orijinal projenin ayrıntılı açıklaması [README.original.md](README.original.md) dosyasındadır.

## Lisans

MIT. Orijinal telif bildirimi [LICENSE](LICENSE) dosyasında korunmuştur
(Copyright (c) 2026 Prasenjit (StarKnightt)).
