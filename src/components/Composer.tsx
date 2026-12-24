import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, ChevronDown, Gauge, Globe2, Lightbulb, Settings2, Sparkles, Square, Wand2 } from "lucide-react";
import { EFFORT_LABEL, FAST_MODELS, GLM, NEMOTRON, PRO_MODELS, SKILLS, type Effort, type Mode, type SubMode } from "../lib/models";
import type { Language } from "../lib/i18n";

export type RunSettings = {
  mode: Mode;
  subMode: SubMode;
  fastModel: string;
  proModel: string;
  effort: Effort;
  skills: string[];
  previewEnabled: boolean;
};

export const DEFAULT_SETTINGS: RunSettings = {
  mode: "fast",
  subMode: "fast",
  fastModel: FAST_MODELS[0].id,
  proModel: NEMOTRON,
  effort: "high",
  skills: ["unslop"],
  previewEnabled: true,
};

export function activeModel(s: RunSettings) {
  if (s.mode === "pro") return s.proModel;
  return s.subMode === "thinking" ? NEMOTRON : s.fastModel;
}

function Pop({ label, children, align = "left" }: { label: React.ReactNode; children: (close: () => void) => React.ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", h);
    document.addEventListener("keydown", k);
    return () => {
      document.removeEventListener("mousedown", h);
      document.removeEventListener("keydown", k);
    };
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="btn-outline h-9 gap-1.5 px-2.5 text-xs" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
        {label}
        <ChevronDown className="h-3.5 w-3.5 text-mist-500" />
      </button>
      {open && <div role="menu" className={`popover motion-popover absolute bottom-full z-50 mb-2 w-72 overflow-hidden p-1 ${align === "right" ? "right-0" : "left-0"}`}>{children(() => setOpen(false))}</div>}
    </div>
  );
}

function Option({ active, title, note, onClick }: { active: boolean; title: string; note?: string; onClick: () => void }) {
  return (
    <button role="menuitemradio" aria-checked={active} onClick={onClick} className="flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-ink-750">
      <span className="mt-0.5 flex h-4 w-4 items-center justify-center">{active ? <Check className="h-3.5 w-3.5 text-accent-400" /> : null}</span>
      <span className="min-w-0">
        <span className="block text-sm text-mist-100">{title}</span>
        {note && <span className="block text-xs text-mist-500">{note}</span>}
      </span>
    </button>
  );
}

type Props = {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  busy: boolean;
  onStop: () => void;
  settings: RunSettings;
  onSettings: (s: RunSettings) => void;
  onOpenSkills?: () => void;
  language?: Language;
};

export default function Composer({ value, onChange, onSend, busy, onStop, settings: s, onSettings, onOpenSkills, language = "ms" }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [value]);

  const set = (p: Partial<RunSettings>) => onSettings({ ...s, ...p });
  const placeholder =
    s.mode === "pro"
      ? language === "en" ? "Describe the website or feature to build… (e.g. clinic booking with Supabase Auth)" : language === "id" ? "Jelaskan situs atau fitur yang ingin dibuat…" : language === "zh" ? "描述要构建的网站或功能…" : language === "ko" ? "만들고 싶은 웹사이트나 기능을 설명하세요…" : language === "ja" ? "作りたいサイトや機能を説明してください…" : "Terangkan laman atau ciri yang ingin dibina… (contoh: Laman tempahan klinik dengan Supabase Auth)"
      : s.subMode === "thinking"
        ? language === "en" ? "Ask a question that needs deeper analysis…" : "Tanya soalan yang perlukan analisis mendalam…"
        : language === "en" ? "Ask anything…" : "Tanya apa sahaja…";

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-ink-900 via-ink-900/95 to-transparent pt-8 pb-[max(env(safe-area-inset-bottom),12px)]">
      <div className="pointer-events-auto mx-auto max-w-3xl px-4">
        <div className="rounded-2xl border border-ink-600 bg-ink-850 shadow-2xl shadow-black/40 focus-within:border-ink-600/80">
          <label htmlFor="composer" className="sr-only">
            Mesej kepada XKoro
          </label>
          <textarea
            id="composer"
            ref={ta}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (!busy && value.trim()) onSend();
              }
            }}
            placeholder={placeholder}
            className="block max-h-[220px] w-full resize-none bg-transparent px-4 pt-3.5 pb-2 text-[15px] leading-6 text-mist-100 placeholder:text-mist-500 focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-1.5 px-2.5 pb-2.5">
            <div className="flex rounded-lg bg-ink-900 p-0.5" role="radiogroup" aria-label="Mod">
              {(["fast", "pro"] as Mode[]).map((m) => (
                <button
                  key={m}
                  role="radio"
                  aria-checked={s.mode === m}
                  onClick={() => set(m === "pro" ? { mode: "pro", subMode: "thinking" } : { mode: "fast", subMode: "fast" })}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    s.mode === m ? (m === "pro" ? "bg-accent-500 text-ink-950" : "bg-ink-700 text-mist-100") : "text-mist-500 hover:text-mist-300"
                  }`}
                  title={m === "pro" ? "AI Code: pasukan 10 agen, skill, frontend & backend" : "Sembang biasa, respons pantas"}
                >
                  {m === "pro" ? "Pro" : "Fast"}
                </button>
              ))}
            </div>

            {s.mode === "fast" ? (
              <div className="flex rounded-lg bg-ink-900 p-0.5" role="radiogroup" aria-label="Sub mod Fast">
                {(["fast", "thinking"] as SubMode[]).map((m) => (
                  <button
                    key={m}
                    role="radio"
                    aria-checked={s.subMode === m}
                    onClick={() => set({ subMode: m })}
                    className={`flex items-center gap-1 rounded-md px-2 py-1.5 text-xs transition-colors ${s.subMode === m ? "bg-ink-700 text-mist-100" : "text-mist-500 hover:text-mist-300"}`}
                  >
                    {m === "fast" ? <Gauge className="h-3 w-3" /> : <Lightbulb className="h-3 w-3" />}
                    {m === "fast" ? "Fast" : "Thinking"}
                  </button>
                ))}
              </div>
            ) : (
              <span className="chip h-8 border-accent-500/30 text-accent-400">
                <Lightbulb className="h-3 w-3" /> Thinking
              </span>
            )}

            <Pop label={modelLabel(s)}>
              {(close) =>
                s.mode === "fast" && s.subMode === "fast" ? (
                  FAST_MODELS.map((m) => <Option key={m.id} active={s.fastModel === m.id} title={m.name} note={m.note} onClick={() => { set({ fastModel: m.id }); close(); }} />)
                ) : (
                  <>
                    {PRO_MODELS.map((m) => (
                      <Option
                        key={m.id}
                        active={(s.mode === "pro" ? s.proModel : NEMOTRON) === m.id}
                        title={m.name}
                        note={m.note}
                        onClick={() => {
                          if (s.mode === "pro") set({ proModel: m.id });
                          close();
                        }}
                      />
                    ))}
                    {s.mode === "fast" && <p className="px-3 pt-1 pb-2 text-xs text-mist-500">Mod Thinking Fast menggunakan Nemotron 3.5. Pilih Pro untuk GLM 5.3.</p>}
                  </>
                )
              }
            </Pop>

            {s.mode === "pro" && s.proModel === GLM && (
              <span className="chip h-8 border-sky-400/30 text-sky-300"><Globe2 className="h-3 w-3" /> Web Search</span>
            )}

            {s.mode === "pro" && s.proModel === GLM && (
              <Pop label={<span className="flex items-center gap-1"><Sparkles className="h-3 w-3" />Reasoning {EFFORT_LABEL[s.effort]}</span>}>
                {(close) => (
                  <>
                    {(["low", "high", "max"] as Effort[]).map((e) => (
                      <Option key={e} active={s.effort === e} title={EFFORT_LABEL[e]} note={e === "low" ? "Pantas, ringkas" : e === "high" ? "Seimbang (lalai GLM)" : "Analisis paling mendalam"} onClick={() => { set({ effort: e }); close(); }} />
                    ))}
                  </>
                )}
              </Pop>
            )}

            {s.mode === "pro" && (
              <Pop label={<span className="flex items-center gap-1"><Wand2 className="h-3 w-3" />{s.skills.length} skill</span>} align="right">
                {(close) => (
                  <div>
                    <p className="px-2.5 py-1.5 text-xs font-medium text-mist-500">Skill langsung ke XKoro (Pro)</p>
                    {SKILLS.map((sk) => {
                      const on = s.skills.includes(sk.id);
                      return (
                        <Option
                          key={sk.id}
                          active={on}
                          title={sk.name}
                          note={sk.desc}
                          onClick={() => {
                            if (!on && s.skills.length >= 6) return;
                            set({ skills: on ? s.skills.filter((x) => x !== sk.id) : [...s.skills, sk.id] });
                          }}
                        />
                      );
                    })}
                    <div className="flex items-center justify-between border-t border-ink-800 px-2.5 pt-2 pb-1">
                      <span className="text-xs text-mist-500">Maksimum 6</span>
                      <button className="text-xs font-medium text-accent-400 hover:underline" onClick={() => { onOpenSkills?.(); close(); }}>Urus skill</button>
                    </div>
                  </div>
                )}
              </Pop>
            )}

            {s.mode === "pro" && (
              <button
                type="button"
                onClick={() => set({ previewEnabled: !s.previewEnabled })}
                aria-pressed={s.previewEnabled}
                className={`btn h-9 gap-1.5 px-2.5 text-xs ${s.previewEnabled ? "bg-accent-500/12 text-accent-400" : "text-mist-500 hover:bg-ink-750"}`}
                title="Preview Web: XKoro tulis kod HTML lengkap supaya boleh dipratonton"
              >
                <Settings2 className="h-3 w-3" /> Preview {s.previewEnabled ? "on" : "off"}
              </button>
            )}

            <div className="ml-auto flex items-center gap-1">
              {busy ? (
                <button onClick={onStop} className="icon-btn bg-ink-700 text-mist-100" aria-label="Hentikan jawapan">
                  <Square className="h-4 w-4 fill-current" />
                </button>
              ) : (
                <button onClick={onSend} disabled={!value.trim()} className="icon-btn bg-accent-500 text-ink-950 hover:bg-accent-400 disabled:bg-ink-700 disabled:text-mist-500" aria-label="Hantar mesej">
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-[11px] text-mist-500">
          {s.mode === "pro"
            ? "Pro menjalankan 10 agen setiap mesej. Kod yang dijana tidak diuji secara automatik; semak sebelum guna."
            : "XKoro boleh melakukan kesilapan. Semak maklumat penting."}
        </p>
      </div>
    </div>
  );
}

function modelLabel(s: RunSettings) {
  const m = activeModel(s);
  return (s.mode === "pro" ? PRO_MODELS : FAST_MODELS).find((x) => x.id === m)?.name ?? "Model";
}
