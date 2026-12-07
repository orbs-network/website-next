import type { Metadata } from 'next'
import { RebuildHome } from '@/app/components/rebuild/home/rebuild-home'
import { homeMetadata } from '@/app/components/rebuild/home/home-metadata'

export function generateMetadata(): Promise<Metadata> {
  return homeMetadata('ko')
}

export default function Home() {
  return <RebuildHome locale="ko" />
}
