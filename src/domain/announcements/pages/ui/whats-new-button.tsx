import { Icon } from '@/components/mockup'
import { Button } from '@/components/ui/button'

const SPARK_ICON = 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16v4M17 18h4'

export function WhatsNewButton({ unread, onOpen }: { unread: number; onOpen: () => void }) {
  return (
    <Button
      aria-label={unread > 0 ? `What's new, ${unread} unread` : "What's new"}
      onClick={onOpen}
    >
      <span className='relative flex'>
        <Icon d={SPARK_ICON} className='size-4' />
        {unread > 0 ? (
          <span
            aria-hidden
            className='absolute -top-0.5 -right-0.5 size-2 rounded-full bg-brand ring-2 ring-surface'
          />
        ) : null}
      </span>
      <span className='max-[860px]:hidden'>What&apos;s new</span>
    </Button>
  )
}
