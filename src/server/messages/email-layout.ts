import "server-only";
import type { EmailMessage } from "../integrations/notify";

/** Content blocks render to both branded HTML and plain text, so the two never drift apart. */
export type Block =
  | { p: string }
  | { facts: [string, string][] }
  | { list: string[]; title?: string }
  | { button: string; href: string }
  /** A one-time code, shown large so it's easy to read and copy. */
  | { code: string };

const BRAND = { blush: "#F7B5B8", peach: "#FFCBA4", coral: "#E06666", rose: "#B76E79", ink: "#1f1a1c", card: "#fffaf8" };

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function blockHtml(block: Block): string {
  if ("code" in block)
    return `<p style="margin:8px 0 20px;font-size:32px;font-weight:700;letter-spacing:8px;font-family:'SFMono-Regular',Menlo,Consolas,monospace">${escape(block.code)}</p>`;
  if ("p" in block) return `<p style="margin:0 0 16px;line-height:1.6">${escape(block.p)}</p>`;
  if ("facts" in block) {
    const rows = block.facts
      .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:${BRAND.rose};white-space:nowrap;vertical-align:top">${escape(k)}</td><td style="padding:6px 0">${escape(v)}</td></tr>`)
      .join("");
    return `<table style="border-collapse:collapse;margin:0 0 16px;width:100%;font-size:14px">${rows}</table>`;
  }
  if ("list" in block) {
    const title = block.title ? `<p style="margin:0 0 8px;font-weight:600">${escape(block.title)}</p>` : "";
    return `${title}<ul style="margin:0 0 16px;padding-left:20px;line-height:1.6">${block.list.map((i) => `<li>${escape(i)}</li>`).join("")}</ul>`;
  }
  return `<p style="margin:8px 0 20px"><a href="${escape(block.href)}" style="display:inline-block;background:${BRAND.coral};color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:600">${escape(block.button)}</a></p>`;
}

function blockText(block: Block): string {
  if ("code" in block) return block.code;
  if ("p" in block) return block.p;
  if ("facts" in block) return block.facts.map(([k, v]) => `${k}: ${v}`).join("\n");
  if ("list" in block) return [block.title, ...block.list.map((i) => `• ${i}`)].filter(Boolean).join("\n");
  return `${block.button}: ${block.href}`;
}

export function renderEmail(to: string, subject: string, heading: string, blocks: Block[]): EmailMessage {
  const html = `<!doctype html><html><body style="margin:0;background:linear-gradient(135deg,${BRAND.blush},${BRAND.peach});font-family:'DM Sans',Helvetica,Arial,sans-serif;color:${BRAND.ink}">
<div style="max-width:560px;margin:0 auto;padding:32px 16px">
<p style="text-align:center;font-family:'Great Vibes',cursive;font-size:34px;color:${BRAND.rose};margin:0 0 16px">Favourica</p>
<div style="background:${BRAND.card};border-radius:20px;padding:28px">
<h1 style="font-size:20px;margin:0 0 16px">${escape(heading)}</h1>
${blocks.map(blockHtml).join("\n")}
</div>
<p style="text-align:center;font-size:12px;color:${BRAND.ink};opacity:.7;margin-top:16px">Favourica Hair &amp; Beauty · Derby &amp; Burton</p>
</div></body></html>`;
  const text = [heading, ...blocks.map(blockText), "Favourica Hair & Beauty"].join("\n\n");
  return { to, subject, html, text };
}
