# WILD MUSE — handover notes for Claude (and any developer)

UK e-commerce shop for handmade Nepali fashion. Owner: Namit (non-technical; prefers step-by-step instructions with
screenshots, one step at a time). Read `AGENTS.md` too (Next.js version notes).

## Where things live
- **Code:** GitHub `namitpoudel/wild-muse` (branch `main`). Every push to `main` auto-deploys on Vercel.
- **Live site:** https://wild-muse.vercel.app (Vercel team `wild-muse`, project `wild-muse`, Hobby plan, which is preview only;
  Pro is required before selling).
- **Database + photo storage:** Supabase, connected through Vercel's Supabase integration (adds `POSTGRES_*`/`SUPABASE_*` vars).
- **Email:** Resend. `RESEND_API_KEY` is set in Vercel. It uses the test sender `onboarding@resend.dev` until the owner's
  domain is verified, so mail only reaches the Resend account owner.
- **Payments:** Stripe via Vercel's Stripe integration (`STRIPE_SECRET_KEY`), **test mode** at handover. The webhook was
  created with Admin → Launch readiness → "Connect Stripe webhook"; its secret is stored in the `SiteSetting` row
  `stripeWebhook`.
- Owner-set Vercel vars: `BETTER_AUTH_SECRET`, `CRON_SECRET`, `AUTH_CHECK_BREACHED_PASSWORDS`, `OWNER_EMAIL`.
- Never ask the owner to paste keys or secrets into chat. They go into Vercel → Settings → Environment Variables (Secret).

## Stack
Next.js 16 (App Router, `cacheComponents: true`, `partialPrefetching: false`), TypeScript, Tailwind 4, Prisma 7
(`@prisma/adapter-pg`, client generated to `src/generated/prisma`), PostgreSQL, Better Auth, Stripe Checkout (hosted),
Resend, Vitest, Playwright for E2E checks.

## Key design rules (don't break these)
- Prices, discounts, stock and payment status are worked out **only on the server**. An order becomes PAID only from
  the signature-verified Stripe webhook (`src/app/api/webhooks/stripe`, `src/server/payments/webhook.ts`), which checks
  the amount and is idempotent.
- Admin pages call `requirePermission()`; admin mutations use `adminAction()` (`src/server/admin/action.ts`) with zod
  validation and audit logging. Roles and permissions are defined in code (`src/server/auth/permissions.ts`).
- Cache: reads use `use cache` + `cacheTag`; writes call `expire()` (`src/server/cache.ts`: `updateTag` inside server
  actions, else `revalidateTag(tag, "max")`). Never use `{ expire: 0 }`.
- Dynamic routes must return at least one param from `generateStaticParams` (the empty catalogue uses `__placeholder__`).
- Settings fall back to integration variables in `src/lib/env-fallbacks.ts` (applied in next.config, prisma.config,
  instrumentation and scripts). `src/lib/env-check.ts` + `scripts/check-env.ts` stop a production build if settings are wrong.
- Production build = `vercel-build`: check-env → `prisma migrate deploy` → `scripts/first-run.ts` (seeds an empty DB,
  no demo products) → `next build`.
- First owner: the account whose email equals `OWNER_EMAIL` becomes OWNER once its email is confirmed, and only while no
  owner exists (`src/server/auth/bootstrap-owner.ts`). Otherwise use `npm run admin:create -- <email>` against the DB.
- The scheduled job `/api/cron/release-reservations` runs daily (Hobby limit). Expired checkout holds are also released
  as customers shop (`releaseExpiredReservationsSoon`).

## Run and verify locally
See README. In short: Postgres 16, `npm ci`, `.env` from `.env.example`, `npm run db:migrate`, `npm run db:seed`,
`npm run dev`. Checks: `npm run typecheck`, `npm run lint`, `npm test` (needs DB), `npm run build`,
`npm run smoke -- <url>` (read-only check of a running site).

## When something breaks on the live site
1. Ask the owner for a screenshot and, from Vercel → Deployments → (failed one) → Build Logs or Logs, the last ~20 lines.
   GitHub commit statuses also show whether a Vercel deploy passed (`gh api repos/namitpoudel/wild-muse/commits/main/statuses`).
2. Quick recovery without code: Vercel → Deployments → previous good one → **Instant Rollback**.
3. Payments not confirming: Admin → Launch readiness (webhook status) and Admin → Orders → "Check payment with Stripe".
4. Full runbook (symptom → fix), backups/restore and launch checklist: `docs/07-stage-7-deployment-launch.md`.
5. Fix in code → run checks → push to `main` → Vercel deploys → confirm the deploy status on GitHub.

## History
Stage reports: `docs/01`–`docs/07`. Section 10 of docs/07 records the first live deployment and the verified test purchase.
