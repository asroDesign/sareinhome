import sanitizeHtml from "sanitize-html";
import { renderRichContent, aparatEmbedUrl } from "@/lib/rich-content";

const richTextOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    "p", "h1", "h2", "h3", "h4", "h5", "h6", "br", "hr", "strong", "b", "em", "i", "u", "s", "del", "sub", "sup", "ul", "ol", "li", "blockquote", "pre", "code", "a", "span", "div", "figure", "figcaption", "img", "iframe", "table", "thead", "tbody", "tfoot", "tr", "th", "td",
  ],
  allowedAttributes: {
    "*": ["class", "style"],
    a: ["href", "target", "rel", "title"],
    img: ["src", "alt", "title", "width", "height", "loading"],
    iframe: ["src", "title", "loading", "allow", "allowfullscreen", "referrerpolicy"],
    div: ["data-aparat-src"],
    th: ["colspan", "rowspan", "scope"],
    td: ["colspan", "rowspan"],
  },
  allowedClasses: {
    div: ["aparat-embed"],
    img: ["rich-content-image"],
    iframe: ["aparat-video-frame"],
  },
  allowedStyles: {
    "*": {
      "text-align": [/^(left|right|center|justify)$/],
      color: [/^(#[\da-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i],
      "background-color": [/^(#[\da-f]{3,8}|rgba?\([\d\s.,%]+\)|[a-z]+)$/i],
      "font-size": [/^\d+(px|pt|em|rem|%)$/],
      "font-family": [/^[\w\s,"'-]{1,100}$/],
      "line-height": [/^\d+(\.\d+)?(px|pt|em|rem|%)?$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesByTag: { img: ["http", "https"], iframe: ["https"] },
  allowProtocolRelative: false,
  allowedIframeHostnames: ["www.aparat.com"],
  transformTags: {
    a: (_tagName, attributes) => ({
      tagName: "a",
      attribs: {
        ...attributes,
        target: "_blank",
        rel: "nofollow noopener noreferrer",
      },
    }),
    div: (_tagName, attributes) => {
      const src = attributes["data-aparat-src"] ? aparatEmbedUrl(attributes["data-aparat-src"]) : null;
      return {
        tagName: "div",
        attribs: {
          ...(attributes.class?.split(/\s+/).includes("aparat-embed") ? { class: "aparat-embed" } : {}),
          ...(src ? { "data-aparat-src": src } : {}),
        },
      };
    },
    iframe: (_tagName, attributes) => {
      const src = aparatEmbedUrl(attributes.src ?? "");
      const attribs: Record<string, string> = {};
      if (src) Object.assign(attribs, {
        src,
        title: "ویدیوی آپارات",
        loading: "lazy",
        allow: "fullscreen; picture-in-picture",
        allowfullscreen: "",
        referrerpolicy: "strict-origin-when-cross-origin",
      });
      return {
        tagName: src ? "iframe" : "div",
        attribs,
      };
    },
  },
};

export function sanitizeRichHtml(value: string) {
  return sanitizeHtml(value, richTextOptions);
}

/**
 * Sanitize admin-authored custom HTML widgets (page builder). Scripts, event
 * handlers and style attributes are stripped; only known video embeds
 * (YouTube / Aparat / Vimeo) may survive as iframes. This keeps a malicious
 * or compromised admin document from becoming stored XSS on the public site.
 */
export function sanitizeCustomHtml(value: string) {
  return sanitizeHtml(value, {
    allowedTags: [
      "p", "h1", "h2", "h3", "h4", "h5", "h6", "br", "hr", "strong", "b", "em", "i", "u", "s",
      "ul", "ol", "li", "blockquote", "pre", "code", "a", "span", "div", "section", "article",
      "figure", "figcaption", "img", "iframe", "table", "thead", "tbody", "tfoot", "tr", "th", "td",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel", "title"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      iframe: ["src", "title", "loading", "allow", "allowfullscreen", "referrerpolicy"],
      th: ["colspan", "rowspan", "scope"],
      td: ["colspan", "rowspan"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https"], iframe: ["https"] },
    allowProtocolRelative: false,
    allowedIframeHostnames: ["www.youtube.com", "youtube.com", "www.aparat.com", "player.vimeo.com"],
    transformTags: {
      a: (_tagName, attributes) => ({
        tagName: "a",
        attribs: { ...attributes, target: "_blank", rel: "nofollow noopener noreferrer" },
      }),
    },
  });
}

export function richTextToPlainText(value: string) {
  return sanitizeHtml(value, { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

/** Sanitize editor HTML while retaining support for older Markdown content. */
export function renderStoredRichContent(value: string) {
  const html = sanitizeRichHtml(value);
  if (/<\/?[a-z][^>]*>/i.test(value)) return html;
  return sanitizeRichHtml(renderRichContent(value));
}
