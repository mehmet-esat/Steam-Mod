# Native Shortcuts — Tasarım

Tarih: 2026-11-15 · Durum: onaylandı

## Amaç ve neden
Steam'e "Steam dışı oyun" olarak eklenen kısayolların kütüphane sayfası boş ve gri görünüyor: hero/logo var, ama yalnızca
"Steam dışı bir mod ya da kısayol…" uyarısı çıkıyor. Kullanıcı bu sayfaların satın alınmış bir oyunun sayfası gibi
görünmesini istiyor. Bu tamamen görsel ve kişisel bir istek: değişiklikler yalnızca kendi bilgisayarında görünecek.
Profil, arkadaşlar ya da Valve tarafına hiçbir şey gitmeyecek.

## Hedefler
- Kısayol sayfasındaki "Steam dışı…" uyarısını gizlemek.
- OYNA düğmesinin yanına yerel bir istatistik çubuğu eklemek: **GEREKLİ ALAN**, **SON OYNAMA**, **OYNAMA SÜRESİ**,
  **BAŞARIMLAR x/y** (ilerleme çubuğuyla).
- Sekme satırı eklemek: Mağaza Sayfası · Topluluk Merkezi · Tartışmalar · Rehberler. Bunlar eşleştirilen Steam
  oyununun sayfalarını açar.
- **AKTİVİTE**: eşleştirilen oyunun Steam haberleri (görsel, başlık, özet, tarih).
- Sağ sütunda **BAŞARIMLAR** paneli: x/y (%), ilerleme çubuğu, son kazanılanın adı ve açıklaması, ikon ızgarası (+N),
  "Başarımlarımı Görüntüle".
- Başarım listesi modalı: bütün başarımlar, tıklayınca kazanıldı/kazanılmadı arasında geçiş (tarih kaydedilir),
  "Hepsini aç" ve "Hepsini kapat" düğmeleri.
- Steam eşleştirmesi: kısayolun adına göre otomatik eşleştirme, ayrıca elle "Steam oyunu seç" (arama + seçme) ve
  "Eşleştirmeyi kaldır".
- Arayüz metinleri Türkçe.

## Kapsam dışı
- Oynayan arkadaşlar paneli (Steam bu veriyi kısayollar için vermiyor).
- Profilde ya da arkadaşlara görünme. Gerçek Steam başarımları.
- Otomatik başarım takibi. Kırık/emülatör başarım dosyalarıyla entegrasyon (bilerek yapılmıyor).
- Kısayol adlarını, resimlerini ya da `shortcuts.vdf` dosyasını değiştirmek (Steam'in kendi Özellikler penceresi var).

## Olmaması gerekenler
- Steam'in arayüzünü bozmak ya da kütüphaneyi yavaşlatmak. Plugin hata verirse sayfa aynen eski haline dönmeli.
- Satın alınmış gerçek oyunların sayfalarına dokunmak.
- Steam dosyalarına yazmak. Plugin yalnızca kendi veri klasörüne yazar.

## Kısıtlar
- Millennium v3.6.3 (starlight / `millennium.toml`, Lua backend, React frontend). Derleme: `bun run build`,
  `output_path = "auto"`.
- Millennium'un kütüphane detay sayfası için resmi bir kancası yok. Panelleri DOM'a enjekte etmek ya da JS chunk
  yamalamak (`patches`) gerekiyor.
- Steam güncellemeleri sınıf adlarını ve yapıyı değiştirebilir. Seçiciler tek bir yerde toplanmalı ve yerel Steam
  sınıflarına mümkün olduğunca webpack modüllerinden ulaşılmalı.
- Ağ: kullanılan Steam uç noktaları anahtarsız ve herkese açık (store search, appdetails, ISteamNews, community
  stats sayfası). İstekler CORS yüzünden Lua backend'in `http` modülünden yapılır.

## Yöntemler
1. **Kendi panellerimizi sayfaya eklemek (seçilen).** Kısayol sayfası açılınca uyarıyı gizleriz ve kendi React
   bileşenlerimizi Steam'in sınıflarıyla yerleştiririz. Gerçek oyun sayfalarına dokunmaz, bozulursa sessizce
   devre dışı kalır.
2. **Steam'i kısayolu gerçek oyun sanmaya kandırmak** (overview'u gerçek appid'e çevirmek). Elendi: "Satın Al" ve
   "Yükle" düğmeleri çıkar, sahiplik kontrolleri çalışır ve her güncellemede kırılır.
3. **Yalnızca JS chunk yaması.** Sayfanın render kodunu RE2 regex'le yamalamak. Tek başına elendi, çünkü regex'ler
   çok kırılgan. Uyarıyı gizlemek ya da bir bağlantı noktası eklemek gerektiğinde (1)'in yardımcısı olarak
   kullanılabilir.

## Veri kaynakları
| Alan | Kaynak |
|---|---|
| Oynama süresi, son oynama | `appStore.GetAppOverviewByAppID(id)` → `minutes_playtime_forever`, `rt_last_time_played` |
| Gerekli alan | Kısayolun exe'sinin bulunduğu klasörün boyutu (Lua `fs.list_recursive` + `file_size`), önbellekli |
| Eşleştirme araması | `store.steampowered.com/api/storesearch/?term=…&l=turkish&cc=TR` |
| Mağaza bilgisi | `store.steampowered.com/api/appdetails?appids=…` |
| Haberler | `api.steampowered.com/ISteamNews/GetNewsForApp/v2/?appid=…&count=…` |
| Başarım şeması | `steamcommunity.com/stats/<appid>/achievements` (herkese açık HTML: ad, açıklama, ikon). Gerekirse alternatif kaynağı builder seçer |

## Saklama
Plugin veri klasöründe tek bir JSON dosyası: `{ matches: {shortcutAppId: steamAppId}, unlocked: {shortcutAppId:
{achKey: unixTime}}, cache: {...} }`. Kısayol appid'leri Steam'in kendi atadığı sabit kimliklerdir.

## Builder'a bırakılanlar
- Kısayol sayfasının tespiti (BIsModOrShortcut ya da app_type) ve DOM'daki bağlantı noktaları. Önce canlı
  incelenecek (CDP, port 8080, yalnızca geliştirme sırasında).
- Başarım şemasının tam kaynağı ve ayrıştırılması.
- Önbellek süreleri (öneri: haberler 6 saat, şema 7 gün, boyut 1 gün).
