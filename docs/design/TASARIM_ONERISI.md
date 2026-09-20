# DentSocia — Tüm ekranlar için yeniden tasarım önerisi

19 Eylül 2026 · Tasarım kapsamı ve ekran envanteri · İlk öneri

## Güncel kararlar — Tasarım 03

**Kullanıcının onayladığı Akış ekranı sabittir.** Önceki sürümdeki içerik ve görsel stiller korundu; yalnızca talep edilen sol üst yan menü girişi eklendi. `approved-feed.js`, onaylı akış içeriğini ayrı tutar. Referans sürüm `dentsocia-onizleme-v2.html` dosyasında saklanır.

- **Yan menü korunur:** soldan açılır, genişliği %78; Kimlik Doğrulama, Eşleşmelerim, Aboneliğim, Kurslar, Etkinlikler; kurum hesabında İşletme; yönetici yetkisinde Yönetici Paneli; geliştirmede Tasarım Önizleme; Çıkış Yap ve Hesabımı Sil. Menü sırası ve rol koşulları mevcut `AppDrawer.tsx` üzerinden alındı.
- **Mesajlar, Keşfet ve eski modallar ayrı sayfa:** geri düğmesi ve tarayıcı geçmişiyle gezilir. Yan menü dışında modal/pencere açılmaz; onay, iptal ve sonuçlar da sayfadır.
- **Profil yeniden tasarlandı:** LinkedIn benzeri kapak ve üst üste avatar kaldırıldı. Dikdörtgen portre, mesleki kimlik, çalışma odağı, numaralı uzmanlık satırları ve meslektaş referansı kullanılıyor.
- **Görsel yön:** minimal ama iddialı; beyaz, koyu mürekkep ve sınırlı kobalt mavisi. Akış onaylıdır; diğer ekranlar değerlendirme için öneridir.

**Tam önizleme:** [dentsocia-onizleme.html](dentsocia-onizleme.html). 80 temel tasarım biriminin tamamı, alt adımlar ve sonuç varyantlarıyla **120 gezilebilir sayfa** olarak yer alır. Soldaki ekran kataloğu veya uygulama navigasyonu ile gezilir. Küçük ekranda “Ekranları seç” düğmesi kataloğu açar. Hesap türü, eğitmen/yönetici yetkisi ve boş/yükleniyor/hata/yetki/kapalı özellik durumları, uygulamanın dışındaki önizleme kontrollerinden seçilir.

Mesaj, profil, başvuru, üyelik ve yönetim etkileşimleri örnek verilerle yerel olarak simüle edilir. Entegrasyon ekranları (Instagram yetkilendirme, ödeme sağlayıcısı ve kamera) temsili geçişlerdir; gerçek hesap, ödeme, kamera veya API işlemi yapılmaz. Hasta görselleri yerine açıkça işaretli yer tutucular kullanılır. Koyu tema bu önizlemede çizilmedi; sonraki görsel uyarlama kapsamındadır.

## Kapsam ve inceleme sınırı

İstek: Mevcut uygulamadaki bütün özellikleri koruyarak bütün ekranları sıfırdan tasarlamak. Tasarım katmanı React Native uygulamasına uygulandı; servisler, özellik anahtarları, API sözleşmeleri ve veriler değiştirilmedi. Ekran–uygulama karşılığı için [EKRAN_ESLESTIRME.md](EKRAN_ESLESTIRME.md) belgesine bakın.

İnceleme mobil navigasyon, ekran/bileşen kodları, mobil API sözleşmeleri, sunucu route'ları, ilgili iş kuralları, tasarım tokenları ve proje belgelerine dayanır. Uygulama simülatörde çalıştırılmadı; canlı ekranların piksel seviyesinde görsel denetimi veya tüm entegrasyonların çalışırlık testi yapılmadı. Kodun bulunması, özelliğin yayında ve çalışır olduğu anlamına gelmez. README'deki tamamlanma ifadeleri yerine kapsam için güncel kod esas alındı. Web klasörü mevcut mobil ürünle eşdeğer bir web uygulaması değildir; bu öneri mobil odaklıdır.

Tasarım envanterinde bir kod dosyası birden çok ekran ve durum olarak ayrılmıştır. Aşağıdaki 80 tasarım birimi, mevcut uygulamada 80 ayrı route bulunduğu anlamına gelmez. Bütün temel birimler artık gezilebilir önizlemede bulunur. Bu belge yapı, davranış ve korunacak kapsamı tanımlar. Önizleme uygulamaya bağlanmış final sürüm değildir; içerikler temsilidir.

## 1. Ürünün tasarım omurgası

DentSocia'nın merkezinde üç ihtiyaç var: mesleki görünürlük, kariyer ve güvenilir iletişim. Topluluk, eğitim ve etkinlikler bu merkezin devamıdır. Güncel öneri beyaz zeminde, kobalt mavisi vurgulu ve mürekkep renkli metinleri olan profesyonel bir arayüzdür. Koyu tema aynı hiyerarşiyi koruyacak ayrı uyarlama olarak kalır; mevcut sistem temasına uyum davranışı uygulama aşamasında korunmalıdır.

Mevcut lacivert/altın kimlik, Fraunces başlıklar, monospace meta yazılar ve cam yüzeyler birlikte güçlü bir dekoratif karakter oluşturuyor. Bu ürün için önerdiğim yön: daha sakin yüzeyler, tek ana yazı ailesi, daha büyük metinler, belirgin işlevler ve insan/mesleki içerik odaklı kartlar. Bu değerlendirme tasarım yorumudur; kullanıcı araştırması sonucu değildir.

### Görsel sistem önerisi

| Öğe | Öneri | Gerekçe |
|---|---|---|
| Açık arka plan / yüzey | `#F1F3F5` / `#FFFFFF` | Kartlar ile sayfa arasında sakin ayrım |
| Ana metin / yardımcı metin | `#17202B` / `#61707E` | Uzun ilan ve vaka açıklamalarında okunabilirlik |
| Ana vurgu | `#2457EB` | Ana eylemler ve seçili navigasyonda ortak kimlik |
| Hafif vurgu yüzeyi | `#F1F5FF` | Etiket ve bilgi alanlarında düşük görsel ağırlık |
| Çizgi | `#E3E6EB` | Gölge yerine yüzey ayrımı |
| Koyu arka plan / yüzey | `#101C22` / `#192A32` | Koyu tema için ayrı yüzey basamakları |
| Koyu metin / vurgu | `#EDF5F4` / `#6DD3C6` | Açık temanın renklerini doğrudan ters çevirmeyen yaklaşım |
| Yazı | Mevcut Manrope ailesi; sistem fontu yedeği | Üç farklı yazı dilini sadeleştirmek |
| Metin ölçeği | Başlık 24–28; bölüm 18–20; gövde 16; yardımcı 13–14 | Mevcut 9.5–13.5 ölçeklerindeki yoğunluğu azaltmak |
| Ölçüler | 4/8 tabanlı boşluk; yatay 16–20; kart içi 16; köşe 12–16 | Öngörülebilir ekran ritmi |
| Kontroller | Ana düğme 48–52 yükseklik; kısa ve açık eylem adı | Dokunma ve okuma kolaylığı |
| İkonlar | Mevcut Lucide ailesi; ikonla birlikte metin | Anlamı sadece simgeye bırakmamak |
| Hareket | Kısa geçişler; kaydırma etkileşimi; azaltılmış hareket karşılığı | İçeriği bastırmayan geri bildirim |

Renk değerleri başlangıç önerisidir; final bileşenlerde gerçek yazı boyutu ve zemin eşleşmeleriyle kontrast kontrolü yapılmalı. Altın, kullanılacaksa yalnızca premium/eğitmen gibi sınırlı anlamlarda kullanılmalı. Doğrulama ile ücretli üyelik aynı rozet olmamalı.

### Mevcut yapıda çözülmesi gereken noktalar

1. Alt navigasyon kodu ikonları gösteriyor, görünür sekme etiketlerini çizmiyor. Yeni tasarımda beş hedefin de adı görünür olacak.
2. Mesajlaşma, kurum profili, kurslar ve etkinlikler gibi kapsamlı işler yüzde 80–90 yükseklikte modal içinde. Yeni tasarımda bunlar tam ekran ve geri dönüşü belirgin akışlar olacak.
3. Profil açılışı düzenleme formuna gidiyor. Yeni profil önce mesleki vitrini gösterecek; düzenleme ayrı ekrana taşınacak.
4. Kurslar, etkinlikler ve işletme araçları ana sayfadaki yan menü üzerinden bulunuyor. Yan menü korunacak; bu araçlar menüden ayrı sayfalara açılacak. İlgili ürün alanlarından da erişilebilir olacak.
5. İlan oluşturma tek uzun form. Yeni yapı bütün alanları koruyarak dört adıma ayrılacak.
6. Rol ve doğrulama farkları işlem sonunda hata olarak karşılanabiliyor. Yeni tasarım gerekliliği eylemden önce açıklayacak.
7. Bazı özellikler sunucuda kapalıyken menü ve ekran girişleri kodda görünür kalıyor. Tasarımda geçici servis hatası, yetki eksikliği ve kapalı özellik ayrı durumlar olacak.

## 2. Bilgi mimarisi

Alt navigasyon: **Akış · Kariyer · Keşfet · Mesajlar · Profil**.

- **Akış:** Vakalar ve Duyurular. Vaka paylaşma düğmesi bu alanın üst bölümünde. Her kartta içerik sahibine erişim ve mevcut bağlamlı mesajlaşma.
- **Kariyer:** Aday için İlanlar / Başvurular / Eşleşmeler; kurum için İlanlarım / Başvurular / Adaylar. Kayıtlı aramalar aday tarafında burada.
- **Keşfet:** Topluluklar / Eğitimler / Etkinlikler / Kurumlar. Bir kategoriye girdikten sonra kendi liste–detay–katılım akışı var.
- **Mesajlar:** Tümü / İş / Vaka / Genel filtreleri ve tam ekran konuşma.
- **Profil:** Mesleki vitrin, profil düzenleme, kariyer tercihleri, doğrulama, referanslar, üyelik ve hesap işlemleri. Kurum için kurum vitrini ve yönetim girişleri.

Bildirimler üst çubukta. Kurumların ilan oluşturması Kariyer'de; eğitmenlerin kurs oluşturması Eğitimler'de; organizatörlerin etkinlik oluşturması Etkinlikler'de. Vaka paylaşma, topluluk gönderisi ve ilan oluşturma tek bir genel gönderi türü gibi sunulmamalı.

Kariyer için ilk ziyaret varsayılanı adayda ilan listesi, kurumda kendi ilanları. Alt navigasyonun yeri değişmez; içerideki araçlar role göre değişir. Eğitmen ayrı kayıt rolü değildir: mevcut kodda seviye 4 yetkisidir. Admin de ayrı görünür yönetim yetkisidir.

## 3. Özelliklerin gerçek durumu

Kaynak: `packages/shared-constants/src/featureFlags.ts` ve ilgili sunucu route'ları.

| Grup | Kodda durum | Tasarım kapsamı |
|---|---|---|
| Giriş/kayıt, profil, KYC, ilan/başvuru, kurum temel profili, aidiyet, bildirim, mesajlar | İlgili route ve ekranlar mevcut | Tamamı |
| Referans, swipe eşleşmesi, Instagram içe aktarma | Özellik anahtarları açık | Tamamı; rol ve entegrasyon şartları korunacak |
| Sosyal vaka akışı | `socialFeed: false`; ana sayfada duyurular seçiliyor | Sosyal akış ve duyuru görünümü birlikte |
| Aday havuzu arama | `candidatePoolSearch: false` | Arama, anonim kart, krediyle erişim, mesaj |
| Eğitim/eğitmen ekonomisi | `instructorEconomy: false` | Kurs, katılım, tamamlama, sertifika ve davet |
| Topluluklar | `communityHubs: false` | Ücretsiz/ücretli topluluk ve yönetici görünümü |
| Dernek araçları / aidat | İki ayrı anahtar kapalı | Duyuru, oylama, aidat ve yönetim |
| Etkinlik/biletleme | `eventTicketing: false` | Etkinlik, bilet, QR ve giriş kontrolü |
| Ödemeler | `payments: false`, ortak kapı | Bütün ödeme türleri tasarımda var; kodda açılmadı |
| Kurum değerlendirmeleri | `orgReviews: false`; eski kapsamda plan dışı notu var | Kullanıcının bütün özellikler isteği doğrultusunda tasarım envanterine dahil |
| Beğeni ve premium içerik kartı | Bileşen önizlemesinde var | Ürün bağlantısı eksik olarak ayrı işaretli |

Instagram bağlantısı ve AI taslak üretiminin aynı kullanıcı yetkisine sahip olduğu varsayılmamalı. AI taslak servisinde eğitmen seviyesi kontrolü var. Kapalı anahtarların açılması tasarım değişikliği değildir ve bu çalışmada yapılmadı.

## 4. Ekran ekran yeniden tasarım

Her satır bir tasarım birimidir; kullanıcının son kararı doğrultusunda küçük onaylar dahil bütün içerik/işlem akışları ayrı sayfa olur. Soldan açılan yan menü korunur. Bütün listelerde ilk yükleme, yenileme, boş sonuç ve yeniden deneme durumları çizilecek.

### A — Katılım ve güven

| ID | Ekran | Yeni düzen ve korunacak işler |
|---|---|---|
| A01 | Giriş | Logo, kısa değer önerisi, etiketli e-posta/şifre, şifre görünürlüğü, giriş ve kayıt bağlantısı; hata alan altında |
| A02 | Hesap türü | “Bireysel” ve “Kurumsal”; hekim/asistan/teknisyen ve klinik/firma/dernek seçenekleri açıklamalı kartlarda |
| A03 | Kayıt | Seçilen rol özeti, e-posta, şifre, tekrar; kuralları yazarken göster; role geri dön |
| A04 | Profil başlangıcı | Var olan vitrin alanlarını kısa kurulum adımında sun; ad/unvan/şehir/uzmanlık; profil düzenlemeye sonradan devam |
| A05 | Doğrulama merkezi | Kimlik, diploma, kurumsal belge; role uygun görevler ve belge durumları. KYC numarasının yanında anlaşılır anlam |
| A06 | Belge yükleme | Belge türü, beyan edilen ad, fotoğraf seçimi/önizleme ve gönderme; desteklenen dosya biçimini açık göster |
| A07 | Doğrulama sonucu | Bekliyor/onaylandı/reddedildi; varsa inceleme notu ve yeniden yükleme; diploma için önce kimlik gerekliliği |
| A08 | Eğitmen daveti kabul | Kod girişi; geçerli/süresi dolmuş/başkasına ait/kullanılmış sonuçları; açılan eğitmen araçları |

### B — Akış ve vaka portfolyosu

| ID | Ekran | Yeni düzen ve korunacak işler |
|---|---|---|
| B01 | Ana akış | Vakalar ve Duyurular ayrımı; yazar, vaka başlığı, okunur özet, görsel ve yetkinlikler; vaka paylaşma girişi |
| B02 | Duyurular | Sistem/editoryal etiketi, başlık, tarih ve metin; karttan tam metin görünümü |
| B03 | Vaka detay | Önce / Tedavi süreci / Sonra grupları, fotoğraf büyütme, açıklama, yetkinlikler ve yazara bağlamlı mesaj; mevcut verinin yeni sunumu |
| B04 | Vaka oluştur — içerik | Başlık, açıklama ve yetkinlikler; manuel giriş ana yol, uygun yetkide Instagram/AI yardımcı yol |
| B05 | Vaka oluştur — görseller | Üç aşama ayrı; küçük önizlemeler, ekle/kaldır ve yükleme durumu |
| B06 | Vaka oluştur — önizleme | Yayınlanacak kart ve detay önizlemesi, düzenlemeye dönüş, paylaşım sonucu; kalıcı taslak kaydı mevcut diye varsayılmaz |
| B07 | Instagram bağlantısı | Bağlantı durumu, bağlan/bağlantıyı kes, yetkilendirme ekranı ve iptal/hata dönüşü |
| B08 | Instagram gönderi seçimi | Medya ızgarası, seçili gönderi ve açıklama; boş hesap/yeniden bağlanma durumları |
| B09 | AI vaka taslağı | Kaynak görsel/açıklama, üretim durumu, düzenlenebilir sonuç; kullanıcı kontrolü sonrası forma aktar |

### C — Aday kariyeri

| ID | Ekran | Yeni düzen ve korunacak işler |
|---|---|---|
| C01 | İlan listesi | Pozisyon → kurum → konum → çalışma tipi → ücret; şeffaflık ve SGK ayrı etiketler; kartın tamamı detaya açılır |
| C02 | İlan detay | Çalışma gün/saatleri, pozisyon, branş, deneyim, ödeme modeli, SGK, maaş min/max ve net/brüt, prim, olanaklar, ünit/hekim sayısı, açıklama, yetkinlikler; alt bölümde Başvur |
| C03 | Başvuru | İlan özeti, isteğe bağlı mesaj, gönderme, gönderildi/already-applied/ilan kapalı durumları |
| C04 | Başvurularım | Bekleyen/onaylanan/reddedilen; tarih, ilan, kurum ve mesaj erişimi; olmayan mülakat aşamaları icat edilmez |
| C05 | Başvuru detayı | Gönderilen mesaj, mevcut durum ve ilgili işverene bağlamlı sohbet |
| C06 | Kayıtlı aramalar | Arama adı ve kriter özeti, yeni arama, silme; kaydedilmiş ilanlarla karıştırılmaz |
| C07 | Arama kriteri kaydet | Konum, çalışma tipi, pozisyon, branş, tecrübe ve yetkinlikler; açık özet ve kaydet |
| C08 | İlan keşfet — kaydır | Mesleki bilgi ağırlıklı kart; Geç / İlgileniyorum açık düğmeleri; hareket zorunlu değil |
| C09 | Eşleşmeler | Karşı taraf, ilgili ilan, tarih ve sohbet; eşleşme sonucu küçük onay görünümü |
| C10 | İşe giriş sonrası doğrulama | Mevcut soruyu açık göster; evet/hayır ve yanıtlandı durumu; yıldız puanlamasından ayrı |

### D — Kurum ve işe alım

| ID | Ekran | Yeni düzen ve korunacak işler |
|---|---|---|
| D01 | İlanlarım | Açık/kapalı ilanlar; bitiş tarihi ve kapanma nedeni; başvurular, aday bul, uzat, kapat/yeniden aç |
| D02 | İlan oluştur — temel | Başlık, açıklama, konum, pozisyon, branş, yetkinlikler |
| D03 | İlan oluştur — çalışma | Çalışma tipi, günler, başlangıç/bitiş saatleri, deneyim ve SGK |
| D04 | İlan oluştur — ücret/klinik | Ödeme modeli, isteğe bağlı min/max maaş ve net/brüt, prim, olanaklar, ünit ve hekim sayısı |
| D05 | İlan önizleme/yayın | Adayın göreceği düzen; eksik alanlara dön; doğrulama/kredi şartını yayınlamadan önce göster |
| D06 | Gelen başvurular | İlan başlığı sabit bağlam; aday özeti, başvuru mesajı, durum ve profil erişimi |
| D07 | Başvuru değerlendirme | Onayla, reddet, mesaj; onaylanan başvuruda “Pozisyon doldu”; onay ile işe alım ayrı |
| D08 | Aday kaydırma | İlan bağlamı, aday deneyimi ve istenen pozisyonlar; geç/ilgilen; eşleşince sohbet |
| D09 | Aday havuzu arama | Şehir, yetkinlik, min/max deneyim; arama ve sonuçlar; görünürlük kurallarına uyum |
| D10 | Kilitli aday / erişim | Ad/fotoğraf yerine anonim özet; şehir/deneyim/yetkinlik; “1 kredi ile iletişime geç”; açılmış/yetersiz kredi durumları |
| D11 | İşletme merkezi | Kurum yönetimi, aidiyet talepleri, ilan kredisi, aday erişim kredisi ve premium ayrı bölümler |
| D12 | Aidiyet talepleri | Başvuran, profil erişimi ve onay/ret; kuruma bağlanma ile kurs/topluluk üyeliğini ayır |

### E — Profiller ve referanslar

| ID | Ekran | Yeni düzen ve korunacak işler |
|---|---|---|
| E01 | Kendi profilim | Avatar, ad/unvan, şehir/kurum, biyografi, yetkinlikler; düzenle ve kariyer tercihleri ikincil girişler |
| E02 | Profil düzenle | Avatar yükleme, ad, unvan, bio, işyeri, şehir, mikro-yetkinlikler; açık alan etiketleri |
| E03 | Kariyer tercihleri | İş arıyorum, gizli arama, istenen pozisyonlar ve toplam deneyim; görünürlük açıklaması |
| E04 | Deneyim düzenle | İş unvanı, işyeri, başlangıç/bitiş yılı, devam ediyor; ekle/sil/kaydet |
| E05 | Kurum bağlantısı | Kurum arama, başvuru gönderme, bekleyen talep ve bağlı kurumdan ayrılma |
| E06 | Başkasının profili | Mevcut public profile alanları, yetkinlik ve görünür referanslar; mesaj ana eylem, şikâyet taşma menüsünde |
| E07 | Referanslarım | Bekleyen istekler ve yazılmış referanslar; isteği yanıtla, görünür/gizli yap |
| E08 | Referans yaz/iste | Hedef kişi özeti, ilişkiniz, metin; gönderildi ve mevcut istek durumları |
| E09 | Kurum vitrini | Hakkında / Ekip / İlanlar / Vakalar; doğrulama durumu ve işe giriş sonrası şart uyumu ayrı bilgi alanları |
| E10 | Kurum değerlendirme | Mevcut yıldız puanı, yorumlar ve değerlendirme; kapalı özellik olduğu belirtilen tasarım varyantı |

### F — Topluluk ve dernek

| ID | Ekran | Yeni düzen ve korunacak işler |
|---|---|---|
| F01 | Keşfet merkezi | Topluluk, eğitim, etkinlik ve kurum aramasına açık kategori girişleri; evrensel arama varmış gibi davranma |
| F02 | Topluluk listeleri | Keşfet / Üyeliklerim / Yönettiklerim; ücretsiz/ücretli bilgisi ve ilgili yetkinlikler |
| F03 | Topluluk detay | Hakkında, gönderiler, üyelik; katıl/üye ol/ayrıl; içerik kilidi ve boş topluluk durumları |
| F04 | Topluluk gönderisi | Mevcut metin gönderimi için sade oluşturucu; yazılıyor/gönderiliyor/başarısız durumları |
| F05 | Topluluk oluştur | Ad, açıklama, yetkinlik, ücretsiz/ücretli ve aylık fiyat; ücretli seçenekte eğitmen koşulu |
| F06 | Dernek duyuruları | Liste, tam metin ve yetkiliye başlık/metin oluşturma; üye ile yönetici görünümü |
| F07 | Oylamalar | Soru, seçenekler, oy verme, sonuç ve kapalı durumu; yöneticiye oluştur/kapat |
| F08 | Aidat üyeliğim | Plan adı, tutar, aylık/yıllık dönem, üyelik durumu, ödeme ve iptal |
| F09 | Aidat yönetimi | Plan oluşturma, tutar/dönem, abone listesi ve durumları; desteklenmeyen plan düzenlemesini varsayma |

### G — Eğitim ve sertifika

| ID | Ekran | Yeni düzen ve korunacak işler |
|---|---|---|
| G01 | Eğitim kataloğu | Başlık, eğitmen, yetkinlik ve açıklama; detay ve katılım |
| G02 | Eğitim detay | Eğitmen, açıklama ve konu alanları; katıl/kayıtlı/kendi kursu durumları |
| G03 | Eğitimlerim | Kayıtlı/tamamlandı ayrımı ve sertifika erişimi |
| G04 | Eğitim oluştur/yönet | Eğitmene başlık, açıklama, yetkinlikler, kendi kurs listesi ve kurs seçimi |
| G05 | Katılımcı yönetimi | Katılımcılar, kayıt durumu, tamamlandı işaretleme; sertifika oluşumu sonucunu göster |
| G06 | Sertifika / doğrulama | Sertifika bilgisi ve paylaşım; doğrulama bağlantısı ve geçersiz kod durumu. Video ders oynatıcısı mevcut kapsam olarak sunulmaz |

### H — Etkinlik ve bilet

| ID | Ekran | Yeni düzen ve korunacak işler |
|---|---|---|
| H01 | Etkinlik listesi | Tarih ve başlık önde, konum ve organizatör; bilet seçeneklerine detaydan geç |
| H02 | Etkinlik detay | Açıklama, başlangıç/bitiş, konum, bilet türleri, fiyat ve kontenjan; doldu durumu |
| H03 | Biletlerim / bilet | Liste ve QR bilet görünümü; etkinlik/konum/tarih, bilet türü ve kullanıldı durumu; paylaş |
| H04 | Etkinlik oluştur/yönet | Başlık, açıklama, konum, tarih-saat seçicileri, bilet adı/fiyat/kapasite; kendi etkinlikleri |
| H05 | Katılımcılar / giriş tarama | Katılımcı listesi, QR kamera, izin/no-camera, geçerli/geçersiz/önceden kullanıldı ve sonraki bilet |

### I — Ödeme, hesap ve yönetim

| ID | Ekran | Yeni düzen ve korunacak işler |
|---|---|---|
| I01 | Üyelik/premium | Plan, dönem ve durum; abone ol/iptal; kişisel ve kurumsal planın ayrı içerikleri |
| I02 | Krediler | İlan kredisi ve aday erişim kredisi ayrı bakiyeler; satın alma ve kullanım anlamı |
| I03 | Ortak ödeme akışı | Altı varyant: abonelik, ilan kredisi, aday erişim kredisi, topluluk üyeliği, dernek aidatı, etkinlik bileti. Sipariş özeti, mevcut fatura alanları, sağlayıcı formu ve dönüş |
| I04 | Ödeme sonuçları | Başlatılıyor, kullanıcı iptali, doğrulanıyor, başarılı, başarısız; yenilenen bakiye/üyelik; başarıyı sadece pencere kapanmasına bağlama |
| I05 | Bildirimler | Okunmuş/okunmamış; doğrulama ve başvuru gibi türler; tarih ve ilgili içeriğe geçiş tasarımı |
| I06 | Mesaj listesi | Tümü / İş / Vaka / Genel, kişi, son mesaj, zaman, okunmamış sayısı |
| I07 | Konuşma | Tam ekran, kişi ve geldiği bağlam; mesajlar, gönderim durumu, klavye üstü oluşturucu |
| I08 | Hesap / çıkış / silme | Profil altından erişim; çıkış ve hesap silme ayrımı; silme için sonuçları anlatan açık onay |
| I09 | Şikâyet | Kullanıcı/vaka/ilan/mesaj hedef türleri, mevcut nedenler, açıklama, gönderildi durumu |
| I10 | Yönetici alanı | Belge inceleme/onay-ret, şikâyet çöz/reddet; sunucuda bulunan eğitmen daveti oluştur/listele için eksik yönetim yüzeyi |
| I11 | Tasarım bileşen kataloğu | Sadece geliştirmede; yeni düğme, alan, kart, rozet, avatar, skeleton, boş/hata/kilit durumları; üretim navigasyonunda görünmez |

## 5. Kaybolmaması gereken kurallar

- Vaka paylaşımında kimlik doğrulama; ilan yayınında kurum rolü ve kurumsal doğrulama; AI taslak, kurs oluşturma ve ücretli toplulukta eğitmen yetkisi dikkate alınmalı.
- KYC bir satın alma paketi değildir. Kurumsal doğrulama, diploma doğrulaması ve eğitmen statüsü farklı anlamlarla gösterilmeli.
- Gizli iş arama açıklaması gerçek davranışa uygun olmalı: mevcut eşleştirme kodu gizli adayları keşiften çıkarıyor. “Sadece mevcut işverenim göremez” gibi desteklenmeyen bir vaat yazılmamalı.
- Aday havuzunda kilitli sonuçların adı ve fotoğrafı sunucudan null geliyor; tasarım bunları bulanık gerçek kişi fotoğrafıyla temsil etmemeli.
- Başvuru kabulü, karşılıklı swipe eşleşmesi ve pozisyonun dolması üç ayrı olay.
- İlanın kapatılması, süresinin dolması ve işe alımla dolması farklı sonuç durumları.
- İşe giriş sonrası doğrulama oranı örneklem sayısıyla birlikte gösterilmeli; belge doğrulaması ve kullanıcı yıldız puanıyla birleşmemeli.
- Ödeme türleri ortak bileşen kullanabilir, fakat tekrar eden ödeme ile tek seferlik kredi/biletin açıklamaları ayrı kalmalı.
- Topluluktan ayrılma ve ücretli üyelik iptalinin sonuçları gerçek servise göre yazılmalı; tasarımda kendiliğinden iade sözü verilmemeli.
- Ücretsiz/ücretli, yetkisiz, kapalı özellik, ağ hatası ve boş içerik ayrı çizilmeli.

## 6. Tasarım önerisi ile yeni ürün geliştirmesi arasındaki sınır

Aşağıdakiler mevcut kodda tam çalışan özellik olarak doğrulanmadı; çizimlerde bulunurlarsa “ek bağlantı/ürün geliştirmesi” diye işaretlenmeli:

| Alan | Bulgular / tasarıma etkisi |
|---|---|
| Global arama, takip, sosyal yorum/beğeni ve ilan kaydetme | Bileşen olması servis/akış olduğu anlamına gelmiyor. İlk taslakta çalışıyor gibi düğme eklenmemeli |
| İlan listesini filtreleme | Mevcut liste sorgusu cursor/limit alıyor. Kayıtlı arama kriterleri var; bu, ilan listesi filtre API'si olduğu anlamına gelmez |
| Vaka detay bağlantısı | Mevcut akış nesnesi detay görünümüne taşınabilir; bağımsız vaka ID'siyle detay getirme route'u ayrıca gerekebilir |
| Zengin kişisel portfolyo | Public profile cevabı bio, kurum/şehir, yetkinlik ve referans içeriyor; kişinin vakaları ve kariyer geçmişini birleştirmek ek veri bağlantısı ister |
| Public profile doğrulama rozeti | Public profile cevabında KYC alanı yok. Görünür rozet için doğrulanmış alanın eklenmesi gerekir |
| Bildirimden ilgili ekrana gitme | Mevcut bildirim basma işlemi okundu yapıyor; hedef yönlendirmeleri ayrıca bağlanmalı |
| Şikâyet girişleri | Ortak modal dört hedef türünü destekliyor; mevcut görünür kullanım kullanıcı profilinde. Vaka/ilan/mesaj girişlerinin bağlanması gerekir |
| Eğitmen daveti yönetimi | Sunucu oluştur/listele uçları var; mevcut admin modalında bu yönetim bölümü yok |
| Şifremi unuttum, sosyal giriş | Mevcut auth route'larında görülmedi. Tasarımda çalışan özellik gibi sunulmayacak |
| Premium içerik kilidi | LockedCard önizlemesi var; içerik erişim modeli ve ürün entegrasyonu ayrıca doğrulanmalı |
| Kurs video oynatıcı, sınav, yüzde ilerleme | Mevcut kayıt/tamamlama/sertifika modeli bunları kanıtlamıyor |
| Hesap ayarları | Mevcut tema sistem görünümünü izliyor; manuel tema seçimi ve yeni bildirim tercihleri ek uygulama işi olur |

Bu ayrım özellikleri elemek için değil, bütün mevcut özellikleri korurken olmayan işlevleri varmış gibi tasarlamamak içindir.

## 7. Ortak durum ve bileşen şartnamesi

Her ana ekranda içerik dolu, ilk kullanım/boş, yükleniyor, hata/yeniden dene ve rol/yetki varyantları. Uzun listelerde sayfalama; dosya yüklemede ilerleme veya açık bekleme durumu ve başarısızlıkta tekrar; formlarda alan hatası, gönderiliyor ve başarı. Ekrandan ayrılmada kaydedilmemiş değişiklik uyarısı; kalıcı taslak saklama ayrı bir kapsamdır.

Kart aileleri: vaka, ilan, kişi/aday, kurum, topluluk, kurs, etkinlik ve bildirim. Ortak geometri paylaşırlar, bilgi sıralaması aynı olmak zorunda değildir. Her ekranda bir baskın ana eylem. Form etiketi placeholder'ın yerine geçmez. Durumlar metin+ikonla anlaşılır; yalnızca renkle anlatılmaz.

Erişilebilirlik hedefleri: metin büyütmede yeniden akış, ekran okuyucu etiketleri, yeterli kontrast, platforma uygun dokunma alanı, klavye/safe-area kontrolü, hareket azaltma ve renk dışı durum işaretleri. Kontrol boyutları başlangıç tasarım hedefidir; cihazda denetlenecek.

## 8. Tasarım üretim sırası ve kabul ölçütü

1. Görsel dil ve ortak bileşenler; Akış, İlan detay, Profil ana ekranlarıyla doğrulama.
2. Bütün aday kariyer akışı; başvurudan mesajlaşma ve işe giriş doğrulamasına kadar.
3. Kurum ilan oluşturma/yönetim, aday bulma ve aidiyet akışları.
4. Profil, KYC, referans, vaka oluşturma, Instagram/AI ve hesap işlemleri.
5. Topluluk, dernek, eğitim, sertifika, etkinlik ve biletleme.
6. Bütün ödeme türleri, admin, bildirim hedefleri ve hata/boş/yetki durumları.

Bu sıra kapsam daraltması değildir: A01–I11 arasındaki bütün birimler tasarım takibinde kalır. Bir ekran yalnızca güzel görünen dolu durumuyla tamamlanmış sayılmaz. Her teslimde giriş noktası, geri dönüş, ana eylem, alanlar, rol farkı, kapalı özellik ve hata durumları bulunmalı. Son kontrolde bütün mevcut ekran/bileşen dosyaları aşağıdaki eşleme ile tek tek kapatılmalı.

## 9. Kaynaklar

Proje bulguları: `apps/mobile/src/navigation`, `apps/mobile/src/features`, `apps/mobile/src/services`, `apps/server/src/routes`, ilgili `services`/`validators`, `packages/shared-constants/src/featureFlags.ts`, `packages/ui-tokens/src`.

Navigasyon ve okunabilirlik kararlarını kontrol etmek için resmi kaynaklar:
- [Android — Navigasyon kalıpları](https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns): aynı düzeyde üç–beş ana hedef.
- [Apple — Tipografi](https://developer.apple.com/design/human-interface-guidelines/typography): okunabilirlik, hiyerarşi ve yazı ailesi tutarlılığı.

Renk paleti, ekran gruplaması ve üretim sırası DentSocia için tasarım önerisidir; bu kaynakların zorunlu kıldığı tek çözüm değildir.

## 10. Mevcut dosya → yeni tasarım eşlemesi

| Mevcut dosya | Yeni tasarım birimi |
|---|---|
| `admin/components/AdminModal.tsx` | I10 |
| `auth/screens/LoginScreen.tsx` | A01–A03 |
| `business/components/BusinessModal.tsx` | D11–D12, I01–I02 |
| `business/components/JobCreditCheckoutWebView.tsx` | I03–I04 |
| `business/components/SniperCreditCheckoutWebView.tsx` | I03–I04 |
| `business/components/SniperSearchModal.tsx` | D09–D10 |
| `cases/components/InstagramConnectWebView.tsx` | B07 |
| `cases/components/InstagramImportModal.tsx` | B07–B08 |
| `cases/screens/CreateCaseScreen.tsx` | B04–B06, B09 |
| `courses/components/CoursesModal.tsx` | G01–G06 |
| `devPreview/screens/DesignPreviewScreen.tsx` | I11 |
| `events/components/EventTicketCheckoutWebView.tsx` | I03–I04 |
| `events/components/EventsModal.tsx` | H01–H04 |
| `events/components/TicketCheckInScanner.tsx` | H05 |
| `feed/screens/AnnouncementFeedScreen.tsx` | B02 |
| `feed/screens/FeedScreen.tsx` | B01, B03 |
| `hubs/components/CreateHubModal.tsx` | F05 |
| `hubs/components/HubDetailModal.tsx` | F03–F04 |
| `hubs/components/HubMembershipCheckoutWebView.tsx` | I03–I04 |
| `hubs/screens/HubsScreen.tsx` | F02 |
| `inbox/components/InboxHeaderButton.tsx` | I06 giriş |
| `inbox/components/InboxModal.tsx` | I06–I07 |
| `inbox/components/InboxView.tsx` | I06–I07 |
| `jobs/components/ApplicantsModal.tsx` | D06–D07 |
| `jobs/components/ApplyModal.tsx` | C03 |
| `jobs/components/CreateJobModal.tsx` | D02–D05 |
| `jobs/components/JobListTab.tsx` | C01–C02 |
| `jobs/components/MyApplicationsTab.tsx` | C04–C05, C10 |
| `jobs/components/MyPostingsTab.tsx` | D01 |
| `jobs/components/SavedSearchModal.tsx` | C06–C07 |
| `jobs/screens/CareerScreen.tsx` | C01–C10, D01 |
| `kyc/components/KycModal.tsx` | A05–A07 |
| `matching/components/CandidateSwipeModal.tsx` | D08 |
| `matching/components/JobSwipeTab.tsx` | C08 |
| `matching/components/MatchesModal.tsx` | C09 |
| `matching/components/SwipeCard.tsx` | C08, D08 ortak etkileşim |
| `notifications/components/NotificationsHeaderButton.tsx` | I05 giriş |
| `notifications/components/NotificationsModal.tsx` | I05 |
| `orgs/components/OrgDuesCheckoutWebView.tsx` | I03–I04 |
| `orgs/components/OrgProfileModal.tsx` | E09–E10, F06–F09 |
| `profile/components/CareerTab.tsx` | E03–E04 |
| `profile/components/ShowcaseTab.tsx` | A08, E02, E05, E07–E08 |
| `profile/screens/ProfileScreen.tsx` | E01 |
| `profiles/components/UserProfileModal.tsx` | E06, E08, I09 |
| `subscription/components/CheckoutWebView.tsx` | I03–I04 |
| `subscription/components/SubscriptionModal.tsx` | I01 |

Ayrıca `navigation/MainTabNavigator.tsx`, `AppDrawer.tsx`, `RootNavigator.tsx` yeni bilgi mimarisine; `components/ReportModal.tsx` I09'a eşlenir. Paylaşılan bütün görsel bileşenler I11 kataloğunda yeniden ele alınır.

## 11. Önizleme doğrulaması

- 80/80 temel tasarım birimi sayfa tanımlarına eşlendi.
- 120 sayfa render edildi; 232 sayfa/form bağlantısı ve 34 eylem hedefi otomatik olarak kontrol edildi.
- Onaylı Akış içeriği kaynak metin ve normalize DOM düzeyinde önceki sürümle eşleştirildi.
- Yan menü aç/kapat, kurum/yönetici rol farkları, altı ödeme türü, yerel mesaj gönderme, profil düzenleme ve beş alternatif ekran durumu kontrol edildi.
- Safari’de Akış, yeni Profil, Mesajlar ve yan menüden Kurslar geçişi incelendi.
- Kontroller HTML tasarım önizlemesine aittir; React Native uygulaması veya gerçek servis entegrasyon testi değildir.

## A bölümü görsel revizyonu · 20 Eylül 2026

Yalnızca Katılım ve Doğrulama bölümündeki 9 ekran yenilendi. Diğer 111 ekranın içeriği, Akış tasarımı ve mevcut ortak stiller korundu. Yeni görsel kurallar `preview-auth.css` içinde A bölümüne özel tutulur.

- **Giriş:** `DentSociaLogo` klasöründeki gerçek SVG amblem ve yatay logo kullanılır. Kobalt zemin üzerinde logodan türeyen büyük amblem, 4,5 saniyelik sakin bir açılış hareketi yapar. Hareket azaltma tercihi etkinse animasyon çalışmaz.
- **Hesap seçimi:** Altı hesap türü, yerel radyo kontrolü kullanan seçilebilir kartlara dönüştürüldü.
- **Kayıt ve ilk profil:** Ortalanmış marka ve başlıklar, korunmuş iki adımlı ilerleme çubuğu, yeni alan ve düğme görünümü. Yetkinlik kutuları özel seçim görünümüne sahip. Profil oluşturulana kadar ana gezinme gizli.
- **Doğrulama:** Merkez, dosya yükleme, bekleyen/reddedilen belge ve eğitmen daveti ekranları aynı görsel dilde düzenlendi. Mevcut ikonlar korundu.
- **Renk:** Genel uygulama paleti değiştirilmedi. A bölümünde mevcut kobaltın koyu tonu, açık mavi alanlar ve anlam taşıyan yeşil/kehribar durum renkleri kullanıldı.

Önizleme: `dentsocia-onizleme.html#A01`. İşlemler yerel örneklerdir; uygulama kodu ve sunucu işleyişi değiştirilmedi. 120 sayfalık gezinme kontrolü ve A dışındaki 111 sayfanın önceki içerikle eşitlik kontrolü geçti.

### Mobil uygulamaya aktarım · 20 Eylül 2026

A bölümünün görsel dili mevcut React Native giriş/kayıt, kimlik doğrulama ve eğitmen daveti bileşenlerine aktarıldı. `AuthDesign.tsx` yalnızca bu alanlara özel bileşenleri içerir; ortak tema, Button/Input bileşenleri ve diğer ekranlar değiştirilmedi. SVG yolları kök `DentSociaLogo` varlıklarından alındı. Hareket azaltma tercihi, klavye ve güvenli ekran alanları desteklenir.

İşleyiş korundu: gerçek giriş/kayıt çağrıları, rol değerleri, doğrulama koşulları, fotoğraf seçme/yükleme ve davet kabulü aynı işlevleri kullanır. KYC mevcut görünürlük ve kapatma sözleşmesiyle tam ekran sunulur. Önizlemedeki ayrı ilk profil adımı canlı uygulamada bulunmadığından yeni bir kayıt adımı veya profil kaydetme işlemi eklenmedi. İlerleme göstergesi mevcut iki kayıt adımını (hesap türü / hesap bilgileri) yansıtır. PDF desteği eklenmedi; mevcut fotoğraf seçimi korunur. Örnek veri veya demo doğrulama kodu canlı uygulamaya taşınmadı.

Doğrulama: TypeScript kontrolü, mevcut Jest uygulama testi, ESLint ve iOS/Android Metro paketlemesi başarılı. Giriş, kayıt, yükleme ve davet dahil yedi mevcut işlem işlevi birebir korundu. Cihaz önizlemesine erişilemediği için bu aktarımın simülatör görsel kontrolü yapılamadı.

## Tüm uygulamaya aktarım · 20 Eylül 2026

A bölümünün ardından mevcut B–I ekranları da onaylı tasarım diline geçirildi. Alt gezinme, Akış, Keşfet, profil özeti, ilan detayı ve adımlı vaka/ilan formları düzenlendi; ortak kartlar, tipografi, renkler ve tam ekran sunum tüm mevcut özelliklere uygulandı. Sol üst menü korundu.

Bölüm eşleştirmeleri, işleyişi koruma kontrolleri ve cihaz önizlemesi sınırlaması için [Uygulama aktarımı](UYGULAMA_AKTARIMI.md) belgesine bak.
