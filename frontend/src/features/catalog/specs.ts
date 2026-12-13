import { formatNumber, formatQuantity } from '../../lib/format'
import type { CatalogItem } from './categories'
import type { components } from '../../services/api/schema'

type MemoryGeneration = components['schemas']['MemoryGeneration']

export interface Spec {
  label: string
  /** Formatted value, or null when the catalog does not record it. */
  value: string | null
}

const text = (value: string | null) => value
const count = (value: number | null) => (value === null ? null : formatNumber(value))
const quantity = (value: number | null, unit: string) => (value === null ? null : formatQuantity(value, unit))
const watts = (value: number | null) => (value === null ? null : formatQuantity(value, 'W'))
const generation = (value: MemoryGeneration | null) => (value ? value.toUpperCase() : null)

/**
 * The typed specifications recorded for a part, in display order. Returns null
 * when the part's category has no specification block at all, which is
 * different from a block whose individual facts are unknown.
 */
export function specsFor(item: CatalogItem): Spec[] | null {
  if (item.cpu) {
    return [
      { label: 'Socket', value: text(item.cpu.socket) },
      { label: 'Cores', value: count(item.cpu.coreCount) },
      { label: 'Thermal design power', value: watts(item.cpu.thermalDesignPowerWatts) },
    ]
  }
  if (item.motherboard) {
    return [
      { label: 'Socket', value: text(item.motherboard.socket) },
      { label: 'Memory type', value: generation(item.motherboard.memoryGeneration) },
      { label: 'Memory slots', value: count(item.motherboard.memorySlots) },
      { label: 'Maximum memory', value: quantity(item.motherboard.maxMemoryGiB, 'GiB') },
    ]
  }
  if (item.memory) {
    return [
      { label: 'Type', value: generation(item.memory.generation) },
      { label: 'Modules', value: count(item.memory.moduleCount) },
      { label: 'Capacity per module', value: quantity(item.memory.capacityPerModuleGiB, 'GiB') },
      { label: 'Speed', value: quantity(item.memory.speedMTs, 'MT/s') },
    ]
  }
  return null
}
