import { Check, Plus, Repeat2 } from 'lucide-react'
import { useToast } from '../../components/Toast/toastContext'
import { formatCount } from '../../lib/format'
import { CATEGORIES, type CatalogItem, inSentence } from '../catalog/categories'
import { useBuilder } from './builderContext'
import { allowsMultiple, quantityOf, selectionsIn, unitName } from './model'
import styles from './AddToBuildButton.module.css'

/**
 * Compact build action for a catalog card. A single slot toggles the part in
 * and out; a multiple slot adds one more unit each time.
 */
export function AddToBuildButton({ item }: { item: CatalogItem }) {
  const { draft, add, remove } = useBuilder()
  const { notify } = useToast()
  const quantity = quantityOf(draft, item.id)
  const multiple = allowsMultiple(item.category)
  const occupied = !multiple && selectionsIn(draft, item.category).length > 0
  const singular = inSentence(CATEGORIES[item.category].singular)
  const unit = unitName(item.category)

  function act() {
    if (!multiple && quantity > 0) {
      remove(item.id)
      notify({ message: `${item.name} was removed from your build.` })
      return
    }
    const result = add(item)
    if (result.kind === 'blocked') notify({ message: 'A build holds at most 256 different products. Remove one to add another.' })
    else if (result.kind === 'replaced') notify({ message: `${item.name} replaced ${result.previous?.name ?? `the selected ${singular}`} in your build.`, tone: 'success' })
    else if (result.kind === 'increased') notify({ message: `${formatCount(result.quantity, unitName(item.category))} of ${item.name} in your build.`, tone: 'success' })
    else notify({ message: `${item.name} was added to your build.`, tone: 'success' })
  }

  const inBuild = quantity > 0
  const label = inBuild
    ? multiple ? `${quantity} in build` : 'In build'
    : occupied ? 'Replace' : 'Add'
  const describe = inBuild
    ? multiple ? `Add another ${unit} of ${item.name}. ${formatCount(quantity, unit)} in your build.` : `Remove ${item.name} from your build`
    : occupied ? `Replace the selected ${singular} with ${item.name}` : `Add ${item.name} to your build`
  return (
    <button
      type="button"
      className={styles.button}
      data-selected={inBuild || undefined}
      aria-pressed={multiple ? undefined : inBuild}
      aria-label={describe}
      title={describe}
      onClick={act}
    >
      {inBuild ? <Check aria-hidden="true" /> : occupied ? <Repeat2 aria-hidden="true" /> : <Plus aria-hidden="true" />}
      {label}
    </button>
  )
}
