export interface NavDestination {
  to: string
  label: string
}

/** Top-level destinations, shared by the top navigation, mobile menu and footer. */
export const DESTINATIONS: NavDestination[] = [
  { to: '/catalog', label: 'Catalog' },
  { to: '/builder', label: 'Builder' },
  { to: '/builds', label: 'My builds' },
]
