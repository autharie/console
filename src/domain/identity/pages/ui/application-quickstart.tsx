import { useId, type KeyboardEvent } from 'react'

import { cn } from '@/lib/utils'

import { applicationSnippet } from '../../adapters/application-snippet'
import { applicationTypeMeta, type ApplicationType } from '../../adapters/application-type'
import { CopyAction } from './credential-row'
import { CodeBlock } from './form'

type Segment = string | { k: string } | { s: string }

export type QuickstartLanguage = 'js' | 'rust' | 'curl'

const quickstart = (issuer: string, clientId: string): Record<QuickstartLanguage, Segment[]> => ({
  js: [
    { k: 'import' },
    ' { createAuth } ',
    { k: 'from' },
    ' ',
    { s: "'@autharie/web'" },
    '\n\n',
    { k: 'const' },
    ' auth = createAuth({\n  issuer: ',
    { s: `'${issuer}'` },
    ',\n  clientId: ',
    { s: `'${clientId}'` },
    ',\n})\n',
    { k: 'await' },
    ' auth.signIn()',
  ],
  rust: [
    { k: 'let' },
    ' client = autharie::Client::discover(\n    ',
    { s: `"${issuer}"` },
    ',\n    ',
    { s: `"${clientId}"` },
    ',\n).',
    { k: 'await' },
    '?;',
  ],
  curl: [
    `curl ${issuer}/protocol/openid-connect/token \\\n  -d grant_type=client_credentials \\\n  -d client_id=${clientId} \\\n  -d client_secret=$CLIENT_SECRET`,
  ],
})

const LANGUAGES: ReadonlyArray<readonly [QuickstartLanguage, string]> = [
  ['js', 'JavaScript'],
  ['rust', 'Rust'],
  ['curl', 'cURL'],
]

const plain = (segments: Segment[]): string =>
  segments
    .map((segment) =>
      typeof segment === 'string' ? segment : 'k' in segment ? segment.k : segment.s
    )
    .join('')

type QuickstartProps = {
  type: ApplicationType
  issuer: string
  clientId: string
  language: QuickstartLanguage
  onLanguage: (language: QuickstartLanguage) => void
  onCopied: () => void
}

export function Quickstart({
  type,
  issuer,
  clientId,
  language,
  onLanguage,
  onCopied,
}: QuickstartProps) {
  if (!applicationTypeMeta(type).usesAuthorizationCode) {
    return <SingleQuickstart type={type} issuer={issuer} clientId={clientId} onCopied={onCopied} />
  }
  return (
    <LanguageQuickstart
      issuer={issuer}
      clientId={clientId}
      language={language}
      onLanguage={onLanguage}
      onCopied={onCopied}
    />
  )
}

type SingleProps = {
  type: ApplicationType
  issuer: string
  clientId: string
  onCopied: () => void
}

function SingleQuickstart({ type, issuer, clientId, onCopied }: SingleProps) {
  const id = useId()
  const { code } = applicationSnippet({ kind: type, issuer, clientId })
  return (
    <section aria-labelledby={`${id}-title`}>
      <div className='mb-2 flex flex-wrap items-center justify-between gap-2'>
        <h2 id={`${id}-title`} className='text-[15px] font-medium'>
          Quickstart
        </h2>
        <CopyAction label='quickstart' value={code} onCopied={onCopied} />
      </div>
      <div
        role='region'
        aria-label='Quickstart code'
        tabIndex={0}
        className='focus-ring rounded-md'
      >
        <CodeBlock>{code}</CodeBlock>
      </div>
    </section>
  )
}

type LanguageProps = Omit<QuickstartProps, 'type'>

function LanguageQuickstart({ issuer, clientId, language, onLanguage, onCopied }: LanguageProps) {
  const id = useId()
  const segments = quickstart(issuer, clientId)[language]
  const tabId = (key: string) => `${id}-tab-${key}`
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = LANGUAGES.findIndex(([key]) => key === language)
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = LANGUAGES[(index + step + LANGUAGES.length) % LANGUAGES.length][0]
    onLanguage(next)
    document.getElementById(tabId(next))?.focus()
  }
  return (
    <section aria-labelledby={`${id}-title`}>
      <div className='mb-2 flex flex-wrap items-center justify-between gap-2'>
        <h2 id={`${id}-title`} className='text-[15px] font-medium'>
          Quickstart
        </h2>
        <div className='flex items-center gap-2'>
          <div
            role='tablist'
            aria-label='Language'
            onKeyDown={move}
            className='inline-flex gap-0.5 rounded-md bg-muted p-0.5'
          >
            {LANGUAGES.map(([key, label]) => (
              <button
                key={key}
                id={tabId(key)}
                role='tab'
                type='button'
                aria-selected={key === language}
                aria-controls={`${id}-panel`}
                tabIndex={key === language ? 0 : -1}
                onClick={() => onLanguage(key)}
                className={cn(
                  'focus-ring inline-flex h-7 cursor-pointer items-center rounded-sm border-0 px-2.5 text-12-5 font-medium whitespace-nowrap',
                  key === language
                    ? 'bg-background text-foreground shadow-seg'
                    : 'bg-transparent text-muted-foreground'
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <CopyAction label='quickstart' value={plain(segments)} onCopied={onCopied} />
        </div>
      </div>
      <div
        id={`${id}-panel`}
        role='tabpanel'
        aria-labelledby={tabId(language)}
        tabIndex={0}
        className='focus-ring rounded-md'
      >
        <CodeBlock>
          {segments.map((segment, i) =>
            typeof segment === 'string' ? (
              segment
            ) : 'k' in segment ? (
              <span key={i} className='text-brand'>
                {segment.k}
              </span>
            ) : (
              <span key={i} className='text-ok'>
                {segment.s}
              </span>
            )
          )}
        </CodeBlock>
      </div>
    </section>
  )
}
