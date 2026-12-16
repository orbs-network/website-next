import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { ContactForm, type ContactFormLabels } from '@/components/marketing/contact-form'
import { PageIntro, RB_WRAP } from '@/components/marketing/rb-page'
import { contactChannelsForLocale, CONTACT_EMAIL } from '@/content/pages/contact'
import { localeHref } from '@/i18n/availability'
import type { Locale } from '@/i18n/locales'
import { textLang } from '@/i18n/script'
import { cn } from '@/lib/utils'

/**
 * The contact page.
 *
 * The form is genuinely translated in all three locales — `jp/contact/md/form.md`
 * and `ko/contact/md/form.md` are real translations down to the error strings
 * and the success message. The channel list is not: both locale pages point at
 * the SHARED `/contact/socials/index.md`, so the group titles and language
 * prefixes are English everywhere. The catalogs mirror that rather than
 * inventing translations, and `textLang` marks each of those strings as English
 * inside the Japanese and Korean documents — which is the whole reason that
 * helper exists (#103).
 *
 * Two legacy defects are corrected rather than reproduced, both in the Japanese
 * form: the given-name and family-name labels were transposed, and the submit
 * button read 登録 ("register") on a page that registers nothing. See the
 * catalog for the detail.
 */
export async function ContactPage({ locale }: { locale: Locale }) {
  const t = await getTranslations({ locale, namespace: 'pages.contact' })
  const form = await getTranslations({ locale, namespace: 'pages.contact.form' })
  const channels = await getTranslations({ locale, namespace: 'pages.contact.channels' })

  const labels: ContactFormLabels = {
    firstName: form('firstName'),
    firstNamePlaceholder: form('firstNamePlaceholder'),
    lastName: form('lastName'),
    lastNamePlaceholder: form('lastNamePlaceholder'),
    email: form('email'),
    emailPlaceholder: form('emailPlaceholder'),
    social: form('social'),
    socialPlaceholder: form('socialPlaceholder'),
    contactType: form('contactType'),
    contactTypePlaceholder: form('contactTypePlaceholder'),
    contactTypes: {
      venue: form('contactTypes.venue'),
      institution: form('contactTypes.institution'),
      developer: form('contactTypes.developer'),
    },
    message: form('message'),
    messagePlaceholder: form('messagePlaceholder'),
    submit: form('submit'),
    submitting: form('submitting'),
    required: form('required'),
    invalidEmail: form('invalidEmail'),
    invalidContactType: form('invalidContactType'),
    failed: form('failed', { email: CONTACT_EMAIL }),
    successTitle: form('success.title'),
    successBody: form('success.body'),
  }

  return (
    // The rebuilt pages' ground, so this page matches them in dark mode too.
    <div className="bg-rb-bg text-rb-fg">
      {/*
        The rebuilt inner-page hero, on the rebuilt column like FAQ and Media
        (design QA, 16 Dec 2026). The title balances (`RB_TITLE`): Japanese
        問い合わせ broke 4/1 at 390px without it.
      */}
      <PageIntro
        title={t('hero.title')}
        titleLang={textLang(t('hero.title'), locale)}
        lead={t('hero.subtitle')}
        leadLang={textLang(t('hero.subtitle'), locale)}
      />

      {/*
        The form leads: the wider column, on a card, first in reading order.
        The channel directory is the narrow column beside it at a smaller
        scale, and below it on a phone.
      */}
      <section
        className={cn(
          RB_WRAP,
          'grid gap-14 pb-rb-section pt-2.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:gap-20'
        )}
      >
        <div className="min-w-0 self-start border border-rb-line-2 bg-rb-surface p-6 sm:p-10">
          {/*
            The form's own strings are translated, so the whole block takes the
            document language and only the exceptions are marked. The reverse —
            a `lang` per input — would be noise on three fully translated forms.
          */}
          <ContactForm labels={labels} locale={locale} />

          {/*
            The legacy page offers no address at all: the form is the only way
            through, and it has been posting into a dead Heroku service. A
            visible address means a failed send is an inconvenience rather than
            a lost enquiry.

            The address is a rich-text tag rather than a value in the catalog.
            Sentence order differs — English ends on the address, Japanese and
            Korean carry it mid-sentence — so a prefix string would not work,
            and putting `hello@orbs.com` in the copy would put it in three
            files. This way it is written once, in `content/pages/contact.ts`,
            beside the `mailto:` that has to match it.
          */}
          {/*
            No `lang`, and not by omission. This sentence is real copy in all
            three catalogs, so it takes the document's language. It also cannot
            be measured the usual way: `form('orEmail')` on a message containing
            tags does not return the text — next-intl falls back to the key path,
            which `textLang` reads as Latin script and marks `lang="en"` on a
            Japanese sentence. Checked in the rendered HTML.
          */}
          <p className="mt-8 text-[14px] text-rb-muted">
            {form.rich('orEmail', {
              address: () => (
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-medium text-rb-fg transition-colors hover:text-rb-accent"
                >
                  {CONTACT_EMAIL}
                </a>
              ),
            })}
          </p>
        </div>

        <aside className="min-w-0">
          {/*
            An `h2`, the form's sibling under the page's `h1`, set as a rebuilt
            section eyebrow (11.5px, 0.16em, uppercase): this column is the
            secondary one, and a display-size heading here competed with the
            form for attention (design QA, 16 Dec 2026).
          */}
          <h2
            className="text-[11.5px] font-medium uppercase leading-[1.6] tracking-[.16em] text-[color:var(--rb-eyebrow)]"
            lang={textLang(channels('title'), locale)}
          >
            {channels('title')}
          </h2>

          <div className="mt-6 flex flex-col gap-7">
            {contactChannelsForLocale(locale).map((group) => (
              <section key={group.key} className="border-t border-rb-line-2 pt-5">
                <h3
                  className="text-[1.05rem] font-medium leading-[1.12] tracking-[-0.01em] text-rb-fg"
                  lang={textLang(channels(`groups.${group.key}`), locale)}
                >
                  {channels(`groups.${group.key}`)}
                </h3>

                <ul className="mt-3 flex flex-col gap-1.5">
                  {group.links.map((link) => {
                    const language = channels(`languages.${link.language}`)

                    return (
                      <li key={link.url} className="text-[14px] leading-[1.6]">
                        {/*
                          The language name and the handle are separate
                          elements, not one interpolated string. The name is
                          catalog copy in the reader's language; the handle is a
                          proper noun that is the same everywhere. Splitting
                          them is what lets `textLang` tell the truth about each
                          — and it keeps `@orbs_network` out of three catalogs.
                        */}
                        <span className="text-rb-muted" lang={textLang(language, locale)}>
                          {language}
                        </span>{' '}
                        {link.url.startsWith('/') ? (
                          <Link
                            href={localeHref(link.url, locale)}
                            className="text-rb-fg transition-colors hover:text-rb-accent"
                          >
                            {link.label}
                          </Link>
                        ) : (
                          <a
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-rb-fg transition-colors hover:text-rb-accent"
                          >
                            {link.label}
                          </a>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
          </div>
        </aside>
      </section>
    </div>
  )
}
