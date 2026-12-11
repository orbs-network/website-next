import type { Meta, StoryObj } from '@storybook/nextjs-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'
import { AnalyticsAfterConsent } from './analytics-after-consent'
import { ConsentBanner, resetConsentMemoryForTests } from './consent-banner'
import { CONSENT_STORAGE_KEY } from './consent'

/**
 * The tag loader beside the banner, in a real browser: `gtag.js` must not be
 * requested until the visitor accepts.
 *
 * A made-up measurement id, so a story that does load the tag cannot report
 * into the live property.
 */
const GA_ID = 'G-STORYTEST0'

const LABELS = {
  message: 'We use cookies to measure how the site is used. Analytics stay off unless you accept.',
  accept: 'Accept',
  reject: 'Reject',
  policyLabel: 'Privacy policy',
  policyHref: '/privacy-policy/',
}

/** The tag's script element, wherever `next/script` put it. */
function gaScript(): Element | null {
  return document.querySelector(`script[src*="googletagmanager.com/gtag/js"]`)
}

/**
 * Storage primed before mount.
 *
 * Story ORDER matters: `next/script` loads a script id once per document and
 * keeps that in module state, so once a story has loaded the tag, removing the
 * element does not let a later story load it again. The stories that expect no
 * tag therefore come first, and only the last one loads it. On the site every
 * page load is a fresh document, so this is the harness's constraint, not the
 * loader's.
 */
function prime(stored: string | null) {
  resetConsentMemoryForTests()
  ;(window as unknown as { gtag: () => void }).gtag = () => {}
  if (stored === null) window.localStorage.removeItem(CONSENT_STORAGE_KEY)
  else window.localStorage.setItem(CONSENT_STORAGE_KEY, stored)
}

function Harness() {
  return (
    <>
      <AnalyticsAfterConsent gaId={GA_ID} />
      <ConsentBanner labels={LABELS} />
    </>
  )
}

const meta = {
  title: 'Analytics/AnalyticsAfterConsent',
  component: Harness,
  beforeEach: () => prime(null),
} satisfies Meta<typeof Harness>

export default meta
type Story = StoryObj<typeof meta>

/** Reject: the banner closes and the tag is never requested. */
export const NeverLoadsAfterReject: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(async () => {
      await expect(canvas.getByRole('button', { name: 'Reject' })).toBeVisible()
    })
    await userEvent.click(canvas.getByRole('button', { name: 'Reject' }))
    await waitFor(async () => {
      await expect(canvas.queryByRole('button', { name: 'Reject' })).toBeNull()
    })
    // Long enough for an afterInteractive script to have been inserted.
    await new Promise((resolve) => setTimeout(resolve, 300))
    await expect(gaScript()).toBeNull()
  },
}

/** A returning visitor who rejected earlier: no banner, no tag. */
export const StoredRejectLoadsNothing: Story = {
  beforeEach: () => prime('denied'),
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    await expect(within(canvasElement).queryByRole('button', { name: 'Accept' })).toBeNull()
    await expect(gaScript()).toBeNull()
  },
}

/** Undecided, then Accept: no tag while the question is open, the tag once answered yes. Last: see `prime`. */
export const LoadsOnlyAfterAccept: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(async () => {
      await expect(canvas.getByRole('button', { name: 'Accept' })).toBeVisible()
    })
    await new Promise((resolve) => setTimeout(resolve, 300))
    await expect(gaScript()).toBeNull()

    await userEvent.click(canvas.getByRole('button', { name: 'Accept' }))
    await waitFor(async () => {
      await expect(gaScript()?.getAttribute('src')).toContain(`id=${GA_ID}`)
    })
  },
}
