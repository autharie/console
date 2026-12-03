import { toast } from '@/components/mockup/layer'

import { errorMessage } from '../../lib/error-message'

export const toastError = (error: unknown) => toast(errorMessage(error))
