export type CodeBlock = { lang: string; code: string };

export function extractBlocks(markdown: string): CodeBlock[] {
  const blocks: CodeBlock[] = [];
  const re = /```([\w-]*)\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markdown))) blocks.push({ lang: m[1].toLowerCase(), code: m[2] });
  return blocks;
}

const WEB = new Set(["html", "css", "js", "javascript", "jsx", "tsx", "ts", "typescript", "vue", "htm"]);

export function hasPreviewable(markdown: string) {
  return extractBlocks(markdown).some((b) => WEB.has(b.lang));
}

/** Bina satu dokumen HTML untuk iframe (frontend sahaja). */
export function buildPreview(markdown: string): string {
  const blocks = extractBlocks(markdown).filter((b) => WEB.has(b.lang));
  if (blocks.length === 0) return "";

  const fullHtml = [...blocks].reverse().find((b) => b.lang === "html" || b.lang === "htm" || /<html[\s>]/i.test(b.code));
  if (fullHtml && /<html[\s>]/i.test(fullHtml.code)) return fullHtml.code;

  const css = blocks.filter((b) => b.lang === "css").map((b) => b.code).join("\n");
  const js = blocks
    .filter((b) => ["js", "javascript"].includes(b.lang))
    .map((b) => b.code)
    .join("\n;\n");
  const htmlFrag = blocks
    .filter((b) => b.lang === "html" || b.lang === "htm")
    .map((b) => b.code)
    .join("\n");

  // JSX/TSX ringkas: tukar komponen fungsi jadi HTML statik tidak dijalankan; papar nota.
  const jsx = blocks.find((b) => ["jsx", "tsx", "vue"].includes(b.lang));
  if (jsx && !htmlFrag) {
    return `<pre style="font:14px/1.6 ui-monospace,monospace;padding:24px;color:#ddd;white-space:pre-wrap">Preview untuk ${jsx.lang.toUpperCase()} tidak boleh dijalankan tanpa build. Kod dipaparkan di sini.\n\n${escapeHtml(jsx.code.slice(0, 4000))}</pre>`;
  }

  return `<!doctype html>
<html lang="ms"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<style>${css}</style></head>
<body>${htmlFrag}
<script>${js}</script>
</body></html>`;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}
