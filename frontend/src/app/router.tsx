import { createBrowserRouter } from 'react-router'
import { AppLayout } from './AppLayout'
import { ErrorPage } from './ErrorPage'
import { HomePage } from '../pages/HomePage'
import { BuilderPage } from '../features/builder/BuilderPage'
import { BuildReviewPage } from '../features/builder/BuildReviewPage'
import { BuildsPage } from '../features/builder/BuildsPage'
import { PartBrowserPage } from '../features/builder/PartBrowserPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { CatalogPage } from '../features/catalog/CatalogPage'
import { PartDetailPage } from '../features/catalog/PartDetailPage'
import { SignInPage } from '../features/auth/SignInPage'
import { RegisterPage } from '../features/auth/RegisterPage'

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/catalog', element: <CatalogPage /> },
      { path: '/catalog/:id', element: <PartDetailPage /> },
      { path: '/builder', element: <BuilderPage /> },
      { path: '/builder/parts/:category', element: <PartBrowserPage /> },
      { path: '/builder/review', element: <BuildReviewPage /> },
      { path: '/builds', element: <BuildsPage /> },
      { path: '/sign-in', element: <SignInPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
