import { useState } from 'react'

import { useSwitchToStarter, useUpdateCard } from '@/api/organisation.api'
import { Callout } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'

import { FormInput, OptionCards } from '../../ui/form-parts'
import { CloseOnlyFooter, SheetFooter } from '../../ui/sheet-footer'
import { sheetKey, useClearSheetOnClose } from '../use-sheet-param'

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
  const switchToStarter = useSwitchToStarter()
  const [plan, setPlan] = useState('Business')

  const submit = () => {
    if (plan === 'Enterprise') {
      closeLayer()
      toast('Sales will email compta@acme-sante.fr today')
      return
    }
    switchToStarter.mutate(undefined, {
      onSuccess: () => {
        closeLayer()
        toast('Plan changes to Starter on Jan 1')
      },
    })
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

const digits = (value: string) => value.replace(/\s/g, '')

const VALIDATORS = {
  num: (v: string) => /^\d{16}$/.test(digits(v)),
  exp: (v: string) => /^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test(v),
  cvc: (v: string) => /^\d{3,4}$/.test(v),
}

const MESSAGES = {
  num: 'Enter the 16 digits of the card',
  exp: 'Enter the expiry as MM / YY',
  cvc: 'Enter the 3 digits on the back',
}

type CardField = keyof typeof VALIDATORS

export function CardSheet() {
  useClearSheetOnClose(sheetKey('card'))
  const update = useUpdateCard()
  const [form, setForm] = useState({ num: '', exp: '', cvc: '', holder: 'Hugo Petit' })
  const [errors, setErrors] = useState<Partial<Record<CardField, string>>>({})

  const set = (key: keyof typeof form) => (value: string) => {
    setForm((c) => ({ ...c, [key]: value }))
    setErrors((c) => ({ ...c, [key]: undefined }))
  }

  const submit = () => {
    const failed = (Object.keys(VALIDATORS) as CardField[]).filter(
      (k) => !VALIDATORS[k](form[k].trim())
    )
    setErrors(Object.fromEntries(failed.map((k) => [k, MESSAGES[k]])))
    if (failed.length) {
      toast('Check the highlighted fields')
      return
    }
    const n = digits(form.num)
    update.mutate(
      {
        card: `${n[0] === '5' ? 'Mastercard' : 'Visa'} •••• ${n.slice(-4)}`,
        cardExpiry: form.exp.replace(/\s/g, '').replace('/', ' / '),
      },
      {
        onSuccess: () => {
          closeLayer()
          toast('Payment method updated')
        },
      }
    )
  }

  return (
    <SheetFrame
      title='Update payment method'
      footer={<SheetFooter confirmLabel='Save card' onConfirm={submit} />}
    >
      <FormInput
        label='Card number'
        inputMode='numeric'
        autoComplete='cc-number'
        placeholder='4242 4242 4242 4242'
        value={form.num}
        error={errors.num}
        onValueChange={set('num')}
      />
      <div className='grid grid-cols-2 gap-4 max-sm:grid-cols-1'>
        <FormInput
          label='Expiry'
          autoComplete='cc-exp'
          placeholder='MM / YY'
          value={form.exp}
          error={errors.exp}
          onValueChange={set('exp')}
        />
        <FormInput
          label='CVC'
          inputMode='numeric'
          autoComplete='cc-csc'
          placeholder='123'
          value={form.cvc}
          error={errors.cvc}
          onValueChange={set('cvc')}
        />
      </div>
      <FormInput
        label='Name on card'
        autoComplete='cc-name'
        value={form.holder}
        onValueChange={set('holder')}
      />
      <p className='m-0 text-[13px] text-subtle'>
        Card details go straight to the payment provider. Autharie keeps the last 4 digits only.
      </p>
    </SheetFrame>
  )
}
