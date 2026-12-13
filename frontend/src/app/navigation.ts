export interface NavDestination {
  to: string
  label: string
  /** Shown as a badge when the destination describes a feature that is not built yet. */
  status?: string
}

/** Top-level destinations, shared by the top navigation, mobile menu and footer. */
export const DESTINATIONS: NavDestination[] = [
  { to: '/catalog', label: 'Catalog' },
  { to: '/builder', label: 'Builder', status: 'Soon' },
]
