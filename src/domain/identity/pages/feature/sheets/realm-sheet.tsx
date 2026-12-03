import { createRealm } from '@/api/identity.api'
import { useRealms } from '@/api/shared.api'
import { closeLayer, toast } from '@/components/mockup/layer'
import { go, isSpaceRoute, realmPath, useRoute } from '@/lib/nav'

import { useClearSheetOnClose } from '@/domain/organisation/pages/feature/use-sheet-param'

import { isRealmName, slug } from '../../../lib/text'
import { ISSUER_HOST } from '../../../data/constants'
import { Mono, SelectField, TextField } from '../../ui/form'
import { checkRules, reportErrors, useFields } from '../form-state'
import { SheetShell, SubmitFooter } from '../sheet-kit'

export function NewRealmSheet() {
  useClearSheetOnClose('newrealm')
  const route = useRoute()
  const realms = useRealms().data
  const { values, set, errors, setErrors } = useFields({ name: '', disp: '', copy: 'customers' })
  const space = isSpaceRoute(route) ? route : null

  const submit = async () => {
    const found = checkRules([
      {
        key: 'name',
        value: values.name,
        message: 'Lowercase letters, digits and dashes',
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
    const realm = {
      id: crypto.randomUUID(),
      deploymentId: space.deploymentId,
      name,
      mau: 0,
      applications: 0,
    }
    await createRealm(realm)
    closeLayer()
    go(realmPath(space.orgId, space.deploymentId, realm.id, 'overview'))
    toast(`Realm ${name} created`)
  }

  return (
    <SheetShell
      sheetKey='newrealm'
      syncUrl={false}
      title='New realm'
      footer={<SubmitFooter label='Create realm' onSubmit={submit} />}
    >
      <TextField
        label='Name'
        placeholder='partners'
        hint={
          <>
            Issuer:{' '}
            <Mono>
              {ISSUER_HOST}/realms/{slug(values.name) || 'name'}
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
      <SelectField
        label='Start from'
        value={values.copy}
        options={[
          ['customers', 'A copy of customers (branding, methods, roles)'],
          ['staff', 'A copy of staff'],
          ['empty', 'An empty realm'],
        ]}
        onChange={(v) => set('copy', v)}
      />
      <p className='m-0 text-[13px] text-subtle'>Users and applications are never copied.</p>
    </SheetShell>
  )
}
