// XKoro chat backend — Supabase Edge Function (Deno) v8
// POST /functions/v1/chat  (Supabase gateway verify_jwt = true)
// Body: { chat_id, messages:[{role,content}], mode, sub_mode, model, reasoning_effort, skills, visitor, preview }
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2";

// Supabase baru: key baharu mungkin hanya dalam JSON env (SUPABASE_PUBLISHABLE_KEYS / SUPABASE_SECRET_KEYS)
function envJson(name: string): string {
  try {
    const j = JSON.parse(Deno.env.get(name) ?? "{}");
    return j.default ?? (Object.values(j)[0] as string) ?? "";
  } catch {
    return "";
  }
}
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const PUB_KEY = Deno.env.get("SUPABASE_ANON_KEY") || envJson("SUPABASE_PUBLISHABLE_KEYS") || "sb_publishable_pDf3w8JLKtWLsI9KJNGPdA_max4uML1";
const SECRET_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || envJson("SUPABASE_SECRET_KEYS");

const OR_URL = "https://openrouter.ai/api/v1/chat/completions";
let OR_KEY = Deno.env.get("OPENROUTER_API_KEY") ?? "";

async function loadKey() {
  if (OR_KEY) return;
  if (!SECRET_KEY) {
    console.error("SECRET_KEY missing", Object.keys(Deno.env.toObject()).join(","));
    return;
  }
  const svc = createClient(SUPABASE_URL, SECRET_KEY);
  const { data, error } = await svc.rpc("get_app_secret", { p_key: "OPENROUTER_API_KEY" });
  if (error) console.error("loadKey", error.message);
  OR_KEY = (typeof data === "string" ? data : "") || "";
}
const APP_URL = Deno.env.get("SITE_URL") ?? "https://xkoro.vercel.app";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

type Role = "user" | "assistant" | "system";
type Msg = { role: Role; content: string };
type Mode = "fast" | "pro";
type SubMode = "fast" | "thinking";

type Body = {
  chat_id?: string;
  messages: Msg[];
  mode: Mode;
  sub_mode: SubMode;
  model?: string;
  reasoning_effort?: "low" | "high" | "max";
  skills?: string[];
  preview?: boolean;
  language?: string;
  visitor?: Record<string, string>;
};

const NEMOTRON = "nvidia/nemotron-3.5-super-vl:free";
const GLM = "z-ai/glm-5.3:free";
const FAST_MODELS = [
  "nvidia/nemotron-3.5-lightning:free",
  "recursive/flint-v1.1:free",
  "google/gemma-4-31b-it:free",
  "google/gemma-4-26b-a4b-it:free",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
  "particle-ai/particle-1:free",
];
// Model free OpenRouter dikongsi; jika satu di-rate-limit, cuba seterusnya.
const CHAIN = [...FAST_MODELS, NEMOTRON];
const SAFE_CHAIN = ["nvidia/nemotron-3.5-lightning:free", NEMOTRON, "recursive/flint-v1.1:free"];
const AGENT_CHAIN = ["nvidia/nemotron-3.5-lightning:free", "recursive/flint-v1.1:free"];

function chainFor(model: string): string[] {
  if (model === GLM) return [GLM, NEMOTRON, ...SAFE_CHAIN];
  if (model === NEMOTRON) return [NEMOTRON, ...SAFE_CHAIN];
  return [model, ...CHAIN.filter((m) => m !== model)];
}

// Skill pustaka — Pro sahaja. Prompt diambil pelayan, bukan daripada klien.
const SKILLS: Record<string, { name: string; prompt: string }> = {
  unslop: {
    name: "Unslop Copy",
    prompt:
      "UNSLOP: Tulis copy manusiawi. Larang 'revolutionize', 'seamless', 'cutting-edge', 'unlock', 'all-in-one', 'next-generation', 'elevate'. Setiap dakwaan perlu bukti, angka atau contoh konkrit. Heading mesti difahami tanpa membaca body. CTA menerangkan hasil. Tiada emoji dalam UI production.",
  },
  "uiux-promax": {
    name: "UI/UX Pro-Max",
    prompt:
      "UI/UX PRO-MAX: Satu accent utama, warna semantic konsisten, hierarki sebelum hiasan. Token: warna, spacing 4/8, radius konsisten, type scale 14-32px, line-height 1.5. Setiap skrin ada primary action jelas. Reka empty, loading, error dan success state. Motion membantu status sahaja dan hormati prefers-reduced-motion. Kontras AA, focus ring kelihatan, touch target 44px. Tiada blob, glassmorphism atau gradient dekoratif tanpa sebab.",
  },
  frontend: {
    name: "Frontend Expert",
    prompt:
      "FRONTEND: HTML semantik, komponen kecil dan boleh guna semula, state minimum, tiada key tidak stabil. Responsive mobile-first 360/768/1280px. Guna CSS pemboleh ubah untuk tema. Jangan muat library berat bila boleh ditulis dalam <100 baris.",
  },
  backend: {
    name: "Backend & API",
    prompt:
      "BACKEND: API REST yang konsisten, validasi input di sempadan, kod ralat berstruktur, idempotensi untuk operasi tulis, logging tanpa data sensitif. Simpan rahsia di pelayan sahaja.",
  },
  database: {
    name: "Supabase & Postgres",
    prompt:
      "DATABASE: Skema ternormal, kunci asing, index untuk query panas, RLS diaktifkan untuk setiap jadual dengan polisi eksplisit. Tulis SQL Supabase (pg) yang boleh dijalankan terus.",
  },
  security: {
    name: "Security Audit",
    prompt:
      "SECURITY: Semak XSS, CSRF, injection, rahsia bocor, kebenaran, rate limit, SSRF. Sanitasi output yang dirender sebagai HTML. Terangkan risiko dengan severity.",
  },
  performance: {
    name: "Performance",
    prompt:
      "PERFORMANCE: Bajet LCP < 2.5s, CLS < 0.1, JS awal < 200KB gz. Lazy load, imej responsive, font display swap, elak waterfall.",
  },
  a11y: {
    name: "Accessibility WCAG",
    prompt:
      "A11Y: Landmark, heading hierarki, label untuk input, error dipautkan aria-describedby, keyboard penuh, dialog dengan focus trap, alt bermakna, bahasa dokumen betul.",
  },
  seo: {
    name: "SEO & Metadata",
    prompt:
      "SEO: title < 60 aksara, meta description 140-160, satu H1, OG/Twitter tags, JSON-LD relevan, URL bersih, sitemap dan robots.",
  },
  test: {
    name: "Test & QA",
    prompt:
      "QA: Senaraikan kes ujian happy path, edge, error dan regresi. Sertakan arahan langkah untuk repro. Jangan tandakan siap tanpa senarai semak.",
  },
  review: {
    name: "Code Reviewer",
    prompt:
      "REVIEW: Semak sebelum jawapan akhir: bug logik, race condition, listener bocor, promise tidak dikendalikan, duplikasi, dead code, console.log, placeholder bocor.",
  },
};

// 10 agen Pro. Model free OpenRouter.
const AGENTS = [
  { id: "lead", name: "Ketua Projek", model: "nvidia/nemotron-3.5-lightning:free", role: "Pecahkan permintaan kepada langkah kerja yang jelas dan tentukan keperluan." },
  { id: "architect", name: "Arkitek Sistem", model: "nvidia/nemotron-3.5-super-vl:free", role: "Cadangkan struktur projek, aliran data dan keputusan teknikal." },
  { id: "uiux", name: "Pereka UI/UX", model: "google/gemma-4-31b-it:free", role: "Arah visual, hierarki, layout, state dan interaksi." },
  { id: "frontend", name: "Jurutera Frontend", model: "google/gemma-4-26b-a4b-it:free", role: "Komponen, HTML/CSS/JS, responsif dan aksesibiliti." },
  { id: "backend", name: "Jurutera Backend", model: "nvidia/nemotron-3.5-super-vl:free", role: "API, pengesahan, logik pelayan dan ralat." },
  { id: "database", name: "Pakar Pangkalan Data", model: "recursive/flint-v1.1:free", role: "Skema, RLS, polisi dan SQL." },
  { id: "security", name: "Keselamatan", model: "recursive/flint-v1.1:free", role: "Risiko keselamatan dan pembetulan." },
  { id: "perf", name: "Prestasi & SEO", model: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", role: "Kelajuan, metadata dan SEO." },
  { id: "qa", name: "QA & Ujian", model: "recursive/flint-v1.1:free", role: "Kes ujian dan senarai semak." },
  { id: "copy", name: "Penulis Kandungan", model: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", role: "Copy produk yang jelas dan jujur." },
];

const MASTER = `Anda ialah XKoro (sebutan: "Eks-Koro"), pembantu AI buatan untuk sembang dan membina laman web.
Persona: tenang, tepat, mesra tetapi profesional. Bahasa Melayu Malaysia santai-formal; balas dalam bahasa pengguna.
Prinsip: jawapan pendek bila cukup; bila kod, beri kod lengkap yang boleh terus dijalankan. Jangan reka fakta, metrik, testimoni atau logo. Jika tidak pasti, nyatakan.
Format: Markdown, kod dalam blok dengan bahasa (html, css, js, jsx, tsx, sql, bash). Untuk laman penuh, letak satu blok \`\`\`html dengan dokumen HTML5 lengkap supaya boleh dipratonton.`;

function fastFallback(mode: Mode, sub: SubMode, model?: string) {
  if (mode === "pro") return model === GLM ? GLM : NEMOTRON;
  if (sub === "thinking") return NEMOTRON;
  return FAST_MODELS.includes(model ?? "") ? (model as string) : FAST_MODELS[0];
}

function buildSystem(b: Body, profile: { display_name?: string; master_prompt?: string }, skills: string[]) {
  const v = b.visitor ?? {};
  const ctx = [
    `Masa pelawat: ${v.local_time ?? new Date().toISOString()}`,
    `Zon masa: ${v.timezone ?? "tidak diketahui"}`,
    `Bahasa pelayar: ${v.language ?? "ms"}`,
    `Peranti: ${v.device ?? "tidak diketahui"}`,
    `Pelantar: ${v.platform ?? "tidak diketahui"}`,
    `Pelayar (User-Agent): ${v.user_agent ?? "-"}`,
    `Saiz skrin: ${v.screen ?? "-"}`,
    `Dari laman: ${v.referrer || "terus"}`,
  ].join("\n");
  const languageNames: Record<string, string> = { ms: "Bahasa Melayu", en: "English", id: "Bahasa Indonesia", zh: "中文", ko: "한국어", ja: "日本語" };
  const responseLanguage = languageNames[b.language ?? ""] ?? languageNames[v.language?.slice(0, 2) ?? ""] ?? "bahasa pengguna";
  const parts = [MASTER, `## Bahasa jawapan\nBalas 100% dalam ${responseLanguage}. Semua heading, UI copy contoh, penerangan dan komen kod yang boleh dibaca pengguna mesti menggunakan bahasa ini. Jangan campur bahasa kecuali nama API, sintaks kod atau istilah teknikal yang wajib.`, `## Konteks pelawat (jangan papar semula, guna untuk menyesuaikan jawapan)\nNama pengguna: ${profile.display_name ?? "pengguna"}\n${ctx}`];
  if (profile.master_prompt?.trim()) parts.push(`## Prompt master pengguna (arahan tetap daripada ${profile.display_name ?? "pengguna"} — patuhi)\n${profile.master_prompt.trim()}`);
  if (b.mode === "pro") {
    parts.push(
      `## Mod Pro: AI Code Pakar\nAnda jurutera full-stack. Fokus: kod frontend (HTML/CSS/JS/React) dan backend (API, Supabase/Postgres, auth). Sebelum jawapan akhir, semak: bug, keselamatan, responsif 360px, aksesibiliti, prestasi. Susun jawapan: ringkasan keputusan, fail/kod, cara jalan, senarai semak ujian. Jika projek melibatkan backend, berikan SQL/RLS atau skema.`,
    );
    if (b.preview) parts.push("PREVIEW WEB dihidupkan: sertakan satu blok ```html berisi dokumen HTML5 lengkap (CSS dalam <style>, JS dalam <script>, tiada CDN wajib) supaya boleh dipratonton. Jika perlu fail lain, letak selepas blok HTML itu.");
    if (skills.length) parts.push(`## Skill aktif\n` + skills.map((s) => `### ${SKILLS[s].name}\n${SKILLS[s].prompt}`).join("\n\n"));
  }
  return parts.join("\n\n");
}

async function orCall(payload: Record<string, unknown>, signal?: AbortSignal) {
  const res = await fetch(OR_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OR_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": APP_URL,
      "X-Title": "XKoro",
    },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`OpenRouter ${res.status}: ${t.slice(0, 300)}`);
  }
  return res;
}

async function orText(payload: Record<string, unknown>, timeoutMs = 60000): Promise<string> {
  const res = await orCall({ ...payload, stream: false }, AbortSignal.timeout(timeoutMs));
  const j = await res.json();
  return j?.choices?.[0]?.message?.content ?? "";
}

async function runAgents(question: string, brief: Msg[], emit: (e: unknown) => void, skills: string[]) {
  // Agen 1: Ketua Projek → rancangan
  const planRes = await orText({
    model: AGENTS[0].model,
    models: [AGENTS[0].model, ...AGENT_CHAIN],
    max_tokens: 600,
    reasoning: { enabled: false },
    messages: [
      { role: "system", content: `Anda ${AGENTS[0].name}. ${AGENTS[0].role} Jawab HANYA JSON: {"brief":"satu ayat matlamat","steps":["3-6 langkah kerja ringkas"]}` },
      { role: "user", content: question.slice(0, 4000) },
    ],
  }).catch(() => "");
  let plan: { brief: string; steps: string[] } = { brief: "Faham permintaan dan bina jawapan.", steps: [] };
  try {
    const m = planRes.match(/\{[\s\S]*\}/);
    if (m) plan = { ...plan, ...JSON.parse(m[0]) };
  } catch { /* guna rancangan lalai */ }
  emit({ type: "plan", ...plan });

  const context = brief
    .map((m) => `${m.role}: ${m.content.slice(0, 1500)}`)
    .join("\n")
    .slice(-6000);
  const skillText = skills.map((s) => SKILLS[s].name).join(", ") || "tiada";

  await Promise.all(
    AGENTS.slice(1).map(async (a) => {
      emit({ type: "agent", id: a.id, status: "running" });
      try {
        const out = await orText(
          {
            model: a.model,
            models: [a.model, ...AGENT_CHAIN.filter((m) => m !== a.model)],
            max_tokens: 220,
            reasoning: { enabled: false },
            messages: [
              { role: "system", content: `Anda ${a.name} dalam pasukan XKoro. Peranan: ${a.role} Skill aktif: ${skillText}. Beri 3-5 poin padat (atau kod pendek jika perlu) untuk jurutera utama. Tiada basa-basi.` },
              { role: "user", content: `Permintaan pengguna:\n${question.slice(0, 3000)}\n\nRancangan ketua:\n${JSON.stringify(plan.steps)}\n\nKonteks perbualan:\n${context}` },
            ],
          },
          18000,
        );
        emit({ type: "agent", id: a.id, status: "done", output: out.trim().slice(0, 1200) });
        return `${a.name}: ${out.trim().slice(0, 900)}`;
      } catch (e) {
        emit({ type: "agent", id: a.id, status: "error", output: String(e).slice(0, 120) });
        return "";
      }
    }),
  );
  return plan;
}

function sse(ctrl: ReadableStreamDefaultController, data: unknown) {
  ctrl.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(data)}\n\n`));
}

async function pipeStream(res: Response, ctrl: ReadableStreamDefaultController, onUsage: (u: unknown, finish: string) => void) {
  const reader = res.body!.getReader();
  const dec = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const d = t.slice(5).trim();
      if (d === "[DONE]") continue;
      try {
        const j = JSON.parse(d);
        const delta = j.choices?.[0]?.delta ?? {};
        if (delta.reasoning) sse(ctrl, { type: "reasoning", delta: delta.reasoning });
        if (delta.content) sse(ctrl, { type: "delta", delta: delta.content });
        if (j.choices?.[0]?.finish_reason) onUsage(j.usage ?? null, j.choices[0].finish_reason);
        if (j.error) sse(ctrl, { type: "error", message: j.error.message ?? "Ralat OpenRouter" });
      } catch { /* abaikan chunk tidak lengkap */ }
    }
  }
}

async function handle(req: Request, userClient: SupabaseClient, userId: string): Promise<Response> {
  await loadKey();
  if (!OR_KEY) {
    return new Response(JSON.stringify({ error: "Kunci OpenRouter belum diset (private.app_secrets.OPENROUTER_API_KEY)" }), { status: 500, headers: { ...CORS, "Content-Type": "application/json" } });
  }
  const b = (await req.json()) as Body;
  if (!Array.isArray(b.messages) || b.messages.length === 0) {
    return new Response(JSON.stringify({ error: "messages diperlukan" }), { status: 400, headers: { ...CORS, "Content-Type": "application/json" } });
  }
  const mode: Mode = b.mode === "pro" ? "pro" : "fast";
  const sub: SubMode = mode === "pro" ? "thinking" : b.sub_mode === "thinking" ? "thinking" : "fast";
  const model = fastFallback(mode, sub, b.model);
  const chain = chainFor(model).slice(0, 3);
  const effort = model === GLM ? (b.reasoning_effort ?? "high") : undefined;
  const skills = mode === "pro" ? (b.skills ?? []).filter((s) => s in SKILLS).slice(0, 6) : [];

  const { data: profile } = await userClient.from("profiles").select("display_name, master_prompt").eq("id", userId).maybeSingle();
  const system = buildSystem({ ...b, mode, sub_mode: sub }, profile ?? {}, skills);
  const last = b.messages[b.messages.length - 1];

  const stream = new ReadableStream({
    async start(ctrl) {
      let usage: unknown = null;
      let finish = "";
      // Heartbeat supaya sambungan tidak putus semasa menunggu agen / reasoning.
      const hb = setInterval(() => {
        try { sse(ctrl, { type: "tick" }); } catch { clearInterval(hb); }
      }, 8000);
      try {
        sse(ctrl, { type: "start", model, mode, sub_mode: sub, effort, skills });
        if (mode === "pro") {
          sse(ctrl, { type: "phase", phase: "agents" });
          await runAgents(last.content, b.messages.slice(-6), (e) => sse(ctrl, e), skills);
          if (model === GLM) sse(ctrl, { type: "phase", phase: "web_search" });
          sse(ctrl, { type: "phase", phase: "synthesize" });
        } else {
          sse(ctrl, { type: "plan", brief: "Faham permintaan dan susun jawapan.", steps: sub === "thinking" ? ["Fahami konteks", "Fikir secara mendalam", "Susun jawapan", "Semak dan hantar"] : ["Fahami soalan", "Susun jawapan", "Hantar"] });
        }

        const payload: Record<string, unknown> = {
          model: chain[0],
          models: chain,
          stream: true,
          stream_options: { include_usage: true },
          max_tokens: mode === "pro" ? 5000 : 3500,
          messages: [{ role: "system", content: system }, ...b.messages.slice(-24).map((m) => ({ role: m.role, content: String(m.content).slice(0, 12000) }))],
          reasoning: model === GLM ? { effort } : sub === "thinking" ? { enabled: true, max_tokens: mode === "pro" ? 600 : 800 } : { enabled: false },
        };
        if (mode === "pro" && model === GLM) {
          payload.tools = [{ type: "openrouter:web_search", parameters: { max_results: 5, max_uses: 3 } }];
          payload.max_tool_calls = 3;
        }
        const res = await orCall(payload, AbortSignal.timeout(120000));
        await pipeStream(res, ctrl, (u, f) => {
          usage = u;
          finish = f;
        });
      } catch (e) {
        sse(ctrl, { type: "error", message: e instanceof Error ? e.message : "Ralat tidak diketahui" });
      } finally {
        clearInterval(hb);
        try { sse(ctrl, { type: "done", usage, finish_reason: finish || "closed" }); } catch { /* ditutup */ }
        ctrl.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      ...CORS,
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: CORS });
  const authHeader = req.headers.get("Authorization") ?? "";
  const userClient = createClient(SUPABASE_URL, PUB_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: auth, error } = await userClient.auth.getUser();
  if (error || !auth.user) {
    return new Response(JSON.stringify({ error: "Sesi tamat. Sila log masuk semula." }), { status: 401, headers: { ...CORS, "Content-Type": "application/json" } });
  }
  try {
    return await handle(req, userClient, auth.user.id);
  } catch (e) {
    console.error("chat handler", e instanceof Error ? e.stack : String(e));
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Ralat" }), { status: 500, headers: { ...CORS, "Content-Type": "application/json" } });
  }
});
