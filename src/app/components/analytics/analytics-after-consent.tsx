'use client'

import { GoogleAnalytics } from '@next/third-parties/google'
import { useConsentChoice } from './consent-banner'

/**
 * Google Analytics 4, loaded only once the visitor has accepted.
 *
 * Before an answer, and after Reject, nothing is requested from Google at all:
 * no `gtag.js`, and so none of the cookieless pings Consent Mode sends while
 * storage is denied. Operator's call, to meet the rebuild spec's rule that the
 * browser makes no third-party request except GA4 after consent (RB-25).
 *
 * Accepting mounts the tag in the same document, so the visit is measured from
 * that moment without a reload; a returning visitor who accepted earlier gets it
 * after hydration, when the stored answer is first read. A grant made in another
 * tab reaches this one through the same store. Withdrawing after the tag has
 * loaded cannot unload a script: the banner's `consent update` to denied is what
 * stops storage then, as before.
 */
export function AnalyticsAfterConsent({ gaId }: { gaId: string }) {
  return useConsentChoice() === 'granted' ? <GoogleAnalytics gaId={gaId} /> : null
}
