import { Icon, Tag } from '@/components/mockup'
import { toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Meter } from '@/components/ui/meter'
import { cn } from '@/lib/utils'

import { dateTime, initials } from '../../format'
import type { MessageAuthor, TicketMessage, Triage } from '../../types'

const ROBOT = 'M12 8V4M8 4h8M5 10h14v9H5zM9 14h.01M15 14h.01'

const AVATAR: Record<MessageAuthor, string> = {
  you: 'bg-brand-container text-brand',
  agent: 'border border-brand-container bg-brand-soft text-brand',
  sup: 'bg-foreground text-background',
  note: 'bg-secondary text-muted-foreground',
}

function TriageCard({ triage }: { triage: Triage }) {
  return (
    <div className='grid gap-2 text-[13px]'>
      <div className='flex items-center gap-2.5 text-[13.5px]'>
        {triage.route ? (
          <b>{triage.route}</b>
        ) : (
          <>
            <b>Probable cause</b>
            {triage.conf ? (
              <span className='font-mono text-xs text-brand'>{triage.conf}% confidence</span>
            ) : null}
          </>
        )}
      </div>
      <p className='m-0 text-[13.5px]'>{triage.cause}</p>
      {triage.conf ? <Meter percent={triage.conf} className='my-2 [&>div]:bg-brand' /> : null}
      <div>
        <span className='font-mono text-[12.5px] text-subtle'>Evidence</span>
        <ul className='mt-1 grid list-disc gap-[3px] pl-[18px] text-muted-foreground'>
          {triage.ev.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
      <div>
        <span className='font-mono text-[12.5px] text-subtle'>Suggested next step</span>
        <ol className='mt-1 grid list-decimal gap-[3px] pl-[18px] text-muted-foreground'>
          {triage.steps.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ol>
      </div>
      <div className='mt-1 flex items-center gap-2 border-t border-border pt-2 text-[12.5px]'>
        <span className='text-subtle'>Was this useful?</span>
        <Button
          variant='ghost'
          size='sm'
          onClick={() => toast('Thanks, it helps us improve the analysis')}
        >
          Yes
        </Button>
        <Button
          variant='ghost'
          size='sm'
          onClick={() => toast('Noted. A person will read your request')}
        >
          No
        </Button>
      </div>
    </div>
  )
}

export function MessageItem({ message }: { message: TicketMessage }) {
  const name = message.who === 'agent' ? 'Autharie assistant' : message.name
  return (
    <div className='grid grid-cols-[32px_minmax(0,1fr)] gap-3'>
      <span
        className={cn(
          'grid size-8 place-items-center rounded-full text-xs font-medium',
          AVATAR[message.who]
        )}
      >
        {message.who === 'agent' ? <Icon d={ROBOT} /> : initials(name)}
      </span>
      <div
        className={cn(
          'min-w-0 rounded-lg border border-border px-3.5 py-2.5',
          message.who === 'note' ? 'bg-wa-soft' : 'bg-background'
        )}
      >
        <div className='mb-1.5 flex flex-wrap items-center gap-2 text-[13px]'>
          <b>{name}</b>
          {message.who === 'agent' ? <Tag tone='br'>Automatic analysis</Tag> : null}
          {message.who === 'sup' ? <Tag>Autharie support</Tag> : null}
          {message.who === 'note' ? <Tag tone='wa'>Internal note</Tag> : null}
          <span className='ml-auto text-[12.5px] text-subtle'>{dateTime(message.at)}</span>
        </div>
        {message.text ? (
          <div className='text-[13.5px]/[21px] whitespace-pre-line'>{message.text}</div>
        ) : null}
        {message.triage ? <TriageCard triage={message.triage} /> : null}
      </div>
    </div>
  )
}
