import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { isConfigured, supabase } from "./lib/supabase";
import type { Chat, Profile } from "./lib/types";
import LoginPage from "./components/LoginPage";
import Sidebar from "./components/Sidebar";
import ChatView from "./components/ChatView";
import SettingsModal from "./components/SettingsModal";
import { getSavedLanguage, type Language, t } from "./lib/i18n";

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [booting, setBooting] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [language, setLanguage] = useState<Language>(getSavedLanguage);

  useEffect(() => {
    if (!isConfigured) {
      setBooting(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setBooting(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const loadProfile = useCallback(async (uid: string) => {
    const { data } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
    if (data) setProfile(data as Profile);
    else setProfile({ id: uid, email: null, display_name: "pengguna", avatar_url: null, provider: null, master_prompt: "" });
  }, []);

  const loadChats = useCallback(async () => {
    const { data } = await supabase.from("chats").select("*").order("updated_at", { ascending: false }).limit(200);
    setChats((data as Chat[]) ?? []);
  }, []);

  useEffect(() => {
    if (!session) {
      setChats([]);
      setActiveId(null);
      return;
    }
    loadProfile(session.user.id);
    loadChats();
  }, [session, loadChats, loadProfile]);

  if (!isConfigured) {
    return (
      <div className="flex min-h-full items-center justify-center p-6">
        <div className="popover max-w-md p-6">
          <h1 className="text-lg font-semibold text-white">Konfigurasi Supabase diperlukan</h1>
          <p className="mt-2 text-sm text-mist-300">Set <code className="text-accent-400">VITE_SUPABASE_URL</code> dan <code className="text-accent-400">VITE_SUPABASE_ANON_KEY</code> dalam fail .env (pembangunan) atau dalam Vercel → Settings → Environment Variables, kemudian build semula.</p>
        </div>
      </div>
    );
  }

  if (booting) {
    return (
      <div className="flex min-h-full items-center justify-center" aria-label="Memuatkan">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-ink-600 border-t-accent-400" />
      </div>
    );
  }

  if (!session) return <LoginPage />;

  const currentUserId = session.user.id;
  const activeChat = chats.find((c) => c.id === activeId) ?? null;

  async function deleteChat(id: string) {
    const prev = chats;
    setChats((cs) => cs.filter((c) => c.id !== id));
    if (activeId === id) setActiveId(null);
    const { error } = await supabase.from("chats").delete().eq("id", id);
    if (error) setChats(prev);
  }

  async function renameChat(id: string, title: string) {
    const t = title.trim();
    if (!t) return;
    setChats((cs) => cs.map((c) => (c.id === id ? { ...c, title: t } : c)));
    await supabase.from("chats").update({ title: t }).eq("id", id);
  }

  async function deleteAllChats() {
    if (!window.confirm(t(language).deleteHistoryConfirm)) return;
    const previous = chats;
    setChats([]);
    setActiveId(null);
    const { error } = await supabase.from("chats").delete().eq("user_id", currentUserId);
    if (error) {
      setChats(previous);
      window.alert(t(language).deleteHistoryFailed);
    }
  }

  function changeLanguage(next: Language) {
    setLanguage(next);
    window.localStorage.setItem("xkoro-language", next);
  }

  return (
    <div className="flex h-full overflow-hidden">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        chats={chats}
        activeId={activeId}
        profile={profile}
        session={session}
        onSelect={(id) => {
          setActiveId(id);
          setSidebarOpen(false);
        }}
        onNew={() => {
          setActiveId(null);
          setSidebarOpen(false);
        }}
        onDelete={deleteChat}
        onDeleteAll={deleteAllChats}
        onRename={renameChat}
        onSettings={() => setSettingsOpen(true)}
        language={language}
        onLanguageChange={changeLanguage}
      />
      <main className="relative flex min-w-0 flex-1 flex-col">
        <ChatView
          session={session}
          chat={activeChat}
          profile={profile}
          onSidebarOpen={() => setSidebarOpen(true)}
          onChatCreated={(chat) => {
            setChats((cs) => [chat, ...cs]);
            setActiveId(chat.id);
          }}
          onChatUpdated={(chat) => setChats((cs) => cs.map((c) => (c.id === chat.id ? chat : c)))}
        />
      </main>
      {settingsOpen && profile && (
        <SettingsModal profile={profile} session={session} onClose={() => setSettingsOpen(false)} onSaved={setProfile} />
      )}
    </div>
  );
}
