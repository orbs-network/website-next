import { getTranslations } from 'next-intl/server'
import type { Locale } from '@/i18n/locales'
import { textTags } from '@/i18n/rebuild/rich'
import { BurnTracker } from './burn-tracker'

/**
 * The OIP-10 burn tracker (SPEC RB-19) at `/oip10-burn/`, `/ko/oip10-burn/` and
 * `/jp/oip10-burn/`: the live app inside the site's header and footer, as the
 * reference wraps it. The app's shadow root is server-rendered in the page's
 * language from the app's own three-language dictionary, which it applies again
 * on mount following `<html lang>`; the catalog supplies only its history
 * toggle and the page metadata.
 */
export async function RebuildBurnTracker({ locale }: { locale: Locale }) {
  const common = await getTranslations({ locale, namespace: 'rb.common' })
  /** `{n}` stays in, for the app to fill with the burn count. */
  const plain = (key: string) => common.markup(key, { ...textTags(locale, 'common', key), n: '{n}' })
  return (
    <BurnTracker locale={locale} showAll={plain('script.burnShowAll')} showLatest={plain('script.burnShowLatest')} />
  )
}
