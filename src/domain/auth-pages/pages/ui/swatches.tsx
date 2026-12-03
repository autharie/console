import { cn } from '@/lib/utils'

const checker =
  'bg-[repeating-conic-gradient(var(--track)_0_25%,var(--background)_0_50%)] bg-[length:10px_10px]'

type SwatchesProps = {
  label: string
  colours: ReadonlyArray<string>
  value: string
  onPick: (colour: string) => void
  allowNone?: boolean
  custom?: boolean
}

export function Swatches({ label, colours, value, onPick, allowNone, custom }: SwatchesProps) {
  const options = allowNone ? ['', ...colours] : colours
  return (
    <div className='flex flex-wrap gap-2'>
      {options.map((colour) => (
        <button
          key={colour || 'none'}
          type='button'
          aria-label={colour ? `${label} ${colour}` : 'No colour'}
          onClick={() => onPick(colour)}
          className={cn(
            'focus-ring size-7 cursor-pointer rounded-md border-2 border-border p-0',
            colour === value && 'border-foreground shadow-[inset_0_0_0_2px_var(--background)]',
            colour ? undefined : checker
          )}
          style={colour ? { background: colour } : undefined}
        />
      ))}
      {custom ? (
        <input
          type='color'
          aria-label='Custom colour'
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff'}
          onChange={(event) => onPick(event.target.value)}
          className='size-7 cursor-pointer rounded-md border-2 border-border bg-transparent p-0'
        />
      ) : null}
    </div>
  )
}
