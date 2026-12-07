import type { ReactNode } from 'react'

import type { CardInfo } from '../../types'

const BRAND_NAMES: Record<string, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  discover: 'Discover',
  diners: 'Diners Club',
  jcb: 'JCB',
  unionpay: 'UnionPay',
}

const brandName = (brand: string) =>
  BRAND_NAMES[brand] ?? brand.charAt(0).toUpperCase() + brand.slice(1)

function Chip() {
  return (
    <div
      aria-hidden
      className='relative h-[30px] w-[42px] overflow-hidden rounded-[6px] bg-gradient-to-br from-[#f3d98b] via-[#d9b45a] to-[#b98f35] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.18)]'
    >
      <span className='absolute inset-x-0 top-1/2 h-px bg-black/25' />
      <span className='absolute inset-y-0 left-1/3 w-px bg-black/25' />
      <span className='absolute inset-y-0 left-2/3 w-px bg-black/25' />
      <span className='absolute left-1/3 right-1/3 top-[30%] bottom-[30%] rounded-[3px] border border-black/25' />
    </div>
  )
}

function Mark({ brand }: { brand: string }) {
  if (brand === 'mastercard') {
    return (
      <span aria-hidden className='relative block h-[26px] w-[44px]'>
        <span className='absolute left-0 top-0 size-[26px] rounded-full bg-[#eb001b]' />
        <span className='absolute right-0 top-0 size-[26px] rounded-full bg-[#f79e1b]/90' />
      </span>
    )
  }
  return (
    <span
      aria-hidden
      className={
        brand === 'visa'
          ? 'text-[22px] font-extrabold italic tracking-tight'
          : 'text-[13px] font-semibold tracking-wide'
      }
    >
      {brand === 'visa' ? 'VISA' : brandName(brand)}
    </span>
  )
}

function Face({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div
      role='img'
      aria-label={label}
      className='relative aspect-[1.586/1] w-full max-w-[340px] select-none overflow-hidden rounded-[14px] p-5 text-white shadow-[0_10px_30px_-12px_rgba(40,20,120,0.55)]'
    >
      {children}
    </div>
  )
}

export function BankCard({ card, failing }: { card: CardInfo; failing?: boolean }) {
  const label = `${brandName(card.brand)} card ending ${card.last4}, expires ${card.expiry}${
    failing ? ', payments are failing' : ''
  }`

  return (
    <Face label={label}>
      <div
        aria-hidden
        className={`absolute inset-0 ${
          failing
            ? 'bg-gradient-to-br from-[#4a1d16] via-[#a2321f] to-[#d9472b]'
            : 'bg-gradient-to-br from-[#241a63] via-[#5b3ce6] to-[#8e72f7]'
        }`}
      />
      <span aria-hidden className='absolute -right-16 -top-20 size-56 rounded-full bg-white/10' />
      <span
        aria-hidden
        className='absolute -bottom-24 -left-10 size-56 rounded-full bg-white/[0.07]'
      />
      <div className='relative flex h-full flex-col justify-between'>
        <div className='flex items-start justify-between'>
          <Chip />
          <Mark brand={card.brand} />
        </div>
        <div>
          <div className='font-mono text-[19px] tracking-[0.18em] drop-shadow-sm'>
            •••• •••• •••• {card.last4}
          </div>
          <div className='mt-3 flex items-end justify-between text-[10px] uppercase tracking-wider text-white/70'>
            <span>{failing ? 'Payment failing' : brandName(card.brand)}</span>
            <span className='text-right'>
              <span className='block text-[9px]'>Valid thru</span>
              <span className='font-mono text-[13px] normal-case tracking-widest text-white'>
                {card.expiry.replace(/\s/g, '')}
              </span>
            </span>
          </div>
        </div>
      </div>
    </Face>
  )
}

export function EmptyBankCard() {
  return (
    <div
      role='img'
      aria-label='No card on file'
      className='flex aspect-[1.586/1] w-full max-w-[340px] flex-col justify-between rounded-[14px] border border-dashed border-border-strong bg-surface p-5 text-muted-foreground'
    >
      <div
        aria-hidden
        className='h-[30px] w-[42px] rounded-[6px] border border-dashed border-border-strong'
      />
      <div>
        <div className='font-mono text-[19px] tracking-[0.18em] text-subtle'>
          •••• •••• •••• ••••
        </div>
        <div className='mt-3 text-[12px]'>No card on file</div>
      </div>
    </div>
  )
}
