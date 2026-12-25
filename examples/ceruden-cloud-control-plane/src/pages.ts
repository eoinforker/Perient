// The three pages people see in a browser. They carry no scripts, and the sign-in link is never cached.
const PAGE_HEADERS = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'content-security-policy':
    "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
}

function page(title: string, text: string, extra = '', head = ''): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title} | Ceruden</title>${head}<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0f13;color:#f4efe4;font:17px/1.5 system-ui,sans-serif}main{max-width:420px;padding:32px}h1{font-size:28px;line-height:1.2;margin:0 0 10px}p{margin:0;opacity:.78}a{display:inline-block;margin-top:24px;padding:11px 20px;border-radius:99px;background:#f4efe4;color:#0b0f13;font-weight:600;text-decoration:none}</style></head><body><main><h1>${title}</h1><p>${text}</p>${extra}</main></body></html>`,
    { headers: PAGE_HEADERS }
  )
}

export function renderSignedInPage(deepLink: string): Response {
  const href = deepLink.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  return page(
    'You’re signed in',
    'Ceruden should open by itself. If it doesn’t, use the button.',
    `<a href="${href}">Open Ceruden</a>`,
    `<meta http-equiv="refresh" content="0;url=${href}">`
  )
}

export function renderBillingPage(paid: boolean): Response {
  return paid
    ? page('Your plan is on', 'Go back to Ceruden to start a cloud computer.')
    : page('Nothing was charged', 'Go back to Ceruden if you want to pick a plan later.')
}
