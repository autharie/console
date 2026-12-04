import { cn } from '@/lib/utils'

import { MAU_SCALE, scaleCaption, scaleIndexOf } from '../../adapters/funnel'

type UserScaleProps = {
  mau: number
  onChange: (mau: number) => void
}

export function UserScale({ mau, onChange }: UserScaleProps) {
  const index = scaleIndexOf(mau)
  const last = MAU_SCALE.length - 1
  return (
    <div className='grid gap-2'>
      <div className='flex items-baseline justify-between gap-3'>
        <label htmlFor='mau-scale' className='text-[13px] font-medium'>
          How many users do you manage?
        </label>
        <span className='text-[12.5px] text-brand tabular-nums'>{scaleCaption(mau)}</span>
      </div>
      <input
        id='mau-scale'
        type='range'
        aria-label='Expected monthly active users'
        aria-valuetext={scaleCaption(mau)}
        min={0}
        max={last}
        step={1}
        value={index}
        onChange={(e) => onChange(MAU_SCALE[Number(e.target.value)].value)}
        className='w-full accent-brand'
      />
      <ol className='relative m-0 mx-2 h-4 list-none p-0' aria-hidden>
        {MAU_SCALE.map((stop, i) => (
          <li
            key={stop.label}
            style={{ left: `${(i / last) * 100}%` }}
            className={cn(
              'absolute -translate-x-1/2 text-[11.5px] whitespace-nowrap',
              i === index ? 'font-medium text-brand' : 'text-subtle'
            )}
          >
            {stop.label}
          </li>
        ))}
      </ol>
    </div>
  )
}
