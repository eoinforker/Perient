# Privacy

Last changed on 25 December 2026.

Ceruden is an app that runs on your computer. You don't need an account for local use, self-hosted servers, bring-your-own-cloud providers or the mobile relay, and we don't receive your local code, prompts or what your agents write.

## What stays on your computer

Projects, chats, terminal output, bot memory, settings and saved keys. If you run Ceruden on a server, they stay on that server. Delete them by removing Ceruden's data folder.

## What your agents send

Agents such as Claude Code and Codex send your prompts, and the files they read, to the companies that make them. That happens under your own account and their privacy policy, the same as when you use them without Ceruden.

## Services you connect

When you connect GitHub, GitLab, Linear, Jira, Google, Telegram or another service, Ceruden talks to it straight from your computer. We don't sit in between.

The app also asks GitHub whether a newer version is out.

Ceruden also asks your agents' providers how much of your plan is left, using the sign-in you already have.

## Mobile relay

When your phone and computer aren't on the same Wi-Fi or Tailscale network, Ceruden forwards messages through `relay.ceruden.com`. Messages are encrypted end to end between your paired devices. The relay requires no account and cannot read your code, prompts or terminal output.

## Ceruden Cloud (optional)

If you choose to sign in with GitHub to run managed cloud computers on Ceruden Cloud, we store your GitHub user ID, handle, email address, credit balance, billing records (processed by Stripe) and cloud machine metadata so we can provision, auto-sleep and bill your machines. Local workspaces and bring-your-own-cloud providers never send data to Ceruden Cloud.

## Usage statistics

This release sends no usage statistics, whether you download it or build it from source.

A later release may send limited statistics: the version of Ceruden, your operating system, which features and agents were used and how much, with a random number that stands for your installation. They would go to PostHog. They would never include code, prompts, answers, file names, project names or web addresses.

You can turn them off in **Settings → Privacy**, or by setting `DO_NOT_TRACK=1`.

## This website

ceruden.com sets no cookies and has no analytics or ads. It's hosted by Cloudflare, which handles your IP address to deliver pages and stop abuse.

## Questions

Ask in a [GitHub issue](https://github.com/eoinforker/ceruden/issues). To report a security problem privately, use a [security advisory](https://github.com/eoinforker/ceruden/security/advisories/new).

If this page changes, the date at the top changes too, and every version stays in the project's history.
