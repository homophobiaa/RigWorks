import { ArrowRight } from 'lucide-react'
import { ButtonLink } from '../../components/Button/Button'
import { Annotation } from '../../components/Showcase/Showcase'
import { Skeleton } from '../../components/Skeleton/Skeleton'
import { formatCount } from '../../lib/format'
import { FitChecks, FitLine } from '../browse/Fit'
import { useProducts } from '../browse/useProducts'
import { CATEGORIES, type CatalogItem, inSentence, slotPath } from '../catalog/categories'
import { useBuilder } from './builderContext'
import { allowsMultiple, hasContent, quantityOf, selectionsIn, unitName } from './model'
import { PartAction } from './PartAction'
import styles from './BuildPanel.module.css'

/** How this part fits the build in progress, from the same server checks the browser uses. */
function Fit({ item }: { item: CatalogItem }) {
  const { draft } = useBuilder()
  const products = useProducts([item.id])
  const fit = products.data?.find((entry) => entry.component.id === item.id)?.fit ?? null
  if (!hasContent(draft) || draft.selections.length === 0) return null
  if (!products.data && products.status === 'loading') return <Skeleton height="44px" />
  if (products.status === 'error' && !fit) return <p className={styles.note}>The fit with your build could not be checked just now.</p>
  if (!fit || fit.status === 'NotChecked') {
    return <p className={styles.note}>Nothing in your build limits this part yet. Checks run as soon as the parts they compare are selected.</p>
  }
  return (
    <div className={styles.fit} aria-live="polite">
      <FitLine fit={fit} />
      <FitChecks fit={fit} />
    </div>
  )
}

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
      <Fit item={item} />
      <div className={styles.links}>
        <ButtonLink to="/builder" variant="quiet" iconAfter={<ArrowRight aria-hidden="true" />}>Open the build</ButtonLink>
        <ButtonLink to={slotPath(item.category)} variant="quiet">Other {inSentence(CATEGORIES[item.category].label)} for it</ButtonLink>
      </div>
    </section>
  )
}
