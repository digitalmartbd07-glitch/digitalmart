const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "hr",
  "div",
  "span",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "sub",
  "sup",
  "small",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "blockquote",
  "pre",
  "code",
  "a",
  "img",
  "figure",
  "figcaption",
  "iframe",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
]);

const VOID_TAGS = new Set(["br", "hr", "img", "iframe"]);

const GLOBAL_ATTRS = new Set(["style", "title", "class", "align"]);

const TAG_ATTRS: Record<string, Set<string>> = {
  a: new Set(["href", "target", "rel"]),
  img: new Set(["src", "alt", "width", "height"]),
  iframe: new Set(["src", "width", "height", "allow", "allowfullscreen", "frameborder", "loading"]),
  td: new Set(["colspan", "rowspan"]),
  th: new Set(["colspan", "rowspan"]),
};

const DANGEROUS_TAGS = new Set(["script", "style", "object", "embed", "link", "meta", "form", "input", "button", "textarea", "select"]);

function isSafeUrl(value: string, allowDataImage: boolean) {
  const url = value.trim().toLowerCase();
  if (!url) return false;
  if (url.startsWith("javascript:") || url.startsWith("vbscript:")) return false;
  if (url.startsWith("data:")) return allowDataImage && url.startsWith("data:image/");
  return (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("mailto:") ||
    url.startsWith("tel:") ||
    url.startsWith("/") ||
    url.startsWith("#")
  );
}

function isSafeStyle(value: string) {
  const style = value.toLowerCase();
  return !(
    style.includes("url(") ||
    style.includes("expression") ||
    style.includes("javascript:") ||
    style.includes("behavior") ||
    style.includes("import")
  );
}

function sanitizeElement(element: Element) {
  const tag = element.tagName.toLowerCase();

  if (DANGEROUS_TAGS.has(tag)) {
    element.remove();
    return;
  }

  if (!ALLOWED_TAGS.has(tag)) {
    if (VOID_TAGS.has(tag)) {
      element.remove();
      return;
    }
    while (element.firstChild) element.parentNode?.insertBefore(element.firstChild, element);
    element.remove();
    return;
  }

  const allowed = TAG_ATTRS[tag];

  for (const attribute of [...element.attributes]) {
    const name = attribute.name.toLowerCase();
    const value = attribute.value;

    if (!GLOBAL_ATTRS.has(name) && !allowed?.has(name)) {
      element.removeAttribute(attribute.name);
      continue;
    }

    if (name === "href" || name === "src") {
      if (!isSafeUrl(value, tag === "img")) element.removeAttribute(attribute.name);
    } else if (name === "style") {
      if (!isSafeStyle(value)) element.removeAttribute(attribute.name);
    } else if (name === "target") {
      if (value !== "_blank") element.removeAttribute(attribute.name);
    }
  }

  if (tag === "a" && element.getAttribute("target") === "_blank") {
    element.setAttribute("rel", "noopener noreferrer");
  }
}

function regexSanitize(html: string) {
  return html
    .replace(/<\s*(script|style|object|embed|link|meta|form|textarea|select|button)[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|style|object|embed|link|meta|input|button)[^>]*>/gi, "")
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, "")
    .replace(/\son\w+\s*=\s*'[^']*'/gi, "")
    .replace(/\son\w+\s*=\s*[^\s>]+/gi, "")
    .replace(/\sstyle\s*=\s*"[^"]*(url\(|expression|javascript:|import)[^"]*"/gi, "")
    .replace(/\sstyle\s*=\s*'[^']*(url\(|expression|javascript:|import)[^']*'/gi, "")
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript):[^"']*\2/gi, '$1="#"');
}

/**
 * Admin-authored rich text is stored as HTML. Strip anything executable before it
 * is injected into the storefront with `dangerouslySetInnerHTML`.
 */
export function sanitizeHtml(html: string) {
  if (!html) return "";
  if (typeof window === "undefined" || typeof DOMParser === "undefined") return regexSanitize(html);

  const document = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
  const elements: Element[] = [];
  while (walker.nextNode()) elements.push(walker.currentNode as Element);

  for (const element of elements) {
    if (!element.isConnected) continue;
    sanitizeElement(element);
  }

  return document.body.innerHTML;
}
