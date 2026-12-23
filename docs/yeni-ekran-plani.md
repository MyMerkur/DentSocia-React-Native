# Yeni ekranlar — uygulama sırası (backend → frontend → tasarım)

Her adım: backend (model/servis/rota/validator + test) → api client → mobil ekran → Figma'ya göre tasarım.

| # | Ekran(lar) | Backend | Durum |
|---|---|---|---|
| 1 | H6 Başvurularım | `GET /applications/mine` işveren adı eklenir | ✅ backend+mobil |
| 2 | H13 Vaka detayı, H13b Kaydedilenler, H9 beğeni/yorum/kaydet, H14 Paylaşımlar, H10b Taslaklar | Vaka: beğeni, kaydet, yorum, detay, yazara göre liste, taslak | ✅ backend (12 test) + mobil (Akış aksiyonları, CaseDetailModal, SavedCasesModal, DraftsModal, PostsTab) |
| 3 | O11 Duyurular, O12 Şikâyet | Backend hazır (duyuru, rapor) — yalnızca frontend | ✅ AnnouncementsModal; ReportModal ilan/vaka/kullanıcı sebepleri + ilan/vaka detayında bayrak |
| 4 | O10 Bildirim ayarları, O13 Ayarlar | Kullanıcı bildirim tercihleri | ✅ `GET/PATCH /users/me/notification-preferences` (+2 test), NotificationSettingsModal, SettingsModal (profil dişlisi) |
| 5 | H2b / K1b Haftalık özet | Haftalık özet endpoint'i | ✅ `GET /digest/weekly` (+görüntüleme sayacı, test), WeeklyDigestModal; klinik: `GET /clinic/overview` |
| 6 | H7 İş arıyorum ilanı | `career.openToWork` üzerinden aday ilanı listesi | ✅ career: seekCities/seekWorkTypes/availableFrom/seekNote/showCases (+test), SeekingListingModal; aday kartında klinik görür |
| 7 | H8 / H8b İşe giriş yorumu | postHireVerification + clinicReview mevcut — frontend | ✅ yeni `EmploymentReview` modeli (kabul edilmiş başvuru, admin onayı, anonim) + 2 test, EmploymentReviewModal (H8/H8b), AdminModal onay kuyruğu |
| 8 | H16 CV çıktısı | CV özet endpoint'i | ✅ istemci tarafı (profil + son 3 vaka), PDF yerine sistem paylaşımı (PDF kütüphanesi yok) |
| 9 | K1–K11 Klinik ekranları | İstatistik endpoint'i; ilan/başvuran/profil/doğrulama için modallar tam ekrana | ✅ kısmen: `GET /clinic/overview`, `/clinic/applicants` (+2 test); ClinicToday (K1), ClinicJobs (K2), ClinicApplicants (K6), 3 adımlı CreateJobModal (K3–K5), ClinicWeeklyModal (K1b). Aday profili K7, Pozisyon doldu K9, Klinik profili K10 mevcut modallar olarak kaldı (yeniden tasarlanmadı) |
| 10 | O4 Kurulum soruları, O5 Belge doğrulama, O6 Doğrulanmamış Akış | Onboarding alanları; KYC mevcut | ✅ O4 OnboardingSetupModal (kayıtlı aramaya dönüşür), O5 KycModal zaman çizelgesi, O6 LockedFeed + sunucuda vaka erişimi KYC Level ≥1'e kilitlendi (+test) |

Karar notu: `FEATURE_FLAGS.socialFeed` kapalıydı (PRD Faz 2). Figma'daki Akış sekmesi ve vaka etkileşimleri bunu gerektirdiği için 2. adımda açılır.


## Dürüst durum notları
- Hiçbiri cihaz/simülatörde görsel olarak doğrulanmadı; doğrulama: server `tsc` + jest, mobil `tsc` + eslint (0 hata) + App jest.
- Bildirim tercihleri: yalnızca `messages`, `applications`, `savedSearches` bugün push/e-postayı kapatır. `social`, `weeklyDigest`, `caseReminder`, `announcements` saklanır ama sunucu bu bildirimleri henüz üretmiyor.
- Ayarlar (O13): Figma'daki Hesap bilgileri, Gizlilik, Tema, Yardım, Kullanım koşulları satırlarının ekranı/API'si yok; eklenmedi.
- Kaydedilenler: yalnızca vaka kaydedilebiliyor (Yazılar/İlanlar çipi yok).
- Adım 5–10 kodlandı; yine de hiçbiri cihazda görülmedi.
- Klinik K7 (UserProfileModal tam ekran, başvuru notu + kabul/ret), K9 (FillPositionSheet, `mark-filled` artık `applicationId: null` ile platform dışı kapanışı kabul ediyor) ve K10 (OrgProfileModal: şartlar gerçekleşti / ortalama yanıt / açık ilan, "Çalışan hekimler" yorumları) yapıldı. K10'daki Google puanı çipi yok (veri kaynağı yok); onun yerine uygulamanın kendi yıldız değerlendirmeleri var.
- Klinik "İş arayan" aday keşfi (K6 ikinci çip) ve Figma'daki "uyan hekimler" listesi yok.
- Vaka erişimi artık KYC Level 1 gerektiriyor (O6); mevcut doğrulanmamış kullanıcılar Akış'ı kilitli görür.
- O4 "Atla" yalnızca oturum içi hatırlanır (cihazda kalıcı depolama kütüphanesi yok).


## Eksik kapatma turu (son)
- Yapıldı: ilan kaydetme (`PUT/DELETE /jobs/:id/save`, `GET /jobs/saved`, listede ve detayda yer imi), ilan detayında "Şartlar gerçekleşti X/Y" kartı, klinik "İş arayan" aday listesi (`GET /clinic/seekers`) ve haftalık özette iş arayan sayısı, Ek gün kartı (Bugün ekranı), Görüşme daveti (`POST /applications/:id/interview-invite` → başvurana bildirim), Haberler çipi (duyurular), Ayarlar'da Hesap bilgileri / Gizlilik / Tema (oturum boyunca), beğeni ve yorum bildirimleri (`case_social`, tercih: social).
- Yapılmadı: CV'yi PDF kaydetme (PDF kütüphanesi yok, düz metin paylaşımı), Profil "Katalog" sekmesi (veri modeli tanımsız), Yazılar akışı, Google puanı çipi, Yardım/Kullanım koşulları (içerik yok), tema tercihinin kalıcılığı, haftalık özet / vaka hatırlatması bildirimleri.
