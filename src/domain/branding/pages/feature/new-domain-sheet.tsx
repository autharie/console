import { useEffect, useRef, useState } from 'react'

import { useAddDomain, useDomains } from '@/api/branding.api'
import { Field } from '@/components/mockup'
import { SheetFrame, closeLayer, toast } from '@/components/mockup/layer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { useSearchNav } from './use-search-nav'

const DOMAIN_PATTERN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i

export function NewDomainSheet() {
  const setSearch = useSearchNav()
  const { data: domains = [] } = useDomains()
  const add = useAddDomain()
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
    const value = domain.trim().toLowerCase()
    if (!value || !DOMAIN_PATTERN.test(value)) {
      setError('Enter a domain like login.example.com')
      toast('Check the highlighted fields')
      return
    }
    if (domains.some((d) => d.name === value)) {
      setError('This domain is already added')
      return
    }
    add.mutate(value, {
      onSuccess: (created) => {
        setSearch({ dns: created.id })
        closeLayer()
        toast(`${created.name} added. Add the DNS records below.`)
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
        Next, add two DNS records. The certificate is issued as soon as they resolve.
      </p>
    </SheetFrame>
  )
}
