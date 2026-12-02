import { Link } from '@tanstack/react-router'
import { ArrowLeft, ChevronsUpDown, Search, ShieldCheck } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { ThemeMenu } from './theme-menu'
import { CURRENT_USER, ORGANISATION_ID, ORGANISATION_NAME, organisationPath } from '@/data/ids'
import { platformPath } from '@/lib/paths'
import { cn } from '@/lib/utils'

export interface Crumb {
  label: string
  to?: string
  icon?: React.ReactNode
}

function Initial({ label }: { label: string }) {
  return (
    <span className='flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-medium uppercase'>
      {label.charAt(0)}
    </span>
  )
}

const ORGANISATIONS = [{ id: ORGANISATION_ID, name: ORGANISATION_NAME }]

/**
 * The console's header, with the organisation switcher and the account menu
 * reading from fixtures instead of the signed-in session.
 */
export type TopBarVariant = 'organisation' | 'platform'

export function TopBar({
  crumbs = [],
  variant = 'organisation',
}: {
  crumbs?: Crumb[]
  variant?: TopBarVariant
}) {
  const active = ORGANISATIONS[0]

  return (
    <div className='flex h-14 items-center gap-3 px-4'>
      <Link to='/' className='shrink-0'>
        <span className='flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground'>
          A
        </span>
      </Link>

      <span className='text-muted-foreground/60'>/</span>

      {variant === 'platform' ? (
        <span className='flex items-center gap-2 px-1.5 py-1 text-sm font-medium'>
          <ShieldCheck className='h-4 w-4 text-primary' />
          Platform
        </span>
      ) : (
        <DropdownMenu>
          <DropdownMenuTrigger className='flex items-center gap-2 rounded-md px-1.5 py-1 text-sm font-medium hover:bg-accent'>
            <Initial label={active.name} />
            <span className='max-w-40 truncate'>{active.name}</span>
            <ChevronsUpDown className='h-3.5 w-3.5 text-muted-foreground' />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='start' className='w-56'>
            <DropdownMenuLabel className='text-xs text-muted-foreground'>
              Organisations
            </DropdownMenuLabel>
            {ORGANISATIONS.map((organisation) => (
              <DropdownMenuItem key={organisation.id} asChild>
                <Link to={organisationPath()}>
                  <Initial label={organisation.name} />
                  {organisation.name}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {crumbs.map((crumb, index) => (
        <div key={index} className='flex min-w-0 items-center gap-3'>
          <span className='text-muted-foreground/60'>/</span>
          {crumb.to ? (
            <Link
              to={crumb.to}
              className='flex min-w-0 items-center gap-1.5 text-sm hover:underline'
            >
              {crumb.icon}
              <span className='truncate'>{crumb.label}</span>
            </Link>
          ) : (
            <span className='flex min-w-0 items-center gap-1.5 text-sm font-medium'>
              {crumb.icon}
              <span className='truncate'>{crumb.label}</span>
            </span>
          )}
        </div>
      ))}

      <div className='ml-auto flex items-center gap-2'>
        {variant === 'platform' ? (
          <Link
            to={organisationPath()}
            className='flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground'
          >
            <ArrowLeft className='h-3.5 w-3.5' />
            Leave platform
          </Link>
        ) : (
          <Link
            to={platformPath('/overview')}
            className='flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground'
          >
            <ShieldCheck className='h-3.5 w-3.5' />
            Platform
          </Link>
        )}

        <button
          type='button'
          className={cn(
            'hidden items-center gap-2 rounded-md border px-2.5 py-1.5 text-sm text-muted-foreground sm:flex',
            'hover:bg-accent'
          )}
        >
          <Search className='h-3.5 w-3.5' />
          <span className='w-40 text-left'>Search</span>
          <kbd className='rounded border bg-muted px-1 text-[10px]'>⌘K</kbd>
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger className='rounded-full outline-none'>
            <Avatar className='h-7 w-7'>
              <AvatarFallback className='text-xs'>
                {CURRENT_USER.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='w-56'>
            <DropdownMenuLabel className='space-y-0.5'>
              <p className='truncate text-sm'>{CURRENT_USER.name}</p>
              <p className='truncate text-xs font-normal text-muted-foreground'>
                {CURRENT_USER.email}
              </p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <ThemeMenu />
            <DropdownMenuSeparator />
            <DropdownMenuItem>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
