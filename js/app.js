/* =========================================================
   IstanbulUlasim - Ana JavaScript Dosyası
   DOM manipülasyonu, olaylar, Leaflet güzergâh haritası,
   form doğrulama ve localStorage kalıcılığı
   (Hat ve durak verileri js/hat-verileri.js dosyasındadır)
   ========================================================= */

// localStorage anahtar adları
const TEMA_ANAHTAR = "istanbulUlasimTema";
const FAVORI_ANAHTAR = "istanbulUlasimFavoriler";
const BILDIRIM_ANAHTAR = "istanbulUlasimBildirimler";

// Harita durum değişkenleri
let harita = null;
let haritaKatmani = null;
let ciziliHatlar = {};
let durakIsaretcileri = {};
let seciliHatId = null;
let sonFiltrelenenHatlar = [];

// 1. Tema (Açık / Karanlık Mod) Yönetimi
function temaBaslat() {
  const kayitliTema = localStorage.getItem(TEMA_ANAHTAR) || "light";
  document.documentElement.setAttribute("data-theme", kayitliTema);

  const temaBtn = document.getElementById("tema-btn");
  if (!temaBtn) return;

  temaBtn.textContent = kayitliTema === "dark" ? "☀️" : "🌙";

  temaBtn.addEventListener("click", () => {
    const mevcut = document.documentElement.getAttribute("data-theme");
    const yeniTema = mevcut === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", yeniTema);
    localStorage.setItem(TEMA_ANAHTAR, yeniTema);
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

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: "&copy; OpenStreetMap katkıcıları"
  }).addTo(harita);

  haritaKatmani = L.layerGroup().addTo(harita);

  const tumunuGosterBtn = document.getElementById("harita-tumunu-goster");
  if (tumunuGosterBtn) {
    tumunuGosterBtn.addEventListener("click", () => {
      seciliHatId = null;
      haritadaHatlariCiz(sonFiltrelenenHatlar);
    });
  }
}

function haritadaHatlariCiz(liste) {
  if (!harita || !haritaKatmani) return;

  sonFiltrelenenHatlar = liste;
  haritaKatmani.clearLayers();
  ciziliHatlar = {};
  durakIsaretcileri = {};

  // Eğer tek bir hat seçiliyse ve aktif listede varsa haritada sadece onu çiz
  const cizilecekListe = seciliHatId
    ? liste.filter((h) => h.id === seciliHatId)
    : liste;

  const aktifListe = cizilecekListe.length > 0 ? cizilecekListe : liste;
  if (cizilecekListe.length === 0) seciliHatId = null;

  const tumKoordinatlar = [];

  aktifListe.forEach((hat) => {
    const cizgiKoordinatlari = hat.yol || hat.duraklar.map((d) => [d.lat, d.lng]);
    const durakKoordinatlari = hat.duraklar.map((d) => [d.lat, d.lng]);
    tumKoordinatlar.push(...durakKoordinatlari);

    // Gerçek OpenStreetMap güzergâh çizgisi (Vapur için kesikli çizgi)
    const cizgi = L.polyline(cizgiKoordinatlari, {
      color: hat.renk,
      weight: seciliHatId ? 6 : 5,
      opacity: 0.92,
      smoothFactor: 1,
      dashArray: hat.tur === "Vapur" ? "8 8" : null
    }).addTo(haritaKatmani);

    cizgi.bindPopup(`<strong>${hat.kod} • ${hat.ad}</strong><br>${hat.duraklar.length} durak • ~${hat.sureDk} dk`);
    ciziliHatlar[hat.id] = cizgi;

    // Tüm durak noktaları
    hat.duraklar.forEach((durak, sira) => {
      const marker = L.circleMarker([durak.lat, durak.lng], {
        radius: seciliHatId ? 6 : 5,
        color: "#ffffff",
        weight: 2,
        fillColor: hat.renk,
        fillOpacity: 1
      })
        .bindPopup(`<strong>${sira + 1}. ${durak.ad}</strong><br>${hat.kod} • ${hat.ad}`)
        .addTo(haritaKatmani);

      durakIsaretcileri[`${hat.id}-${sira}`] = marker;
    });
  });

  // Harita altı kategori bazlı renk lejantı
  const lejantEl = document.getElementById("harita-lejant");
  if (lejantEl) {
    lejantEl.innerHTML = "";
    const kategoriSirasi = ["Metro", "Banliyö", "Tramvay", "Füniküler", "Teleferik", "Metrobüs", "Vapur"];

    kategoriSirasi.forEach((kategori) => {
      const kategoriHatlari = liste.filter((h) => h.tur === kategori);
      if (kategoriHatlari.length === 0) return;

      const grup = document.createElement("div");
      grup.className = "lejant-grup";

      const baslik = document.createElement("span");
      baslik.className = "lejant-kategori";
      baslik.textContent = kategori;
      grup.appendChild(baslik);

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

      grup.appendChild(butonlar);
      lejantEl.appendChild(grup);
    });
  }

  if (tumKoordinatlar.length > 0) {
    harita.fitBounds(tumKoordinatlar, { padding: [30, 30] });
  }
}

function haritadaHattaOdaklan(hatId) {
  const haritaEl = document.getElementById("ulasim-harita");
  if (!harita || !haritaEl) return;

  seciliHatId = hatId;
  haritadaHatlariCiz(sonFiltrelenenHatlar);
  haritaEl.scrollIntoView({ behavior: "smooth", block: "center" });

  const cizgi = ciziliHatlar[hatId];
  if (cizgi) cizgi.openPopup();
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

// 4. Sık Kullanılan Hatlar (localStorage) Yardımcıları
function favorileriGetir() {
  const ham = localStorage.getItem(FAVORI_ANAHTAR);
  return ham ? JSON.parse(ham) : [];
}

function favorileriKaydet(idListesi) {
  localStorage.setItem(FAVORI_ANAHTAR, JSON.stringify(idListesi));
  menuSayaciniGuncelle();
}

function menuSayaciniGuncelle() {
  const sayacEl = document.getElementById("menu-sayac");
  if (sayacEl) {
    sayacEl.textContent = favorileriGetir().length;
  }
}

function favoriEkleCikar(hatId) {
  let liste = favorileriGetir();

  if (liste.includes(hatId)) {
    liste = liste.filter((id) => id !== hatId);
  } else {
    liste.push(hatId);
  }

  favorileriKaydet(liste);
  sayfaIceriginiYenile();
}

// 5. Hat Kartı Oluşturma ve Listeleme
function hatKartiOlustur(hat, kayitliMi, haritaButonuOlsun) {
  const kart = document.createElement("article");
  kart.className = "hat-kart";

  const durakElemanlari = hat.duraklar
    .map(
      (d, idx) =>
        `<li>${
          haritaButonuOlsun
            ? `<button type="button" class="durak-link" data-sira="${idx}">${d.ad}</button>`
            : d.ad
        }</li>`
    )
    .join("");

  kart.innerHTML = `
    <img src="${hat.gorsel}" alt="${hat.kod} ${hat.ad} görseli" loading="lazy">
    <div class="hat-icerik">
      <div class="hat-etiketler">
        <span class="kod-etiket" style="background-color:${hat.renk}">${hat.kod} • ${hat.tur}</span>
        <span class="yaka-etiket">${hat.yaka}</span>
      </div>
      <h3>${hat.ad}</h3>
      <p>${hat.aciklama}</p>
      <div class="guzergah-ozet">
        <details class="guzergah-detay">
          <summary>Tüm Duraklar (${hat.duraklar.length})</summary>
          <ol class="durak-listesi">${durakElemanlari}</ol>
        </details>
      </div>
      <div class="hat-meta">
        <span>${hat.duraklar.length} durak</span>
        <span>~${hat.sureDk} dk</span>
      </div>
      <div class="kart-butonlar">
        ${haritaButonuOlsun ? `<button type="button" class="btn btn-ikincil btn-tam harita-odak-btn">Haritada Göster</button>` : ""}
        <button type="button" class="btn ${kayitliMi ? "btn-eklendi" : "btn-birincil"} btn-tam favori-btn" data-hat-id="${hat.id}">
          ${kayitliMi ? "✓ Sık Kullanılanlarda" : "+ Sık Kullanılanlara Ekle"}
        </button>
      </div>
    </div>
  `;

  kart.querySelector(".favori-btn").addEventListener("click", () => favoriEkleCikar(hat.id));

  const haritaBtn = kart.querySelector(".harita-odak-btn");
  if (haritaBtn) {
    haritaBtn.addEventListener("click", () => haritadaHattaOdaklan(hat.id));
  }

  // Kart içindeki herhangi bir durağa tıklanınca haritada o durağa odaklan
  kart.querySelectorAll(".durak-link").forEach((btn) => {
    btn.addEventListener("click", () => {
      haritadaDuragaOdaklan(hat.id, Number(btn.dataset.sira));
    });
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
  liste.forEach((hat) => {
    const kart = hatKartiOlustur(hat, kayitliIdler.includes(hat.id), haritaButonuOlsun);
    hedefEl.appendChild(kart);
  });
}

// 6. Hatlar Sayfası: Filtreleme ve Sık Kullanılanlar Paneli
function filtreleriUygula() {
  const listeEl = document.getElementById("tum-hatlar-liste");
  if (!listeEl) return;

  const arama = (document.getElementById("arama-kutusu")?.value || "").trim().toLowerCase();
  const tur = document.getElementById("tur-secim")?.value || "Tümü";
  const yaka = document.getElementById("yaka-secim")?.value || "Tümü";

  const filtrelenen = hatlar.filter((hat) => {
    const durakEslesme = hat.duraklar.some((d) => d.ad.toLowerCase().includes(arama));
    const aramaEslesme =
      hat.kod.toLowerCase().includes(arama) ||
      hat.ad.toLowerCase().includes(arama) ||
      hat.aciklama.toLowerCase().includes(arama) ||
      durakEslesme;
    const turEslesme = tur === "Tümü" || hat.tur === tur;
    const yakaEslesme = yaka === "Tümü" || hat.yaka === yaka;

    return aramaEslesme && turEslesme && yakaEslesme;
  });

  const bilgiEl = document.getElementById("sonuc-bilgi");
  if (bilgiEl) {
    bilgiEl.textContent = `Toplam ${filtrelenen.length} hat gösteriliyor.`;
  }

  hatlariListele(filtrelenen, listeEl, true);
  haritadaHatlariCiz(filtrelenen);
}

function favoriPaneliniGuncelle() {
  const ul = document.getElementById("favori-listesi-ul");
  const toplamEl = document.getElementById("toplam-sure");
  if (!ul || !toplamEl) return;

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

function sayfaIceriginiYenile() {
  const oneCikanEl = document.getElementById("one-cikan-liste");
  if (oneCikanEl) {
    const oneCikanKodlar = ["M2", "34G", "B1"];
    const oneCikanlar = hatlar.filter((h) => oneCikanKodlar.includes(h.kod));
    hatlariListele(oneCikanlar, oneCikanEl, false);
  }

  filtreleriUygula();
  favoriPaneliniGuncelle();
}

function hatlarSayfasiBaslat() {
  const aramaEl = document.getElementById("arama-kutusu");
  const turEl = document.getElementById("tur-secim");
  const yakaEl = document.getElementById("yaka-secim");
  const sifirlaBtn = document.getElementById("filtre-sifirla");
  const temizleBtn = document.getElementById("liste-temizle");

  if (!aramaEl) return;

  aramaEl.addEventListener("input", () => {
    seciliHatId = null;
    filtreleriUygula();
  });
  turEl.addEventListener("change", () => {
    seciliHatId = null;
    filtreleriUygula();
  });
  yakaEl.addEventListener("change", () => {
    seciliHatId = null;
    filtreleriUygula();
  });

  sifirlaBtn.addEventListener("click", () => {
    seciliHatId = null;
    aramaEl.value = "";
    turEl.value = "Tümü";
    yakaEl.value = "Tümü";
    filtreleriUygula();
  });

  temizleBtn.addEventListener("click", () => {
    favorileriKaydet([]);
    sayfaIceriginiYenile();
  });
}

// 7. Geri Bildirim Formu Doğrulama
function hataGoster(inputEl, hataId, mesaj) {
  const hataEl = document.getElementById(hataId);
  if (hataEl) hataEl.textContent = mesaj;
  if (inputEl) {
    inputEl.classList.toggle("input-hata", Boolean(mesaj));
  }
}

function bildirimleriListele() {
  const listeEl = document.getElementById("bildirim-listesi");
  if (!listeEl) return;

  const bildirimler = JSON.parse(localStorage.getItem(BILDIRIM_ANAHTAR) || "[]");
  listeEl.innerHTML = "";

  if (bildirimler.length === 0) {
    listeEl.innerHTML = `<li class="bos-durum">Henüz geri bildirim göndermedin.</li>`;
    return;
  }

  bildirimler.forEach((b) => {
    const baslik = b.konuBaslik || b.hatKodu || "Genel";
    const li = document.createElement("li");
    li.className = "bildirim-oge";
    li.innerHTML = `
      <strong>${baslik} — ${b.bildirimTuru}</strong>
      <span>${b.aciklama}</span>
    `;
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

    let gecerli = true;

    if (ad.length < 3) {
      hataGoster(adEl, "hata-ad", "Lütfen en az 3 karakterli ad soyad girin.");
      gecerli = false;
    } else {
      hataGoster(adEl, "hata-ad", "");
    }

    const epostaDesen = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!epostaDesen.test(eposta)) {
      hataGoster(epostaEl, "hata-eposta", "Lütfen geçerli bir e-posta adresi girin.");
      gecerli = false;
    } else {
      hataGoster(epostaEl, "hata-eposta", "");
    }

    if (konuBaslik.length < 3) {
      hataGoster(konuEl, "hata-konu", "Lütfen ilgili sayfa veya konuyu yazın (örn: Harita, M4).");
      gecerli = false;
    } else {
      hataGoster(konuEl, "hata-konu", "");
    }

    if (!bildirimTuru) {
      hataGoster(turEl, "hata-tur", "Lütfen bir geri bildirim türü seçin.");
      gecerli = false;
    } else {
      hataGoster(turEl, "hata-tur", "");
    }

    if (aciklama.length < 15) {
      hataGoster(aciklamaEl, "hata-aciklama", "Lütfen en az 15 karakterlik bir açıklama yazın.");
      gecerli = false;
    } else {
      hataGoster(aciklamaEl, "hata-aciklama", "");
    }

    if (!gecerli) {
      sonucEl.textContent = "";
      sonucEl.className = "form-sonuc";
      return;
    }

    const bildirimler = JSON.parse(localStorage.getItem(BILDIRIM_ANAHTAR) || "[]");
    bildirimler.unshift({ ad, konuBaslik, bildirimTuru, aciklama });
    localStorage.setItem(BILDIRIM_ANAHTAR, JSON.stringify(bildirimler));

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

    const veri = await yanit.json();
    const anlik = veri.current;
    const sicaklik = Math.round(anlik.temperature_2m);
    const ruzgar = Math.round(anlik.wind_speed_10m);
    const durum = havaKoduCoz(anlik.weather_code);

    if (ikonEl) ikonEl.textContent = durum.ikon;

    // Hava ve rüzgâr durumuna göre ulaşım tavsiyesi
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
  const yenileBtn = document.getElementById("hava-yenile");
  if (!document.getElementById("hava-durum")) return;

  havaDurumuGetir();
  if (yenileBtn) {
    yenileBtn.addEventListener("click", havaDurumuGetir);
  }
}

// 9. Sayfa Yüklendiğinde Başlat
document.addEventListener("DOMContentLoaded", () => {
  temaBaslat();
  mobilMenuBaslat();
  haritaBaslat();
  menuSayaciniGuncelle();
  sayfaIceriginiYenile();
  hatlarSayfasiBaslat();
  formBaslat();
  havaDurumuBaslat();
});
