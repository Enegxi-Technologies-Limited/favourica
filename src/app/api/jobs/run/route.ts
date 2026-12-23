import { timingSafeEqual } from "node:crypto";
import { env } from "@/server/env";
import { runDueJobs } from "@/server/jobs/worker";

/** Called every few minutes by the scheduler (Supabase pg_cron / Upstash QStash). */
export async function POST(request: Request) {
  const expected = Buffer.from(`Bearer ${env().JOBS_SECRET}`);
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return new Response("Unauthorized", { status: 401 });
  }
  return Response.json(await runDueJobs());
}
