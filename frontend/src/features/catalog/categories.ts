import { CircuitBoard, Cpu, Fan, Gpu, HardDrive, MemoryStick, PcCase, Plug, type LucideIcon } from 'lucide-react'
import type { components } from '../../services/api/schema'

export type ComponentCategory = components['schemas']['ComponentCategory']
export type CatalogItem = components['schemas']['CatalogItem']
export type CatalogPage = components['schemas']['CatalogPage']
export type ComponentSort = components['schemas']['ComponentSort']
export type BrandSummary = components['schemas']['BrandSummary']

interface CategoryInfo {
  /** Plural name for lists and navigation. */
  label: string
  /** Singular name for one part. */
  singular: string
  /** What the part does in a build, in one plain sentence. */
  description: string
  /** Neutral glyph used wherever a product image is unavailable. */
  icon: LucideIcon
}

/** Display metadata for every category the API can return, in build order. */
export const CATEGORIES: Record<ComponentCategory, CategoryInfo> = {
  Cpu: { label: 'Processors', singular: 'Processor', description: 'The chip that runs every instruction.', icon: Cpu },
  Motherboard: { label: 'Motherboards', singular: 'Motherboard', description: 'The board every other part connects to.', icon: CircuitBoard },
  Memory: { label: 'Memory', singular: 'Memory kit', description: 'Short-term working space for running programs.', icon: MemoryStick },
  Gpu: { label: 'Graphics cards', singular: 'Graphics card', description: 'Renders games, video and 3D work.', icon: Gpu },
  Storage: { label: 'Storage', singular: 'Storage drive', description: 'Keeps the system, programs and files.', icon: HardDrive },
  PowerSupply: { label: 'Power supplies', singular: 'Power supply', description: 'Feeds every part with stable power.', icon: Plug },
  Case: { label: 'Cases', singular: 'Case', description: 'Houses the build and shapes its airflow.', icon: PcCase },
  Cooling: { label: 'Cooling', singular: 'Cooler', description: 'Keeps temperatures in check under load.', icon: Fan },
}

export const CATEGORY_ORDER = Object.keys(CATEGORIES) as ComponentCategory[]

export const isCategory = (value: string | null): value is ComponentCategory =>
  value !== null && value in CATEGORIES
