import { useBindIdentityClient, useDefaultRoles, useIdentityRoles } from '@/api/identity.api'
import { Icon } from '@/components/mockup'
import { Menu, runPick } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'

import { CodeKey } from '../ui/form'
import { RolesPage } from '../ui/roles-page'
import { paging } from './hooks'
import { parsePage } from './search'
import { useSearchState, useSheetFromUrl } from './url'

export function RolesFeature() {
  useBindIdentityClient()
  const [search, update] = useSearchState(parsePage)
  useSheetFromUrl(search.sheet)
  const roles = useIdentityRoles().data ?? []
  const defaults = useDefaultRoles().data ?? []
  const page = paging(roles, search, update)
  const addable = roles.filter((r) => !defaults.includes(r.name))
  return (
    <RolesPage
      {...page}
      defaultRoles={defaults}
      onOpen={(r) => update({ sheet: `role:${r.id}` })}
      onNew={() => update({ sheet: 'newrole' })}
      onRemoveDefault={(name) => runPick(`act:rmdef:${name}`)}
      addDefaultAnchor={
        <Menu
          anchor={
            <Button size='sm' variant='ghost' aria-haspopup='menu'>
              <Icon name='plus' />
              Add
            </Button>
          }
          items={
            addable.length
              ? addable.map((r) => ({
                  label: <CodeKey>{r.name}</CodeKey>,
                  pick: `act:adddef:${r.name}`,
                }))
              : [{ label: 'Every role is already a default', pick: 'toast:Nothing to add' }]
          }
        />
      }
    />
  )
}
