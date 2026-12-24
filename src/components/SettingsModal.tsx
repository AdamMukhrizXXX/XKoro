import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { X } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { Profile } from "../lib/types";

type Props = { profile: Profile; session: Session; onClose: () => void; onSaved: (p: Profile) => void };

const LIMIT = 4000;

export default function SettingsModal({ profile, session, onClose, onSaved }: Props) {
  const [name, setName] = useState(profile.display_name ?? "");
  const [prompt, setPrompt] = useState(profile.master_prompt ?? "");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    const patch = { display_name: name.trim().slice(0, 80), master_prompt: prompt.slice(0, LIMIT) };
    const { data, error } = await supabase
      .from("profiles")
      .upsert({ id: session.user.id, email: session.user.email, ...patch })
      .select()
      .single();
    setSaving(false);
    if (error) {
      setMsg(error.message);
      return;
    }
    onSaved(data as Profile);
    setMsg("Disimpan.");
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={save} className="popover w-full max-w-lg p-5" role="dialog" aria-modal="true" aria-labelledby="set-title">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="set-title" className="text-base font-semibold text-white">Tetapan</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Tutup tetapan">
            <X className="h-4 w-4" />
          </button>
        </div>

        <label htmlFor="pname" className="text-sm font-medium text-mist-100">Nama paparan</label>
        <input id="pname" className="field mt-1.5" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />

        <label htmlFor="mprompt" className="mt-4 block text-sm font-medium text-mist-100">Prompt master pengguna</label>
        <p className="mt-1 text-xs text-mist-500">
          Arahan tetap yang dihantar kepada setiap model di belakang tabir, bersama konteks pelawat (peranti, bahasa, zon masa, masa tempatan). Tidak dipaparkan dalam chat.
        </p>
        <textarea
          id="mprompt"
          rows={6}
          maxLength={LIMIT}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          className="field mt-1.5 resize-y leading-6"
          placeholder="Contoh: Panggil saya Aiman. Jawab ringkas dalam Bahasa Melayu. Untuk kod, guna TypeScript dan Tailwind."
        />
        <div className="mt-1 text-right text-xs text-mist-500">{prompt.length}/{LIMIT}</div>

        <div className="mt-4 rounded-lg border border-ink-700 bg-ink-900 p-3 text-xs text-mist-500">
          Akaun: {session.user.email ?? "-"} · Log masuk melalui {profile.provider ?? "OAuth"}. Data disimpan dalam projek Supabase XKoro dengan RLS.
        </div>

        <div className="mt-5 flex items-center justify-between">
          <span role="status" className="text-sm text-ok">{msg}</span>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={onClose}>Batal</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
