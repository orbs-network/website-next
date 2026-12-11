import { llmsTxt } from '@/app/lib/llms-txt'

/** Built once at build time: nothing in it changes between deployments. */
export const dynamic = 'force-static'

export function GET(): Response {
  return new Response(llmsTxt(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
