import { useState } from 'react'

import { useBilling, useUpdateCard } from '@/api/organisation.api'
import { Callout } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'

import { go, orgPath } from '@/lib/nav'

import { OptionCards } from '../../ui/form-parts'
import { CloseOnlyFooter, SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'
import { toastError } from '../toast-error'
import { useOrgId } from '../use-org-id'

const PLANS = [
  {
    value: 'Starter',
    title: 'Starter · €49',
    hint: 'Per deployment. 1,000 MAU, shared data plane',
  },
  {
    value: 'Business',
    title: 'Business · €390',
    hint: 'Per deployment. 25,000 MAU, verified backups',
  },
  {
    value: 'Enterprise',
    title: 'Enterprise',
    hint: 'Your own data plane, SLA, console SSO',
  },
]

const PLAN_NOTE: Record<string, string> = {
  Business: 'This is your plan. The pilot is free until Jan 31, 2027.',
  Enterprise: 'We set Enterprise up with you. Sales answer within one business day.',
  Starter:
    'Starter allows 1,000 MAU per deployment. acme-prod has 12,480 and would stop accepting new users.',
}

export function PlansSheet() {
  useClearSheetOnClose(sheetKey('plans'))
  const [plan, setPlan] = useState('Business')

  const submit = () => {
    if (plan === 'Enterprise') {
      closeLayer()
      toast('Sales will email compta@acme-sante.fr today')
      return
    }
    closeLayer()
    toast('Changing to Starter is not available yet')
  }

  return (
    <SheetFrame
      title='Change plan'
      footer={
        plan === 'Business' ? (
          <CloseOnlyFooter />
        ) : (
          <SheetFooter
            confirmLabel={plan === 'Enterprise' ? 'Contact sales' : 'Switch to Starter'}
            danger={plan === 'Starter'}
            onConfirm={submit}
          />
        )
      }
    >
      <OptionCards label='Plan' options={PLANS} value={plan} onValueChange={setPlan} />
      <Callout tone={plan === 'Starter' ? 'wa' : 'in'} icon={plan === 'Starter' ? 'tri' : 'info'}>
        {PLAN_NOTE[plan]}
      </Callout>
    </SheetFrame>
  )
}

export function CardSheet() {
  useClearSheetOnClose(sheetKey('card'))
  const orgId = useOrgId()
  const billing = useBilling(orgId)
  const update = useUpdateCard()

  const submit = () => {
    if (update.isPending) return
    if (billing.account === null) {
      closeLayer()
      toast('Add your billing details first')
      go(orgPath(orgId, 'settings/general'))
      return
    }
    update.mutate(orgId, {
      onSuccess: (url) => window.location.assign(url),
      onError: toastError,
    })
  }

  return (
    <SheetFrame
      title='Update payment method'
      footer={
        <SheetFooter
          confirmLabel='Continue to payment page'
          pending={update.isPending}
          onConfirm={submit}
        />
      }
    >
      <p className='m-0 text-[13.5px] text-muted-foreground'>
        You enter the card on a page hosted by the payment provider. Autharie keeps the last 4
        digits only.
      </p>
      {billing.account === null ? (
        <Callout tone='wa' icon='tri'>
          The organisation has no billing details yet. Fill them in General first.
        </Callout>
      ) : null}
    </SheetFrame>
  )
}
