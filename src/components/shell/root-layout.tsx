import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Outlet, useRouterState } from '@tanstack/react-router'

import { LayerHost } from '@/components/mockup/layer'
import { useTheme } from '@/components/theme-provider'
import { isSpaceRoute, SUB, useRoute } from '@/lib/nav'
import { useSheetFromUrl } from '@/lib/sheet-param'
import { useSession } from '@/store/session'

import { AppHeader } from './app-header'
import { BehalfBar } from './behalf-bar'
import { HomePage } from './home-page'
import { SignInPage } from './sign-in-page'
import { SpaceTabs } from './space-tabs'
import { SubNavLayout } from './sub-nav'

function ThemeSync() {
  const { theme, setTheme } = useTheme()
  const { mode } = useSession()
  useEffect(() => {
    if (mode !== theme) setTheme(mode)
  }, [mode, theme, setTheme])
  return null
}

const GLOBAL_SHEETS = ['profile', 'neworg']

function GlobalSheets() {
  useSheetFromUrl(GLOBAL_SHEETS)
  return null
}

function PageIn({
  pathname,
  animate,
  children,
}: {
  pathname: string
  animate: boolean
  children: ReactNode
}) {
  return (
    <div key={pathname} className={animate ? 'animate-page-in' : undefined}>
      {children}
    </div>
  )
}

export function RootLayout() {
  const route = useRoute()
  const { signedIn } = useSession()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const scroller = useRef<HTMLDivElement>(null)
  const [previous, setPrevious] = useState(pathname)
  const [animate, setAnimate] = useState(false)
  if (previous !== pathname) {
    setPrevious(pathname)
    setAnimate(true)
  }

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0
  }, [pathname])

  let content: ReactNode
  if (signedIn && pathname === '/') {
    content = <HomePage />
  } else if (!signedIn || !isSpaceRoute(route)) {
    content = <SignInPage />
  } else if (route.screen === 'funnel' || route.screen === 'builder') {
    content = <Outlet />
  } else {
    const narrow =
      route.sk.endsWith('settings') && ['general', 'danger', 'tokens'].includes(route.sub)
    let body: ReactNode
    if (route.screen === 'supportNew') {
      body = <Outlet />
    } else if (SUB[route.sk]) {
      body = (
        <SubNavLayout route={route} narrow={narrow}>
          <PageIn pathname={pathname} animate={animate}>
            <Outlet />
          </PageIn>
        </SubNavLayout>
      )
    } else {
      body = (
        <div className='px-4 pt-6 pb-[calc(64px+env(safe-area-inset-bottom,0px))]'>
          <div className='mx-auto max-w-[1280px]'>
            <PageIn pathname={pathname} animate={animate}>
              <Outlet />
            </PageIn>
          </div>
        </div>
      )
    }
    content = (
      <>
        <BehalfBar />
        <AppHeader route={route} />
        <SpaceTabs route={route} />
        <main>{body}</main>
      </>
    )
  }

  return (
    <>
      <ThemeSync />
      <GlobalSheets />
      <div ref={scroller} id='app' className='h-dvh overflow-y-auto'>
        {content}
      </div>
      <LayerHost />
    </>
  )
}
