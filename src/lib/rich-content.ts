function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

function safeHttpUrl(raw: string) {
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  try {
    const url = new URL(raw, "https://sareinhome.ir");
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (raw.startsWith("//")) return null;
    return url.href;
  } catch { return null; }
}

export function aparatEmbedUrl(raw: string) {
  try {
    const input = raw.trim();
    const url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    if (!/(^|\.)aparat\.com$/i.test(url.hostname) || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
    const match = url.pathname.match(/\/v\/([\w-]+)/i) || url.pathname.match(/\/videohash\/([\w-]+)/i);
    if (!match) return null;
    return `https://www.aparat.com/video/video/embed/videohash/${encodeURIComponent(match[1])}/vt/frame`;
  } catch { return null; }
}

function inlineMarkdown(source: string) {
  const embeds: string[] = [];
  let text = source.replace(/\{\{aparat:([^}\s]+)\}\}/g, (_token, raw: string) => {
    const src = aparatEmbedUrl(raw);
    if (!src) return "";
    const index = embeds.push(`<div class="aparat-embed" data-aparat-src="${escapeHtml(src)}"><iframe src="${escapeHtml(src)}" title="ویدیوی آپارات" loading="lazy" allow="fullscreen; picture-in-picture" allowfullscreen></iframe></div>`) - 1;
    return `\u0000${index}\u0000`;
  });
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_token, alt: string, raw: string) => {
    const url = safeHttpUrl(raw.trim());
    if (!url) return escapeHtml(alt);
    const index = embeds.push(`<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" loading="lazy" class="my-6 h-auto max-h-[36rem] w-full rounded-2xl object-contain" />`) - 1;
    return `\u0000${index}\u0000`;
  });

  text = escapeHtml(text)
    .replace(/`([^`\n]+)`/g, "<code class=\"rounded bg-slate-100 px-1.5 py-0.5 text-[.9em]\">$1</code>")
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_\n]+)__/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
    .replace(/~~([^~\n]+)~~/g, "<del>$1</del>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_token, label: string, escapedUrl: string) => {
      const raw = escapedUrl.replace(/&amp;/g, "&");
      const url = safeHttpUrl(raw);
      return url ? `<a href="${escapeHtml(url)}" target="_blank" rel="nofollow noopener noreferrer" class="font-bold text-emerald-800 underline underline-offset-4">${label}</a>` : label;
    })
    .replace(/\n/g, "<br>")
    .replace(/\u0000(\d+)\u0000/g, (_token, index: string) => embeds[Number(index)] ?? "");
  return text;
}

/** Render the small safe Markdown subset used by the listing and article editors. */
export function renderRichContent(source: string) {
  return source.split(/\n\s*\n/).map((part) => {
    const block = part.trim();
    if (!block) return "";
    const heading = block.match(/^(#{2,3})\s+([\s\S]+)$/);
    if (heading) {
      const tag = heading[1].length === 2 ? "h2" : "h3";
      const cls = tag === "h2" ? "mt-10 text-xl font-extrabold text-slate-900" : "mt-8 text-lg font-extrabold text-slate-900";
      return `<${tag} class="${cls}">${inlineMarkdown(heading[2])}</${tag}>`;
    }
    if (/^(?:[-*]\s|\d+\.\s)/m.test(block)) {
      const lines = block.split("\n").filter(Boolean);
      const ordered = /^\d+\.\s/.test(lines[0]);
      const tag = ordered ? "ol" : "ul";
      const items = lines.map((line) => `<li class="my-1">${inlineMarkdown(line.replace(ordered ? /^\d+\.\s/ : /^[-*]\s/, ""))}</li>`).join("");
      return `<${tag} class="my-5 list-inside ${ordered ? "list-decimal" : "list-disc"} text-sm leading-8 text-slate-700">${items}</${tag}>`;
    }
    if (block.split("\n").every((line) => line.startsWith("> "))) {
      return `<blockquote class="my-5 border-r-4 border-emerald-600 pr-4 text-sm leading-8 text-slate-600">${inlineMarkdown(block.split("\n").map((line) => line.slice(2)).join("\n"))}</blockquote>`;
    }
    if (/^\{\{aparat:/.test(block)) return inlineMarkdown(block);
    return `<p class="mt-4 text-sm leading-8 text-slate-700">${inlineMarkdown(block.replace(/\n/g, "\n"))}</p>`;
  }).join("\n");
}
