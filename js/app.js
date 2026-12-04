/* =========================================================
   IstanbulUlasim - Ana JavaScript Dosyası
   DOM manipülasyonu, olaylar, Leaflet güzergâh haritası,
   form doğrulama, fetch API ve localStorage kalıcılığı
   (Hat ve durak verileri js/hat-verileri.js dosyasındadır)
   ========================================================= */

const TEMA_ANAHTAR = "istanbulUlasimTema";
const FAVORI_ANAHTAR = "istanbulUlasimFavoriler";
const BILDIRIM_ANAHTAR = "istanbulUlasimBildirimler";
const KATEGORILER = ["Metro", "Banliyö", "Tramvay", "Füniküler", "Teleferik", "Metrobüs", "Vapur"];

let harita = null;
let haritaKatmani = null;
let durakKatmani = null;
let ciziliHatlar = {};
let durakIsaretcileri = {};
let seciliHatId = null;
let sonFiltrelenenHatlar = [];

// Güvenli localStorage okuma/yazma (bozuk JSON veya gizli modda konsol hatası önlenir)
function okuDepo(anahtar, varsayilan) {
  try {
    const ham = localStorage.getItem(anahtar);
    return ham ? JSON.parse(ham) : varsayilan;
  } catch {
    return varsayilan;
  }
}

function yazDepo(anahtar, deger) {
  try {
    localStorage.setItem(anahtar, JSON.stringify(deger));
  } catch {
    // Depolama dolu veya kapalıysa sessizce devam et
  }
}

function kucukTr(metin) {
  return String(metin || "").toLocaleLowerCase("tr-TR");
}

// 1. Tema (Açık / Karanlık Mod)
function temaBaslat() {
  const kayitliTema = localStorage.getItem(TEMA_ANAHTAR) || "light";
  document.documentElement.setAttribute("data-theme", kayitliTema);

  const temaBtn = document.getElementById("tema-btn");
  if (!temaBtn) return;

  temaBtn.textContent = kayitliTema === "dark" ? "☀️" : "🌙";
  temaBtn.addEventListener("click", () => {
    const yeniTema = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", yeniTema);
    try { localStorage.setItem(TEMA_ANAHTAR, yeniTema); } catch {}
    temaBtn.textContent = yeniTema === "dark" ? "☀️" : "🌙";
  });
}

// 2. Mobil Menü Aç / Kapa
function mobilMenuBaslat() {
  const menuBtn = document.getElementById("menu-btn");
  const anaMenu = document.getElementById("ana-menu");
  if (!menuBtn || !anaMenu) return;

  menuBtn.addEventListener("click", () => {
    const acikMi = anaMenu.classList.toggle("acik");
    menuBtn.setAttribute("aria-expanded", String(acikMi));
  });
}

// 3. Etkileşimli Leaflet Haritası
function haritaBaslat() {
  const haritaEl = document.getElementById("ulasim-harita");
  if (!haritaEl) return;

  if (typeof L === "undefined") {
    haritaEl.innerHTML = `<p class="bos-durum" style="padding:1rem;">Harita yüklenemedi. İnternet bağlantınızı kontrol edin.</p>`;
    return;
  }

  harita = L.map("ulasim-harita").setView([41.015, 28.98], 11);
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 19,
    attribution: "&copy; Esri, OpenStreetMap"
  }).addTo(harita);

  haritaKatmani = L.layerGroup().addTo(harita);
  durakKatmani = L.layerGroup().addTo(harita);
  harita.on("zoomend", durakGorunurlugunuGuncelle);

  document.getElementById("harita-tumunu-goster")?.addEventListener("click", () => {
    seciliHatId = null;
    haritadaHatlariCiz(sonFiltrelenenHatlar);
  });
}

function durakGorunurlugunuGuncelle() {
  if (!harita || !durakKatmani) return;
  const goster = Boolean(seciliHatId) || harita.getZoom() >= 13;
  if (goster && !harita.hasLayer(durakKatmani)) durakKatmani.addTo(harita);
  else if (!goster && harita.hasLayer(durakKatmani)) harita.removeLayer(durakKatmani);
}

function haritadaHatlariCiz(liste) {
  if (!harita || !haritaKatmani || !durakKatmani) return;

  sonFiltrelenenHatlar = liste;
  haritaKatmani.clearLayers();
  durakKatmani.clearLayers();
  ciziliHatlar = {};
  durakIsaretcileri = {};

  const tekHat = seciliHatId ? liste.filter((h) => h.id === seciliHatId) : [];
  if (seciliHatId && tekHat.length === 0) seciliHatId = null;
  let aktifListe = tekHat.length > 0 ? tekHat : liste;

  // Tüm hatlar birlikte görünürken 7 Metrobüs çizgisinin D-100'de üst üste binmesini önle
  if (!seciliHatId && aktifListe.filter((h) => h.tur === "Metrobüs").length > 1) {
    aktifListe = aktifListe.filter((h) => h.tur !== "Metrobüs" || h.kod === "34G");
  }

  const tumKoordinatlar = [];

  aktifListe.forEach((hat) => {
    const cizgiKoordinatlari = hat.yol || hat.duraklar.map((d) => [d.lat, d.lng]);
    hat.duraklar.forEach((d) => tumKoordinatlar.push([d.lat, d.lng]));

    const cizgi = L.polyline(cizgiKoordinatlari, {
      color: hat.renk,
      weight: seciliHatId ? 5.5 : 3.5,
      opacity: seciliHatId ? 0.95 : 0.85,
      smoothFactor: 1,
      dashArray: hat.tur === "Vapur" ? "8 8" : null
    }).addTo(haritaKatmani);

    cizgi.bindPopup(`<strong>${hat.kod} • ${hat.ad}</strong><br>${hat.duraklar.length} durak • ~${hat.sureDk} dk`);
    ciziliHatlar[hat.id] = cizgi;

    hat.duraklar.forEach((durak, sira) => {
      const marker = L.circleMarker([durak.lat, durak.lng], {
        radius: seciliHatId ? 5.5 : 4,
        color: "#ffffff",
        weight: 1.8,
        fillColor: hat.renk,
        fillOpacity: 1
      })
        .bindPopup(`<strong>${sira + 1}. ${durak.ad}</strong><br>${hat.kod} • ${hat.ad}`)
        .addTo(durakKatmani);

      durakIsaretcileri[`${hat.id}-${sira}`] = marker;
    });
  });

  durakGorunurlugunuGuncelle();
  haritaLejantiniCiz(liste);

  if (tumKoordinatlar.length > 0) {
    harita.fitBounds(tumKoordinatlar, { padding: [30, 30] });
  }
}

function haritaLejantiniCiz(liste) {
  const lejantEl = document.getElementById("harita-lejant");
  if (!lejantEl) return;
  lejantEl.innerHTML = "";

  KATEGORILER.forEach((kategori) => {
    const kategoriHatlari = liste.filter((h) => h.tur === kategori);
    if (kategoriHatlari.length === 0) return;

    const grup = document.createElement("div");
    grup.className = "lejant-grup";

    const baslik = document.createElement("span");
    baslik.className = "lejant-kategori";
    baslik.textContent = kategori;

    const butonlar = document.createElement("div");
    butonlar.className = "lejant-butonlar";

    kategoriHatlari.forEach((hat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `lejant-oge${seciliHatId === hat.id ? " aktif" : ""}`;
      btn.innerHTML = `<span class="lejant-renk" style="background:${hat.renk}"></span>${hat.kod} <small>(${hat.duraklar.length})</small>`;
      btn.title = `${hat.kod} • ${hat.ad} (${hat.duraklar.length} durak)`;
      btn.addEventListener("click", () => {
        seciliHatId = seciliHatId === hat.id ? null : hat.id;
        haritadaHatlariCiz(sonFiltrelenenHatlar);
      });
      butonlar.appendChild(btn);
    });

    grup.append(baslik, butonlar);
    lejantEl.appendChild(grup);
  });
}

function haritadaHattaOdaklan(hatId) {
  const haritaEl = document.getElementById("ulasim-harita");
  if (!harita || !haritaEl) return;

  seciliHatId = hatId;
  haritadaHatlariCiz(sonFiltrelenenHatlar);
  haritaEl.scrollIntoView({ behavior: "smooth", block: "center" });
  ciziliHatlar[hatId]?.openPopup();
}

function haritadaDuragaOdaklan(hatId, sira) {
  const haritaEl = document.getElementById("ulasim-harita");
  if (!harita || !haritaEl) return;

  if (seciliHatId !== hatId) {
    seciliHatId = hatId;
    haritadaHatlariCiz(sonFiltrelenenHatlar);
  }

  const marker = durakIsaretcileri[`${hatId}-${sira}`];
  if (!marker) return;

  haritaEl.scrollIntoView({ behavior: "smooth", block: "center" });
  harita.setView(marker.getLatLng(), 14);
  marker.openPopup();
}

// 4. Sık Kullanılan Hatlar (localStorage)
function favorileriGetir() {
  const veri = okuDepo(FAVORI_ANAHTAR, []);
  return Array.isArray(veri) ? veri : [];
}

function favorileriKaydet(idListesi) {
  yazDepo(FAVORI_ANAHTAR, idListesi);
  menuSayaciniGuncelle();
}

function menuSayaciniGuncelle() {
  const sayacEl = document.getElementById("menu-sayac");
  if (sayacEl) sayacEl.textContent = favorileriGetir().length;
}

function favoriEkleCikar(hatId) {
  let liste = favorileriGetir();
  liste = liste.includes(hatId) ? liste.filter((id) => id !== hatId) : [...liste, hatId];
  favorileriKaydet(liste);

  // Harita yakınlaştırmasını sıfırlamadan sadece kartları ve yan paneli yenile
  oneCikanlariGuncelle();
  const listeEl = document.getElementById("tum-hatlar-liste");
  if (listeEl) hatlariListele(sonFiltrelenenHatlar, listeEl, true);
  favoriPaneliniGuncelle();
}

// 5. Hat Kartı Oluşturma ve Listeleme
function hatKartiOlustur(hat, kayitliMi, haritaButonuOlsun) {
  const kart = document.createElement("article");
  kart.className = "hat-kart";

  const durakElemanlari = hat.duraklar
    .map((d, idx) =>
      `<li>${haritaButonuOlsun ? `<button type="button" class="durak-link" data-sira="${idx}">${d.ad}</button>` : d.ad}</li>`
    )
    .join("");

  kart.innerHTML = `
    <div class="hat-gorsel-kutu">
      <img src="${hat.gorsel}" alt="${hat.kod} ${hat.ad} görseli" loading="lazy">
      <span class="kod-etiket hat-gorsel-etiket" style="background-color:${hat.renk}">${hat.kod}</span>
      <span class="yaka-etiket hat-yaka-etiket">${hat.yaka}</span>
    </div>
    <div class="hat-icerik">
      <h3>${hat.ad}</h3>
      <p class="hat-aciklama">${hat.aciklama}</p>
      <div class="hat-meta">
        <span>${hat.duraklar.length} durak</span>
        <span>~${hat.sureDk} dk</span>
      </div>
      <div class="guzergah-ozet">
        <details class="guzergah-detay">
          <summary>Durakları Göster (${hat.duraklar.length})</summary>
          <ol class="durak-listesi">${durakElemanlari}</ol>
        </details>
      </div>
      <div class="kart-butonlar ${haritaButonuOlsun ? "iki-buton" : ""}">
        ${haritaButonuOlsun ? `<button type="button" class="btn btn-ikincil btn-kompakt harita-odak-btn">Haritada Gör</button>` : ""}
        <button type="button" class="btn ${kayitliMi ? "btn-eklendi" : "btn-birincil"} btn-kompakt favori-btn" data-hat-id="${hat.id}">
          ${kayitliMi ? "✓ Kayıtlı" : "+ Kaydet"}
        </button>
      </div>
    </div>
  `;

  kart.querySelector(".favori-btn").addEventListener("click", () => favoriEkleCikar(hat.id));
  kart.querySelector(".harita-odak-btn")?.addEventListener("click", () => haritadaHattaOdaklan(hat.id));
  kart.querySelectorAll(".durak-link").forEach((btn) => {
    btn.addEventListener("click", () => haritadaDuragaOdaklan(hat.id, Number(btn.dataset.sira)));
  });

  return kart;
}

function hatlariListele(liste, hedefEl, haritaButonuOlsun) {
  hedefEl.innerHTML = "";

  if (liste.length === 0) {
    hedefEl.innerHTML = `<p class="bos-durum">Arama kriterlerine uygun hat bulunamadı.</p>`;
    return;
  }

  const kayitliIdler = favorileriGetir();

  if (!haritaButonuOlsun) {
    liste.forEach((hat) => hedefEl.appendChild(hatKartiOlustur(hat, kayitliIdler.includes(hat.id), false)));
    return;
  }

  KATEGORILER.forEach((kategori) => {
    const grupHatlari = liste.filter((h) => h.tur === kategori);
    if (grupHatlari.length === 0) return;

    const bolum = document.createElement("div");
    bolum.className = "hat-kategori-grup";

    const baslik = document.createElement("div");
    baslik.className = "hat-kategori-baslik";
    baslik.innerHTML = `<h3>${kategori}</h3><span class="kategori-sayac">${grupHatlari.length} hat</span>`;

    const grid = document.createElement("div");
    grid.className = "hat-grid";
    grupHatlari.forEach((hat) => grid.appendChild(hatKartiOlustur(hat, kayitliIdler.includes(hat.id), true)));

    bolum.append(baslik, grid);
    hedefEl.appendChild(bolum);
  });
}

// 6. Hatlar Sayfası: Filtreleme ve Sık Kullanılanlar Paneli
function filtreleriUygula() {
  const listeEl = document.getElementById("tum-hatlar-liste");
  if (!listeEl || typeof hatlar === "undefined") return;

  const arama = kucukTr(document.getElementById("arama-kutusu")?.value.trim());
  const tur = document.getElementById("tur-secim")?.value || "Tümü";
  const yaka = document.getElementById("yaka-secim")?.value || "Tümü";

  // ponytail: O(n*m) doğrusal arama, 39 hat / ~400 durak için anlık; binlerce hat olursa önceden indeksle
  const filtrelenen = hatlar.filter((hat) => {
    const aramaEslesme =
      !arama ||
      kucukTr(hat.kod).includes(arama) ||
      kucukTr(hat.ad).includes(arama) ||
      kucukTr(hat.aciklama).includes(arama) ||
      hat.duraklar.some((d) => kucukTr(d.ad).includes(arama));

    return aramaEslesme && (tur === "Tümü" || hat.tur === tur) && (yaka === "Tümü" || hat.yaka === yaka);
  });

  const bilgiEl = document.getElementById("sonuc-bilgi");
  if (bilgiEl) bilgiEl.textContent = `Toplam ${filtrelenen.length} hat gösteriliyor.`;

  hatlariListele(filtrelenen, listeEl, true);
  haritadaHatlariCiz(filtrelenen);
}

function favoriPaneliniGuncelle() {
  const ul = document.getElementById("favori-listesi-ul");
  const toplamEl = document.getElementById("toplam-sure");
  if (!ul || !toplamEl || typeof hatlar === "undefined") return;

  const kayitliIdler = favorileriGetir();
  ul.innerHTML = "";

  if (kayitliIdler.length === 0) {
    ul.innerHTML = `<li class="bos-durum">Henüz sık kullanılan hat eklemedin.</li>`;
    toplamEl.textContent = "0 dk";
    return;
  }

  let toplamDk = 0;
  kayitliIdler.forEach((id) => {
    const hat = hatlar.find((h) => h.id === id);
    if (!hat) return;

    toplamDk += hat.sureDk;
    const li = document.createElement("li");
    li.className = "favori-oge";
    li.innerHTML = `
      <span><strong>${hat.kod}</strong> ${hat.ad} (${hat.sureDk} dk)</span>
      <button type="button" class="btn-metin" aria-label="${hat.kod} hattını çıkar">Çıkar</button>
    `;
    li.querySelector("button").addEventListener("click", () => favoriEkleCikar(hat.id));
    ul.appendChild(li);
  });

  toplamEl.textContent = `${toplamDk} dk`;
}

function oneCikanlariGuncelle() {
  const oneCikanEl = document.getElementById("one-cikan-liste");
  if (!oneCikanEl || typeof hatlar === "undefined") return;
  const oneCikanKodlar = ["M2", "34G", "B1"];
  hatlariListele(hatlar.filter((h) => oneCikanKodlar.includes(h.kod)), oneCikanEl, false);
}

function hatlarSayfasiBaslat() {
  const aramaEl = document.getElementById("arama-kutusu");
  const turEl = document.getElementById("tur-secim");
  const yakaEl = document.getElementById("yaka-secim");
  if (!aramaEl) return;

  const filtreDegisti = () => {
    seciliHatId = null;
    filtreleriUygula();
  };

  aramaEl.addEventListener("input", filtreDegisti);
  turEl.addEventListener("change", filtreDegisti);
  yakaEl.addEventListener("change", filtreDegisti);

  document.getElementById("filtre-sifirla")?.addEventListener("click", () => {
    aramaEl.value = "";
    turEl.value = "Tümü";
    yakaEl.value = "Tümü";
    filtreDegisti();
  });

  document.getElementById("liste-temizle")?.addEventListener("click", () => {
    favorileriKaydet([]);
    const listeEl = document.getElementById("tum-hatlar-liste");
    if (listeEl) hatlariListele(sonFiltrelenenHatlar, listeEl, true);
    favoriPaneliniGuncelle();
  });
}

// 7. Geri Bildirim Formu Doğrulama (XSS korumalı DOM çıktısı)
function hataGoster(inputEl, hataId, mesaj) {
  const hataEl = document.getElementById(hataId);
  if (hataEl) hataEl.textContent = mesaj;
  inputEl?.classList.toggle("input-hata", Boolean(mesaj));
}

function bildirimleriListele() {
  const listeEl = document.getElementById("bildirim-listesi");
  if (!listeEl) return;

  const bildirimler = okuDepo(BILDIRIM_ANAHTAR, []);
  listeEl.innerHTML = "";

  if (!Array.isArray(bildirimler) || bildirimler.length === 0) {
    listeEl.innerHTML = `<li class="bos-durum">Henüz geri bildirim göndermedin.</li>`;
    return;
  }

  bildirimler.forEach((b) => {
    const li = document.createElement("li");
    li.className = "bildirim-oge";

    const baslik = document.createElement("strong");
    baslik.textContent = `${b.konuBaslik || b.hatKodu || "Genel"} — ${b.bildirimTuru}`;

    const icerik = document.createElement("span");
    icerik.textContent = b.aciklama;

    li.append(baslik, icerik);
    listeEl.appendChild(li);
  });
}

function formBaslat() {
  const form = document.getElementById("bildirim-formu");
  if (!form) return;

  bildirimleriListele();

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const adEl = document.getElementById("ad-soyad");
    const epostaEl = document.getElementById("eposta");
    const konuEl = document.getElementById("konu-baslik");
    const turEl = document.getElementById("bildirim-turu");
    const aciklamaEl = document.getElementById("aciklama");
    const sonucEl = document.getElementById("form-sonuc");

    const ad = adEl.value.trim();
    const eposta = epostaEl.value.trim();
    const konuBaslik = konuEl.value.trim();
    const bildirimTuru = turEl.value;
    const aciklama = aciklamaEl.value.trim();

    const kurallar = [
      { el: adEl, id: "hata-ad", gecerli: ad.length >= 3, mesaj: "Lütfen en az 3 karakterli ad soyad girin." },
      { el: epostaEl, id: "hata-eposta", gecerli: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta), mesaj: "Lütfen geçerli bir e-posta adresi girin." },
      { el: konuEl, id: "hata-konu", gecerli: konuBaslik.length >= 3, mesaj: "Lütfen ilgili sayfa veya konuyu yazın (örn: Harita, M4)." },
      { el: turEl, id: "hata-tur", gecerli: Boolean(bildirimTuru), mesaj: "Lütfen bir geri bildirim türü seçin." },
      { el: aciklamaEl, id: "hata-aciklama", gecerli: aciklama.length >= 15, mesaj: "Lütfen en az 15 karakterlik bir açıklama yazın." }
    ];

    let tumuGecerli = true;
    kurallar.forEach((k) => {
      hataGoster(k.el, k.id, k.gecerli ? "" : k.mesaj);
      if (!k.gecerli) tumuGecerli = false;
    });

    if (!tumuGecerli) {
      sonucEl.textContent = "";
      sonucEl.className = "form-sonuc";
      return;
    }

    const bildirimler = okuDepo(BILDIRIM_ANAHTAR, []);
    bildirimler.unshift({ ad, konuBaslik, bildirimTuru, aciklama });
    yazDepo(BILDIRIM_ANAHTAR, bildirimler);

    sonucEl.textContent = `Teşekkürler ${ad}! "${konuBaslik}" konusundaki geri bildirimin kaydedildi.`;
    sonucEl.className = "form-sonuc basarili";
    form.reset();
    bildirimleriListele();
  });
}

// 8. Canlı İstanbul Hava Durumu (Open-Meteo Açık API - fetch)
function havaKoduCoz(kod) {
  if (kod === 0) return { metin: "Açık", ikon: "☀️" };
  if (kod <= 3) return { metin: "Parçalı Bulutlu", ikon: "⛅" };
  if (kod <= 48) return { metin: "Sisli", ikon: "🌫️" };
  if (kod <= 67) return { metin: "Yağmurlu", ikon: "🌧️" };
  if (kod <= 77) return { metin: "Karlı", ikon: "❄️" };
  if (kod <= 82) return { metin: "Sağanak Yağışlı", ikon: "🌦️" };
  return { metin: "Fırtınalı", ikon: "⛈️" };
}

async function havaDurumuGetir() {
  const durumEl = document.getElementById("hava-durum");
  const degerlerEl = document.getElementById("hava-degerler");
  const ikonEl = document.getElementById("hava-ikon");
  if (!durumEl || !degerlerEl) return;

  durumEl.textContent = "İstanbul hava durumu yükleniyor...";
  durumEl.classList.remove("hata");
  degerlerEl.innerHTML = "";

  const apiUrl =
    "https://api.open-meteo.com/v1/forecast?latitude=41.0082&longitude=28.9784&current=temperature_2m,wind_speed_10m,weather_code&timezone=Europe%2FIstanbul";

  try {
    const yanit = await fetch(apiUrl);
    if (!yanit.ok) throw new Error(`HTTP ${yanit.status}`);

    const { current: anlik } = await yanit.json();
    const sicaklik = Math.round(anlik.temperature_2m);
    const ruzgar = Math.round(anlik.wind_speed_10m);
    const durum = havaKoduCoz(anlik.weather_code);

    if (ikonEl) ikonEl.textContent = durum.ikon;

    let tavsiye = "Hava toplu taşıma ve vapur seferleri için elverişli görünüyor.";
    if (ruzgar >= 30 || anlik.weather_code >= 95) {
      tavsiye = "Rüzgâr kuvvetli — vapur seferlerinde aksama olabilir, metro/Marmaray tercih edilebilir.";
    } else if (anlik.weather_code >= 51) {
      tavsiye = "Yağışlı hava — kapalı raylı sistem hatları daha konforlu olabilir.";
    }

    durumEl.textContent = `${durum.metin} • ${tavsiye}`;
    degerlerEl.innerHTML = `
      <span class="hava-bilgi">${sicaklik} °C</span>
      <span class="hava-bilgi">Rüzgâr: ${ruzgar} km/sa</span>
    `;
  } catch {
    if (ikonEl) ikonEl.textContent = "⚠️";
    durumEl.textContent = "Hava durumu verisi şu an alınamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.";
    durumEl.classList.add("hata");
  }
}

function havaDurumuBaslat() {
  if (!document.getElementById("hava-durum")) return;
  havaDurumuGetir();
  document.getElementById("hava-yenile")?.addEventListener("click", havaDurumuGetir);
}

// 9. Sayfa Yüklendiğinde Başlat
document.addEventListener("DOMContentLoaded", () => {
  temaBaslat();
  mobilMenuBaslat();
  haritaBaslat();
  menuSayaciniGuncelle();
  oneCikanlariGuncelle();
  filtreleriUygula();
  favoriPaneliniGuncelle();
  hatlarSayfasiBaslat();
  formBaslat();
  havaDurumuBaslat();
});
