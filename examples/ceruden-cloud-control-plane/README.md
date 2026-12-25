# Ceruden Cloud

The service behind Ceruden Cloud: people sign in with GitHub, pay for a plan, and get cloud computers without an account anywhere else. The computers run at [Boat](https://boat.dev). This Worker stands between them and the app, and does three things: it checks that a computer belongs to whoever is asking, it keeps each account inside its plan's hours, and it keeps our Boat key secret. Terminals connect straight to the computer.

| Plan  | Price       | Hours a month | On at once |
| ----- | ----------- | ------------- | ---------- |
| Cloud | $12 a month | 100           | 2          |
| Pro   | $29 a month | 300           | 5          |

Hours count at the medium size (4 cores, 8 GB). Small counts half and large counts double. Hours are set aside before a computer turns on, so an account can't run past its plan.

## How someone starts

1. They choose Cloud computer in the app, and their browser opens GitHub.
2. They pick a plan and pay by card on Stripe.
3. The app opens, signed in, with Cloud computer chosen.

Nobody gets a session before they have paid. Someone who already pays goes straight from GitHub to the app.

## Open it

1. Boat: create an account and an API key. The $20 plan covers small and medium. For large, move to the $100 plan and add `large` to `SIZES` in `wrangler.jsonc`.
2. GitHub: create an OAuth app with the callback `https://cloud.ceruden.com/auth/github/callback`.
3. Stripe: create two monthly prices, $12 and $29, and put their ids in `wrangler.jsonc` as `STRIPE_PRICE_CLOUD` and `STRIPE_PRICE_PRO`. Add a webhook to `https://cloud.ceruden.com/v1/billing/webhook` for `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`. In the customer portal, turn on cancelling and switching between the two prices.
4. Save the secrets and deploy:

   ```bash
   npx wrangler secret put BOAT_API_KEY
   npx wrangler secret put GITHUB_CLIENT_ID
   npx wrangler secret put GITHUB_CLIENT_SECRET
   npx wrangler secret put STRIPE_SECRET_KEY
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   npx wrangler deploy
   ```

5. Point `cloud.ceruden.com` at the Worker.
6. Let people in. `MAY_SUBSCRIBE` is a comma separated list of GitHub names, and `*` opens it to everyone. Then set `CERUDEN_CLOUD_OPEN` to true in `src/shared/cloud-computer/cloud-computer-providers.ts` and release the app. New installs then start on Ceruden Cloud.

## Every five minutes

A timer compares our books with Boat's list. It adds up hours, and stops any computer whose time or plan has ended. Stopping keeps the files, which Boat holds for at least 14 days.

## Test

```bash
npm install
npm test
```

The tests run the real Worker against stand-ins for GitHub, Stripe and Boat.
