import { useState } from "react";
import { Bot, Braces, Layers, ShieldCheck } from "lucide-react";
import { isConfigured, supabase } from "../lib/supabase";

function GithubMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.75 2.69 1.25 3.34.95.1-.74.4-1.25.73-1.53-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"
      />
    </svg>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84Z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z" />
    </svg>
  );
}

export default function LoginPage() {
  const [loading, setLoading] = useState<"google" | "github" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signIn(provider: "google" | "github") {
    if (!isConfigured) {
      setError("VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum diset.");
      return;
    }
    setError(null);
    setLoading(provider);
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin, queryParams: provider === "google" ? { prompt: "select_account" } : undefined },
    });
    if (error) {
      setLoading(null);
      setError(
        error.message.includes("provider is not enabled")
          ? `Log masuk ${provider === "google" ? "Google" : "GitHub"} belum diaktifkan dalam Supabase → Authentication → Providers.`
          : error.message,
      );
    }
  }

  return (
    <div className="relative flex min-h-full items-center justify-center overflow-hidden px-4 py-10">
      <img src="/robot-bg.webp" alt="" className="robot-drift pointer-events-none absolute inset-0 h-full w-full object-cover object-[70%_center]" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/20" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink-950 to-transparent" aria-hidden="true" />

      <div className="relative grid w-full max-w-5xl gap-10 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <section className="fade-up">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-ink-700 bg-ink-900/70 px-3 py-1 text-xs text-mist-300 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-accent-400" /> Nemotron 3.5 & GLM 5.3 · percuma
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">XKoro</h1>
          <p className="mt-4 max-w-md text-lg text-mist-300">
            Sembang dengan <span className="text-mist-100">Mod Fast</span>. Bina laman web dengan{" "}
            <span className="text-mist-100">Mod Pro</span>: pasukan 10 agen menyediakan rancangan, kod frontend dan backend, dan pratonton terus.
          </p>
          <ul className="mt-8 grid max-w-md gap-3 text-sm text-mist-300">
            <li className="flex gap-3"><Bot className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" /> Mod Thinking memaparkan proses fikir secara langsung</li>
            <li className="flex gap-3"><Braces className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" /> Skill Unslop, UI/UX Pro-Max, Supabase RLS untuk Mod Pro</li>
            <li className="flex gap-3"><Layers className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" /> Langkah kerja dan cadangan di setiap skrin</li>
            <li className="flex gap-3"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-400" /> Chat disimpan dalam akaun Supabase anda sendiri</li>
          </ul>
        </section>

        <section className="fade-up popover w-full max-w-sm justify-self-end p-6" style={{ animationDelay: "80ms" }}>
          <img src="/robot-avatar.webp" alt="Robot XKoro" className="mb-5 h-14 w-14 rounded-xl object-cover ring-1 ring-ink-600" />
          <h2 className="text-lg font-semibold text-white">Log masuk untuk mula</h2>
          <p className="mt-1 text-sm text-mist-500">Satu akaun untuk semua chat dan projek anda.</p>
          <div className="mt-6 space-y-3">
            <button className="btn w-full bg-white text-ink-900 hover:bg-mist-100" onClick={() => signIn("google")} disabled={loading !== null}>
              {loading === "google" ? "Membuka Google…" : <><GoogleMark /> Teruskan dengan Google</>}
            </button>
            <button className="btn w-full bg-ink-800 text-white ring-1 ring-ink-600 hover:bg-ink-750" onClick={() => signIn("github")} disabled={loading !== null}>
              {loading === "github" ? "Membuka GitHub…" : <><GithubMark /> Teruskan dengan GitHub</>}
            </button>
          </div>
          {error && <p role="alert" className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
          <p className="mt-6 text-xs leading-5 text-mist-500">Dengan log masuk, chat dan prompt master anda disimpan di pangkalan data Supabase projek XKoro.</p>
        </section>
      </div>
    </div>
  );
}
