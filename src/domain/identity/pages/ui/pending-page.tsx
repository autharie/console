import { Box, EmptyState } from '@/components/mockup'

export type PendingKind = 'provisioning' | 'failed' | 'unreachable' | 'none'

const COPY: Record<PendingKind, { title: string; text: (name: string) => string }> = {
  provisioning: {
    title: 'Identity is not available yet',
    text: (name) =>
      `The identity space of ${name} will be available once its deployment is finished.`,
  },
  failed: {
    title: 'Identity is not available',
    text: (name) =>
      `${name} did not finish provisioning, so it has no identity space. Check the deployment first.`,
  },
  unreachable: {
    title: 'Identity is not available',
    text: (name) => `${name} is not answering, so its identity space cannot be shown.`,
  },
  none: {
    title: 'No realm yet',
    text: (name) => `${name} has no realm to show yet.`,
  },
}

export function PendingPage({ kind, name }: { kind: PendingKind; name: string }) {
  const copy = COPY[kind]
  return (
    <div className='mx-auto mt-10 max-w-[560px]'>
      <Box>
        <EmptyState>
          <b className='mb-1 block text-[15px] font-medium text-foreground'>{copy.title}</b>
          <span>{copy.text(name || 'This deployment')}</span>
        </EmptyState>
      </Box>
    </div>
  )
}
