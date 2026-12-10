import { describe, expect, it } from 'vitest'
import { parseFaq } from '@/components/marketing/faq-document'
import { FAQ_DOCUMENTS } from '.'

describe('dTWAP and dLIMIT FAQ', () => {
  it('keeps technical market-order explanations conditional on liquidity and market conditions', () => {
    const questions = parseFaq(FAQ_DOCUMENTS['/dtwap-and-dlimit-faq'].body.en!).flatMap((section) => section.questions)
    for (const title of ['Should I use a dTWAP-market or dTWAP-limit order?', 'Should I use a stop-loss limit or stop-loss market?']) {
      const answer = questions.find(({ question }) => question === title)!.answer
      expect(answer).toContain('Execution depends on market conditions and available liquidity.')
      expect(answer).not.toContain('guarantees full execution')
      expect(answer).not.toContain('ensure that your order will be executed')
    }
  })
})
