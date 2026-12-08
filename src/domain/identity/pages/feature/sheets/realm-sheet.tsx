import { useDeploymentDetail } from '@/api/deployment.api'
import { useCreateRealm } from '@/api/identity.api'
import { useRealms } from '@/api/shared.api'
import { closeLayer, toast } from '@/components/mockup/layer'
import { go, isSpaceRoute, realmPath, useRoute } from '@/lib/nav'
import { scopedId } from '@/domain/shared/ref'

import { useClearSheetOnClose } from '@/lib/sheet-param'

import { messageOf } from '../../../lib/errors'
import { isRealmName, slug } from '../../../lib/text'
import { Mono, TextField } from '../../ui/form'
import { checkRules, reportErrors, useFields } from '../form-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'

export function NewRealmSheet() {
  useClearSheetOnClose('newrealm')
  const route = useRoute()
  const realms = useRealms().data
  const create = useCreateRealm()
  const { values, set, errors, setErrors } = useFields({ name: '', disp: '' })
  const space = isSpaceRoute(route) ? route : null
  const hostname = useDeploymentDetail(space?.deploymentId ?? '').data?.view.hostname

  const submit = async () => {
    const found = checkRules([
      {
        key: 'name',
        value: values.name,
        message: 'Lowercase letters, digits and dashes, 63 characters at most',
        test: isRealmName,
      },
    ])
    if (reportErrors(found, setErrors)) return
    const name = values.name.trim()
    if (realms?.some((r) => r.name === name)) {
      setErrors({ name: 'This realm already exists' })
      return
    }
    if (!space) return
    try {
      await create.mutateAsync({
        orgId: space.orgId,
        deploymentId: space.deploymentId,
        name,
        displayName: values.disp,
      })
    } catch (error) {
      setErrors({ name: messageOf(error) })
      return
    }
    closeLayer()
    go(realmPath(space.orgId, space.deploymentId, scopedId(space.deploymentId, name), 'overview'))
    toast(`Realm ${name} created`)
  }

  return (
    <SheetShell
      sheetKey='newrealm'
      syncUrl={false}
      title='New realm'
      footer={
        <SubmitFooter
          label={create.isPending ? 'Creating…' : 'Create realm'}
          onSubmit={submit}
          disabled={create.isPending}
        />
      }
    >
      <TextField
        label='Name'
        placeholder='partners'
        hint={
          <>
            Issuer:{' '}
            <Mono>
              {hostname ?? 'your-deployment'}/realms/{slug(values.name) || 'name'}
            </Mono>
          </>
        }
        value={values.name}
        error={errors.name}
        onChange={(v) => set('name', v)}
      />
      <TextField
        label='Display name'
        placeholder='Acme Santé partners'
        hint='Shown on the login page.'
        value={values.disp}
        onChange={(v) => set('disp', v)}
      />
    </SheetShell>
  )
}
