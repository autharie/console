import { describe, expect, it, vi } from 'vitest'

import { sendThenDelete, SURVEY_FAILED } from './exit-survey-flow'

const answers = { reason: 'too_expensive' as const, score: 2, comment: 'pricey' }

function setup(post: () => Promise<unknown>) {
  const order: string[] = []
  const notify = vi.fn((m: string) => order.push(`toast:${m}`))
  const run = sendThenDelete({
    orgId: 'org',
    deploymentId: 'd1',
    answers,
    post: async () => {
      order.push('post')
      return post()
    },
    notify,
    remove: () => order.push('delete'),
  })
  return { order, run }
}

describe('sendThenDelete', () => {
  it('posts the survey first, then deletes', async () => {
    const { order, run } = setup(() => Promise.resolve({}))
    await run
    expect(order).toEqual(['post', 'delete'])
  })

  it('still deletes and tells the user when the post fails', async () => {
    const { order, run } = setup(() => Promise.reject(new Error('boom')))
    await run
    expect(order).toEqual(['post', `toast:${SURVEY_FAILED}`, 'delete'])
  })

  it('sends nothing without a reason, and deletes', async () => {
    const post = vi.fn()
    const remove = vi.fn()
    await sendThenDelete({
      orgId: 'org',
      deploymentId: 'd1',
      answers: { reason: '', score: 0, comment: '' },
      post,
      notify: vi.fn(),
      remove,
    })
    expect(post).not.toHaveBeenCalled()
    expect(remove).toHaveBeenCalledOnce()
  })

  it('posts the built body to the organisation of the deployment', async () => {
    const post = vi.fn().mockResolvedValue({})
    await sendThenDelete({
      orgId: 'org',
      deploymentId: 'd1',
      answers,
      post,
      notify: vi.fn(),
      remove: vi.fn(),
    })
    expect(post).toHaveBeenCalledWith('org', {
      deployment_id: 'd1',
      reason: 'too_expensive',
      score: 2,
      comment: 'pricey',
    })
  })
})
