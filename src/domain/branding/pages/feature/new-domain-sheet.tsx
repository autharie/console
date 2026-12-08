import { useEffect, useRef, useState } from 'react'

import { useAddCustomDomain } from '@/api/branding.api'
import { isApiError } from '@/api/http'
import { Field } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { checkDomainName } from '../../adapters/custom-domain'
import { messageOf } from './message'
import { useSearchNav } from './use-search-nav'

export function NewDomainSheet() {
  const setSearch = useSearchNav()
  const add = useAddCustomDomain()
  const [domain, setDomain] = useState('')
  const [error, setError] = useState('')
  const latest = useRef(setSearch)
  useEffect(() => {
    latest.current = setSearch
  })
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    clearTimeout(closeTimer.current)
    return () => {
      closeTimer.current = setTimeout(() => latest.current({ sheet: undefined }, true), 0)
    }
  }, [])

  const submit = () => {
    const checked = checkDomainName(domain)
    if (!checked.ok) {
      setError(checked.message)
      return
    }
    add.mutate(checked.name, {
      onSuccess: (created) => {
        closeLayer()
        toast(`${created.name} added. Publish the two DNS records, then check.`)
      },
      onError: (failure) => {
        if (isApiError(failure) && (failure.status === 400 || failure.status === 409))
          setError(failure.message)
        else toast(messageOf(failure))
      },
    })
  }

  return (
    <SheetFrame
      title='Add a custom domain'
      footer={
        <>
          <span className='flex-1' />
          <Button variant='ghost' onClick={closeLayer}>
            Cancel
          </Button>
          <Button variant='pri' disabled={add.isPending} onClick={submit}>
            Add domain
          </Button>
        </>
      }
    >
      <Field
        label='Domain'
        hint='A subdomain you control. Users see it in the address bar.'
        error={error}
      >
        <Input
          aria-label='Domain'
          aria-invalid={error ? true : undefined}
          placeholder='login.acme-sante.fr'
          value={domain}
          onChange={(e) => {
            setDomain(e.target.value)
            setError('')
          }}
        />
      </Field>
      <p className='m-0 text-13 text-muted-foreground'>
        Next, publish two DNS records. They are shown on the page once the domain is added.
      </p>
    </SheetFrame>
  )
}
