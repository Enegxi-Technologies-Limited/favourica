import { llmsTxt } from "@/server/seo/llms";

/** A briefing on the business for AI assistants (https://llmstxt.org). */
export async function GET() {
  return new Response(await llmsTxt(), { headers: { "content-type": "text/markdown; charset=utf-8" } });
}
