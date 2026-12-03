import { toast } from '@/components/mockup/layer'
import { Icon, Logo } from '@/components/mockup/icons'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ID } from '@/domain/shared/data/ids'
import { go, orgPath, useRoute } from '@/lib/nav'
import { useSession } from '@/store/session'

export function SignInPage() {
  const route = useRoute()
  const { setSignedIn } = useSession()

  const signIn = () => {
    setSignedIn(true)
    toast('Signed in')
    if (route.lv === 'signin') go(orgPath(ID.org.acmeSante))
  }

  return (
    <div className='grid min-h-full place-items-center bg-surface px-4 py-6'>
      <div className='grid w-[min(380px,100%)] animate-page-in gap-3 rounded-2xl border border-border bg-background px-7 py-8'>
        <span className='flex size-10 text-brand [&_svg]:size-10'>
          <Logo />
        </span>
        <h1 className='mt-2 mb-0 text-xl font-medium'>Sign in to Autharie</h1>
        <p className='m-0 mb-2 text-[13.5px] text-muted-foreground'>
          You signed out. Sign in again to get back to Acme Santé.
        </p>
        <div className='mb-1 grid gap-1.5'>
          <span className='text-[13px] font-medium'>Email</span>
          <Input defaultValue='nathael@acme-sante.fr' aria-label='Email' autoComplete='username' />
        </div>
        <Button variant='pri' size='wide' onClick={signIn}>
          <Icon name='key' className='size-4' />
          Continue with a passkey
        </Button>
        <Button size='wide' onClick={signIn}>
          Continue with email
        </Button>
      </div>
    </div>
  )
}
