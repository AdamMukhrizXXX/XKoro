import type { AgentState, Effort, Mode, SubMode } from "./models";

export type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
  avatar_url: string | null;
  provider: string | null;
  master_prompt: string;
};

export type Chat = {
  id: string;
  user_id: string;
  title: string;
  mode: Mode;
  sub_mode: SubMode;
  model: string;
  reasoning_effort: Effort | null;
  skills: string[];
  preview_enabled: boolean;
  created_at: string;
  updated_at: string;
};

export type MessageMeta = {
  model?: string;
  mode?: Mode;
  sub_mode?: SubMode;
  effort?: Effort | null;
  skills?: string[];
  plan?: { brief: string; steps: string[] };
  agents?: AgentState[];
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } | null;
};

export type Message = {
  id: string;
  chat_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  reasoning: string | null;
  meta: MessageMeta;
  created_at: string;
};
