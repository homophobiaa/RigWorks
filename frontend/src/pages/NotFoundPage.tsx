import { Compass } from 'lucide-react'
import { ButtonLink } from '../components/Button/Button'
import { StateMessage } from '../components/StateMessage/StateMessage'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import layout from '../app/AppLayout.module.css'

export function NotFoundPage() {
  useDocumentTitle('Page not found')
  return (
    <div className={layout.container} style={{ paddingTop: 'var(--spacing-xxl)' }}>
      <StateMessage
        icon={<Compass />}
        title="Page not found"
        action={
          <>
            <ButtonLink to="/" variant="secondary">Go to the home page</ButtonLink>
            <ButtonLink to="/catalog" variant="quiet">Browse the catalog</ButtonLink>
          </>
        }
      >
        There is nothing at this address. The link may be out of date.
      </StateMessage>
    </div>
  )
}
