import { useState } from 'react'
import { PageFeatures } from '@/domain/features/pages/ui/page-features'
import type { Feature } from '@/domain/features/types/feature'
import { setFeatureDefault, useFeatureViews } from './platform-store'

export function PlatformFeaturesPage() {
  const features = useFeatureViews()
  const [pending, setPending] = useState<Feature>()

  const toggle = (feature: Feature, enabled: boolean) => {
    setPending(feature)

    window.setTimeout(() => {
      setFeatureDefault(feature, enabled)
      setPending(undefined)
    }, 350)
  }

  return (
    <PageFeatures
      features={features}
      isLoading={false}
      canChange
      pending={pending}
      onToggle={toggle}
    />
  )
}
