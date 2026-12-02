import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { PageCreateOrganisation } from '@/domain/organisations/pages/ui/page-create-organisation'
import { organisationPath } from '@/data/ids'

const slugOf = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export function CreateOrganisationPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [touched, setTouched] = useState(false)

  return (
    <PageCreateOrganisation
      name={name}
      slug={slug}
      onNameChange={(value) => {
        setName(value)
        if (!touched) setSlug(slugOf(value))
      }}
      onSlugChange={(value) => {
        setTouched(true)
        setSlug(value)
      }}
      onSubmit={() => void navigate({ to: organisationPath() })}
    />
  )
}
