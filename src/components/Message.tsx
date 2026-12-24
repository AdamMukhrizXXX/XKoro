import { memo, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import sql from "highlight.js/lib/languages/sql";
import bash from "highlight.js/lib/languages/bash";
import json from "highlight.js/lib/languages/json";
import python from "highlight.js/lib/languages/python";
import plaintext from "highlight.js/lib/languages/plaintext";

const LANGS = { javascript, typescript, xml, css, sql, bash, json, python, plaintext, jsx: typescript, tsx: typescript, htm: xml, vue: xml };
import { Brain, Check, CheckCircle2, ChevronDown, Copy, Eye, Loader2, Users, XCircle } from "lucide-react";
import { AGENTS, EFFORT_LABEL, type AgentState, type Effort } from "../lib/models";
import type { Message as Msg } from "../lib/types";
import { hasPreviewable } from "../lib/preview";

export function Wave({ active }: { active: boolean }) {
  return (
    <span className="flex h-4 items-center gap-[3px]" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={`wave-bar h-4 w-[3px] rounded-full bg-accent-400 ${active ? "" : "opacity-40"}`}
          style={{ animationDelay: `${i * 110}ms` }}
        />
      ))}
    </span>
  );
}

function CopyButton({ text, label = "Salin" }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-mist-300 transition-colors hover:bg-ink-700 hover:text-mist-100"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1400);
        } catch {
          setOk(false);
        }
      }}
    >
      {ok ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />}
      {ok ? "Disalin" : label}
    </button>
  );
}

function CodeBlock({ lang, code, onPreview }: { lang: string; code: string; onPreview?: () => void }) {
  const web = ["html", "htm", "css", "js", "javascript", "jsx", "tsx"].includes(lang);
  return (
    <div className="my-4 overflow-hidden rounded-xl border border-ink-700 bg-ink-950">
      <div className="flex items-center justify-between border-b border-ink-800 bg-ink-850 px-3 py-1.5">
        <span className="font-mono text-xs text-mist-500">{lang || "kod"}</span>
        <div className="flex items-center gap-1">
          {web && onPreview && (
            <button onClick={onPreview} className="inline-flex items-center gap-1.5 rounded-md bg-accent-500/12 px-2 py-1 text-xs font-medium text-accent-400 hover:bg-accent-500/20">
              <Eye className="h-3.5 w-3.5" /> Preview Web
            </button>
          )}
          <CopyButton text={code} />
        </div>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-6">
        <code className={`hljs language-${lang}`}>{code}</code>
      </pre>
    </div>
  );
}

export function ReasoningBox({ text, live, seconds }: { text: string; live: boolean; seconds?: number }) {
  const [open, setOpen] = useState(live);
  if (!text && !live) return null;
  const label = live ? "Sedang berfikir…" : `Berfikir selama ${seconds ?? Math.max(1, Math.round(text.length / 40))} saat`;
  return (
    <div className="mb-3 rounded-xl border border-ink-700 bg-ink-850/70">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-mist-300" aria-expanded={open}>
        <Brain className={`h-4 w-4 ${live ? "text-accent-400" : "text-mist-500"}`} />
        <span className="flex-1 italic">{label}</span>
        {live && <Wave active />}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="max-h-72 overflow-y-auto border-t border-ink-800 px-4 py-3 text-sm leading-6 whitespace-pre-wrap text-mist-300">
          {text || "Menghimpun konteks pelawat, prompt master dan skill…"}
          {live && text && <span className="caret" />}
        </div>
      )}
    </div>
  );
}

const STATUS: Record<AgentState["status"], ReactNode> = {
  pending: <span className="h-2 w-2 rounded-full bg-ink-600" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-400" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-ok" />,
  error: <XCircle className="h-3.5 w-3.5 text-warn" />,
};

export function AgentPanel({ agents, live }: { agents: AgentState[]; live: boolean }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [open, setOpen] = useState(live);
  const done = agents.filter((a) => a.status === "done").length;
  return (
    <div className="mb-3 rounded-xl border border-ink-700 bg-ink-850/70">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-2 px-3 py-2 text-sm text-mist-300" aria-expanded={open}>
        <Users className="h-4 w-4 text-accent-400" />
        <span className="flex-1 text-left">
          Pasukan 10 agen <span className="text-mist-500">· {done}/10 selesai</span>
        </span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="grid gap-1 border-t border-ink-800 p-2 sm:grid-cols-2">
          {AGENTS.map((meta) => {
            const a = agents.find((x) => x.id === meta.id);
            const st = a?.status ?? "pending";
            return (
              <li key={meta.id}>
                <button
                  className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-ink-800 disabled:hover:bg-transparent"
                  onClick={() => setOpenId(openId === meta.id ? null : meta.id)}
                  disabled={!a?.output}
                >
                  <span className="mt-0.5 flex h-3.5 w-3.5 items-center justify-center">{STATUS[st]}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-mist-100">{meta.name}</span>
                    <span className="block truncate text-xs text-mist-500">{meta.model}</span>
                    {openId === meta.id && a?.output && (
                      <span className="mt-1 block rounded-md bg-ink-900 p-2 text-xs leading-5 whitespace-pre-wrap text-mist-300">{a.output}</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

type Props = {
  msg: Msg;
  live?: boolean;
  liveReasoning?: string;
  liveAgents?: AgentState[];
  onPreview: (markdown: string) => void;
  children?: ReactNode;
};

function MessageItem({ msg, live = false, liveReasoning, liveAgents, onPreview, children }: Props) {
  const [seconds] = useState(() => (msg.meta as { thinkingSeconds?: number }).thinkingSeconds);
  const reasoning = live ? liveReasoning ?? "" : msg.reasoning ?? "";
  const showLiveThinking = live && !msg.content;

  if (msg.role === "user") {
    return (
      <div className="fade-up flex justify-end px-4 py-3 sm:px-6">
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-ink-750 px-4 py-2.5 text-[15px] leading-7 whitespace-pre-wrap text-mist-100 sm:max-w-[70%]">
          {msg.content}
        </div>
      </div>
    );
  }

  const model = msg.meta.model ?? "";
  const modelName = model.includes("glm") ? "GLM 5.3" : model.includes("nemotron") ? "Nemotron 3.5" : "XKoro Fast";
  const previewable = !live && hasPreviewable(msg.content);

  return (
    <article className="fade-up px-4 py-4 sm:px-6" aria-live={live ? "polite" : undefined}>
      <div className="mx-auto flex max-w-3xl gap-3">
        <img src="/robot-avatar.webp" alt="" className="mt-0.5 h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-ink-700" />
        <div className="min-w-0 flex-1">
          {liveAgents && liveAgents.length > 0 && <AgentPanel agents={liveAgents} live={showLiveThinking} />}
          {!liveAgents && msg.meta.agents && msg.meta.agents.length > 0 && <AgentPanel agents={msg.meta.agents} live={false} />}
          <ReasoningBox text={reasoning} live={showLiveThinking} seconds={seconds} />
          {showLiveThinking && !reasoning && (
            <div className="flex items-center gap-2 text-sm text-mist-500">
              <Wave active /> XKoro sedang menyediakan jawapan…
            </div>
          )}
          {msg.content && (
            <div className="markdown">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[[rehypeHighlight, { languages: LANGS, detect: false, ignoreMissing: true }]]}
                components={{
                  code(props) {
                    const { className, children } = props as { className?: string; children?: ReactNode };
                    const match = /language-(\w+)/.exec(className ?? "");
                    const text = String(children ?? "").replace(/\n$/, "");
                    if (match || text.includes("\n")) {
                      return <CodeBlock lang={match?.[1] ?? ""} code={text} onPreview={onPreview ? () => onPreview(text) : undefined} />;
                    }
                    return <code className={className}>{children}</code>;
                  },
                }}
              >
                {msg.content}
              </ReactMarkdown>
              {live && <span className="caret" />}
            </div>
          )}
          {!live && msg.content && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-mist-500">
              <CopyButton text={msg.content} label="Salin jawapan" />
              {previewable && (
                <button onClick={() => onPreview(msg.content)} className="inline-flex items-center gap-1.5 rounded-md bg-accent-500/12 px-2 py-1 font-medium text-accent-400 hover:bg-accent-500/20">
                  <Eye className="h-3.5 w-3.5" /> Preview Web
                </button>
              )}
              <span className="chip">
                {modelName}
                {msg.meta.effort && ` · ${EFFORT_LABEL[msg.meta.effort as Effort]}`}
              </span>
              {msg.meta.skills?.length ? <span className="chip">{msg.meta.skills.length} skill</span> : null}
              {msg.meta.usage?.total_tokens ? <span>{msg.meta.usage.total_tokens} token</span> : null}
            </div>
          )}
          {children}
        </div>
      </div>
    </article>
  );
}

export default memo(MessageItem);
