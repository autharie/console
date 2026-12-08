import { registerSheet } from '@/components/mockup/layer'

import { NewTemplateSheet, TemplateSheet } from './pages/feature/sheets/template-sheets'

registerSheet('newtemplate', () => <NewTemplateSheet />)
registerSheet('template', (id) => <TemplateSheet id={id} />)
