import { useEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router'
import { TopNav } from './TopNav'
import { Footer } from './Footer'
import styles from './AppLayout.module.css'

/** Permanent shell: navigation and footer stay put while page content swaps. */
export function AppLayout() {
  const location = useLocation()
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
        {/* Keyed by path so each page plays its entrance; links run it as a view transition. */}
        <div key={location.pathname} className={styles.page}>
          <Outlet />
        </div>
      </main>
      <Footer />
      {/*
        Every freshly loaded document starts with the history key "default". Keyed by that
        alone, typing a new address into the same tab would restore the scroll offset of the
        page it replaced; the path keeps a reload's position without leaking it across pages.
      */}
      <ScrollRestoration getKey={(location) => (location.key === 'default' ? `${location.pathname}${location.search}` : location.key)} />
    </>
  )
}
