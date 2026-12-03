import { Icon } from './icons'
import { cn } from '@/lib/utils'

type CopyButtonProps = {
  value: string
  label?: string
  strong?: boolean
  onCopied?: (value: string) => void
}

export function CopyButton({ value, label, strong, onCopied }: CopyButtonProps) {
  const copy = () => {
    void navigator.clipboard?.writeText(value)
    onCopied?.(value)
  }
  return (
    <button
      type='button'
      onClick={copy}
      className={cn(
        'inline-flex max-w-full cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-left font-mono text-12-5 leading-5 text-muted-foreground hover:text-brand',
        strong && 'text-foreground'
      )}
    >
      <span className='truncate'>{label ?? value}</span>
      <Icon name='copy' className='size-[13px]' />
    </button>
  )
}
