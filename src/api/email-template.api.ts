import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import * as db from './mock/email-template.db'

export const emailTemplateKeys = {
  all: ['email-templates'] as const,
  list: ['email-templates', 'list'] as const,
}

export const useEmailTemplates = () =>
  useQuery({ queryKey: emailTemplateKeys.list, queryFn: db.listEmailTemplates })

export function useSaveEmailTemplate() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: db.saveEmailTemplate,
    onSuccess: () => client.invalidateQueries({ queryKey: emailTemplateKeys.all }),
  })
}
