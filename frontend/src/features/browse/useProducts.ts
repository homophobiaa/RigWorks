import { useMemo } from 'react'
import { useResource } from '../../hooks/useResource'
import { useBuilder } from '../builder/builderContext'
import { toSelectionInputs } from '../builder/model'
import { browseCatalog, type BrowseItem } from './browseApi'

/** The build as the browse endpoint takes it. Stable while the selections are. */
export function useBuildSelections() {
  const { draft } = useBuilder()
  const key = JSON.stringify(toSelectionInputs(draft))
  return useMemo(() => ({ key, build: JSON.parse(key) as ReturnType<typeof toSelectionInputs> }), [key])
}

/**
 * Named products with their fit against the current build, in the order asked
 * for. One request, repeated only when the build or the list changes.
 */
export function useProducts(ids: number[]) {
  const { key, build } = useBuildSelections()
  const wanted = ids.join(',')
  return useResource<BrowseItem[]>(`products:${wanted}|${key}`, async (signal) =>
    ids.length === 0 ? [] : (await browseCatalog({ ids, build }, signal)).items)
}
