# 120 görünüm eşleştirme denetimi

Bu liste, `dentsocia-onizleme.html` içindeki görünüm kimliklerini React Native'deki
sunum karşılığıyla eşleştirir. `Ayrı sayfa`, mevcut veriyi/işlemi koruyarak tam ekran
sunulan görünümü; `Durum`, aynı sayfanın gerçek API sonucuna göre değişen görünümünü;
`Mevcut akış`, önizlemede ayrı örnek sayfa olsa da uygulamada tek gerçek akış içinde
kalması gereken görünümü anlatır.

| Grup | Görünümler | React Native karşılığı | Sunum |
| --- | --- | --- | --- |
| A | A01–A03 | `LoginScreen` | giriş, rol seçimi, hesap bilgileri |
| A | A04 | mevcut profil düzenleme başlangıcı (`ProfileScreen`) | mevcut akış |
| A | A05–A08 | `KycModal`, `ShowcaseTab` eğitmen daveti | ayrı sayfa/durum |
| B | B01–B03 | `FeedScreen`, `AnnouncementFeedScreen` | akış, duyuru detayı, vaka detayı |
| B | B04–B06 | `CreateCaseScreen` | üç adımlı ayrı sayfa |
| B | B07–B09 | `InstagramConnectWebView`, `InstagramImportModal`, taslak alanı | mevcut bağlantı/taslak akışı |
| C | C01–C10 | `CareerScreen`, `JobListTab`, `MyApplicationsTab`, `SavedSearchModal`, `JobSwipeTab`, `MatchesModal`, `JobDetailPage` | ayrı detay ve durum sayfaları |
| D | D01–D12 | `MyPostingsTab`, `CreateJobModal`, `ApplicantsModal`, `BusinessModal`, `SniperSearchModal` | adımlı ilan oluşturma, aday/aidiyet akışları |
| E | E01–E10 | `ProfileOverview`, `ProfileScreen`, `ShowcaseTab`, `CareerTab`, `UserProfileModal`, `OrgProfileModal` | profil, referans ve kurum sayfaları |
| F | F01–F09 | `DiscoverScreen`, `HubsScreen`, `HubDetailModal`, `CreateHubModal`, `OrgProfileModal` | keşfet/topluluk/dernek akışları |
| G | G01–G06X | `CoursesModal` | kurs detayı, katılım, yönetim, sertifika ve durumları |
| H | H01–H05N | `EventsModal`, `EventTicketCheckoutWebView`, `TicketCheckInScanner` | etkinlik, bilet, QR ve kamera durumları |
| I | I01–I11 | `SubscriptionModal`, ödeme WebView'leri, `InboxView`, `NotificationsModal`, `ReportModal`, `AdminModal`, `AppDrawer` | hesap, ödeme, mesaj, bildirim ve yönetim akışları |

## Önizleme ile bilinçli farklar

Önizlemedeki A04, A07R, G06X, H05X, H05U, H05P/H05N, I04F/I04W/I04C gibi sayfalar
sunucudan gelen gerçek sonuç, cihaz izni veya sağlayıcı geri dönüşüyle ortaya çıkar.
Uygulamada bunlar için uydurma örnek veri ya da yalnızca tasarım göstermek için sahte
düğme eklenmedi. A04 için kayıt sonrasına yeni bir zorunlu ürün adımı eklenmedi;
kullanıcı profilini mevcut profil düzenleme akışından tamamlar. Diğerleri aynı
sayfanın hata, bekleme, iptal veya izin durumu olarak sunulurlar.

Önizlemedeki I031–I036, altı ayrı ödeme ürünü sayfasını temsil eder. React Native'de
abonelik, ilan kredisi, aday kredisi, topluluk üyeliği, aidat ve etkinlik bileti kendi
mevcut ödeme başlangıç noktalarından aynı tam ekran sağlayıcı görünümüne gider.

Bu nedenle uygulamada 120 yeni navigasyon adı yaratılmadı. Kullanıcının görebildiği
120 tasarım durumu, gerçek özelliklerin veri ve yetki koşullarıyla eşlenmiştir.

## Uygulama denetimi

- Her ekran grubu aynı beyaz/mürekkep/kobalt sistemini, ortak kart, alan, rozet ve
  düğme bileşenlerini kullanır.
- Detay yüzeyleri geri düğmeli tam ekran açılır. Kurs ve etkinlik katılımcıları da
  sırasıyla `G05` ve `H05` ayrıntı görünümlerine açılır.
- QR giriş kontrolünde kamera izni (`H05P`), kamera yok (`H05N`), tarama (`H05S`),
  geçerli (`H05R`), daha önce kullanılmış (`H05U`) ve hata (`H05X`) gerçek cihaz ya
  da API sonucuyla sunulur.
- Servis klasörü, bu tasarım çalışması öncesindeki kopyayla karşılaştırıldı; fark
  yoktur. Tasarım dışında API, yetki ve iş akışı değişmedi.
