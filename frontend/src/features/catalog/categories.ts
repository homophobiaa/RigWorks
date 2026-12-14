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
  /** Short code printed on the image plate. */
  code: string
}

/** Display metadata for every category the API can return, in build order. */
export const CATEGORIES: Record<ComponentCategory, CategoryInfo> = {
  Cpu: { label: 'Processors', singular: 'Processor', description: 'The chip that runs every instruction.', icon: Cpu, code: 'CPU' },
  Motherboard: { label: 'Motherboards', singular: 'Motherboard', description: 'The board every other part connects to.', icon: CircuitBoard, code: 'MB' },
  Memory: { label: 'Memory', singular: 'Memory kit', description: 'Short-term working space for running programs.', icon: MemoryStick, code: 'RAM' },
  Gpu: { label: 'Graphics cards', singular: 'Graphics card', description: 'Renders games, video and 3D work.', icon: Gpu, code: 'GPU' },
  Storage: { label: 'Storage', singular: 'Storage drive', description: 'Keeps the system, programs and files.', icon: HardDrive, code: 'SSD' },
  PowerSupply: { label: 'Power supplies', singular: 'Power supply', description: 'Feeds every part with stable power.', icon: Plug, code: 'PSU' },
  Case: { label: 'Cases', singular: 'Case', description: 'Houses the build and shapes its airflow.', icon: PcCase, code: 'CASE' },
  CpuCooler: { label: 'CPU coolers', singular: 'CPU cooler', description: 'Moves heat away from the processor.', icon: Fan, code: 'COOL' },
  CaseFan: { label: 'Case fans', singular: 'Case fan', description: 'Moves air through the case. Available individually and in packs.', icon: Fan, code: 'FAN' },
}

export const CATEGORY_ORDER = Object.keys(CATEGORIES) as ComponentCategory[]

/** Two-digit number of a category in build order, used by schematic callouts and slot lists. */
export const calloutNumber = (category: ComponentCategory) =>
  String(CATEGORY_ORDER.indexOf(category) + 1).padStart(2, '0')

export const isCategory = (value: string | null): value is ComponentCategory =>
  value !== null && value in CATEGORIES

/** A category name for the middle of a sentence: lower case, except a leading acronym ("CPU cooler"). */
export const inSentence = (name: string) => (/^[A-Z]{2}/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1))

/** The category as it appears in an address: power-supply, cpu-cooler. */
export const categorySlug = (category: ComponentCategory) => category.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
export const categoryFromSlug = (slug: string | undefined): ComponentCategory | null =>
  CATEGORY_ORDER.find((category) => categorySlug(category) === slug?.toLowerCase()) ?? null
/** The part browser for one slot of the build. */
export const slotPath = (category: ComponentCategory) => `/builder/parts/${categorySlug(category)}`
