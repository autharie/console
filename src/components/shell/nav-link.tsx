import type { ComponentProps, MouseEvent } from 'react'

import { go, targetHref, type Target } from '@/lib/nav'

type NavLinkProps = Omit<ComponentProps<'a'>, 'href'> & { dest: Target; replace?: boolean }

export function NavLink({ dest, replace, onClick, ...props }: NavLinkProps) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return
    }
    e.preventDefault()
    go(dest, { replace: replace ?? false })
  }
  return <a href={targetHref(dest)} onClick={handle} {...props} />
}
