import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Monitor, RotateCw, Smartphone, Tablet, X } from "lucide-react";
import { buildPreview } from "../lib/preview";

type Props = { source: string; onClose: () => void };

export default function PreviewPanel({ source, onClose }: Props) {
  const doc = useMemo(() => buildPreview(source), [source]);
  const [size, setSize] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onClose]);

  const width = size === "desktop" ? "100%" : size === "tablet" ? "768px" : "390px";

  function openTab() {
    const url = URL.createObjectURL(new Blob([doc], { type: "text/html" }));
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink-950" role="dialog" aria-modal="true" aria-label="Preview Web">
      <div className="flex items-center gap-2 border-b border-ink-800 px-3 py-2">
        <span className="mr-2 hidden text-sm font-medium text-mist-100 sm:inline">Preview Web</span>
        <span className="hidden rounded bg-ink-800 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-mist-500 sm:inline">FRONTEND</span>
        <div className="flex rounded-lg bg-ink-850 p-0.5" role="radiogroup" aria-label="Saiz paparan">
          {(
            [
              ["desktop", Monitor, "Desktop"],
              ["tablet", Tablet, "Tablet"],
              ["mobile", Smartphone, "Mudah alih"],
            ] as const
          ).map(([k, Icon, label]) => (
            <button key={k} role="radio" aria-checked={size === k} aria-label={label} title={label} onClick={() => setSize(k)} className={`flex h-7 w-8 items-center justify-center rounded-md ${size === k ? "bg-ink-700 text-mist-100" : "text-mist-500 hover:text-mist-300"}`}>
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
        <button className="icon-btn h-8 w-8" onClick={() => setNonce(nonce + 1)} aria-label="Muat semula preview">
          <RotateCw className="h-4 w-4" />
        </button>
        <button className="btn-ghost ml-auto h-8 text-xs" onClick={openTab}>
          <ExternalLink className="h-3.5 w-3.5" /> Buka tab
        </button>
        <button className="icon-btn h-8 w-8" onClick={onClose} aria-label="Tutup preview">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-1 justify-center overflow-auto bg-ink-900 p-0 sm:p-6">
        {doc ? (
          <iframe
            key={`${nonce}-${size}`}
            title="Preview Web XKoro"
            sandbox="allow-scripts allow-modals allow-forms allow-popups"
            srcDoc={doc}
            className="h-full min-h-[480px] w-full border-0 bg-white shadow-2xl sm:rounded-lg"
            style={{ maxWidth: width }}
          />
        ) : (
          <div className="flex h-full items-center justify-center p-8 text-center text-sm text-mist-300">
            Tiada blok HTML, CSS atau JS untuk dipratonton. Aktifkan <span className="mx-1 font-medium text-mist-100">Preview on</span> dan minta laman penuh, contoh: “bina landing page penuh”.
          </div>
        )}
      </div>
    </div>
  );
}
