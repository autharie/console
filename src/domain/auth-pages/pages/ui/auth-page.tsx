import { cn } from '@/lib/utils'

import type { AuthTheme, BlockNode, VerticalAlign } from '../../types'
import { AuthBlock } from './auth-block'
import { useEditor } from './editor-context'
import { themeVariables } from './theme-variables'

type AuthPageProps = {
  tree: BlockNode[]
  theme: AuthTheme
  verticalAlign?: VerticalAlign
  hideErrors?: boolean
}

export function AuthPage({
  tree,
  theme,
  verticalAlign = 'center',
  hideErrors = false,
}: AuthPageProps) {
  const editor = useEditor()
  return (
    <div
      data-page
      className='flex min-w-0 flex-1 rounded-[10px] bg-[var(--pbg)] text-sm leading-[1.4] text-[var(--ptx)]'
      style={themeVariables(theme)}
    >
      <div
        data-nid={editor ? 'root' : undefined}
        data-ct={editor ? 'root' : undefined}
        data-dir={editor ? 'column' : undefined}
        className={cn(
          'relative flex min-w-0 flex-1 flex-col items-center gap-4 px-4 py-10 [&>[data-leaf]]:max-w-[440px]',
          verticalAlign === 'top' ? 'justify-start' : 'justify-center'
        )}
      >
        {tree.map((node) => (
          <AuthBlock key={node.id} node={node} hideErrors={hideErrors} />
        ))}
        {!tree.length && editor ? (
          <div className='w-full max-w-[440px] rounded-[10px] border-2 border-dashed border-border-strong bg-background px-4 py-12 text-center text-sm text-muted-foreground'>
            Drag a card or a block here, or pick a preset on the left.
          </div>
        ) : null}
      </div>
    </div>
  )
}

type ThumbProps = { tree: BlockNode[]; theme: AuthTheme; width: number; height: number }

export function AuthPageThumb({ tree, theme, width, height }: ThumbProps) {
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width='100%' className='block'>
      <foreignObject x={0} y={0} width={width} height={height}>
        <div className='pointer-events-none flex' style={{ width, height }}>
          <AuthPage tree={tree} theme={theme} hideErrors />
        </div>
      </foreignObject>
    </svg>
  )
}
