/**
 * Linear-time scans of restaurant pages.
 *
 * Pages come from users, and the obvious regular expressions for these jobs
 * take quadratic time on unclosed tags, which stalls the whole server. Each
 * function returns what its regular expression would, but never rescans text:
 * once a search fails, no later start can succeed.
 *
 * @file src/services/menuHtmlScan.ts
 */

const LD_JSON_TYPE = /type=["']application\/ld\+json["']/i;
const OG_TITLE_PROPERTY = /property=["']og:title["']/i;

/** The contents of every `<script type="application/ld+json">…</script>`. */
export function jsonLdScripts(html: string): string[] {
  const open = /<script\b/gi;
  const close = /<\/script>/gi;
  const contents: string[] = [];
  while (open.exec(html)) {
    const tagEnd = html.indexOf(">", open.lastIndex);
    if (tagEnd < 0) break;
    if (LD_JSON_TYPE.test(html.slice(open.lastIndex, tagEnd))) {
      close.lastIndex = tagEnd + 1;
      const end = close.exec(html);
      if (!end) break;
      contents.push(html.slice(tagEnd + 1, end.index));
      open.lastIndex = close.lastIndex;
    } else {
      open.lastIndex = tagEnd + 1;
    }
  }
  return contents;
}

/** `html` without any `<name…</name>` block (`<head[\s\S]*?<\/head>`). */
export function removeBlocks(html: string, name: string): string {
  const open = new RegExp(`<${name}`, "gi");
  const close = new RegExp(`</${name}>`, "gi");
  let kept = "";
  let from = 0;
  for (let start = open.exec(html); start; start = open.exec(html)) {
    close.lastIndex = open.lastIndex;
    if (!close.exec(html)) break;
    kept += html.slice(from, start.index);
    from = close.lastIndex;
    open.lastIndex = from;
  }
  return kept + html.slice(from);
}

/** `html` with every tag replaced by a space (`<[^>]+>`). */
export function replaceTags(html: string): string {
  let text = "";
  let from = 0;
  let open = html.indexOf("<");
  while (open >= 0) {
    const end = html.indexOf(">", open + 1);
    if (end < 0) break;
    // "<>" is not a tag.
    if (end > open + 1) {
      text += `${html.slice(from, open)} `;
      from = end + 1;
    }
    open = html.indexOf("<", end);
  }
  return text + html.slice(from);
}

/** The value of the last `content="…"` that starts between `from` and `to`. */
function lastContent(html: string, from: number, to: number): string | undefined {
  const value = /content=["']([^"']+)["']/iy;
  let last: string | undefined;
  for (const start of html.slice(from, to).matchAll(/content=["']/gi)) {
    value.lastIndex = from + start.index;
    last = value.exec(html)?.[1] ?? last;
  }
  return last;
}

/** The `content` of the first `<meta property="og:title" content="…">`. */
export function metaOgTitle(html: string): string | undefined {
  const open = /<meta\b/gi;
  while (open.exec(html)) {
    const found = html.indexOf(">", open.lastIndex);
    const tagEnd = found < 0 ? html.length : found;
    const property = OG_TITLE_PROPERTY.exec(html.slice(open.lastIndex, tagEnd));
    if (property) {
      const after = open.lastIndex + property.index + property[0].length;
      const content = lastContent(html, after, tagEnd);
      if (content !== undefined) return content;
    }
    // A later "<meta" inside this tag could only see part of what was checked.
    open.lastIndex = tagEnd + 1;
  }
  return undefined;
}

/** The text of the first `<title…>text</title>`. */
export function pageTitle(html: string): string | undefined {
  const open = /<title/gi;
  const close = /<\/title>/iy;
  while (open.exec(html)) {
    const tagEnd = html.indexOf(">", open.lastIndex);
    if (tagEnd < 0) break;
    const textEnd = html.indexOf("<", tagEnd + 1);
    if (textEnd < 0) break;
    close.lastIndex = textEnd;
    if (textEnd > tagEnd + 1 && close.test(html)) return html.slice(tagEnd + 1, textEnd);
    open.lastIndex = tagEnd + 1;
  }
  return undefined;
}
