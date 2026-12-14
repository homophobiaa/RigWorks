import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { RouterProvider } from 'react-router'
import { ToastProvider } from './components/Toast/ToastProvider'
import { SessionProvider } from './features/auth/SessionProvider'
import { BuilderProvider } from './features/builder/BuilderProvider'
import { router } from './app/router'
import './styles/tokens.css'
import './styles/global.css'

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <SessionProvider>
          <BuilderProvider>
            <RouterProvider router={router} />
          </BuilderProvider>
        </SessionProvider>
      </ToastProvider>
    </MotionConfig>
  </StrictMode>,
)
