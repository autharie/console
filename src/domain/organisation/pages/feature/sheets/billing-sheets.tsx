import { useState } from 'react'

import { Callout } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'

import { OptionCards } from '../../ui/form-parts'
import { CloseOnlyFooter, SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '@/lib/sheet-param'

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
