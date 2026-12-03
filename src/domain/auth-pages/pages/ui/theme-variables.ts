import type { CSSProperties } from 'react'

import { fontCss } from '../../data/theme'
import { clampNumber, colourOr } from '../../model/values'
import type { AuthTheme } from '../../types'

export const themeVariables = (theme: AuthTheme): CSSProperties =>
  ({
    '--pc': colourOr(theme.c, '#5B3CE6'),
    '--pbg': colourOr(theme.bg, '#F4F2F5'),
    '--pcard': colourOr(theme.card, '#FFFFFF'),
    '--ptx': colourOr(theme.text, '#221F27'),
    '--pr': `${clampNumber(theme.radius, 12, 0, 28)}px`,
    fontFamily: fontCss(theme.font),
  }) as CSSProperties
