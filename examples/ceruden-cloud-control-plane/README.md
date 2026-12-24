# Ceruden Cloud Control Plane

Multi-tenant Cloudflare Worker + Durable Objects control plane powering **Ceruden Cloud** (turnkey, zero-API-key managed cloud computers with GitHub OAuth sign-in, Stripe prepaid credits / Pro & Team subscriptions, live usage metering, and per-sandbox previews).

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
   - Events: `checkout.session.completed`

4. **Set the 4 Worker secrets & deploy:**

   ```bash
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler secret put STRIPE_SECRET_KEY
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   npx wrangler deploy
   ```

5. **Map custom domain `cloud.ceruden.com`** in Cloudflare Dashboard → Workers & Pages → `ceruden-cloud-control-plane` → Settings → Domains & Routes.

Once deployed, every Ceruden desktop user can open **Settings → Cloud computers → Ceruden Cloud**, click **Sign in with GitHub**, receive their starter credits (`$5.00` by default), top up with Stripe, and start managed cloud computers with zero API keys to manage.
