import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

type BuilderSkeletonProps = {
  canvas: 'page' | 'email'
  hint: string
}

const LIBRARY_GROUPS = [4, 3, 5]
const SETTINGS_FIELDS = ['w-24', 'w-16', 'w-28', 'w-20']

function TopBar() {
  return (
    <div className='flex items-center gap-2 border-b border-border bg-surface py-2 pr-4 pl-3'>
      <Skeleton className='size-7' />
      <Skeleton className='h-4 w-28' />
      <Skeleton className='h-5 w-14 rounded-full' />
      <span className='flex-1' />
      <Skeleton className='h-7 w-44 max-[700px]:hidden' />
      <Skeleton className='h-7 w-20 max-[700px]:hidden' />
      <Skeleton className='h-7 w-16' />
    </div>
  )
}

function Library() {
  return (
    <aside className='flex flex-col gap-5 border-r border-border p-4 max-[900px]:hidden'>
      <Skeleton className='h-7 w-full' />
      {LIBRARY_GROUPS.map((rows, group) => (
        <div key={group} className='flex flex-col gap-2'>
          <Skeleton className='h-3 w-20' />
          {Array.from({ length: rows }, (_, row) => (
            <Skeleton key={row} className='h-8 w-full' />
          ))}
        </div>
      ))}
    </aside>
  )
}

function Settings() {
  return (
    <aside className='flex flex-col gap-5 border-l border-border p-4 max-[900px]:hidden'>
      <Skeleton className='h-4 w-32' />
      {SETTINGS_FIELDS.map((label) => (
        <div key={label} className='flex flex-col gap-2'>
          <Skeleton className={cn('h-3', label)} />
          <Skeleton className='h-8 w-full' />
        </div>
      ))}
    </aside>
  )
}

function PageCanvas() {
  return (
    <div className='flex w-full max-w-[440px] flex-col gap-4 rounded-xl border border-border bg-surface p-8'>
      <Skeleton className='mx-auto h-6 w-40' />
      <Skeleton className='mx-auto h-3 w-52' />
      <span className='h-2' />
      <Skeleton className='h-3 w-16' />
      <Skeleton className='h-9 w-full' />
      <Skeleton className='h-3 w-20' />
      <Skeleton className='h-9 w-full' />
      <Skeleton className='h-9 w-full' />
      <Skeleton className='mx-auto h-3 w-36' />
    </div>
  )
}

function EmailCanvas() {
  return (
    <div className='flex w-full max-w-[600px] flex-col gap-4 rounded-md border border-border bg-surface p-8'>
      <Skeleton className='h-8 w-32' />
      <Skeleton className='h-6 w-64 max-w-full' />
      <Skeleton className='h-3 w-full' />
      <Skeleton className='h-3 w-11/12' />
      <Skeleton className='h-3 w-2/3' />
      <Skeleton className='h-10 w-44' />
      <span className='h-2' />
      <Skeleton className='h-px w-full' />
      <Skeleton className='mx-auto h-3 w-56 max-w-full' />
    </div>
  )
}

export function BuilderSkeleton({ canvas, hint }: BuilderSkeletonProps) {
  return (
    <div role='status' aria-busy='true' className='flex h-full flex-col bg-background'>
      <TopBar />
      <div className='grid min-h-0 flex-1 grid-cols-[272px_minmax(0,1fr)_304px] max-[900px]:grid-cols-[minmax(0,1fr)]'>
        <Library />
        <main className='flex flex-col items-center gap-4 overflow-hidden bg-muted p-8'>
          {canvas === 'page' ? <PageCanvas /> : <EmailCanvas />}
          <p className='m-0 text-[13px] text-muted-foreground'>{hint}</p>
        </main>
        <Settings />
      </div>
    </div>
  )
}
