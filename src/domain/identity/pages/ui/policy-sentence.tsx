import type { PolicySegment } from '@/domain/shared/types'

import { CodeKey } from './form'

export function PolicySentence({ segments }: { segments: PolicySegment[] }) {
  return (
    <div className='leading-6'>
      {segments.map((s, i) =>
        s.kind === 'strong' ? (
          <b key={i} className='font-medium'>
            {s.text}
          </b>
        ) : s.kind === 'code' ? (
          <CodeKey key={i}>{s.text}</CodeKey>
        ) : s.kind === 'tool' ? (
          <span key={i} title={s.title} className='rounded-sm bg-muted px-[5px] py-px'>
            {s.text}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        )
      )}
    </div>
  )
}
