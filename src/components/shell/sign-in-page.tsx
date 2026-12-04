import { useEffect, useRef, useState } from 'react'
import { useRouterState } from '@tanstack/react-router'

import { Logo } from '@/components/mockup/icons'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { safeReturnTo, signIn } from '@/lib/auth'
import { SIGN_IN_ERRORS, signInErrorCopy } from '@/lib/auth/sign-in-error'

export function SignInPage() {
  const searchStr = useRouterState({ select: (s) => s.location.searchStr })
  const params = new URLSearchParams(searchStr)
  const returnTo = safeReturnTo(params.get('redirect'))
  const callbackError = signInErrorCopy(params.get('error'))
  const [failure, setFailure] = useState<string | null>(null)
  const started = useRef(false)

  const start = () => {
    setFailure(null)
    signIn(returnTo).catch(() => {
      setFailure(SIGN_IN_ERRORS.provider_unreachable)
    })
  }

  useEffect(() => {
    if (callbackError || started.current) return
    started.current = true
    start()
  })

  const error = failure ?? callbackError

  return (
    <div className='grid min-h-full place-items-center bg-surface px-4 py-6'>
      <div className='grid w-[min(380px,100%)] animate-page-in justify-items-center gap-3 rounded-2xl border border-border bg-background px-7 py-8 text-center'>
        <span className='flex size-10 text-brand [&_svg]:size-10'>
          <Logo />
        </span>
        {error ? (
          <>
            <h1 className='m-0 text-xl font-medium'>Sign-in failed</h1>
            <p role='alert' className='m-0 text-[13.5px] text-er'>
              {error}
            </p>
            <Button variant='pri' size='wide' onClick={start}>
              Try again
            </Button>
          </>
        ) : (
          <>
            <Spinner className='size-5' />
            <p className='m-0 text-[13.5px] text-muted-foreground'>Redirecting to sign-in…</p>
          </>
        )}
      </div>
    </div>
  )
}
