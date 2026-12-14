import { motion } from 'motion/react'
import { Check, Plus, Repeat2, Trash2 } from 'lucide-react'
import { Button } from '../../components/Button/Button'
import { QuantityStepper } from '../../components/QuantityStepper/QuantityStepper'
import { useToast } from '../../components/Toast/toastContext'
import { motionTokens } from '../../lib/motion'
import { CATEGORIES, type CatalogItem, inSentence } from '../catalog/categories'
import { useBuilder } from './builderContext'
import { MAX_QUANTITY, allowsMultiple, quantityOf, selectionsIn, unitName } from './model'
import styles from './PartAction.module.css'

const { duration, easing } = motionTokens

interface PartActionProps {
  item: CatalogItem
  /** `row` is compact; `panel` spells the action out and offers removal. */
  size: 'row' | 'panel'
  /** Called after a part is selected for a slot that holds one. */
  onSelected?: (item: CatalogItem) => void
}

/**
 * The one control that puts a product in the build. A single slot selects or
 * replaces; a multiple slot adds, then counts retail units with a stepper.
 */
export function PartAction({ item, size, onSelected }: PartActionProps) {
  const { draft, add, setQuantity, remove } = useBuilder()
  const { notify } = useToast()
  const quantity = quantityOf(draft, item.id)
  const multiple = allowsMultiple(item.category)
  const occupied = !multiple && selectionsIn(draft, item.category).length > 0
  const singular = inSentence(CATEGORIES[item.category].singular)

  function select() {
    const result = add(item)
    if (result.kind === 'blocked') notify({ message: 'A build holds at most 256 different products. Remove one to add another.' })
    else if (!multiple) onSelected?.(item)
  }

  if (multiple && quantity > 0) {
    return (
      <span className={styles.counted}>
        <QuantityStepper
          value={quantity}
          min={0}
          max={MAX_QUANTITY}
          unit={unitName(item.category, quantity)}
          label={item.name}
          onChange={(value) => (value <= 0 ? remove(item.id) : setQuantity(item.id, value))}
        />
        {size === 'panel' && (
          <Button variant="quiet" icon={<Trash2 aria-hidden="true" />} onClick={() => remove(item.id)}>Remove</Button>
        )}
      </span>
    )
  }
  if (!multiple && quantity > 0) {
    return (
      <span className={styles.selected}>
        <motion.span
          className={styles.check}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1, transition: { duration: duration.short, ease: easing.productiveEnter } }}
        >
          <Check aria-hidden="true" />
        </motion.span>
        In your build
        {size === 'panel' && (
          <Button variant="quiet" icon={<Trash2 aria-hidden="true" />} onClick={() => remove(item.id)}>Remove</Button>
        )}
      </span>
    )
  }
  const label = size === 'row'
    ? (multiple ? 'Add' : occupied ? 'Replace' : 'Select')
    : multiple
      ? `Add this ${unitName(item.category)}`
      : occupied ? `Replace the selected ${singular}` : `Select this ${singular}`
  return (
    <Button
      variant={size === 'panel' ? 'primary' : 'secondary'}
      block={size === 'panel'}
      icon={multiple ? <Plus aria-hidden="true" /> : occupied ? <Repeat2 aria-hidden="true" /> : undefined}
      aria-label={size === 'row' ? `${label} ${item.name}` : undefined}
      onClick={select}
    >
      {label}
    </Button>
  )
}
