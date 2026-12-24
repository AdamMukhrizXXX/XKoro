import { ArrowRight, Braces, Eye, Gauge, Lightbulb, Sparkles } from "lucide-react";
import { FAST_RECOMMENDED, PRO_RECOMMENDED, WORKFLOW } from "../lib/models";
import type { RunSettings } from "./Composer";

type Props = { settings: RunSettings; name: string; onPick: (text: string) => void };

export default function Welcome({ settings: s, name, onPick }: Props) {
  const pro = s.mode === "pro";
  const items = pro ? PRO_RECOMMENDED : FAST_RECOMMENDED;
  const steps = WORKFLOW[pro ? "pro" : "fast"];
  const Icon = pro ? Braces : s.subMode === "thinking" ? Lightbulb : Gauge;

  return (
    <div className="fade-up mx-auto w-full max-w-3xl px-4 pt-10 pb-56 sm:pt-16">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-800 ring-1 ring-ink-700">
          <Icon className="h-5 w-5 text-accent-400" />
        </span>
        <p className="text-sm text-mist-500">
          Halo {name}, ini {pro ? "Mod Pro: AI Code Pakar" : s.subMode === "thinking" ? "Mod Fast: Thinking" : "Mod Fast"}
        </p>
      </div>
      <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
        {pro ? "Apa yang kita bina hari ini?" : "Tanya apa-apa kepada XKoro"}
      </h1>
      <p className="mt-3 max-w-xl text-mist-300">
        {pro
          ? "Terangkan laman: tujuan, pengguna, ciri dan gaya. XKoro menyediakan rancangan, kod frontend dan backend, dan pratonton terus dalam panel."
          : "Soalan ringkas, perbincangan atau penerangan. Tukar ke Thinking bila perlukan analisis lebih mendalam."}
      </p>

      <section aria-labelledby="rec" className="mt-10">
        <h2 id="rec" className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-mist-500 uppercase">
          <Sparkles className="h-3.5 w-3.5" /> Dicadangkan
        </h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {items.map((it) => (
            <button
              key={it.title}
              onClick={() => onPick(pro ? `${it.title}: ${it.detail}. Bina frontend lengkap dan, jika relevan, skema backend Supabase dengan RLS.` : `${it.title} — ${it.detail.toLowerCase()}`)}
              className="group flex items-start gap-3 rounded-xl border border-ink-700 bg-ink-850/60 p-3.5 text-left transition-colors hover:border-ink-600 hover:bg-ink-800"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-mist-100">{it.title}</p>
                <p className="mt-0.5 text-xs text-mist-500">{it.detail}</p>
              </div>
              <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-mist-500 transition-transform group-hover:translate-x-0.5 group-hover:text-accent-400" />
            </button>
          ))}
        </div>
      </section>

      <section aria-labelledby="flow" className="mt-10 grid gap-6 sm:grid-cols-[1.2fr_1fr]">
        <div>
          <h2 id="flow" className="mb-3 text-xs font-semibold tracking-wide text-mist-500 uppercase">Langkah kerja</h2>
          <ol className="relative space-y-3 border-l border-ink-700 pl-5">
            {steps.map((st, i) => (
              <li key={st.t} className="relative">
                <span className="absolute top-1 -left-[27px] flex h-3.5 w-3.5 items-center justify-center rounded-full border border-ink-600 bg-ink-900 text-[9px] font-semibold text-mist-300">{i + 1}</span>
                <p className="text-sm font-medium text-mist-100">{st.t}</p>
                <p className="text-sm text-mist-500">{st.d}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-xl border border-ink-700 bg-ink-850/60 p-4">
          <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-mist-500 uppercase">
            {pro ? <> <Eye className="h-3.5 w-3.5" /> Tips Vibe Code </> : <> <Lightbulb className="h-3.5 w-3.5" /> Tips </>}
          </h2>
          <ul className="space-y-2.5 text-sm text-mist-300">
            {(pro
              ? [
                  "Sebut ciri secara konkrit: “butang tempah”, “ruangan admin”, “hantar e-mel”.",
                  "Ubah secara bertahap: “jadikan warna lebih gelap” lebih selamat daripada mula semula.",
                  "Guna Preview Web untuk semak sebelum salin ke GitHub.",
                  "Untuk backend, nyatakan: “guna Supabase Auth + RLS”. SQL akan disertakan.",
                ]
              : [
                  "Nyatakan format yang mahu: senarai, jadual atau penjelasan pendek.",
                  "Thinking sesuai untuk analisis, perbandingan dan penaakulan langkah demi langkah.",
                  "Tambahkan konteks: siapa anda, untuk apa, dan had yang penting.",
                ]
            ).map((t) => (
              <li key={t} className="flex gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent-400" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
