import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { organisationPath } from '@/data/ids'
import { PageCreateOrganisation } from '../ui/page-create-organisation'

const slugOf = (name: string) =>
  name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

export default function PageCreateOrganisationFeature() {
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
