/**
 * Lets the check scripts load a Vercel preview behind deployment protection.
 *
 * The secret comes from VERCEL_AUTOMATION_BYPASS_SECRET and is never printed.
 * It is added only to requests for the preview's own origin, not through
 * Playwright's `extraHTTPHeaders`, which sends it to every host a page touches
 * (analytics, Contentful's video host, Vercel's toolbar): a reusable
 * credential has no business there.
 *
 * `target` is a BrowserContext or a Page. Without the variable, nothing changes.
 */
export async function bypassPreview(target, base) {
  const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  if (!secret) return
  const origin = new URL(base).origin
  await target.route('**/*', (route, request) =>
    new URL(request.url()).origin === origin
      ? route.continue({ headers: { ...request.headers(), 'x-vercel-protection-bypass': secret } })
      : route.continue()
  )
}
