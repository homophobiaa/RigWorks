import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useInView } from 'motion/react'
import { calloutNumber, CATEGORIES, type ComponentCategory } from '../../features/catalog/categories'
import styles from './RigSchematic.module.css'

// Processor centre: the cooler ring and its fan turn around this point.
const CX = 190
const CY = 165
const polar = (radius: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180
  return `${(CX + radius * Math.cos(angle)).toFixed(1)} ${(CY + radius * Math.sin(angle)).toFixed(1)}`
}
const BLADES = Array.from({ length: 7 }, (_, blade) => {
  const start = (blade * 360) / 7
  return `M${polar(61, start)} Q${polar(70, start + 8)} ${polar(75, start + 26)}`
})

interface Balloon {
  /** Balloon centre. */
  x: number
  y: number
  /** Where the leader line meets the part. */
  toX: number
  toY: number
}

const BALLOONS: Record<ComponentCategory, Balloon> = {
  Cpu: { x: 15, y: 165, toX: 155, toY: 165 },
  Motherboard: { x: 15, y: 250, toX: 70, toY: 250 },
  Memory: { x: 323, y: 15, toX: 323, toY: 100 },
  Gpu: { x: 15, y: 324, toX: 78, toY: 324 },
  Storage: { x: 15, y: 387, toX: 110, toY: 387 },
  PowerSupply: { x: 585, y: 435, toX: 550, toY: 435 },
  Case: { x: 585, y: 120, toX: 570, toY: 120 },
  CaseFan: { x: 585, y: 180, toX: 530, toY: 180 },
  CpuCooler: { x: 190, y: 15, toX: 190, toY: 87 },
}

// Drawing order: structure first, then parts, then traces (see Schematic draw).
const DRAW_ORDER: Record<ComponentCategory, number> = {
  Case: 0, Motherboard: 1, Cpu: 2, CpuCooler: 3, CaseFan: 3, Memory: 3, Gpu: 4, Storage: 4, PowerSupply: 5,
}
const step = (order: number) => ({ '--step': order }) as CSSProperties

export type SchematicTone = 'danger' | 'warning'

interface RigSchematicProps {
  /** The highlighted part. Hover and keyboard focus both set it. */
  active: ComponentCategory | null
  onActiveChange: (category: ComponentCategory) => void
  className?: string
  /**
   * Build mode, for application surfaces: each part is a button that reports
   * `onSelect`, parts light up as their slot is filled, and the drawing has no
   * entrance or ambient motion. Without it the drawing is the showcase version,
   * whose parts link to the catalog.
   */
  build?: {
    filled: Partial<Record<ComponentCategory, boolean>>
    /** Slots whose part is named by a conflict or a warning. */
    tones: Partial<Record<ComponentCategory, SchematicTone>>
    onSelect: (category: ComponentCategory) => void
  }
}

/**
 * The signature illustration: a top-down line drawing of an open PC. It is a
 * generic diagram, not a product. Every part is interactive, so the drawing
 * doubles as navigation: links to the catalog on showcase pages, slot buttons
 * in the builder.
 */
export function RigSchematic({ active, onActiveChange, className, build }: RigSchematicProps) {
  const ref = useRef<SVGSVGElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.3 })
  const visible = useInView(ref)
  const drawn = build ? true : inView

  // A plain function, not a component: its output keeps a stable identity across renders.
  const part = (id: ComponentCategory, children: ReactNode) => {
    const balloon = BALLOONS[id]
    const horizontal = balloon.y === balloon.toY
    const sign = horizontal ? Math.sign(balloon.toX - balloon.x) : Math.sign(balloon.toY - balloon.y)
    const lead = horizontal
      ? `M${balloon.x + sign * 12} ${balloon.y}H${balloon.toX}`
      : `M${balloon.x} ${balloon.y + sign * 12}V${balloon.toY}`
    const callout = (
      <g className={styles.callout}>
        <path className={styles.leader} d={lead} />
        <circle className={styles.balloon} cx={balloon.x} cy={balloon.y} r="12" />
        <text className={styles.number} x={balloon.x} y={balloon.y} textAnchor="middle" dominantBaseline="central">
          {calloutNumber(id)}
        </text>
      </g>
    )
    if (build) {
      const filled = build.filled[id] === true
      const tone = build.tones[id]
      const state = tone === 'danger' ? 'has a conflict' : tone === 'warning' ? 'has a warning' : filled ? 'selected' : 'empty'
      return (
        <g
          key={id}
          role="button"
          tabIndex={0}
          className={styles.part}
          data-active={active === id}
          data-part={id}
          data-filled={filled}
          data-tone={tone}
          aria-label={`${CATEGORIES[id].label}: ${state}. Open this slot.`}
          onPointerEnter={() => onActiveChange(id)}
          onFocus={() => onActiveChange(id)}
          onClick={() => build.onSelect(id)}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            build.onSelect(id)
          }}
        >
          {children}
          {callout}
        </g>
      )
    }
    return (
      <Link
        key={id}
        to={`/catalog?category=${id}`}
        viewTransition
        className={styles.part}
        data-active={active === id}
        data-part={id}
        aria-label={`${CATEGORIES[id].label}: browse in the catalog`}
        style={step(DRAW_ORDER[id])}
        onPointerEnter={() => onActiveChange(id)}
        onFocus={() => onActiveChange(id)}
      >
        {children}
        {callout}
      </Link>
    )
  }

  // Every drawn stroke shares pathLength 1, so one dash offset draws any of them.
  const stroke = { className: styles.stroke, pathLength: 1 }
  const body = { className: `${styles.stroke} ${styles.body}`, pathLength: 1 }

  return (
    <svg
      ref={ref}
      className={`${styles.schematic} ${className ?? ''}`}
      viewBox="0 0 600 520"
      role="group"
      aria-label={build
        ? 'Schematic of your build. Each part opens its slot.'
        : 'Schematic of a desktop PC. Each part links to its catalog category.'}
      data-mode={build ? 'build' : 'showcase'}
      data-drawn={drawn}
      data-visible={visible && !build}
    >
      {part('Case', <>
        <rect {...body} x="30" y="30" width="540" height="460" rx="12" />
        <path {...stroke} d="M444 48v18M456 48v18M468 48v18M480 48v18M492 48v18M504 48v18" />
        <path {...stroke} d="M60 490v8h36v-8M504 490v8h36v-8" />
      </>)}

      {part('Motherboard', <>
        <rect {...body} x="70" y="70" width="310" height="350" rx="6" />
        <circle {...stroke} cx="84" cy="84" r="3" />
        <circle {...stroke} cx="366" cy="84" r="3" />
        <circle {...stroke} cx="84" cy="406" r="3" />
        <circle {...stroke} cx="366" cy="406" r="3" />
        <rect {...stroke} x="300" y="372" width="34" height="34" rx="3" />
        <rect {...stroke} x="364" y="246" width="10" height="38" rx="1" />
      </>)}

      {/* Traces sit under the parts they connect. */}
      <g className={styles.traces} style={step(6)}>
        <path {...stroke} d="M225 150H292M225 165H292M225 180H292" />
        <path {...stroke} d="M190 200V292" />
        <path {...stroke} d="M205 200V262H317V372" />
        <path {...stroke} d="M300 389H230" />
        <path {...stroke} d="M470 396V258H374" />
        <path {...stroke} d="M450 396V276H407V286" />
        {!build && <>
          <path className={styles.pulse} pathLength={100} d="M470 396V258H374" />
          <path className={styles.pulse} pathLength={100} d="M205 200V262H317V372" style={{ animationDelay: 'calc(var(--motion-duration-signal) / -3)' }} />
          <path className={styles.pulse} pathLength={100} d="M225 165H292" style={{ animationDelay: 'calc(var(--motion-duration-signal) / -1.5)' }} />
        </>}
      </g>

      {part('Memory', <>
        {[292, 310, 328, 346].map((x) => <rect key={x} {...body} x={x} y="100" width="9" height="130" rx="2" />)}
      </>)}

      {part('Storage', <>
        <rect {...body} x="110" y="376" width="120" height="22" rx="3" />
        <rect {...stroke} x="120" y="381" width="40" height="12" rx="1" />
        <circle {...stroke} cx="221" cy="387" r="3" />
      </>)}

      {part('Cpu', <>
        <rect {...body} x="155" y="130" width="70" height="70" rx="3" />
        <path {...stroke} d="M163 138h54v54h-54z" />
        <rect className={styles.core} x="178" y="153" width="24" height="24" rx="2" />
      </>)}

      {part('CpuCooler', <>
        <circle className={styles.hit} cx={CX} cy={CY} r="68" />
        <circle {...stroke} cx={CX} cy={CY} r="58" />
        <circle {...stroke} cx={CX} cy={CY} r="78" />
        <g className={styles.fan}>
          {BLADES.map((blade) => <path key={blade} {...stroke} d={blade} />)}
        </g>
      </>)}

      {part('Gpu', <>
        <rect {...body} x="86" y="292" width="350" height="64" rx="5" />
        <rect {...stroke} x="78" y="288" width="8" height="72" rx="1" />
        <circle {...stroke} cx="170" cy="324" r="23" />
        <circle {...stroke} cx="170" cy="324" r="5" />
        <circle {...stroke} cx="260" cy="324" r="23" />
        <circle {...stroke} cx="260" cy="324" r="5" />
        <path {...stroke} d="M322 306v36M340 306v36M358 306v36M376 306v36" />
        <rect {...stroke} x="396" y="286" width="22" height="6" rx="1" />
      </>)}

      {part('CaseFan', <>
        <rect {...body} x="430" y="130" width="100" height="100" rx="6" />
        <circle {...stroke} cx="480" cy="180" r="44" />
        <circle {...stroke} cx="480" cy="180" r="10" />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <path key={angle} {...stroke} transform={`rotate(${angle} 480 180)`} d="M480 170Q462 155 480 140Q496 156 486 172" />
        ))}
      </>)}
      {part('PowerSupply', <>
        <rect {...body} x="420" y="396" width="130" height="78" rx="5" />
        <circle {...stroke} cx="485" cy="435" r="27" />
        <circle {...stroke} cx="485" cy="435" r="17" />
        <circle {...stroke} cx="485" cy="435" r="6" />
        <path {...stroke} d="M430 406v58" />
      </>)}
    </svg>
  )
}
