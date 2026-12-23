# Figma ↔ Uygulama ekran eşleştirmesi

Figma: Dentsocia (gdvVbVqpTBLeFUACOFRaTL). Sayfalar: Temel, Bileşenler, Hekim, Klinik, Ortak, Katalog (yakında), Hareket kuralları.
Durum: ✅ ekran var (Figma'ya göre güncellenecek) · 🟡 modal/parça var, ekran yok · ❌ hiç yok

## Hekim
| Figma | Uygulamadaki karşılığı | Durum |
|---|---|---|
| H1/H2 Bugün (+ koyu, boş durum) | `feed/AnnouncementFeedScreen` (Today sekmesi) | ✅ Codex başladı |
| H2b Haftalık özet | – | ❌ |
| H3 İlan listesi (+ yükleniyor, bağlantı hatası, koyu) | `jobs/JobListTab`, `CareerScreen` | ✅ Codex başladı |
| H4 İlan detayı (+ koyu) | `jobs/ApplyModal` (detay ayrı ekran değil) | 🟡 |
| H5 Başvuru onayı | `ApplyModal` | 🟡 |
| H6 Başvurularım | `jobs/MyApplicationsTab` | 🟡 |
| H7 İş arıyorum ilanı | – | ❌ |
| H8 / H8b İşe giriş yorumu / incelemede | – | ❌ |
| H9 Akış (+ koyu) | `feed/FeedScreen` (Flow sekmesi) | ✅ |
| H10 / H11 / H12 Vaka ekle (fotoğraf, bilgi, rıza) | `cases/CreateCaseScreen` (tek ekran, 3 adım değil) | 🟡 |
| H10b Taslak vakalar | – | ❌ |
| H13 Vaka detayı | – | ❌ |
| H13b Kaydedilenler | – | ❌ |
| H14 / H14b Profil · Paylaşımlar / Hakkında | `profile/ProfileScreen`, `ShowcaseTab`, `CareerTab` | ✅ Codex başladı |
| H16 CV çıktısı | – | ❌ |

## Klinik
| Figma | Karşılık | Durum |
|---|---|---|
| K1 Bugün, K1b Haftalık özet | Hekim Bugün ile ortak ekran + rol varyantı | ❌ (rol varyantı) |
| K2 İlanlarım | `jobs/MyPostingsTab` | 🟡 |
| K3/K4/K5 İlan oluştur (pozisyon, ödeme, olanaklar+önizleme) | `jobs/CreateJobModal` (tek modal) | 🟡 |
| K6 Başvuranlar | `jobs/ApplicantsModal` | 🟡 |
| K7 Aday profili | `profiles/UserProfileModal` | 🟡 |
| K9 Pozisyon doldu | – | ❌ |
| K10 Klinik profili | `orgs/OrgProfileModal` | 🟡 |
| K11 Klinik doğrulama | `kyc/KycModal` | 🟡 |

## Ortak
| Figma | Karşılık | Durum |
|---|---|---|
| O1 Karşılama, O1b Giriş | `auth/LoginScreen` | ✅ (karşılama ❌) |
| O2 Hesap türü, O4 Kurulum soruları | – (kayıt akışı yok) | ❌ |
| O5 Belge doğrulama | `kyc/KycModal` | 🟡 |
| O6 Doğrulanmamış kullanıcının Akış'ı | – | ❌ |
| O7 Mesajlar | `inbox/MessagesScreen` (yeni), `InboxView` | ✅ Codex başladı |
| O8 Sohbet | `InboxView` içinde? (kontrol edilecek) | 🟡 |
| O9 Bildirimler | `notifications/NotificationsModal` | 🟡 |
| O10 Bildirim ayarları, O13 Ayarlar | – | ❌ |
| O11 Duyurular | – | ❌ |
| O12 Şikâyet | `components/ReportModal` | 🟡 |

## Uygulamada olup Figma'da görünmeyenler (karar gerekli)
Topluluklar (Hubs), Kurslar, Etkinlikler, Abonelik, Eşleşme/Swipe, Sniper arama, Admin, İşletme. Figma'da "Katalog (yakında)" sayfası var; bunlar muhtemelen kapsam dışı/sonra. Drawer'a erişim Codex'in tab değişikliğinden sonra kopuk.

## Not
Tab bar (Bugün · İlanlar · Akış · Mesajlar · Profil) Codex tarafından Figma'ya göre değiştirildi; Hekim/Klinik için sekmelerin rol bazlı olup olmadığı doğrulanacak.

## İlerleme (Claude oturumu)
Figma'ya göre yeniden yazılanlar (tip kontrolü, lint ve test geçti; cihazda görsel doğrulama YAPILMADI):
- ✅ H1 Bugün (`AnnouncementFeedScreen`) — gerçek veriler; "Ek gün" kartı ve "Şartlar gerçekleşti" verisi yok
- ✅ H3 İlan listesi, H3 yükleniyor/bağlantı hatası (`JobListTab`, `CareerScreen`) — arama + çip filtreleri istemci tarafı
- ✅ H4 İlan detayı (`JobDetailModal`) + H5 başvuru sheet'i (`ApplyModal`, eski görünüm) — kaydet butonu API yok
- ✅ H9 Akış (`FeedScreen`) — Yazılar/Haberler "yakında", beğeni/yorum/kaydet API yok
- ✅ H14 Profil başlığı (`ProfileScreen`) — dişli Drawer'ı açar; Paylaşımlar/Katalog içeriği yok (Vitrin/Kariyer sekmeleri duruyor)
- ✅ O7/O8 Mesajlar + Sohbet (`InboxView`) — "Görüşme daveti" kartı ve bağlam kartı yok (veri yok)
- ✅ O1/O1b/O2 Karşılama, Giriş, Hesap türü (`LoginScreen`)
- ✅ O9 Bildirimler (`NotificationsModal`) — ayar ikonu yok (O10 yok)
- ✅ H10–H12 Vaka ekle sihirbazı (`CreateCaseScreen`) — rıza yalnızca istemci onayı, backend'e kaydedilmiyor
- ✅ Tab bar: yüzen hap tasarımı

Hâlâ yapılmadı: H2b/K1b Haftalık özet, H6 Başvurularım (tam ekran), H7, H8/H8b, H10b Taslaklar, H13 Vaka detayı, H13b Kaydedilenler, H16 CV, tüm Klinik (K*) ekranları, O4/O5/O6/O10–O13.
Not: Codex'in profil hata ekranındaki sabit "Test Kullanıcısı" metni kaldırıldı.
