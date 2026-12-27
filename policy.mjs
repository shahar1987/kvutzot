import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const hosts = new Set([
  "maps.google.com", "search.google.com", "www.waze.com", "wa.me",
  "www.facebook.com", "www.instagram.com", "www.mvhr.org.il",
  "www.parkinson.org.il", "pmc.ncbi.nlm.nih.gov", "pubmed.ncbi.nlm.nih.gov"
]);

export function protect(html, root) {
  // Only the style blocks in this build may be applied by the browser.
  assert(!/\sstyle\s*=/i.test(html), "Use CSS classes for inline styles");
  const hashes = Array.from(html.matchAll(/<style>([\s\S]*?)<\/style>/g),
    ([, css]) => "'sha256-" + createHash("sha256").update(css).digest("base64") + "'");
  assert(hashes.length);
  html = html.replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*?style-src )[^;"]+/, (_, prefix) => prefix + hashes.join(" "));
  assert(html.includes("style-src " + hashes.join(" ") + "; style-src-attr 'none'"));
  return html.replace(/<a\s[^>]*>/g, tag => {
    const href = tag.match(/\shref="([^"]*)"/)?.[1];
    assert(href, "Missing link destination");
    if (href === "tel:+972504999149") return tag;
    const target = new URL(href, root);
    if (target.href.startsWith(root)) return tag;
    assert(target.protocol === "https:" && hosts.has(target.host) && !target.username && !target.password, href);
    if (target.hostname === "wa.me") assert.equal(target.pathname, "/972504999149");
    const rel = tag.match(/\srel="([^"]+)"/)?.[1]?.split(/\s+/) || [];
    const flags = [...new Set([...rel, "noopener", "noreferrer"])].join(" ");
    return tag.replace(/\s(?:rel|target)="[^"]*"/g, "").slice(0,-1) + ' target="_blank" rel="' + flags + '">';
  });
}
