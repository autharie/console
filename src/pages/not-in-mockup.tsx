import { Construction } from 'lucide-react'
import { EmptyState, Page } from '@/components/layout/page'

export function NotInMockupPage({ title }: { title: string }) {
  return (
    <Page>
      <EmptyState
        icon={<Construction className='h-5 w-5' />}
        title={`${title} is not part of this mockup`}
        description='The screens that exist are the organisation tabs and the deployment overview.'
      />
    </Page>
  )
}
