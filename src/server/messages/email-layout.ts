import "server-only";
import { env } from "../env";
import type { EmailMessage } from "../integrations/notify";

/** Content blocks render to both HTML and plain text, so the two never drift apart. */
export type Block =
  | { p: string }
  | { facts: [string, string][] }
  | { list: string[]; title?: string }
  | { button: string; href: string }
  /** A one-time code, shown large so it's easy to read and copy. */
  | { code: string };

// White and quiet: ink text, hairline rules, one brand accent on the button.
const C = { ink: "#231815", body: "#3f3532", muted: "#8a7d78", line: "#eee8e3", soft: "#faf8f6", accent: "#bf4848" };
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";
const MONO = "'SF Mono',SFMono-Regular,Menlo,Consolas,monospace";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function blockHtml(block: Block): string {
  if ("code" in block)
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 24px"><tr><td style="background:${C.soft};border:1px solid ${C.line};border-radius:12px;padding:16px 14px 16px 24px;font-family:${MONO};font-size:30px;font-weight:600;letter-spacing:10px;color:${C.ink}">${escape(block.code)}</td></tr></table>`;

  if ("p" in block) return `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${C.body}">${escape(block.p)}</p>`;

  if ("facts" in block) {
    const rows = block.facts
      .map(
        ([k, v], i) =>
          `<tr><td style="padding:12px 16px 12px 0;${i ? `border-top:1px solid ${C.line};` : ""}font-size:14px;color:${C.muted};white-space:nowrap;vertical-align:top">${escape(k)}</td><td style="padding:12px 0;${i ? `border-top:1px solid ${C.line};` : ""}font-size:14px;color:${C.ink};font-weight:500;text-align:right">${escape(v)}</td></tr>`,
      )
      .join("");
    return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:8px 0 24px;border-top:1px solid ${C.line};border-bottom:1px solid ${C.line}">${rows}</table>`;
  }

  if ("list" in block) {
    const title = block.title ? `<p style="margin:0 0 8px;font-size:14px;font-weight:600;color:${C.ink}">${escape(block.title)}</p>` : "";
    const items = block.list.map((i) => `<li style="margin:0 0 6px">${escape(i)}</li>`).join("");
    return `${title}<ul style="margin:0 0 20px;padding-left:18px;font-size:14px;line-height:1.6;color:${C.body}">${items}</ul>`;
  }

  // A table-cell button, so it keeps its shape in Outlook too.
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td style="border-radius:10px;background:${C.accent}"><a href="${escape(block.href)}" style="display:inline-block;padding:13px 24px;font-family:${SANS};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px">${escape(block.button)}</a></td></tr></table>`;
}

function blockText(block: Block): string {
  if ("code" in block) return block.code;
  if ("p" in block) return block.p;
  if ("facts" in block) return block.facts.map(([k, v]) => `${k}: ${v}`).join("\n");
  if ("list" in block) return [block.title, ...block.list.map((i) => `• ${i}`)].filter(Boolean).join("\n");
  return `${block.button}: ${block.href}`;
}

export function renderEmail(to: string, subject: string, heading: string, blocks: Block[]): EmailMessage {
  const site = env().APP_URL;
  const siteLabel = site.replace(/^https?:\/\//, "").replace(/\/$/, "");
  // The grey line under the subject in most inboxes: the first sentence, not the logo text.
  const preview = blocks.find((b): b is { p: string } => "p" in b)?.p ?? heading;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escape(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#ffffff;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(preview)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#ffffff">
<tr><td align="center" style="padding:40px 20px">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:520px;font-family:${SANS};color:${C.ink}">
<tr><td style="padding:0 0 32px">
<span style="font-family:${SERIF};font-size:22px;letter-spacing:-0.2px;color:${C.ink}">Favourica</span>
<span style="font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:${C.muted};padding-left:6px">Hair &amp; Beauty</span>
</td></tr>
<tr><td>
<h1 style="margin:0 0 16px;font-family:${SANS};font-size:24px;line-height:1.3;font-weight:700;letter-spacing:-0.3px;color:${C.ink}">${escape(heading)}</h1>
${blocks.map(blockHtml).join("\n")}
</td></tr>
<tr><td style="padding:24px 0 0;border-top:1px solid ${C.line};font-size:12px;line-height:1.6;color:${C.muted}">
Favourica Hair &amp; Beauty · Braids in Derby &amp; Burton<br>
<a href="${escape(site)}" style="color:${C.muted};text-decoration:underline">${escape(siteLabel)}</a>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

  const text = [heading, ...blocks.map(blockText), `Favourica Hair & Beauty · ${site}`].join("\n\n");
  return { to, subject, html, text };
}
