# XKoro — AI Chat & AI Code

XKoro ialah aplikasi sembang AI dan pembina laman web. Frontend: React + Vite + Tailwind (dihoskan di Vercel melalui GitHub). Backend: Supabase (Auth, Postgres + RLS, Edge Function `chat`) yang memanggil OpenRouter.

## Ciri

- **Log masuk Google & GitHub** melalui Supabase Auth sebelum masuk aplikasi.
- **Mod Fast**: *Fast* (model free lain, tanpa reasoning) dan *Thinking* (Nemotron 3.5 Super VL dengan proses fikir dipaparkan secara langsung).
- **Mod Pro (AI Code Pakar)**: Thinking sahaja. Model: **Nemotron 3.5 Super VL** atau **GLM 5.3**. Untuk GLM, reasoning boleh dipilih **Low / High / Max**.
- **Pasukan 10 agen** (Pro): Ketua Projek, Arkitek Sistem, Pereka UI/UX, Frontend, Backend, Pangkalan Data, Keselamatan, Prestasi & SEO, QA, Penulis Kandungan. Ketua Projek menghasilkan **Langkah kerja**, 9 agen lain bekerja secara selari, kemudian jurutera utama menulis kod.
- **Skill langsung (Pro sahaja)**: Unslop, UI/UX Pro-Max, Frontend Expert, Backend & API, Supabase & Postgres, Security Audit, Performance, Accessibility WCAG, SEO, Test & QA, Code Reviewer. Prompt skill disimpan di pelayan.
- **Preview Web**: pratonton frontend dalam iframe `sandbox` (skrip dibenarkan, tanpa akses cookie/session).
- **Konteks pelawat + prompt master pengguna**: setiap permintaan menghantar peranti, pelayar, bahasa, zon masa, masa tempatan, skrin dan rujukan, bersama prompt master yang disimpan dalam profil.
- **Cadangan dan langkah kerja** di skrin sambut dan selepas setiap jawapan.

## Struktur

```text
src/                      frontend React
  components/             Login, Sidebar, ChatView, Composer, Message, PreviewPanel, Welcome, Settings
  lib/                    supabase client, model/skill catalog, SSE parser, preview builder
supabase/
  migrations/             skema Postgres + RLS + trigger profil
  functions/chat/         Edge Function: auth, prompt, 10 agen, stream OpenRouter
vercel.json               SPA rewrites untuk Vercel
```

## Persediaan

1. **Supabase env** (sudah ditetapkan untuk projek AI Chat):

   ```env
   VITE_SUPABASE_URL=https://smpoeksananhmhcsmtfp.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_...
   ```

2. **Kunci OpenRouter**: Edge Function membaca `OPENROUTER_API_KEY` daripada secrets atau jadual peribadi `private.app_secrets`. Untuk tukar kunci:

   ```sql
   insert into private.app_secrets (key, value) values ('OPENROUTER_API_KEY', 'sk-or-...')
   on conflict (key) do update set value = excluded.value;
   ```

   (atau `supabase secrets set OPENROUTER_API_KEY=...`)

3. **Aktifkan OAuth** dalam Supabase → Authentication → Providers:
   - Google: tambah Client ID/Secret daripada Google Cloud Console.
   - GitHub: tambah Client ID/Secret daripada GitHub OAuth App.
   - Supabase → Authentication → URL Configuration: Site URL = URL Vercel, dan tambah `https://<domain-vercel>/**` serta `http://localhost:5173/**` dalam Redirect URLs.

4. **Deploy**: push ke `main` pada repo `AdamMukhrizXXX/xkoro`; projek Vercel `xkoro` (`team_zsYAFdacprsn6otV7PuLNLP1`) sudah mempunyai env `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`. Setiap push akan auto-deploy (build: `pnpm build`, output: `dist`).

## Status pengeluaran

| Komponen | Lokasi |
| --- | --- |
| Backend + DB | Supabase `smpoeksananhmhcsmtfp` (Edge Function `chat`, v8, `verify_jwt: true`) |
| Frontend | https://xkoro.vercel.app (Vercel projek `xkoro`; deploy pertama daripada GitHub commit `dfeeddb`) |
| Repo | https://github.com/AdamMukhrizXXX/xkoro (Private) |

Untuk auto-deploy pada setiap push, pautkan repo dalam Vercel: Project `xkoro` → Settings → Git → Connect GitHub Repository → pilih `AdamMukhrizXXX/xkoro`, Production Branch `main`.

## Model free OpenRouter

| Peranan | Model | Nota |
| --- | --- | --- |
| Fast (lalai) | `nvidia/nemotron-3.5-lightning:free` | Pilihan lain: Flint v1.1, Gemma 4 31B/26B, Nemotron 3 Nano Omni, Particle-1 |
| Fast Thinking / Pro | `nvidia/nemotron-3.5-super-vl:free` | Reasoning dipaparkan secara langsung |
| Pro (pilihan) | `z-ai/glm-5.3:free` | Reasoning wajib, effort low/high/max |
| Ketua Projek | Nemotron 3.5 Lightning | Rancangan JSON |
| 9 agen lain | Nemotron 3.5 Super VL, Gemma 4 31B/26B, Nemotron 3 Nano Omni, Flint v1.1 | Berlari selari |

Setiap panggilan guna senarai `models` fallback (maksimum 3) supaya ralat 429 upstream tidak terus memutuskan jawapan. Mod Pro selesai sekitar 60–75 saat dalam ujian (termasuk pasukan agen).
