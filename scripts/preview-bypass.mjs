/**
 * Lets a Playwright browser through Vercel deployment protection when
 * VERCEL_AUTOMATION_BYPASS_SECRET is set, without handing the secret to anyone
 * but the preview.
 *
 * NOT `extraHTTPHeaders`: that sends the header with every request the browser
 * makes, third parties included (analytics, fonts, an RPC endpoint).
 *
 * NOT `route.continue({ headers })` either: Playwright carries those headers
 * through a redirect without asking the route again, so a same-origin 3xx to
 * another host would deliver the secret there. Instead each request to the
 * preview is fetched here with redirects off, and the browser gets the 3xx
 * itself; following it is a new request, which comes back through this check.
 *
 * No-op without the variable, so a local `next start` run is unaffected.
 *
 * @param {import('playwright').BrowserContext | import('playwright').Page} target
 * @param {string} base the URL the check was pointed at
 */
export async function bypassPreview(target, base) {
  const secret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET
  if (!secret) return
  const origin = new URL(base).origin
  await target.route('**/*', async (route, request) => {
    if (new URL(request.url()).origin !== origin) return route.continue()
    let response
    try {
      response = await route.fetch({
        // The cookie lets through a same-origin redirect's next hop, which Playwright does not route.
        headers: { ...request.headers(), 'x-vercel-protection-bypass': secret, 'x-vercel-set-bypass-cookie': 'true' },
        maxRedirects: 0,
      })
      await route.fulfill({ response })
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      // The page or context closed while this was in flight: nothing is waiting for the answer.
      if (/disposed|closed/i.test(message)) return
      // Anything else fails the request in the page, where the check reports it.
      console.error(`preview-bypass: ${request.url()}: ${message.split('\n')[0]}`)
      await route.abort('failed').catch(() => {})
    } finally {
      // Playwright keeps every fetched body until the context closes; check:overflow fetches hundreds of pages in one.
      await response?.dispose().catch(() => {})
    }
  })
}

/**
 * Throws unless a navigation ended on `base`'s origin with a 200. Protection
 * answers with a redirect to Vercel's login page, which itself answers 200, so
 * a status check alone passes a check that never saw the site.
 *
 * @param {import('playwright').Page} page
 * @param {import('playwright').Response | null} response what `page.goto` returned
 * @param {string} base
 */
export function assertLanded(page, response, base) {
  const landed = new URL(page.url())
  if (landed.origin !== new URL(base).origin) throw new Error(`redirected off the site, to ${landed.host}`)
  if (response?.status() !== 200) throw new Error(`HTTP ${response?.status()}`)
}
