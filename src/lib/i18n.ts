export type Language = "ms" | "en" | "id" | "zh" | "ko" | "ja";

export const languageLabels: Record<Language, string> = {
  ms: "Bahasa Melayu",
  en: "English",
  id: "Bahasa Indonesia",
  zh: "中文",
  ko: "한국어",
  ja: "日本語",
};

type Copy = {
  newChat: string;
  search: string;
  noMatch: string;
  noChats: string;
  today: string;
  thisWeek: string;
  earlier: string;
  rename: string;
  delete: string;
  deleteHistory: string;
  deleteHistoryConfirm: string;
  deleteHistoryFailed: string;
  settings: string;
  logout: string;
  closeMenu: string;
  chatOptions: (title: string) => string;
  title: string;
};

const copy: Partial<Record<Language, Copy>> = {
  ms: {
    newChat: "Perbualan baharu",
    search: "Cari perbualan",
    noMatch: "Tiada perbualan sepadan.",
    noChats: "Belum ada perbualan. Mulakan dengan soalan atau idea laman.",
    today: "Hari ini",
    thisWeek: "Minggu ini",
    earlier: "Lebih awal",
    rename: "Namakan semula",
    delete: "Padam",
    deleteHistory: "Buang semua sejarah",
    deleteHistoryConfirm: "Buang semua sejarah chat? Tindakan ini tidak boleh dibuat asal.",
    deleteHistoryFailed: "Sejarah chat tidak dapat dibuang. Cuba lagi.",
    settings: "Tetapan",
    logout: "Log keluar",
    closeMenu: "Tutup menu",
    chatOptions: (title) => `Pilihan untuk ${title}`,
    title: "Bahasa",
  },
  en: {
    newChat: "New chat",
    search: "Search conversations",
    noMatch: "No matching conversations.",
    noChats: "No conversations yet. Start with a question or website idea.",
    today: "Today",
    thisWeek: "This week",
    earlier: "Earlier",
    rename: "Rename",
    delete: "Delete",
    deleteHistory: "Clear all history",
    deleteHistoryConfirm: "Clear all chat history? This action cannot be undone.",
    deleteHistoryFailed: "Chat history could not be cleared. Try again.",
    settings: "Settings",
    logout: "Sign out",
    closeMenu: "Close menu",
    chatOptions: (title) => `Options for ${title}`,
    title: "Language",
  },
};

export function t(language: Language): Copy {
  return copy[language] ?? copy.en!;
}

export function getSavedLanguage(): Language {
  if (typeof window === "undefined") return "ms";
  const saved = window.localStorage.getItem("xkoro-language");
  return saved && saved in languageLabels ? (saved as Language) : "ms";
}
