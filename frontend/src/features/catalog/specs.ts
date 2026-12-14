import { formatNumber, formatQuantity } from '../../lib/format'
import type { CatalogItem } from './categories'
import type { components } from '../../services/api/schema'

type MemoryGeneration = components['schemas']['MemoryGeneration']

export interface Spec {
  label: string
  /** Formatted value, or null when the catalog does not record it. */
  value: string | null
  /** Shown on catalog cards, in this order, when recorded. */
  card?: boolean
}

const TIMES = String.fromCharCode(0xd7)

const text = (value: string | null | undefined) => value?.trim() || null
const count = (value: number | null | undefined) => (value == null ? null : formatNumber(value))
const quantity = (value: number | null | undefined, unit: string) => (value == null ? null : formatQuantity(value, unit))
const list = (values: string[] | null | undefined) => (values && values.length > 0 ? values.join(', ') : null)
const generation = (value: MemoryGeneration | null | undefined) => (value ? value.toUpperCase() : null)
/** Drive capacity in decimal units: 1 TB is 1,000 GB. */
const capacity = (gigabytes: number | null) =>
  gigabytes === null ? null : gigabytes >= 1000 ? formatQuantity(gigabytes / 1000, 'TB') : formatQuantity(gigabytes, 'GB')
const kit = (modules: number | null, perModule: number | null) =>
  modules === null || perModule === null ? null : `${formatNumber(modules)} ${TIMES} ${formatQuantity(perModule, 'GiB')}`

/**
 * The typed specifications recorded for a part, in display order. Returns null
 * when the part has no specification block at all, which is different from a
 * block whose individual facts are unknown.
 */
export function specsFor(item: CatalogItem): Spec[] | null {
  if (item.cpu) {
    const spec = item.cpu
    return [
      { label: 'Socket', value: text(spec.socket), card: true },
      { label: 'Cores', value: count(spec.coreCount), card: true },
      { label: 'Thermal design power', value: quantity(spec.thermalDesignPowerWatts, 'W'), card: true },
    ]
  }
  if (item.motherboard) {
    const spec = item.motherboard
    return [
      { label: 'Socket', value: text(spec.socket), card: true },
      { label: 'Form factor', value: text(spec.formFactor), card: true },
      { label: 'Memory type', value: generation(spec.memoryGeneration), card: true },
      { label: 'Memory slots', value: count(spec.memorySlots) },
      { label: 'Maximum memory', value: quantity(spec.maxMemoryGiB, 'GiB') },
    ]
  }
  if (item.memory) {
    const spec = item.memory
    return [
      { label: 'Type', value: generation(spec.generation), card: true },
      { label: 'Kit', value: kit(spec.moduleCount, spec.capacityPerModuleGiB), card: true },
      { label: 'Speed', value: quantity(spec.speedMTs, 'MT/s'), card: true },
      { label: 'Modules', value: count(spec.moduleCount) },
      { label: 'Capacity per module', value: quantity(spec.capacityPerModuleGiB, 'GiB') },
      { label: 'CAS latency', value: count(spec.casLatency) },
    ]
  }
  if (item.gpu) {
    const spec = item.gpu
    return [
      { label: 'Chipset', value: text(spec.chipset), card: true },
      { label: 'Memory', value: quantity(spec.memoryGB, 'GB'), card: true },
      { label: 'Length', value: quantity(spec.lengthMm, 'mm'), card: true },
      { label: 'Reference board power', value: quantity(spec.referenceBoardPowerWatts, 'W') },
    ]
  }
  if (item.storage) {
    const spec = item.storage
    return [
      { label: 'Capacity', value: capacity(spec.capacityGB), card: true },
      { label: 'Type', value: text(spec.driveType), card: true },
      { label: 'Interface', value: text(spec.interface), card: true },
      { label: 'Form factor', value: text(spec.formFactor) },
      // Spindle speed only applies to hard drives, so it is listed only when recorded.
      ...(spec.spindleRpm === null ? [] : [{ label: 'Spindle speed', value: quantity(spec.spindleRpm, 'RPM') }]),
    ]
  }
  if (item.powerSupply) {
    const spec = item.powerSupply
    return [
      { label: 'Rated wattage', value: quantity(spec.wattageWatts, 'W'), card: true },
      { label: 'Efficiency', value: text(spec.efficiency), card: true },
      { label: 'Modularity', value: text(spec.modularity), card: true },
      { label: 'Form factor', value: text(spec.formFactor) },
      { label: 'PCIe 6+2-pin connectors', value: count(spec.pcieSixPlusTwoPinCount) },
      { label: 'PCIe 16-pin connectors', value: count(spec.pcieSixteenPinCount) },
    ]
  }
  if (item.case) {
    const spec = item.case
    return [
      { label: 'Type', value: text(spec.caseType), card: true },
      { label: 'Graphics card clearance', value: quantity(spec.maxGpuLengthMm, 'mm'), card: true },
      { label: 'Cooler clearance', value: quantity(spec.maxCpuCoolerHeightMm, 'mm'), card: true },
      { label: 'Motherboard form factors', value: list(spec.motherboardFormFactors) },
      { label: 'Power supply clearance', value: quantity(spec.maxPsuLengthMm, 'mm') },
      { label: 'Front radiator, up to', value: quantity(spec.maxFrontRadiatorMm, 'mm') },
      { label: 'Top radiator, up to', value: quantity(spec.maxTopRadiatorMm, 'mm') },
    ]
  }
  if (item.cooling) {
    const spec = item.cooling
    if (item.category === 'CaseFan') return [
      { label: 'Size', value: quantity(spec.sizeMm, 'mm'), card: true },
      { label: 'Fans per pack', value: count(spec.fansPerPack ?? 1), card: true },
      { label: 'Maximum speed', value: quantity(spec.maxFanRpm, 'RPM'), card: true },
      { label: 'Thickness', value: quantity(spec.thicknessMm, 'mm') },
      { label: 'Airflow', value: quantity(spec.airflowCfm, 'CFM') },
      { label: 'Static pressure', value: quantity(spec.staticPressureMmH2O, 'mm H₂O') },
      { label: 'Noise', value: quantity(spec.noiseDbA, 'dB(A)') ?? quantity(spec.noiseSone, 'sone') },
      { label: 'Connector', value: text(spec.connector) },
      { label: 'Power per fan', value: quantity(spec.fanPowerWatts, 'W') },
      { label: 'Lighting', value: text(spec.lighting) },
    ]
    return [
      { label: 'Radiator size', value: quantity(spec.radiatorSizeMm, 'mm'), card: true },
      { label: 'Height', value: quantity(spec.heightMm, 'mm'), card: true },
      { label: 'Maximum fan speed', value: quantity(spec.maxFanRpm, 'RPM'), card: true },
      { label: 'Supported sockets', value: list(spec.supportedSockets) },
    ]
  }
  return null
}

/** Up to three recorded facts for a catalog card. */
export const cardSpecsFor = (item: CatalogItem) =>
  specsFor(item)?.filter((spec) => spec.card && spec.value !== null).slice(0, 3) ?? []

/**
 * How to read a category's figures. These are limits of the data, stated so a
 * figure is not mistaken for something it does not measure.
 */
export function specNotesFor(item: CatalogItem): string[] {
  const notes: string[] = []
  if (item.cpu) notes.push('Thermal design power is a cooling guideline, not a measured power draw.')
  if (item.gpu) notes.push('Reference board power is the chipset’s reference figure. This card’s own draw can differ, and it is not a system estimate.')
  if (item.storage) notes.push('Capacity uses decimal units: 1 TB is 1,000 GB.')
  if (item.powerSupply) notes.push('Rated wattage is the supply’s rating, not a predicted system draw. Connector counts are reported plug types and do not establish cable availability or power limits.')
  if (item.case) {
    if (item.case.clearanceNote) notes.push(item.case.clearanceNote)
    notes.push('Clearances can change with layout, fan positions and drive cages.')
  }
  if (item.category === 'CpuCooler') notes.push('Socket support can depend on mounting kits, and the list may be incomplete.')
  return notes
}
