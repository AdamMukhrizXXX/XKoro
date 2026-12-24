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

4. **Deploy**: `gh` → push ke `main`, Vercel (GitHub integration) auto-deploy. Atau secara manual: `pnpm build`, deploy folder `dist`.

## Model free OpenRouter

| Peranan | Model |
| --- | --- |
| Fast (lalai) | `google/gemma-4-31b-it:free` (+ 5 pilihan lain) |
| Fast Thinking / Pro | `nvidia/nemotron-3.5-super-vl:free` |
| Pro | `z-ai/glm-5.3:free` (reasoning low/high/max) |
| Agen | Nemotron 3.5 Lightning, Nemotron 3 Ultra 550B, Gemma 4 31B/26B, Particle-1, Flint v1.1, Intellect-4 |
