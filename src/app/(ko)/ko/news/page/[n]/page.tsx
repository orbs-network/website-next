import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { mediaMetadata } from '@/app/components/rebuild/media/media-metadata'
import { parseNewsPage } from '@/app/components/rebuild/media/media-model'
import { getTotalNewsPages, RebuildMediaPage } from '@/app/components/rebuild/media/rebuild-media-page'

type Props = {
  params: Promise<{ n: string }>
}

export const revalidate = 86400

/** Page 1 is served by `/ko/news/`, so this route starts at 2. */
export async function generateStaticParams() {
  const totalPages = await getTotalNewsPages()
  return Array.from({ length: Math.max(0, totalPages - 1) }, (_, index) => ({ n: String(index + 2) }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = parseNewsPage((await params).n)
  // The page is about to 404, which supplies its own title.
  if (page === null) return {}
  return mediaMetadata('ko', page)
}

export default async function NewsPaginatedPage({ params }: Props) {
  const page = parseNewsPage((await params).n)
  if (page === null) notFound()
  return <RebuildMediaPage locale="ko" currentPage={page} />
}
