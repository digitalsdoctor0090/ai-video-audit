# AI video testi (audit)

"Ürününün, web sitenin ya da reklamlarının AI videoya ihtiyacı var mı?" sorusunu ücretsiz yanıtlayan sayfa. Seekerz'a giriş kapısı.

- `public/`: sayfa. Linkler `public/config.js` içinde.
- `api/analyze.js`: istem ve puanlama kuralı. `api/_lib/`: form denetimi, kayıt, Claude çağrısı (brief aracıyla aynı).
- `db/kurulum.sql`: kayıt tablosu ve günlük sınırlar. Audit ve brief için bir kez çalıştırılır.

## Vercel ayarları

| Ad | Nereden |
|---|---|
| `ANTHROPIC_API_KEY` | platform.claude.com |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY` | zaten ekli |
| `TOOL_DB_TOKEN` | `db/kurulum.sql` çalışınca en altta görünür |

Biri eksikse araç kapalı kalır ve ziyaretçiye söyler.

Kayıtlar Supabase'de `arac_basvurulari` tablosunda. `kullanim` sütunu her testin token sayısını tutar. Günlük sınırlar `arac_ayarlari` tablosunda (kişi başı 3, araç başı 40).

Test: `npm test` (paket kurulumu gerekmez, gerçek servislere gitmez).
