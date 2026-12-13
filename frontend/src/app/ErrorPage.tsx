import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import { CircleAlert } from 'lucide-react'
import { BrandLockup } from '../components/Brand/Brand'
import { Button } from '../components/Button/Button'
import { StateMessage } from '../components/StateMessage/StateMessage'
import layout from './AppLayout.module.css'
import styles from './ErrorPage.module.css'

/** Last-resort screen for an unexpected rendering error anywhere in the app. */
export function ErrorPage() {
  const error = useRouteError()
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <div className={`${layout.container} ${styles.page}`}>
      <a href="/" aria-label="RigWorks home"><BrandLockup size={19} /></a>
      <StateMessage
        alert
        icon={<CircleAlert />}
        title="RigWorks ran into a problem"
        action={
          <>
            <Button variant="secondary" onClick={() => window.location.reload()}>Reload the page</Button>
            <Button variant="quiet" onClick={() => window.location.assign('/')}>Go to the home page</Button>
          </>
        }
      >
        This page could not be shown because of an unexpected error. Reloading usually fixes it.
      </StateMessage>
    </div>
  )
}
