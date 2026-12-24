import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Menu, PanelRight } from "lucide-react";
import { supabase } from "../lib/supabase";
import { streamChat, type StreamEvent } from "../lib/chat";
import { hasPreviewable } from "../lib/preview";
import { AGENTS, NEMOTRON, type AgentState } from "../lib/models";
import type { Chat, Message, Profile } from "../lib/types";
import Composer, { DEFAULT_SETTINGS, activeModel, type RunSettings } from "./Composer";
import MessageItem from "./Message";
import Welcome from "./Welcome";
import PreviewPanel from "./PreviewPanel";
import RobotBackdrop from "./RobotBackdrop";
import type { Language } from "../lib/i18n";

type Props = {
  session: Session;
  chat: Chat | null;
  profile: Profile | null;
  onSidebarOpen: () => void;
  onChatCreated: (c: Chat) => void;
  onChatUpdated: (c: Chat) => void;
  language?: Language;
};

type Live = {
  content: string;
  reasoning: string;
  agents: AgentState[];
  steps: string[];
  brief: string;
  phase: "starting" | "agents" | "web_search" | "synthesize" | "writing";
  startedAt: number;
};

function settingsFrom(c: Chat | null): RunSettings {
  if (!c) return DEFAULT_SETTINGS;
  return {
    mode: c.mode,
    subMode: c.sub_mode,
    fastModel: c.mode === "fast" && c.sub_mode === "fast" ? c.model : DEFAULT_SETTINGS.fastModel,
    proModel: c.model.includes("glm") ? c.model : NEMOTRON,
    effort: c.reasoning_effort ?? "high",
    skills: c.skills ?? [],
    previewEnabled: c.preview_enabled,
  };
}

export default function ChatView({ session, chat, profile, onSidebarOpen, onChatCreated, onChatUpdated, language = "ms" }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState("");
  const [settings, setSettings] = useState<RunSettings>(() => settingsFrom(chat));
  const [live, setLive] = useState<Live | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const ownChat = useRef<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const hadError = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const chatRef = useRef(chat);
  chatRef.current = chat;

  useEffect(() => {
    if (chat && chat.id === ownChat.current) return;
    abort.current?.abort();
    setSettings(settingsFrom(chat));
    setLive(null);
    setError(null);
    stick.current = true;
    scroller.current?.scrollTo({ top: 0 });
    if (!chat) {
      setMessages([]);
      return;
    }
    setLoading(true);
    supabase
      .from("messages")
      .select("*")
      .eq("chat_id", chat.id)
      .order("created_at", { ascending: true })
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        setMessages((data as Message[]) ?? []);
        setLoading(false);
      });
  }, [chat]);

  useEffect(() => {
    if (stick.current) scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [messages, live]);

  useEffect(() => () => abort.current?.abort(), []);

  // Simpan tetapan run ke chat (debounce)
  useEffect(() => {
    const c = chatRef.current;
    if (!c) return;
    const t = setTimeout(() => {
      const model = activeModel(settings);
      supabase
        .from("chats")
        .update({
          mode: settings.mode,
          sub_mode: settings.subMode,
          model,
          reasoning_effort: model.includes("glm") ? settings.effort : null,
          skills: settings.skills,
          preview_enabled: settings.previewEnabled,
        })
        .eq("id", c.id);
    }, 600);
    return () => clearTimeout(t);
  }, [settings]);

  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  const send = useCallback(
    async (text: string) => {
      const content = text.trim();
      if (!content || live) return;
      setError(null);
        stick.current = true;

      let current = chatRef.current;
      if (!current) {
        const title = content.replace(/\s+/g, " ").slice(0, 48) + (content.length > 48 ? "…" : "");
        const { data, error: err } = await supabase
          .from("chats")
          .insert({
            user_id: session.user.id,
            title,
            mode: settings.mode,
            sub_mode: settings.mode === "pro" ? "thinking" : settings.subMode,
            model: activeModel(settings),
            reasoning_effort: activeModel(settings).includes("glm") ? settings.effort : null,
            skills: settings.mode === "pro" ? settings.skills : [],
            preview_enabled: settings.previewEnabled,
          })
          .select()
          .single();
        if (err || !data) {
          setError(err?.message ?? "Gagal mencipta perbualan");
          return;
        }
        current = data as Chat;
        ownChat.current = current.id;
        onChatCreated(current);
      }

      const { data: userRow, error: insErr } = await supabase
        .from("messages")
        .insert({ chat_id: current.id, user_id: session.user.id, role: "user", content })
        .select()
        .single();
      if (insErr || !userRow) {
        setError(insErr?.message ?? "Gagal menyimpan mesej");
        return;
      }
      const history = [...messages, userRow as Message];
      setMessages(history);
      setInput("");

      const agentList: AgentState[] = settings.mode === "pro" ? AGENTS.map((a) => ({ id: a.id, status: "pending" })) : [];
      const st: Live = { content: "", reasoning: "", agents: agentList, steps: [], brief: "", phase: "starting", startedAt: Date.now() };
      setLive(st);
      let acc = st;
      const update = (p: Partial<Live>) => {
        acc = { ...acc, ...p };
        setLive(acc);
      };

      abort.current = new AbortController();
      try {
        await streamChat(
          {
            chatId: current.id,
            messages: history.filter((m) => m.role !== "system").map((m) => ({ role: m.role, content: m.content })),
            mode: settings.mode,
            subMode: settings.mode === "pro" ? "thinking" : settings.subMode,
            model: activeModel(settings),
            effort: activeModel(settings).includes("glm") ? settings.effort : undefined,
            skills: settings.mode === "pro" ? settings.skills : [],
            preview: settings.mode === "pro" && settings.previewEnabled,
            language,
            signal: abort.current.signal,
          },
          (e: StreamEvent) => {
            switch (e.type) {
              case "phase":
                update({ phase: e.phase });
                break;
              case "plan":
                update({ brief: e.brief, steps: e.steps ?? [] });
                if (settings.mode === "pro") update({ agents: acc.agents.map((a) => (a.id === "lead" ? { ...a, status: "done", output: e.brief } : a)) });
                break;
              case "agent":
                update({ agents: acc.agents.map((a) => (a.id === e.id ? { ...a, status: e.status, output: e.output ?? a.output } : a)) });
                break;
              case "reasoning":
                update({ reasoning: acc.reasoning + e.delta, phase: "writing" });
                break;
              case "delta":
                update({ content: acc.content + e.delta, phase: "writing" });
                break;
              case "error":
                hadError.current = true;
                setError(e.message);
                break;
              default:
                break;
            }
          },
        );
      } catch (e) {
        if (!(e instanceof DOMException && e.name === "AbortError")) {
          hadError.current = true;
          setError(e instanceof Error ? e.message : "Ralat sambungan");
        }
      }
      abort.current = null;

      const final = acc;
      const seconds = Math.max(1, Math.round((Date.now() - final.startedAt) / 1000));
      const model = activeModel(settings);
      const meta = {
        model,
        mode: settings.mode,
        sub_mode: settings.mode === "pro" ? "thinking" : settings.subMode,
        effort: model.includes("glm") ? settings.effort : null,
        skills: settings.mode === "pro" ? settings.skills : [],
        plan: final.steps.length ? { brief: final.brief, steps: final.steps } : undefined,
        agents: final.agents.length ? final.agents : undefined,
        thinkingSeconds: seconds,
      };
      if (final.content) {
        const { data } = await supabase
          .from("messages")
          .insert({
            chat_id: current.id,
            user_id: session.user.id,
            role: "assistant",
            content: final.content,
            reasoning: final.reasoning ? final.reasoning.slice(0, 20000) : null,
            meta,
          })
          .select()
          .single();
        if (data) setMessages((m) => [...m, data as Message]);
      } else if (!hadError.current) {
        setError("Tiada jawapan diterima. Cuba lagi atau pilih model lain.");
      }
      setLive(null);
      const now = new Date().toISOString();
      supabase.from("chats").update({ updated_at: now }).eq("id", current.id);
      const latest = chatRef.current;
      if (latest) onChatUpdated({ ...latest, updated_at: now, model, mode: settings.mode, sub_mode: settings.mode === "pro" ? "thinking" : settings.subMode, skills: settings.skills });
    },
    [live, messages, session.user.id, settings, onChatCreated, onChatUpdated],
  );

  const pro = settings.mode === "pro";
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const canPreviewChat = !!lastAssistant && hasPreviewable(lastAssistant.content);

  return (
    <div className="relative flex h-full min-h-0 flex-col">
      <RobotBackdrop intensity={pro ? "hero" : "subtle"} className={`-z-0 transition-opacity duration-700 ${pro ? "opacity-[0.32]" : "opacity-[0.18]"}`} />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-r from-ink-900 via-ink-900/70 to-ink-900/10" aria-hidden="true" />

      <header className="relative z-10 flex h-14 shrink-0 items-center gap-2 border-b border-ink-800/80 bg-ink-900/70 px-3 backdrop-blur sm:px-4">
        <button className="icon-btn md:hidden" onClick={onSidebarOpen} aria-label="Buka menu perbualan">
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-medium text-mist-100">{chat?.title ?? "Perbualan baharu"}</h1>
          <p className="truncate text-xs text-mist-500">{pro ? "Pro · AI Code Pakar" : settings.subMode === "thinking" ? "Fast · Thinking" : "Fast · Sembang"}</p>
        </div>
        {canPreviewChat && (
          <button onClick={() => setPreview(lastAssistant!.content)} className="btn-outline h-8 gap-1.5 text-xs">
            <PanelRight className="h-3.5 w-3.5" /> Preview Web
          </button>
        )}
      </header>

      <div ref={scroller} onScroll={onScroll} className="relative z-10 min-h-0 flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-5 w-5 animate-spin rounded-full border-2 border-ink-600 border-t-accent-400" />
          </div>
        ) : messages.length === 0 && !live ? (
          <Welcome
            settings={settings}
            name={profile?.display_name?.split(" ")[0] ?? "kawan"}
            onPick={(t) => {
              setInput(t);
              requestAnimationFrame(() => (document.getElementById("composer") as HTMLTextAreaElement | null)?.focus());
            }}
          />
        ) : (
          <div className="pb-56">
            {messages.map((m) => (
              <MessageItem key={m.id} msg={m} onPreview={setPreview} />
            ))}
            {live && (
              <MessageItem
                live
                onPreview={setPreview}
                msg={{ id: "live", chat_id: chat?.id ?? "", role: "assistant", content: live.content, reasoning: null, meta: { agents: live.agents.length ? live.agents : undefined }, created_at: new Date().toISOString() }}
                liveReasoning={live.reasoning}
                liveAgents={pro ? live.agents : undefined}
              >
                {pro && live.steps.length > 0 && (
                  <div className="mt-3 rounded-xl border border-ink-700 bg-ink-850/70 p-3">
                    <p className="mb-1.5 text-xs font-semibold tracking-wide text-mist-500 uppercase">Langkah kerja</p>
                    <ol className="space-y-1 text-sm text-mist-300">
                      {live.steps.map((s, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-mist-500">{i + 1}.</span> {s}
                        </li>
                      ))}
                    </ol>
                    <p className="mt-2 text-xs text-mist-500">
                      {live.phase === "agents" ? "10 agen sedang bekerja secara selari…" : live.phase === "web_search" ? "GLM sedang mencari maklumat web terkini…" : live.phase === "synthesize" ? "Jurutera utama menggabungkan hasil…" : live.phase === "writing" ? "Menulis jawapan akhir…" : "Bermula…"}
                    </p>
                  </div>
                )}
              </MessageItem>
            )}
            {error && (
              <div className="mx-4 mb-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger sm:mx-6" role="alert">
                {error}
              </div>
            )}
            {!live && !error && lastAssistant && (
              <div className="mx-auto mt-2 max-w-3xl px-4 sm:px-6">
                <p className="mb-2 pl-11 text-xs font-medium text-mist-500">Cadangan seterusnya</p>
                <div className="grid gap-2 pl-11 sm:grid-cols-3">
                  {(pro
                    ? ["Tambah log masuk Google", "Jadikan responsif untuk telefon", "Tulis SQL Supabase dengan RLS"]
                    : ["Terangkan dengan lebih ringkas", "Beri contoh dalam Bahasa Melayu", "Senaraikan langkah seterusnya"]
                  ).map((s) => (
                    <button key={s} onClick={() => send(s)} className="flex items-center gap-2 rounded-xl border border-ink-700 bg-ink-850/60 px-3 py-2.5 text-left text-sm text-mist-300 hover:border-ink-600 hover:text-mist-100">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

        <Composer
        value={input}
        onChange={setInput}
        onSend={() => send(input)}
        busy={!!live}
        onStop={() => abort.current?.abort()}
        settings={settings}
          onSettings={setSettings}
          language={language}
      />

      {preview !== null && <PreviewPanel source={preview} onClose={() => setPreview(null)} />}
    </div>
  );
}
