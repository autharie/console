import { createElement } from 'react'

import { registerSheet } from '@/components/mockup/layer'

import { NewDomainSheet } from './pages/feature/new-domain-sheet'

registerSheet('newdomain', () => createElement(NewDomainSheet))
