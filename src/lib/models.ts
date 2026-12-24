export type Mode = "fast" | "pro";
export type SubMode = "fast" | "thinking";
export type Effort = "low" | "high" | "max";

export const NEMOTRON = "nvidia/nemotron-3.5-super-vl:free";
export const GLM = "z-ai/glm-5.3:free";

export const FAST_MODELS = [
  { id: "nvidia/nemotron-3.5-lightning:free", name: "Nemotron 3.5 Lightning", note: "Respons segera, stabil" },
  { id: "recursive/flint-v1.1:free", name: "Flint v1.1", note: "Sembang santai" },
  { id: "google/gemma-4-31b-it:free", name: "Gemma 4 31B", note: "Seimbang (kongsi had)" },
  { id: "google/gemma-4-26b-a4b-it:free", name: "Gemma 4 26B MoE", note: "Ringan (kongsi had)" },
  { id: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free", name: "Nemotron 3 Nano Omni", note: "Laju, multimodal" },
  { id: "particle-ai/particle-1:free", name: "Particle-1", note: "Konteks panjang (kongsi had)" },
];

export const PRO_MODELS = [
  { id: NEMOTRON, name: "Nemotron 3.5 Super VL", note: "Visi: teks, imej, video. Kod frontend & backend" },
  { id: GLM, name: "GLM 5.3", note: "Reasoning Low / High / Max" },
];

export const EFFORT_LABEL: Record<Effort, string> = { low: "Low", high: "High", max: "Max" };

export const SKILLS = [
  { id: "unslop", name: "Unslop", desc: "Copy tanpa klise AI" },
  { id: "uiux-promax", name: "UI/UX Pro-Max", desc: "Hierarki, token, state, kontras AA" },
  { id: "frontend", name: "Frontend Expert", desc: "HTML semantik, responsif, ringan" },
  { id: "backend", name: "Backend & API", desc: "Validasi, ralat berstruktur" },
  { id: "database", name: "Supabase & Postgres", desc: "Skema, RLS, polisi, SQL" },
  { id: "security", name: "Security Audit", desc: "XSS, CSRF, kebenaran" },
  { id: "performance", name: "Performance", desc: "LCP, CLS, bajet JS" },
  { id: "a11y", name: "Accessibility WCAG", desc: "Keyboard, label, dialog" },
  { id: "seo", name: "SEO & Metadata", desc: "Title, OG, JSON-LD" },
  { id: "test", name: "Test & QA", desc: "Kes ujian dan senarai semak" },
  { id: "review", name: "Code Reviewer", desc: "Bug, race, dead code" },
] as const;

export const AGENTS = [
  { id: "lead", name: "Ketua Projek", model: "Nemotron 3.5 Lightning" },
  { id: "architect", name: "Arkitek Sistem", model: "Nemotron 3.5 Super" },
  { id: "uiux", name: "Pereka UI/UX", model: "Gemma 4 31B" },
  { id: "frontend", name: "Jurutera Frontend", model: "Gemma 4 26B" },
  { id: "backend", name: "Jurutera Backend", model: "Nemotron 3.5 Super" },
  { id: "database", name: "Pakar Pangkalan Data", model: "Flint v1.1" },
  { id: "security", name: "Keselamatan", model: "Flint v1.1" },
  { id: "perf", name: "Prestasi & SEO", model: "Nemotron 3 Nano" },
  { id: "qa", name: "QA & Ujian", model: "Flint v1.1" },
  { id: "copy", name: "Penulis Kandungan", model: "Nemotron 3 Nano" },
] as const;

export type AgentState = { id: string; status: "pending" | "running" | "done" | "error"; output?: string };

export const PRO_RECOMMENDED = [
  { title: "Laman tempahan klinik", detail: "Frontend + Supabase + RLS" },
  { title: "Dashboard jualan", detail: "KPI, jadual, graf, filter" },
  { title: "Landing page SaaS", detail: "Unslop copy + SEO" },
  { title: "Sistem log masuk", detail: "Supabase Auth Google & GitHub" },
  { title: "API kecil", detail: "CRUD dengan validasi" },
  { title: "Semak kod saya", detail: "Review, keselamatan, a11y" },
];

export const FAST_RECOMMENDED = [
  { title: "Terangkan Supabase RLS", detail: "Contoh polisi ringkas" },
  { title: "Bezakan REST dan GraphQL", detail: "Bila guna yang mana" },
  { title: "Plan perjalanan 3 hari", detail: "Kuala Lumpur, bajet RM800" },
  { title: "Tulis e-mel profesional", detail: "Minta tukar tarikh projek" },
  { title: "Sejarah ringkas AI", detail: "Dari 1956 hingga hari ini" },
  { title: "Tips fokus belajar", detail: "Untuk pelajar yang bekerja" },
];

export const WORKFLOW = {
  fast: [
    { t: "Tulis soalan", d: "Ringkas atau terperinci, XKoro faham konteks." },
    { t: "Terima jawapan", d: "Fast untuk respons segera, Thinking untuk analisis." },
    { t: "Teruskan", d: "Guna cadangan di bawah jawapan atau tanya lanjutan." },
  ],
  pro: [
    { t: "Terangkan laman", d: "Tujuan, pengguna, ciri, gaya. Semakin spesifik semakin baik." },
    { t: "Pilih skill", d: "Contoh Unslop + UI/UX Pro-Max + Supabase." },
    { t: "Langkah kerja", d: "XKoro rancang, 10 agen menyumbang, jurutera utama menulis kod." },
    { t: "Preview", d: "Klik Preview Web untuk lihat frontend dalam XKoro." },
    { t: "Lulus ke projek", d: "Salin kod ke GitHub, atau sambung ke Supabase anda." },
  ],
};
