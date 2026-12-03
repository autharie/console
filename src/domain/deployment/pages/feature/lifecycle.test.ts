import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  remove: vi.fn<(path: string, args: unknown) => Promise<unknown>>(),
  toast: vi.fn<(text: string) => void>(),
  route: { current: { name: 'home' } as Record<string, unknown> },
  rows: [
    { id: 'd1', orgId: 'org-a', name: 'prod' },
    { id: 'd2', orgId: 'org-b', name: 'prod' },
  ],
}))

vi.mock('@/api/http', () => ({
  createApi: () => ({ delete: mocks.remove }),
  isApiError: () => false,
}))
vi.mock('@/api/query-client', () => ({ queryClient: { invalidateQueries: vi.fn() } }))
vi.mock('@/api/deployment.api', () => ({
  apiMessage: (e: unknown) => String(e),
  deploymentKeys: { state: () => [] },
  startDeployment: vi.fn(),
  stopDeployment: vi.fn(),
}))
vi.mock('@/api/shared.api', () => ({ useRemoveDeployment: vi.fn() }))
vi.mock('@/api/mock/shared.db', () => ({
  peek: { deployment: (id: string) => mocks.rows.find((r) => r.id === id) },
  firstFailedDeploymentId: vi.fn(),
  retryDeployment: vi.fn(),
}))
vi.mock('@/components/mockup/layer', () => ({
  toast: mocks.toast,
  confirmDialog: vi.fn(),
}))
vi.mock('@/lib/nav', () => ({
  currentRoute: () => mocks.route.current,
  go: vi.fn(),
  isSpaceRoute: (r: { name: string }) => r.name === 'space',
  orgPath: vi.fn(),
}))

import { currentDeploymentId, deleteDeploymentById } from './lifecycle'

beforeEach(() => {
  mocks.remove.mockReset()
  mocks.remove.mockResolvedValue({})
  mocks.toast.mockReset()
  mocks.route.current = { name: 'home' }
})

describe('deleteDeploymentById', () => {
  it('deletes the row with that id even when another org has the same name', async () => {
    deleteDeploymentById('d2')
    await vi.waitFor(() => expect(mocks.toast).toHaveBeenCalledWith('prod is being deleted'))
    expect(mocks.remove).toHaveBeenCalledWith(
      '/organisations/{organisation_id}/deployments/{deployment_id}',
      { path: { organisation_id: 'org-b', deployment_id: 'd2' } }
    )
  })

  it('does nothing for an unknown id, and a name is not an id', () => {
    deleteDeploymentById('prod')
    deleteDeploymentById('nope')
    expect(mocks.remove).not.toHaveBeenCalled()
    expect(mocks.toast).not.toHaveBeenCalled()
  })
})

describe('currentDeploymentId', () => {
  it('is null without a deployment in the route', () => {
    expect(currentDeploymentId()).toBeNull()
    mocks.route.current = { name: 'space', orgId: 'org-a' }
    expect(currentDeploymentId()).toBeNull()
  })

  it('reads the route deployment', () => {
    mocks.route.current = { name: 'space', orgId: 'org-a', deploymentId: 'd1' }
    expect(currentDeploymentId()).toBe('d1')
  })
})
