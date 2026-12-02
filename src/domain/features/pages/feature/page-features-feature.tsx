import { useGetFeatureViews, useSetFeatureDefault } from '@/api/feature.api'
import { PageFeatures } from '../ui/page-features'

export default function PageFeaturesFeature() {
  const features = useGetFeatureViews()
  const setDefault = useSetFeatureDefault()

  return (
    <PageFeatures
      features={features.data ?? []}
      isLoading={features.isLoading}
      canChange
      pending={setDefault.isPending ? setDefault.variables?.feature : undefined}
      onToggle={(feature, enabled) => setDefault.mutate({ feature, enabled })}
    />
  )
}
