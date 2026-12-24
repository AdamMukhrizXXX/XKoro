import { useEffect, useMemo, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { Languages, LogOut, MessageSquareText, MoreHorizontal, Pencil, Search, Settings, SquarePen, Trash2, X } from "lucide-react";
import { supabase } from "../lib/supabase";
import type { Chat, Profile } from "../lib/types";
import { languageLabels, type Language, t } from "../lib/i18n";

type Props = {
  open: boolean;
  onClose: () => void;
  chats: Chat[];
  activeId: string | null;
  profile: Profile | null;
  session: Session;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onDeleteAll: () => void;
  onRename: (id: string, title: string) => void;
  onSettings: () => void;
  language: Language;
  onLanguageChange: (language: Language) => void;
};

function group(chats: Chat[]) {
  const now = Date.now();
  const day = 86400000;
  const g: Record<string, Chat[]> = { today: [], week: [], earlier: [] };
  for (const c of chats) {
    const age = now - new Date(c.updated_at).getTime();
    if (age < day) g.today.push(c);
    else if (age < 7 * day) g.week.push(c);
    else g.earlier.push(c);
  }
  return g;
}

export default function Sidebar(p: Props) {
  const copy = t(p.language);
  const [query, setQuery] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editVal, setEditVal] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuId) return;
    const close = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setMenuId(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? p.chats.filter((c) => c.title.toLowerCase().includes(q)) : p.chats;
  }, [p.chats, query]);
  const groups = group(filtered);

  const name = p.profile?.display_name || p.session.user.email || "Pengguna";

  return (
    <>
      {p.open && <div className="fixed inset-0 z-30 bg-black/60 md:hidden" onClick={p.onClose} aria-hidden="true" />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col border-r border-ink-800 bg-ink-850 transition-transform md:static md:translate-x-0 ${
          p.open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Navigasi perbualan"
      >
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <div className="flex items-center gap-2">
            <img src="/robot-avatar.webp" alt="" className="h-7 w-7 rounded-lg object-cover" />
            <span className="text-[15px] font-semibold tracking-tight text-white">XKoro</span>
          </div>
          <button className="icon-btn md:hidden" onClick={p.onClose} aria-label="Tutup menu">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3">
          <button onClick={p.onNew} className="btn w-full justify-start bg-ink-750 text-mist-100 hover:bg-ink-700">
            <SquarePen className="h-4 w-4" /> {copy.newChat}
          </button>
        </div>

        <div className="relative px-3 pt-3">
          <Search className="pointer-events-none absolute top-[22px] left-5.5 h-4 w-4 text-mist-500" />
          <input
            className="field py-1.5 pl-9"
            placeholder={copy.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={copy.search}
          />
        </div>

        <nav className="mt-2 flex-1 overflow-y-auto px-3 pb-3">
          {filtered.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-mist-500">
              {query ? copy.noMatch : copy.noChats}
            </p>
          ) : (
            Object.entries(groups)
              .filter(([, list]) => list.length > 0)
              .map(([label, list]) => (
                <div key={label} className="mb-4">
                  <p className="px-2 pb-1 text-xs font-medium text-mist-500">{label === "today" ? copy.today : label === "week" ? copy.thisWeek : copy.earlier}</p>
                  <ul className="space-y-0.5">
                    {list.map((c) => (
                      <li key={c.id} className="group relative">
                        {editId === c.id ? (
                          <form
                            className="px-1 py-0.5"
                            onSubmit={(e) => {
                              e.preventDefault();
                              p.onRename(c.id, editVal);
                              setEditId(null);
                            }}
                          >
                            <input
                              autoFocus
                              className="field py-1 text-sm"
                              value={editVal}
                              onChange={(e) => setEditVal(e.target.value)}
                              onBlur={() => setEditId(null)}
                              onKeyDown={(e) => e.key === "Escape" && setEditId(null)}
                              aria-label="Tajuk perbualan"
                            />
                          </form>
                        ) : (
                          <div
                            ref={menuId === c.id ? wrapRef : undefined}
                            className={`flex items-center rounded-lg pr-1 transition-colors ${
                              p.activeId === c.id ? "bg-ink-700" : "hover:bg-ink-800"
                            }`}
                          >
                            <button
                              onClick={() => p.onSelect(c.id)}
                              className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left text-sm text-mist-100"
                            >
                              <MessageSquareText className="h-4 w-4 shrink-0 text-mist-500" />
                              <span className="truncate">{c.title}</span>
                              {c.mode === "pro" && <span className="shrink-0 rounded bg-accent-500/15 px-1 text-[10px] font-semibold text-accent-400">PRO</span>}
                            </button>
                            <button
                              className="icon-btn h-7 w-7 opacity-0 group-hover:opacity-100 focus:opacity-100 aria-expanded:opacity-100"
                              aria-label={copy.chatOptions(c.title)}
                              aria-expanded={menuId === c.id}
                              onClick={() => setMenuId(menuId === c.id ? null : c.id)}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>
                            {menuId === c.id && (
                              <div role="menu" className="popover absolute top-full right-0 z-50 mt-1 w-40 overflow-hidden py-1">
                                <button
                                  role="menuitem"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-mist-100 hover:bg-ink-750"
                                  onClick={() => {
                                    setEditId(c.id);
                                    setEditVal(c.title);
                                    setMenuId(null);
                                  }}
                                >
                                  <Pencil className="h-3.5 w-3.5" /> {copy.rename}
                                </button>
                                <button
                                  role="menuitem"
                                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-danger hover:bg-ink-750"
                                  onClick={() => {
                                    setMenuId(null);
                                    p.onDelete(c.id);
                                  }}
                                >
                                  <Trash2 className="h-3.5 w-3.5" /> {copy.delete}
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))
          )}
        </nav>

        <div className="border-t border-ink-800 p-3">
          <div className="mb-2 space-y-2">
            <label className="flex items-center gap-2 text-xs text-mist-500" htmlFor="language-select">
              <Languages className="h-3.5 w-3.5" /> {copy.title}
            </label>
            <select id="language-select" className="field py-1.5 text-xs" value={p.language} onChange={(e) => p.onLanguageChange(e.target.value as Language)}>
              {(Object.keys(languageLabels) as Language[]).map((code) => <option key={code} value={code}>{languageLabels[code]}</option>)}
            </select>
            {p.chats.length > 0 && <button onClick={p.onDeleteAll} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-danger hover:bg-danger/10"><Trash2 className="h-3.5 w-3.5" /> {copy.deleteHistory}</button>}
          </div>
          <div className="flex items-center gap-2.5 rounded-lg px-1 py-1">
            {p.profile?.avatar_url ? (
              <img src={p.profile.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-700 text-sm font-semibold text-mist-100">{name.charAt(0).toUpperCase()}</div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-mist-100">{name}</p>
              <p className="truncate text-xs text-mist-500">{p.profile?.provider ? `Log masuk ${p.profile.provider}` : p.session.user.email}</p>
            </div>
            <button className="icon-btn" onClick={p.onSettings} aria-label={copy.settings}>
              <Settings className="h-4 w-4" />
            </button>
            <button className="icon-btn" onClick={() => supabase.auth.signOut()} aria-label={copy.logout}>
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
