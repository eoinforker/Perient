# Ceruden Cloud Control Plane

Multi-tenant Cloudflare Worker + Durable Objects control plane powering **Ceruden Cloud** (turnkey, zero-API-key managed cloud computers with GitHub OAuth sign-in, Stripe prepaid credits / Pro & Team subscriptions, live 5-minute cron usage metering & auto-sleep reaper, and authenticated per-sandbox live preview URLs).

## 5-Minute Production Deploy

1. **Install dependencies:**

   ```bash
   cd examples/ceruden-cloud-control-plane
   npm install
   ```

2. **Create a GitHub OAuth App** (Settings → Developer settings → OAuth Apps):
   - Homepage URL: `https://cloud.ceruden.com`
   - Authorization callback URL: `https://cloud.ceruden.com/auth/github/callback`

3. **Create a Stripe Webhook** (Developers → Webhooks):
   - Endpoint URL: `https://cloud.ceruden.com/v1/billing/webhook`
   - Events: `checkout.session.completed`, `invoice.paid`, `customer.subscription.deleted`

4. **Set the 4 Worker secrets & deploy:**

   ```bash
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler secret put STRIPE_SECRET_KEY
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   npx wrangler deploy
   ```

5. **Map custom domain `cloud.ceruden.com`** in Cloudflare Dashboard → Workers & Pages → `ceruden-cloud-control-plane` → Settings → Domains & Routes.

Once deployed:

- Every Ceruden desktop user can click **New Workspace → Run on → Cloud computer** (or **Settings → Cloud computers → Ceruden Cloud**) and sign in with GitHub in 1 click.
- New accounts automatically receive **$5.00 in free starter compute credits** (~50 hours).
- A **5-minute Cloudflare Cron Trigger (`*/5 * * * *`)** meters active sandboxes and automatically puts any sandbox to sleep when it reaches its `sleepsAt` deadline or `$0` credit balance.
- Every running sandbox exposes a durable authenticated preview proxy at `https://cloud.ceruden.com/preview/<sandboxId>/` that auto-wakes sleeping sandboxes on demand.
