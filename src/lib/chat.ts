import { supabase } from "./supabase";
import type { Language } from "./i18n";

export type StreamEvent =
  | { type: "start"; model: string; mode: string; sub_mode: string; effort?: string; skills: string[] }
  | { type: "phase"; phase: "agents" | "web_search" | "synthesize" }
  | { type: "plan"; brief: string; steps: string[] }
  | { type: "agent"; id: string; status: "running" | "done" | "error"; output?: string }
  | { type: "reasoning"; delta: string }
  | { type: "delta"; delta: string }
  | { type: "done"; usage: unknown; finish_reason: string }
  | { type: "error"; message: string };

export type SendInput = {
  chatId: string;
  messages: { role: "user" | "assistant" | "system"; content: string }[];
  mode: "fast" | "pro";
  subMode: "fast" | "thinking";
  model: string;
  effort?: "low" | "high" | "max";
  skills: string[];
  preview?: boolean;
  language?: Language;
  signal?: AbortSignal;
};

export function visitorContext(): Record<string, string> {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } };
  return {
    user_agent: navigator.userAgent,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    local_time: new Date().toLocaleString("ms-MY"),
    device: nav.userAgentData?.mobile || /Mobi|Android/i.test(navigator.userAgent) ? "mudah alih" : "desktop",
    platform: nav.userAgentData?.platform ?? navigator.platform ?? "-",
    screen: `${window.screen.width}x${window.screen.height}`,
    referrer: document.referrer,
    path: window.location.pathname,
  };
}

export async function streamChat(input: SendInput, onEvent: (e: StreamEvent) => void): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Sesi tamat. Sila log masuk semula.");

  const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    },
    signal: input.signal,
    body: JSON.stringify({
      chat_id: input.chatId,
      messages: input.messages,
      mode: input.mode,
      sub_mode: input.subMode,
      model: input.model,
      reasoning_effort: input.effort,
      skills: input.skills,
      preview: input.preview,
      language: input.language,
      visitor: visitorContext(),
    }),
  });

  if (!res.ok || !res.body) {
    let msg = `Ralat ${res.status}`;
    try {
      const j = await res.json();
      msg = j.error ?? msg;
    } catch {
      /* respons bukan JSON */
    }
    throw new Error(msg);
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const parts = buf.split("\n\n");
    buf = parts.pop() ?? "";
    for (const p of parts) {
      const line = p.split("\n").find((l) => l.startsWith("data:"));
      if (!line) continue;
      try {
        onEvent(JSON.parse(line.slice(5).trim()) as StreamEvent);
      } catch {
        /* chunk tidak lengkap */
      }
    }
  }
}
