import { useEffect, useRef } from 'react'
import { ScrollRestoration, useLocation, useOutlet } from 'react-router'
import { AnimatePresence, motion } from 'motion/react'
import { motionTokens } from '../lib/motion'
import { TopNav } from './TopNav'
import { Footer } from './Footer'
import styles from './AppLayout.module.css'

const { duration, easing } = motionTokens

/** Permanent shell: navigation and footer stay put while page content swaps. */
export function AppLayout() {
  const location = useLocation()
  const outlet = useOutlet()
  const mainRef = useRef<HTMLElement>(null)
  const firstRender = useRef(true)

  // Move keyboard and screen-reader focus to the new page after navigation.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    mainRef.current?.focus({ preventScroll: true })
  }, [location.pathname])

  return (
    <>
      <a className={styles.skip} href="#main">Skip to content</a>
      <TopNav />
      <main id="main" ref={mainRef} tabIndex={-1} className={styles.main}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            className={styles.page}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: duration.standard, ease: easing.productiveStandard } }}
            exit={{ opacity: 0, transition: { duration: duration.quick, ease: easing.productiveStandard } }}
          >
            {outlet}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <ScrollRestoration />
    </>
  )
}
