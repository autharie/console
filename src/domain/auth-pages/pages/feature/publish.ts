import { toast } from '@/components/mockup/layer'
import { messageOf } from '@/domain/branding/pages/feature/message'

import { PUBLISH_HOST } from '../../data/theme'

export function publishTheme(publish: () => Promise<unknown>) {
  publish()
    .then(() => toast(`Theme published to ${PUBLISH_HOST}`))
    .catch((error: unknown) => toast(messageOf(error)))
}
