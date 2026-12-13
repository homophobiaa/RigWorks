import type { CSSProperties } from 'react'
import styles from './Skeleton.module.css'

interface SkeletonProps {
  width?: string
  height?: string
  radius?: 'sm' | 'md' | 'lg'
}

/** Static neutral placeholder that matches the final layout. Hidden from assistive tech. */
export function Skeleton({ width = '100%', height = '1em', radius = 'sm' }: SkeletonProps) {
  return <span className={`${styles.skeleton} ${styles[radius]}`} style={{ width, height } as CSSProperties} aria-hidden='true' />
}
