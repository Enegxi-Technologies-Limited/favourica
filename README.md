# Favourica Hair & Beauty: website & booking

The branded booking site for Favourica (braids in Derby & Burton). Clients build their style, see the exact price live, choose studio or home service, pick a time that fits the full appointment and pay a deposit. The owner runs everything from a mobile-first admin.

Product spec: [`docs/Favourica PRD.pdf`](docs/Favourica%20PRD.pdf). This codebase is **Phase 1 (MVP)** of its roadmap.

## Stack

- **Next.js 16** (App Router, Cache Components, Server Actions): one codebase for the site, admin and API
- **PostgreSQL** + **Drizzle ORM**: Supabase or Neon in production; a real local Postgres in development, no Docker needed
- **Stripe Checkout** for deposits · **SMTP** (or Resend) for email · **Twilio** for SMS · **Google Distance Matrix** for travel
- **Tailwind CSS v4** · **Zod** for validation · **Vitest** for tests

When an integration key is missing in development, it falls back to a local stand-in:
- Emails and SMS are printed to the console.
- Payments are confirmed by a dev route.
- Distances are estimated from postcodes.io.

In production, Stripe is required.

## Architecture

```
src/
  domain/        Pure business rules: no framework, no database. Fully unit-tested.
                 pricing · travel · availability · booking status & policy · time (UK) · money
  server/        Everything that touches data or the outside world (server-only)
    db/          Drizzle schema, client, seed
    catalogue/   Cached catalogue reads + owner edits
    settings/    Cached business config (settings, hours, zones, policies) + owner edits
    availability/ Calendar data → domain slot finder; hold expiry
    bookings/    plan (style + location → priced, timed appointment), use cases, queries, presenters
    messages/    Message catalogue (what/when/who) + branded email layout
    jobs/        Durable message queue + worker (retries, idempotent)
    integrations/ Stripe, SMTP/Resend, Twilio, distance: each behind one small interface
    auth/        Owner login (password + optional TOTP), signed session, admin action wrapper
  app/           Thin routes: pages, server actions (validate → call server/), API routes
  components/    UI: ui/ primitives, site/, booking/ (Style Builder), admin/
```

Principles:

- **One source of truth.** Prices, durations and hair packs come from the database and are never hard-coded. The same `quoteStyle()` runs in the browser for the live price bar and on the server, which always recomputes before charging.
- **Double-booking is impossible at the database level.** A Postgres `EXCLUDE` constraint on each booking's blocked time range (travel there, the appointment, travel back, then a buffer) rejects overlaps. Concurrent bookers cannot both win.
- **Every message is a job.** Each message on each channel is one row in `scheduled_jobs`. The worker claims rows with `FOR UPDATE SKIP LOCKED`, re-checks that the message is still relevant, and retries with backoff up to 3 times. A failed SMS never re-sends its email.
- **Payment webhooks are idempotent.** If the slot hold expired before a payment arrived, the payment still confirms the booking when the slot is free; otherwise it is refunded automatically.
- **Times are stored in UTC and shown in Europe/London.** Tests cover the clock change.

### Pricing model

| Pricing type | How it's priced | Examples |
|---|---|---|
| `sized` | size + length + extras. Valid size × length pairs are **variants**, and each carries its own duration and hair packs. | Knotless, Box, Fulani |
| `count` | one count option + extras | Cornrows (6–14 braids) |
| `from` | starting price; the owner confirms it, then the client pays the deposit from a link | Locs, Men, Children |
| `custom` | no booking; the client sends an enquiry | Custom request |

Extras that share a `group_key` are mutually exclusive, e.g. curled ends vs boho.

**Travel zones** match postcodes by outward code (`DE22`), then area (`DE`), then catch-all (`*`). The most specific match wins.
- **Comfort** zones charge a flat fee.
- **Mileage** zones charge the call-out fee + return miles × the per-mile rate.

### Photos

Service photos are uploaded in **Admin → Services → a service → Photo**. Uploads are re-encoded with sharp (auto-rotated, capped at 2000px, converted to WebP, metadata such as GPS location stripped), stored in the `media` table and served from `/media/<id>` with permanent caching; `next/image` resizes them per screen. A service without a photo shows a designed placeholder. Storage lives in `src/server/media`; moving to S3 or Vercel Blob later only means changing that module.

The starter photos, taken from Favourica's own TikTok, are in `docs/photos/` (one per service, named by slug). Upload them once on a new environment.

## Local development

```bash
npm install
cp .env.example .env.local            # then fill in the admin + secret values
npm run admin:hash-password -- "your password"   # paste output into .env.local

npm run db:local                      # terminal 1: Postgres on :5433 (data in .data/)
npm run db:migrate && npm run db:seed # once
npm run dev                           # terminal 2: http://localhost:3000
npm run jobs:run                      # terminal 3 (optional): sends due messages every minute
```

- Admin: `/admin`. Link-in-bio page: `/links`.
- Open the dev server as `localhost`, not `127.0.0.1`. Next blocks dev scripts from other origins.

| Script | |
|---|---|
| `npm test` | Domain unit tests |
| `npm run typecheck` / `npm run lint` | Static checks |
| `npm run db:generate` | New migration after editing `schema.ts` |

## Deploying (Vercel + Supabase/Neon)

1. Create the database and set `DATABASE_URL`. With Supabase, use the pooled connection string.
2. Set every variable in `.env.example` on Vercel, including `STRIPE_SECRET_KEY`, the `SMTP_*` settings (and an `EMAIL_FROM` on that mailbox's domain), the Twilio keys and `GOOGLE_MAPS_API_KEY`.
3. Run `npm run db:migrate` and `npm run db:seed` against production once.
4. Add a Stripe webhook to `https://<domain>/api/stripe/webhook` for `checkout.session.completed` and `checkout.session.async_payment_succeeded`, and set `STRIPE_WEBHOOK_SECRET`.
5. Have something call the worker every 5 minutes. With Supabase `pg_cron` + `pg_net`:

   ```sql
   select cron.schedule('favourica-jobs', '*/5 * * * *', $$
     select net.http_post(
       url := 'https://<domain>/api/jobs/run',
       headers := jsonb_build_object('Authorization', 'Bearer <JOBS_SECRET>')
     );
   $$);
   ```

   Upstash QStash works too. Vercel's free cron runs only once a day, which is too slow.

`next build` reads the catalogue to prerender public pages, so the build needs `DATABASE_URL`.

## Owner configuration still to confirm

All of these are editable in the admin. The seed values are placeholders:
- Durations and hair packs per combination (*Services & prices*)
- Hours (*Hours*)
- Studio postcode and address, bank details and WhatsApp number (*Settings → Business details*)
- Comfort zones, mileage rates and radius (*Settings → Travel zones*)
- Policy wording, the 48-hour window and the deposit (*Settings*)

## Roadmap after this MVP

- **Phase 2:** reviews and feedback flow, Lookbook with "Book this look", client accounts (one-time-code login) with one-tap rebook, hair reminder and rebook nudges, waitlist, photo uploads, manual bookings from DMs in the admin.
- **Phase 3:** Glow Points, aftercare hub, insights, gift vouchers, WhatsApp Business API, Instagram feed.

The message catalogue, job queue and schema are built so each of these is an addition, not a rewrite.
