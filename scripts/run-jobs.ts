/** Local stand-in for the production scheduler (pg_cron / QStash): calls the worker every minute. */
const url = `${process.env.APP_URL ?? "http://localhost:3000"}/api/jobs/run`;

async function tick() {
  try {
    const res = await fetch(url, { method: "POST", headers: { authorization: `Bearer ${process.env.JOBS_SECRET}` } });
    console.log(new Date().toISOString(), res.status, await res.text());
  } catch (error) {
    console.error(new Date().toISOString(), "worker unreachable:", (error as Error).message);
  }
}

tick();
setInterval(tick, 60_000);
