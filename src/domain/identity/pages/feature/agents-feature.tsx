import { useBindIdentityClient, useIdentityPolicies } from '@/api/identity.api'

import { evaluateCall } from '../../lib/policy'
import type { SimInput } from '../../types'
import { AgentsPage } from '../ui/agents-page'
import { paging } from './hooks'
import { parseAgents } from './search'
import { useSearchState, useSheetFromUrl } from './url'

export function AgentsFeature() {
  useBindIdentityClient()
  const [search, update] = useSearchState(parseAgents)
  useSheetFromUrl(search.sheet)
  const policies = useIdentityPolicies().data ?? []
  const page = paging(policies, search, update)
  const sim: SimInput = {
    agent: search.agent ?? 'support-bot',
    tool: search.tool ?? 'users.reset_password',
    when: search.when ?? 'wk',
  }
  return (
    <AgentsPage
      policies={page.rows}
      offset={(page.page - 1) * page.pageSize}
      total={page.total}
      page={page.page}
      pageSize={page.pageSize}
      sim={sim}
      result={evaluateCall(policies, sim)}
      onPage={page.onPage}
      onPageSize={page.onPageSize}
      onSim={(patch) =>
        update(
          {
            agent:
              (patch.agent ?? sim.agent) === 'support-bot' ? undefined : (patch.agent ?? sim.agent),
            tool:
              (patch.tool ?? sim.tool) === 'users.reset_password'
                ? undefined
                : (patch.tool ?? sim.tool),
            when: (patch.when ?? sim.when) === 'wk' ? undefined : 'we',
          },
          { replace: true }
        )
      }
      onCedar={(p) => update({ sheet: `cedar:${p.id}` })}
      onConnect={() => update({ sheet: 'connectagent' })}
      onNewPolicy={() => update({ sheet: 'newpolicy' })}
    />
  )
}
