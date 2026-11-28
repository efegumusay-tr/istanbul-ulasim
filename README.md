# IstanbulUlasim — İstanbul Toplu Taşıma Rehberi

**MBLP213 Web Programlama** dersi dönem sonu final projesi kapsamında hazırlanmış, çok sayfalı ve mobil uyumlu web sitesidir.

## Canlı Site

- **GitHub Pages:** [https://efegumusay-tr.github.io/istanbul-ulasim/](https://efegumusay-tr.github.io/istanbul-ulasim/)

## Projenin Amacı

IstanbulUlasim, İstanbul'da metro, metrobüs, Marmaray, tramvay, füniküler, teleferik ve vapur kullanan yolcuların ve öğrencilerin hatları ulaşım türüne, yakaya ve durak adına göre kolayca filtrelemesini sağlar. Kullanıcılar her gün kullandıkları hatları **Sık Kullanılanlarım** listesine ekleyerek toplam tahmini yolculuk süresini görebilir ve sitenin geliştirilmesine yönelik geri bildirim gönderebilir.

## Özellikler

- **3 Semantik HTML5 Sayfası:** Ana Sayfa (`index.html`), Hatlar (`hatlar.html`) ve Geri Bildirim (`iletisim.html`).
- **Mobil Uyumlu (Responsive) Tasarım:** Flexbox ve CSS Grid ile masaüstü, tablet ve telefonda taşmasız görünüm, mobil açılır menü.
- **Canlı Arama ve Filtreleme:** `input` ve `change` olaylarıyla hat kodu, semt veya durak adına göre arama, ulaşım türü ve yaka filtresi.
- **Etkileşimli Güzergâh Haritası:** Leaflet.js ve OpenStreetMap verileriyle İBB Ağ Haritası'ndaki 39 hattın (M1A–M11 metroları, B1–B2 banliyöleri, T1–T6 tramvayları, F1–F4 fünikülerleri, TF1–TF2 teleferikleri, 34–34Z tüm metrobüs hatları ve 7 ana Şehir Hatları vapur hattı) gerçek ray/yol/deniz çizgileri ve tüm durakları haritada gösterilir; tek hat seçimi ve kategori filtreleri haritayı anlık günceller.
- **Sık Kullanılanlarım & `localStorage`:** Seçilen hatlar ve toplam tahmini süre tarayıcıda saklanır; sayfa yenilense de kaybolmaz.
- **Karanlık / Aydınlık Mod:** Tema tercihi `localStorage` ile hatırlanır.
- **Canlı Hava Durumu (`fetch` API):** Ana sayfada Open-Meteo açık API'sinden İstanbul'un anlık sıcaklığı, rüzgâr hızı ve buna bağlı vapur/ulaşım tavsiyesi çekilir; bağlantı hatasında kullanıcıya mesaj gösterilir.
- **JavaScript Form Doğrulama:** Boş alan, e-posta biçimi ve karakter uzunluğu kontrolü ile anlık uyarı mesajları.

## Kullanılan Teknolojiler

- HTML5 (Semantik etiketler: `header`, `nav`, `main`, `section`, `article`, `aside`, `footer`)
- CSS3 (CSS değişkenleri, Flexbox, Grid, `@media` sorguları)
- JavaScript (ES6+, dizi/nesne veri yapısı, DOM manipülasyonu, olay dinleyicileri, `localStorage`)

## Klasör Yapısı

```text
istanbul-ulasim/
├── index.html
├── hatlar.html
├── iletisim.html
├── README.md
├── css/
│   └── style.css
├── js/
│   ├── hat-verileri.js
│   └── app.js
└── images/
    ├── hero-ulasim.jpg
    ├── ekran-anasayfa-masaustu.png
    ├── ekran-anasayfa-mobil.png
    ├── ekran-hatlar-masaustu.png
    ├── ekran-iletisim-mobil.png
    └── hatlar/              # 27 hattın her biri için gerçek araç fotoğrafları (İETT resmi sitesi & Wikimedia Commons)
```

## Ekran Görüntüleri

### Ana Sayfa (Masaüstü)
![Ana Sayfa Masaüstü](images/ekran-anasayfa-masaustu.png)

### Hatlar ve Etkileşimli Harita (Masaüstü)
![Hatlar ve Harita Masaüstü](images/ekran-hatlar-masaustu.png)

### Mobil Görünümler
![Ana Sayfa Mobil](images/ekran-anasayfa-mobil.png)
![Site Geri Bildirimi Mobil](images/ekran-iletisim-mobil.png)

## Karşılaşılan Zorluk ve Çözüm

- **Zorluk:** Üç ayrı sayfada tek bir ortak `app.js` dosyası kullanıldığında, yalnızca diğer sayfalarda bulunan filtre veya form elemanlarına erişmek konsol hatasına yol açabiliyordu.
- **Çözüm:** Her sayfa başlatıcısında ilgili DOM elemanının varlığı kontrol edilerek (`if (!listeEl) return;`) tüm sayfalarda sıfır konsol hatasıyla çalışan düzenli bir yapı kuruldu.
