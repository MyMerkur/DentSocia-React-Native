# Onaylı tasarımın React Native uygulamasına aktarımı

20 Eylül 2026. Referans: `dentsocia-onizleme.html` ve `TASARIM_ONERISI.md`.

## Kapsam

A bölümüne yapılan önceki aktarımın ardından B–I bölümlerinin mevcut uygulama karşılıkları da güncellendi. Tasarımlar gerçek servis verilerini kullanır; önizlemedeki örnek kişiler, ücretler, belgeler, başarı durumları ve sayılar uygulamaya eklenmedi.

| Bölüm | Uygulamadaki aktarım |
| --- | --- |
| A · Katılım ve doğrulama | Önceki aktarım korundu: gerçek SVG logo, giriş animasyonu, kayıt kartları, doğrulama ve eğitmen daveti. |
| B · Akış ve vaka | Vaka paylaşma alanı, Vakalar/Duyurular sekmeleri, düz beyaz gönderiler, yazar/tarih düzeni, vaka ayrıntısında aşamalı fotoğraflar. Vaka formu İçerik/Görseller/Son kontrol adımlarına ayrıldı. Instagram taslağı ayrı tam ekran alanda. |
| C · Aday kariyeri | Kariyer başlığı, kayıtlı aramalar, ilan/başvuru/eşleşme görünümleri, belirgin ücret bilgisi, çalışma koşullarını gösteren ilan detayı, tam ekran başvuru ve kayıtlı arama formları. |
| D · Kurum ve işe alım | İlan yönetimi, başvuranlar, aday arama/erişim, kredi bakiyeleri ve kurum bağlantıları yeni ortak kart/form diliyle düzenlendi. İlan oluşturma Pozisyon/Çalışma koşulları/Ücret ve olanaklar adımlarında. |
| E · Profil ve referans | Kapaksız profil özeti, dikdörtgen portre, numaralı çalışma alanları, kariyer/deneyim ve referans bağlantıları. Düzenleme tam ekran açılır. Mevcut referans, kurum bağlantısı ve kariyer düzenleme araçları korunur. Ziyaret edilen kişi/kurum profilleri de yeni tipografi ve portre dilini kullanır. |
| F · Keşfet ve topluluk | Yeni Keşfet ana sayfası; topluluk, eğitim ve etkinlik girişleri. Topluluk listeleri, oluşturma/detay, kurum duyuruları, oylamalar ve aidat araçları yeni yüzey ve kontrolleri kullanır. |
| G · Eğitim ve sertifika | Kurs/katılım/yönetim, kurs oluşturma, katılımcılar ve sertifika alanları tam ekran ve ortak kart/form diline geçti. Gerçek QR ve sertifika bağlantıları korundu. |
| H · Etkinlik ve bilet | Etkinlik listeleri, oluşturma, biletler, katılımcılar, QR kontrol ve ödeme görünümü yenilendi. Bilet ödeme panelinin karartılmış arka planı kaldırıldı. |
| I · Hesap ve yönetim | Mesajlar alt gezinmede bağımsız ekran; konuşmaların kontrastı ve listeleri yenilendi. Bildirimler, abonelik, kredi, raporlama ve yönetim ekranları ortak tam ekran sunuma geçti. Altı ödeme formu küçük ekranda kaydırılabilir; sağlayıcı WebView alanı esnek. |

## Ortak tasarım

- Beyaz/açık gri yüzeyler, `#17202B` metin, `#2457EB` kobalt. Sistem koyu teması korunur.
- Manrope tipografi; eski serif/mono ve gold token adları uyumluluk için tutulur, değerleri yeni tasarıma karşılık gelir.
- Daha düz kartlar, küçük köşe yarıçapları, ince sınırlar, belirgin başlıklar, sade düğmeler ve seçim alanları.
- Alt gezinme: **Akış / Kariyer / Keşfet / Mesajlar / Profil**. Vaka paylaşma Akış içindeki ayrı gezinme ekranına taşındı.
- Sol üst yan menünün kodu, yüzde 78 genişliği, öğe sırası ve rol koşulları değiştirilmedi.
- `ModalShell` mevcut görünürlük/kapatma sözleşmesini koruyarak tam ekran sunar. Altyapıda React Native `Modal` kullanımı sürer; kullanıcıya alttan çıkan panel veya karartılmış diyalog göstermez. Özelliklerin yerel durumları ve kapanış işlevleri korunur.

## İşleyişin korunması

26 servis dosyası, oturum/tema store dosyaları ve 125 mevcut işlem işlevi önceki kaynakla karşılaştırıldı. Servisler ve store dosyaları aynıdır; işlem işlevlerinde iş mantığı değişmedi. Eski özel alt gezinme `handlePress` işlevinin yerini React Navigation'ın standart sekme gezinmesi aldı. Bu, tasarımın gezinme sunumuna ait değişikliktir.

Özellik bayrakları, izin/rol koşulları, doğrulama eşikleri, form alanları, ücret/vergi hesaplama, ödeme geri dönüşleri, polling, socket olayları ve API veri biçimleri değiştirilmedi. Sunucu ve `.env` dosyaları değiştirilmedi. Yeni bir gerçek hesap, ödeme veya gönderi oluşturularak test yapılmadı.

Önizlemedeki 120 görünüm birebir 120 yeni React Native route olarak oluşturulmadı: mevcut bileşenler, veri durumları ve alt görünümler aynı özellikleri yeni tasarımla sunar. Önizlemede olup mevcut işleyişte bulunmayan ayrı ilk profil kaydı gibi yeni ürün akışları eklenmedi.

## Kontroller

- TypeScript: başarılı.
- ESLint: başarılı.
- Jest: 3 test dosyası, 5 test başarılı. Mevcut uygulama render kontrolüne ek olarak form adımlarında veri korunması, son adımda mevcut API payload'ı, gerçek profil/ilan verileri ve yeni gezinmeden vaka paylaşımı/mesajlara erişim kontrol edildi.
- iOS ve Android Metro üretim JavaScript paketleri: başarılı. Bu kontrol native Xcode/Gradle derlemesi değildir.
- Cihaz önizlemesine erişim zaman aşımına uğradı. Gerçek simülatör ekranlarında görsel ve dokunmatik kabul kontrolü henüz yapılmadı.
