import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '../../components/Button/Button'
import { Annotation } from '../../components/Showcase/Showcase'
import { formatCount } from '../../lib/format'
import { CATEGORIES, type CatalogItem, inSentence } from '../catalog/categories'
import { useBuilder } from './builderContext'
import { allowsMultiple, quantityOf, selectionsIn, unitName } from './model'
import { FitPreview, PartAction } from './PartPicker'
import styles from './BuildPanel.module.css'

/** The build controls on a part's own page: add, replace, count or remove, and how it fits. */
export function BuildPanel({ item }: { item: CatalogItem }) {
  const { draft, items } = useBuilder()
  const quantity = quantityOf(draft, item.id)
  const multiple = allowsMultiple(item.category)
  const current = !multiple ? selectionsIn(draft, item.category)[0] : undefined
  const singular = inSentence(CATEGORIES[item.category].singular)
  let text: string
  if (quantity > 0) text = multiple ? `${formatCount(quantity, unitName(item.category))} of this product in your build.` : `This is the ${singular} in your build.`
  else if (current) text = `Your build has ${items[current.componentId]?.name ?? `another ${singular}`} in this slot. Selecting this part replaces it.`
  else if (multiple) text = `A build can hold several ${inSentence(CATEGORIES[item.category].label)}. Add this one and set how many ${unitName(item.category, 2)}.`
  else text = `Your build has no ${singular} yet.`
  return (
    <section className={styles.panel} aria-labelledby="build-panel-title">
      <div className={styles.head}>
        <Annotation>Builder</Annotation>
        <h2 id="build-panel-title" className={styles.title}>{quantity > 0 ? 'In your build' : 'Add to your build'}</h2>
        <p>{text}</p>
      </div>
      <PartAction item={item} size="panel" />
      <FitPreview item={item} />
      <ButtonLink to="/builder" variant="quiet" iconAfter={<ArrowRight aria-hidden="true" />} className={styles.open}>
        Open the builder
      </ButtonLink>
    </section>
  )
}
