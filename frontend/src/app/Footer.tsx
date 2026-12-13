import { Link } from 'react-router'
import { BrandLockup } from '../components/Brand/Brand'
import { CATEGORIES, CATEGORY_ORDER } from '../features/catalog/categories'
import { useSession } from '../features/auth/sessionContext'
import layout from './AppLayout.module.css'
import styles from './Footer.module.css'

export function Footer() {
  const { session } = useSession()
  return (
    <footer className={styles.footer}>
      <div className={`${layout.container} ${styles.grid}`}>
        <div className={styles.about}>
          <BrandLockup size={20} tagline />
          <p className={styles.blurb}>
            A PC configurator for choosing parts with the facts in front of you.
            RigWorks is not a store and sells nothing.
          </p>
        </div>
        <nav className={styles.column} aria-label="Catalog categories">
          <h2 className={styles.heading}>Catalog</h2>
          <ul className={styles.twoColumns}>
            {CATEGORY_ORDER.map((category) => (
              <li key={category}>
                <Link viewTransition className={styles.link} to={`/catalog?category=${category}`}>{CATEGORIES[category].label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav className={styles.column} aria-label="Product">
          <h2 className={styles.heading}>Product</h2>
          <ul>
            <li><Link viewTransition className={styles.link} to="/catalog">Browse all parts</Link></li>
            <li><Link viewTransition className={styles.link} to="/builder">Builder (in development)</Link></li>
          </ul>
        </nav>
        {session.status !== 'authenticated' && (
          <nav className={styles.column} aria-label="Account">
            <h2 className={styles.heading}>Account</h2>
            <ul>
              <li><Link viewTransition className={styles.link} to="/sign-in">Sign in</Link></li>
              <li><Link viewTransition className={styles.link} to="/register">Create account</Link></li>
            </ul>
          </nav>
        )}
      </div>
      <div className={`${layout.container} ${styles.legal}`}>
        <p>Diploma project · SoftUni Buditel, 2026–2027</p>
        <p>The current catalog is fictional sample data. Prices are in EUR.</p>
      </div>
    </footer>
  )
}
