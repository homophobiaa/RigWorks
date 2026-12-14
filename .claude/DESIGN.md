---
version: "2.4"
name: RigWorks
status: "Project-specific design system, synthesized from public design analyses"
description: >-
  A dark, precise PC-configurator interface with a lime-green brand accent
  ("Build a rig that works."). Linear supplies the structural foundation:
  layered dark surfaces, tight typography, hairline dividers and spacing rhythm. Raycast contributes compact, fast
  application controls and command-palette interaction patterns. Framer
  contributes atmospheric showcase treatment. RigWorks motion uses the
  productive/expressive distinction and timing/easing tokens from IBM Carbon.
  Since v2.1, showcase surfaces carry a schematic, engineering-drawing identity
  with expressive motion; application surfaces stay productive.
sources:
  linear: "https://getdesign.md/linear.app/design-md"
  raycast: "https://getdesign.md/raycast/design-md"
  framer: "https://getdesign.md/framer/design-md"
  carbon-motion: "https://www.carbondesignsystem.com/building-blocks/foundations/motion/overview"
  reduced-motion: "https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion"
  animation-performance: "https://web.dev/articles/animations-guide"
colors:
  # Brand: lime. Identity, primary action, selection, focus. Never status.
  primary: "#a3e635"              # 12.1:1 as text on surface-1; fills always carry on-primary text
  primary-hover: "#bdf26a"        # on-primary text 14.87:1
  primary-pressed: "#86c21f"      # on-primary text 9.02:1; a visible 1.43:1 step below primary
  on-primary: "#0b0d12"           # text/icons on lime fills (12.89:1); white on lime fails (1.37:1)
  primary-tint: "rgba(163, 230, 53, 0.10)"  # rare selected-row wash; ink on it 13.5:1
  primary-on-light: "#3f6212"     # "Works" on light backgrounds only (7.08:1 on white)
  link: "#a3e635"
  focus-ring: "#a3e635"           # 11.4:1 or better on every surface
  # Neutrals: cool graphite ladder
  ink: "#f4f4f5"
  ink-muted: "#c9cdd5"
  ink-subtle: "#8b919d"           # 4.97:1 or better up to surface-3
  ink-tertiary: "#646b79"         # decorative/disabled only
  canvas: "#0b0d12"
  surface-1: "#12151b"
  surface-2: "#181b23"
  surface-3: "#1f232c"
  hairline: "#272c36"             # dividers, card edges (decorative)
  hairline-strong: "#363c48"      # hover/elevated edges
  control-border: "#6b7280"       # edges that identify form controls: 3.25:1 or better on every surface
  inverse-surface: "#f4f4f5"
  inverse-surface-hover: "#e2e3e6"
  inverse-surface-pressed: "#cfd1d6"  # inverse-ink on it: 12.7:1
  inverse-ink: "#0b0d12"
  # Semantic status: verdicts only. Hues chosen to stay apart from lime (see Colors)
  semantic-success: "#34d399"
  semantic-warning: "#fb923c"
  semantic-danger: "#f87171"
  semantic-info: "#60a5fa"
  semantic-success-tint: "rgba(52, 211, 153, 0.14)"
  semantic-warning-tint: "rgba(251, 146, 60, 0.14)"
  semantic-danger-tint: "rgba(248, 113, 113, 0.14)"
  semantic-info-tint: "rgba(96, 165, 250, 0.14)"
  # Atmosphere: showcase art only
  spotlight-lime: "#a3e635"
  spotlight-blue: "#2563eb"
  # Photographic image plate: neutral light only, never tinted
  plate-light: "rgba(244, 244, 245, 0.24)"   # peak of the stage light behind a product photograph
  plate-rim: "rgba(244, 244, 245, 0.38)"     # 1px rim traced round the product silhouette
  overlay: "rgba(0, 0, 0, 0.64)"
fonts:
  ui: "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
  display: "Archivo, Inter, ui-sans-serif, system-ui, sans-serif"   # provisional: wordmark, tagline, display-* only
  mono: "'JetBrains Mono', ui-monospace, Consolas, monospace"
typography:
  display-hero:                   # showcase hero headline only; one per page
    fontFamily: Archivo
    fontSize: 88px
    fontWeight: 680
    fontStretch: 116%
    lineHeight: 0.98
    letterSpacing: -0.028em
  display-xl:
    fontFamily: Archivo
    fontSize: 64px
    fontWeight: 650
    fontStretch: 112%
    lineHeight: 1.05
    letterSpacing: -0.02em
  display-lg:
    fontFamily: Archivo
    fontSize: 48px
    fontWeight: 650
    fontStretch: 112%
    lineHeight: 1.08
    letterSpacing: -0.015em
  display-md:
    fontFamily: Archivo
    fontSize: 36px
    fontWeight: 600
    fontStretch: 112%
    lineHeight: 1.15
    letterSpacing: -0.01em
  headline:
    fontFamily: Inter
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.20
    letterSpacing: -0.021em
  card-title:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: -0.017em
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: 0
  body:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: 0
  caption:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0
  button:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0
  eyebrow:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.033em
  wordmark:
    fontFamily: Archivo
    fontWeight: 700
    fontStretch: 112%
    lineHeight: 1
    letterSpacing: -0.02em
  tagline:
    fontFamily: Archivo
    fontWeight: 500
    fontStretch: 100%
    lineHeight: 1.3
    letterSpacing: -0.005em
  mono:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  annotation:                     # schematic callouts, section indices, plate codes
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0.06em
rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  pill: 9999px
spacing:
  xxs: 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 96px
elevation:
  shadow-popover: "0 8px 24px rgba(0, 0, 0, 0.40)"
  shadow-modal: "0 16px 48px rgba(0, 0, 0, 0.56)"
  edge-highlight: "inset 0 1px 0 rgba(255, 255, 255, 0.05)"         # top-lit edge on raised dark surfaces
  edge-highlight-strong: "inset 0 1px 0 rgba(255, 255, 255, 0.30)"  # top-lit edge on the lime primary fill
effects:
  spotlight-text-zone: "spotlight-lime at most 6% alpha + spotlight-blue at most 14% where text sits on top (ink-subtle stays 4.56:1 or better)"
  spotlight-art-zone: "spotlight-lime at most 16% + spotlight-blue at most 18% behind imagery; only ink or ink-muted text there"
  brand-edge: "1px linear-gradient(90deg, transparent, {colors.primary} 50%, transparent)"
  blueprint-grid: "two 1px {colors.hairline} line layers on a 32px module (a 4px-grid multiple), masked by a radial gradient so it fades before any edge; showcase and image plates only"
  registration-mark: "L-shaped corner tick, 1px {colors.hairline-strong}, 10px arms, echoing the interlock brackets; frames showcase art and image plates"
  schematic-stroke: "1.5px strokes: structure {colors.hairline-strong}, parts {colors.ink-tertiary}, active part {colors.ink}; the only lime fill is the processor core"
  signal-pulse: "a short {colors.primary} dash travelling a schematic trace; at most three per drawing"
  pointer-light: "one radial {colors.spotlight-blue} layer at most 10% alpha, moved by transform only; hero art zone, fine pointers only"
  parallax-limits: "pointer offset at most 12px and 3deg tilt; scroll offset at most 64px; never on text blocks longer than a heading"
motion:
  duration-instant: 70ms
  duration-quick: 110ms
  duration-short: 150ms
  duration-standard: 240ms
  duration-emphasis: 400ms
  duration-atmosphere: 700ms
  duration-draw: 1100ms           # showcase only: one schematic stroke group drawing in
  duration-signal: 3600ms         # showcase only: one signal pulse travelling a trace
  duration-ambient: 16000ms       # showcase only: one turn of the ambient fan loop
  stagger-productive: 30ms
  stagger-showcase: 70ms
  easing-productive-standard: "cubic-bezier(0.2, 0, 0.38, 0.9)"
  easing-productive-enter: "cubic-bezier(0, 0, 0.38, 0.9)"
  easing-productive-exit: "cubic-bezier(0.2, 0, 1, 0.9)"
  easing-expressive-standard: "cubic-bezier(0.4, 0.14, 0.3, 1)"
  easing-expressive-enter: "cubic-bezier(0, 0, 0.3, 1)"
  easing-expressive-exit: "cubic-bezier(0.4, 0.14, 1, 1)"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
    minHeight: 40px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-primary-pressed:
    backgroundColor: "{colors.primary-pressed}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
  button-secondary:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline-strong}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
    minHeight: 40px
  button-quiet:
    backgroundColor: transparent
    textColor: "{colors.ink-muted}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  button-inverse-showcase:
    backgroundColor: "{colors.inverse-surface}"
    textColor: "{colors.inverse-ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "10px 18px"
  text-input:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    borderColor: "{colors.control-border}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    minHeight: 44px
  filter-chip:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.ink-muted}"
    borderColor: "{colors.hairline}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.pill}"
    padding: "6px 12px"
  filter-chip-active:
    backgroundColor: "{colors.surface-3}"
    textColor: "{colors.ink}"
    borderColor: "{colors.ink-subtle}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.pill}"
    padding: "6px 12px 6px 8px"
    leadingIcon: "check, 16px"
  part-card:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 16px
  part-card-hover:
    backgroundColor: "{colors.surface-1}"
    borderColor: "{colors.hairline-strong}"
  part-card-selected:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    borderColor: "{colors.primary}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 16px
    selectionMark: "plain check glyph (never circle-check) + visible 'Selected' label, both {colors.primary}"
  build-summary:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.lg}"
    padding: 24px
  command-palette:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline-strong}"
    rounded: "{rounded.lg}"
    padding: 8px
  command-row-active:
    backgroundColor: "{colors.surface-3}"
    textColor: "{colors.ink}"
    indicator: "2px leading bar, {colors.primary}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
  keycap:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink-subtle}"
    borderColor: "{colors.hairline}"
    typography: "{typography.caption}"
    rounded: "{rounded.xs}"
    padding: "2px 6px"
  status-badge:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    padding: "3px 8px"
  showcase-card:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.xl}"
    padding: 32px
    edge: "optional {effects.brand-edge} along the top edge"
  brand-lockup:
    symbol: "provisional interlock mark, height 0.8 x wordmark font-size, {colors.ink} brackets + {colors.primary} core"
    gap: "0.3 x wordmark font-size"
    wordmark: "{typography.wordmark}; 'Rig' {colors.ink}, 'Works' {colors.primary}"
    clearSpace: "half the symbol height on every side"
    minSize: "wordmark 14px; symbol alone 16px"
  top-nav:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    typography: "{typography.body-sm}"
    height: 56px
    indicator: "{colors.surface-3} pill behind the current destination; it slides between destinations"
    scrolled: "canvas at 82% alpha with a static 12px backdrop blur and the hairline rule; at the top of a showcase page the bar is transparent"
  rig-schematic:
    stroke: "{effects.schematic-stroke}"
    callout: "numbered balloon, {typography.annotation}, on a 1px leader line"
    core: "{colors.primary}, the processor die only"
    rounded: "{rounded.xl}"
  showcase-frame:
    borderColor: "{colors.hairline}"
    corners: "{effects.registration-mark}"
    rounded: "{rounded.xl}"
    padding: 32px
  section-index:
    typography: "{typography.annotation}"
    textColor: "{colors.ink-subtle}"
    rule: "1px {colors.hairline}, drawn from the left on reveal"
  image-plate:
    backgroundColor: "{colors.canvas}"
    grid: "{effects.blueprint-grid} on a 24px module"
    glyphColor: "{colors.ink-tertiary}"
    glyphHoverColor: "{colors.ink-muted}"
    corners: "{effects.registration-mark}"
    code: "{typography.annotation}, {colors.ink-subtle}"
    photoLight: "radial-gradient from {colors.plate-light} to transparent, centred slightly above the middle, over the grid; neutral, static, no colour tint"
    photoRim: "1px drop-shadow in {colors.plate-rim} following the photograph's alpha edge, so black hardware keeps its outline"
    photoFit: "contain with 6–8% padding; the photograph keeps its proportions and transparency and is never cropped"
  build-slot:
    backgroundColor: "{colors.surface-1}"
    borderColor: "{colors.hairline}"
    rounded: "{rounded.lg}"
    padding: 16px
    index: "{typography.annotation} slot number and category, {colors.ink-subtle}"
    empty: "1px dashed {colors.hairline-strong} on {colors.canvas}: a glyph plate, the slot's name and one action; the whole slot is the target"
    attention: "2px leading bar in the semantic colour of the slot's most urgent finding, with the finding in words beside the part"
  quantity-stepper:
    backgroundColor: "{colors.surface-2}"
    borderColor: "{colors.control-border}"
    rounded: "{rounded.md}"
    height: 36px
    numeric: "tabular-nums; the unit (kit, drive, pack) is written beside the number"
  summary-bar:
    backgroundColor: "{colors.surface-2}"
    borderColor: "{colors.hairline-strong}"
    height: 64px
    content: "verdict, known total and progress in words, with the next step as its one action"
  power-estimate:
    backgroundColor: "{colors.surface-1}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: 16px
    track: "{colors.surface-3}, 6px tall, {rounded.pill}"
    fill: "state colour; width set with transform: scaleX()"
    label: "'Estimated' always visible; tabular-nums"
  price-total:
    textColor: "{colors.ink}"
    typography: "{typography.headline}"
    numeric: "tabular-nums; locale-formatted"
    partialLabel: "{colors.ink-subtle}, {typography.caption}"
  spec-row:
    borderColor: "{colors.hairline}"
    labelColor: "{colors.ink-subtle}"
    valueColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    padding: "8px 0"
    numeric: tabular-nums
  compatibility-status:
    typography: "{typography.body-sm}"
    rounded: "{rounded.pill}"
    padding: "3px 8px"
    compatible: "{colors.semantic-success} text + circle-check icon on {colors.semantic-success-tint}"
    conditional: "{colors.semantic-warning} text + triangle-alert icon on {colors.semantic-warning-tint}"
    incompatible: "{colors.semantic-danger} text + circle-x icon on {colors.semantic-danger-tint}"
    not-evaluated: "{colors.ink-subtle} text + dashed-circle icon on {colors.surface-2}"
  comparison-table:
    headerBackground: "{colors.surface-2}"
    columnAltBackground: "{colors.surface-1}"
    borderColor: "{colors.hairline}"
    typography: "{typography.body-sm}"
    stickyHeader: true
  select:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.ink}"
    borderColor: "{colors.control-border}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
    minHeight: 44px
  checkbox:
    size: 16px
    borderColor: "{colors.control-border}"
    checkedBackground: "{colors.primary}"
    checkColor: "{colors.on-primary}"   # dark check on lime
    rounded: "{rounded.xs}"
  toggle:
    track: "{colors.surface-3}"
    trackOn: "{colors.primary}"
    thumb: "{colors.ink}"
    thumbOn: "{colors.on-primary}"   # ink on lime would be 1.37:1
    borderColor: "{colors.control-border}"
    rounded: "{rounded.pill}"
  range-slider:
    track: "{colors.surface-3}"
    range: "{colors.primary}"
    thumb: "{colors.ink}, 16px, border {colors.control-border}"
    valueLabels: "{typography.body-sm}, tabular-nums"
  tabs:
    textColor: "{colors.ink-subtle}"
    activeTextColor: "{colors.ink}"
    indicator: "2px bottom bar, {colors.primary}"
    typography: "{typography.body-sm}"
  tooltip:
    backgroundColor: "{colors.surface-3}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline-strong}"
    typography: "{typography.caption}"
    rounded: "{rounded.sm}"
    padding: "6px 8px"
  toast:
    backgroundColor: "{colors.surface-3}"
    textColor: "{colors.ink}"
    borderColor: "{colors.hairline-strong}"
    shadow: "{elevation.shadow-popover}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
  drawer:
    backgroundColor: "{colors.surface-1}"
    borderColor: "{colors.hairline-strong}"
    shadow: "{elevation.shadow-modal}"
    padding: 24px
  modal:
    backgroundColor: "{colors.surface-1}"
    borderColor: "{colors.hairline-strong}"
    shadow: "{elevation.shadow-modal}"
    rounded: "{rounded.lg}"
    padding: 24px
  empty-state:
    textColor: "{colors.ink-muted}"
    titleTypography: "{typography.card-title}"
    typography: "{typography.body}"
  loading-state:
    skeleton: "{colors.surface-2}"
    skeletonHighlight: "{colors.surface-3}"
---

## Overview

RigWorks is a PC-configuration web application, not a storefront and not a generic SaaS dashboard. The interface should make intricate hardware decisions feel controlled, rewarding, and understandable. It should look remarkably refined *before* an animation runs and even better when users interact with it.

**Design lineage and authority:**

1. **Linear — primary structural foundation (dominant).** Use its layered dark surfaces, fine borders, 4px spacing rhythm, disciplined typography, and product-first composition. The spacing and radius tokens come directly from its getdesign.md analysis. The UI type scale keeps Linear's structure and weights, reduced by about one step for a dense application. Since v2.0, the colour palette is RigWorks' own (see Brand Identity); Linear's lavender accent and neutral values are no longer used.
2. **Raycast — application interaction reference.** Borrow its compact menu/search treatment, command-palette rows, understated selection, keyboard hints, and high-density information presentation. Do **not** import Raycast's red brand stripes or replace RigWorks' lime primary with Raycast's white CTA system.
3. **Framer — restricted showcase reference.** Borrow the idea of oversized atmospheric gradient tiles and bold, product-led showcases, rendered in RigWorks' lime and blue. Do **not** import Framer's palette, blue link/selection accent, loud multi-color card grids, or its proprietary font.
4. **IBM Carbon — motion-system reference only.** Use its published duration and easing values and its distinction between *productive* and *expressive* motion. Specific RigWorks animation choreography below is intentionally project-specific.

These references are **independent analyses**, not the companies' official design files. This document establishes RigWorks' design decisions; it does not claim that its complete combination appears on any source website.

### Product character

- **Feel:** precise, modern, fast, premium, technical but approachable. Hardware is the visual subject; interface chrome supports it.
- **Theme:** dark exclusively. No auto-generated light variant, white page backgrounds, glassmorphism everywhere, or default Tailwind-looking cards.
- **Visual priority:** first usability and trust, then delight. Complex compatibility and price information must remain legible at a glance.
- **Brand identity:** **RigWorks**, tagline "Build a rig that works." Lime green is the single brand accent. The wordmark, tagline and symbol rules are in Brand Identity; the symbol and display typeface are provisional. Do not invent a mascot, a second brand accent or alternative slogans.
- **Interface versus landing page:** the public introduction is cinematic and expressive; the working application is calm, direct, and information-dense. See Surface classes.

### Surface classes

Every screen is one of two classes. Decide which before designing it; the class sets how much expression is allowed.

| | Showcase surface | Application surface |
|---|---|---|
| Examples | Home page, the builder's public introduction, sign-in and registration brand panel, not-found page, a future finished-build review | Catalog, part details, forms, the working builder, comparison, administration |
| Job | Make someone want to use RigWorks, and show honestly what it does | Let someone make hardware decisions quickly and correctly |
| Motion | Expressive by default: staged entrances, scroll reveals, schematic drawing, depth, limited ambient loops | Productive only: short, repeatable, never in the way of data |
| Atmosphere | Blueprint grid, spotlights, pointer light, schematic art | None behind data; image plates may carry the grid |
| Type | `display-*` (Archivo), `annotation` labels | `headline` and below (Inter) |

Both classes share the palette, tokens, components, focus rules and reduced-motion behaviour. A showcase surface is never an excuse for unreadable text, dead controls or invented claims, and an application surface is never static: it uses the productive patterns in Motion.

### Visual identity: the schematic

RigWorks' own visual language on showcase surfaces is the **engineering drawing**: a "works" documents what it builds. It gives the brand a recognisable look beyond colour and logo, and it comes straight from the interlock symbol (brackets around a working core).

- **Rig schematic.** A top-down line drawing of an open PC: case, board, processor, cooler, memory, graphics card, storage, power supply, joined by traces. It is a generic diagram, never a real product, and is labelled as not to scale. Its only lime fill is the processor core, mirroring the symbol.
- **Callouts.** Numbered balloons on leader lines, a legend that names them, section indices such as `01 / Catalog`, and short plate codes, all in `{typography.annotation}`.
- **Registration marks.** L-shaped corner ticks that frame showcase art and image plates, echoing the symbol's brackets.
- **Blueprint grid.** A masked hairline grid behind showcase art.
- These elements carry information or frame it. Do not scatter them as texture, and do not use them to imply a specification that the catalog does not record.

## Brand Identity

### Name and meaning

**RigWorks** is one word with two capitals. It reads three ways, and the identity should support all of them:

1. *Rig* (a PC) + *Works* (an engineering establishment, like a motor works): precise, workshop-grade.
2. "The rig works": a configurator whose job is making parts work together.
3. A standalone brand name, not two words glued together.

Lime green carries the second meaning: a working, validated system. That is why lime is the brand colour, and also why it must not be confused with the success *status* colour (see Colors → Brand lime versus success).

### Wordmark

- Set in `{typography.wordmark}`: "Rig" in `{colors.ink}`, "Works" in `{colors.primary}`. On a light background, "Works" uses `{colors.primary-on-light}` and "Rig" uses `{colors.inverse-ink}`.
- Always one word with capital R and W. Never "Rigworks", "RIGWORKS", "Rig Works" or "Rig-Works", and never split across lines.
- Never recolour "Rig", outline the letters, add glow, gradients, bevels or italics, or set the wordmark in another typeface.
- A single-colour version (all `{colors.ink}`, or all `{colors.inverse-ink}` on light) is allowed where two colours can't be reproduced.

### Tagline

- "Build a rig that works." Sentence case, with the full stop. Set in `{typography.tagline}`; the span "works." is `{colors.primary}`, the rest `{colors.ink}` or `{colors.ink-muted}`.
- The lime word highlight is reserved for the tagline. Do not highlight other words in lime in headlines or copy.
- Use the tagline on showcase and onboarding surfaces, beside or under the lockup. The working builder's chrome shows the lockup only.

### Symbol

The symbol is **provisional**. Until it is finalized, use the lead exploration below and treat it as replaceable.

- **Lead exploration, "interlock":** two L-shaped brackets that close around a square core, meaning parts that fit together around a working centre. Brackets `{colors.ink}`, core `{colors.primary}`. It is built on a 24-unit grid with 4-unit strokes, so it stays legible at 16px.
- **Principles for any final symbol:** geometric and drawn on the 4px grid; legible at 16px as a favicon; works in one colour; suggests fit, assembly or engineering; at most one lime element.
- **Avoid:** literal checkmarks (they collide with selection and success semantics), gears, lightning bolts, flames, claws and other RGB-gaming tropes, PC-tower silhouettes, and anything resembling another company's mark. Check for similarity to existing marks before finalizing.

### Lockup and usage

- Horizontal lockup: symbol, then wordmark (`brand-lockup` in YAML). Symbol height 0.8× the wordmark font size, gap 0.3×, clear space half the symbol height on every side.
- Minimum sizes: wordmark 14px font size; symbol alone 16px. In the top nav, use an 18–20px wordmark.
- Lime is used **once** in the lockup (the "Works" half and the symbol core count as one brand moment). Do not add lime elsewhere in the same header.

### Brand typography

- **UI typeface: Inter** (unchanged). Optimized for dense interfaces and tabular numbers.
- **Display typeface: Archivo, provisional.** Used only for the wordmark, the tagline and `display-xl/lg/md` on showcase and marketing surfaces. At ~112% width, an expanded grotesk reads as industrial and engineered, which fits the "Works" meaning. It is free (OFL) and its variable width axis allows fine tuning. App headings (`headline` and below) stay Inter.
- Alternatives tested and set aside: Inter (clean but generic as a wordmark), Inter Tight, Geist (strong association with another developer brand), Space Grotesk (widely used, quirky "g"). Confirm Archivo on real screens before finalizing; if it is rejected, display tokens fall back to Inter with the previous tracking.

## Colors

### Colour hierarchy

| Layer | Tokens | Role | Budget |
|---|---|---|---|
| Foundation | `canvas`, `surface-1…3`, `hairline*`, `control-border` | Cool graphite ladder: everything sits on it | Almost all of every screen |
| Text | `ink`, `ink-muted`, `ink-subtle`, `ink-tertiary` | Hierarchy by brightness, never by hue | All copy |
| Brand | `primary` and its states, `focus-ring`, `link` | Identity, the primary action, selection, focus | Small: see the lime budget |
| Status | `semantic-*` and tints | System verdicts only | Only where a verdict exists |
| Atmosphere | `spotlight-lime`, `spotlight-blue` | Showcase art only | Zero in the working builder |

**Lime budget.** In the working builder, a decision area has at most **one lime-filled element** (its primary action). Lime may also appear as thin indicators: focus ring, selected-card border, active tab or row bar, checked controls, slider range, links. Never use lime for large surfaces, card or section backgrounds, body text, bulk icons, unselected borders, charts or status. If a screen starts to look green, remove lime before adding anything else.

### Brand & actions

- `{colors.primary}` (lime) is the **single brand/action accent**. As a fill it always carries `{colors.on-primary}` (dark) text and icons; white on lime is 1.37:1 and never allowed. As text or an indicator on dark surfaces it reaches 10.4:1 or better.
- Primary states: hover `{colors.primary-hover}` (lighter), pressed `{colors.primary-pressed}` (darker). Both keep dark text at 9:1 or better.
- `{colors.focus-ring}` and `{colors.link}` use the same lime. Links in running text are also underlined, so they never rely on colour alone.
- `{colors.primary-tint}` is a rare wash for a selected row in dense lists. Never use it for cards or panels.
- Inverse buttons (`button-inverse-showcase`) are allowed as rare marketing CTAs. Never mix an inverse pill and a lime button as two competing primary actions in the same view.

### Surfaces and text

- Canvas `{colors.canvas}` anchors all pages; the application shell does not alternate between large light and dark sections.
- Surface hierarchy moves from `{colors.surface-1}` (panels/cards), to `{colors.surface-2}` (inputs, selected panels), to `{colors.surface-3}` (small nested controls, tooltips, active rows). Distinguish levels chiefly with **surface lift and 1px borders**, not heavy shadows.
- Use `{colors.hairline}` for default 1px dividers and `{colors.hairline-strong}` for elevated/active boundaries. Avoid outlining every nested object twice.
- `{colors.control-border}` outlines form controls (inputs, selects, checkboxes, toggles), where the edge identifies the control. `{colors.hairline}` stays for decorative dividers and card edges.
- `{colors.ink}` for headings and primary text; `{colors.ink-muted}` for supporting content; `{colors.ink-subtle}` for labels, metadata, and less important text. `{colors.ink-tertiary}` is **decorative/disabled only**, not essential small text.
- Text on colored or illustrated panels must remain genuinely readable. Never assume a gradient provides adequate contrast.

### Semantic status

- Semantic colours are **foreground colours**: text, icons, 1px borders and indicator bars on dark surfaces. Status badges use the matching `*-tint` background with semantic-coloured text (4.60:1 or better on surface-1 to surface-3). **Never put white text on a semantic fill** (2.0–3.2:1). If a solid fill is truly needed, use `{colors.inverse-ink}` text (5.55:1 or better).
- `{colors.semantic-success}` = confirmed compatible or successful action.
- `{colors.semantic-warning}` = conditional fit, caution, or missing information that matters.
- `{colors.semantic-danger}` = confirmed incompatibility, blocked operation, or destructive action.
- `{colors.semantic-info}` = informational status. Blue is RigWorks' secondary, technical colour: info status and (deeper, as `spotlight-blue`) showcase atmosphere. It is never a second action colour.
- Neutral/unchecked states use `{colors.ink-subtle}`, **not green**. Pair every status color with a label and/or icon. Never use color alone to communicate compatibility.

### Brand lime versus success

Lime and success green are related on purpose (both say "it works"), but they mean different things and must never be confused.

| | Brand lime `{colors.primary}` | Success `{colors.semantic-success}` |
|---|---|---|
| Meaning | What *you* chose or can do | What RigWorks *verified* |
| Where | Primary action, selection, focus, wordmark | `compatibility-status`, success toasts, power state |
| Form | Solid fill (with dark text), thin border or bar, plain check glyph | Tinted pill with circle-check icon **and** a word ("Compatible") |
| Never | In a status pill, badge or verdict | On a button, selection border, focus ring or brand element |

- The hues are chosen to stay apart: lime sits at 83°, success (emerald) at 158°, warning (orange) at 27°. Measured in OKLab, lime and success differ by ΔE 13–15 under normal, protan and deutan vision. Lime and warning differ by 8.6 even for deuteranopes, where a yellow-amber warning dropped to about 1.4.
- Because colour-vision deficiency still compresses these differences, the **form** rules above are mandatory: a verdict is always a tinted pill with its own icon and a word; a selection is always a border plus "Selected".
- Purple and magenta are not part of the palette. They aren't banned from product photography (real RGB lighting), but UI chrome, gradients and illustrations must not introduce them.

### Atmospheric color

- `{colors.spotlight-lime}` and `{colors.spotlight-blue}` are used **only on showcase surfaces**: behind the rig schematic, a hero, a showcase frame, a finished-build review backdrop.
- Lime brightens a dark background quickly, so its caps are low. Where text sits on top, use `{effects.spotlight-text-zone}`: lime at most 6% alpha and blue at most 14%, which keeps `ink-subtle` at 4.56:1 or better. Behind imagery with no small text, `{effects.spotlight-art-zone}` allows lime 16% and blue 18%; only `ink` or `ink-muted` text may sit there. Reference: `radial-gradient(60% 60% at 70% 30%, rgb(163 230 53 / 0.06), transparent 70%), radial-gradient(50% 50% at 85% 15%, rgb(37 99 235 / 0.14), transparent 70%)`. The colourful area stays spatially confined and fades into the surrounding surface.
- `{effects.brand-edge}` is a 1px lime highlight that fades out at both ends. Use it on the top edge of a showcase card, or once for the build-validated moment (see Motion). It is never a border on ordinary cards, inputs or buttons.
- Animate the atmosphere by changing the **opacity or transform** of a pre-rendered gradient layer: the entry fade (`{motion.duration-atmosphere}`, `{motion.easing-expressive-enter}`, once), the `{effects.pointer-light}` that follows a fine pointer across the hero art, and scroll parallax within `{effects.parallax-limits}`. Never animate gradient stops, `background-position`, `filter: blur()` or `backdrop-filter`; these repaint every frame.
- `{effects.blueprint-grid}` and `{effects.registration-mark}` are part of the atmosphere on showcase surfaces. On application surfaces the grid appears only inside an `image-plate`, never behind text or controls.
- No animated atmosphere behind catalogs, filters, part specs, compatibility errors, or checkout-like actions. Do not introduce arbitrary cyan, pink, purple or orange brand accents, and never put a glow or neon shadow on lime elements. The schematic's lime is flat: a filled core and thin signal dashes, no blur.

## Typography

### Font family

**Inter** is the UI typeface: Raycast's analysis uses it, and it is a widely used free alternative to Linear's proprietary families. **Archivo** (`{fonts.display}`, provisional) is reserved for the wordmark, tagline and `display-*` tokens; see Brand Identity → Brand typography. Load both as variable fonts. Archivo needs its width axis for `fontStretch: 112%`. No text is set below 12px. Load Inter Variable if available, with the system fallback defined in `{fonts.ui}`. The proprietary Linear Display and GT Walsheim fonts are *not* required or assumed available.

Use `{fonts.mono}` sparingly for part numbers, code-like identifiers, keyboard hints, technical snippets, and `{typography.annotation}` labels (schematic callouts, section indices, plate codes: a few words at most, uppercase, never sentences). Load JetBrains Mono as a variable font. Ordinary spec values and prices stay in Inter with `font-variant-numeric: tabular-nums` when aligned in tables.

### Hierarchy

| Role | Token | Usage |
|---|---|---|
| Showcase hero | `{typography.display-hero}` (Archivo) | The one headline of a showcase page; scales with the viewport down to about 40px |
| Marketing hero | `{typography.display-xl}` (Archivo) | Short, confident showcase headline; large numerals |
| Annotation | `{typography.annotation}` (JetBrains Mono) | Schematic callouts, section indices, plate codes |
| Section display | `{typography.display-lg}` / `{typography.display-md}` (Archivo) | Major landing or featured sections |
| Brand | `{typography.wordmark}` / `{typography.tagline}` (Archivo) | Lockup and tagline only |
| App title | `{typography.headline}` | Page title, build title |
| Component title | `{typography.card-title}` | Hardware name, panel/card header |
| Supporting introduction | `{typography.body-lg}` | Brief descriptions, onboarding copy |
| Working UI | `{typography.body}` / `{typography.body-sm}` | Filters, technical metadata, rows, forms |
| Metadata | `{typography.caption}` / `{typography.eyebrow}` | Labels, timestamps, compact supplementary information |

- Use weight 600 for prominent headings and 400 for normal text; avoid defaulting everything to bold.
- Tight, negative letter-spacing belongs on **large headings**, not tiny specifications. Archivo's expanded width needs less negative tracking than Inter; use the token values.
- Avoid excessive all-caps, artificial hacker/terminal styling, and decorative monospaced paragraphs.
- Long single words, model numbers and user-named builds can overflow narrow screens at display sizes. Headings use `overflow-wrap: break-word`. Check every display heading at 360px width.
- Never compromise legibility to fit a long GPU or motherboard model name. Allow sensible wrapping or intentional truncation with full text on demand.

## Layout

### Spacing system

- Linear's **4px base** and the named `spacing` tokens are the foundation; no unrelated 5/7/13/19px margins scattered through the app.
- Component insets may use 2px sub-steps (2, 6, 10, 14px) to reach optical heights. Layout gaps, margins and panel padding use only `spacing` tokens.
- Main marketing sections use approximately `{spacing.section}` vertical rhythm; application workflows use much denser 12–32px spacing.
- Default app panels: 16–24px internal padding. Larger marketing showcase panels: 24–32px. Card grids: 16–24px gutters.
- Controls are compact but not cramped: preserve 40px minimum primary-button height and 44px form/touch targets where appropriate.

### Grid & composition

- Marketing content max width approximately **1280px**, inherited from Linear; keep consistent side gutters.
- Application workspaces (the build overview, the part browser and the catalog) may use up to **1560px**, because their content is tabular and a desktop has the room. The navigation and footer widen with them, so the shell's edges never disagree with the page's.
- The configurator is **desktop-first in information architecture, responsive in implementation**. Its central component list remains the protagonist, not decorative illustration.
- When space permits, organize the workspace into filters/navigation, a flexible part catalog, and an accessible build-summary panel. Do not force three columns on widths where the actual part information becomes cramped.
- The build summary may be sticky on desktop when it does not obscure content. On smaller screens, transform secondary rails into drawers, tabs, or clear stacked sections with a persistently discoverable build-summary action.
- Rows and spec comparisons should align labels/values cleanly. Keep price and compatibility cues in predictable positions rather than shifting them card to card.
- Use whitespace to separate major decisions; use fine dividers for dense data, rather than placing every single specification in a large independent card.

## Elevation & Depth

- Depth is primarily **tonal**: `{colors.canvas}` → `{colors.surface-1}` → `{colors.surface-2}` → `{colors.surface-3}`.
- Cards and controls use 1px hairlines. Avoid heavy black drop shadows as the main depth signal.
- Floating layers (menus, popovers, command palettes, toasts) use `{elevation.shadow-popover}`. Modals and drawers use `{elevation.shadow-modal}` over `{colors.overlay}`. On the dark graphite canvas the shadow is secondary; the `{colors.hairline-strong}` edge does the separating. Never create conspicuous neon shadows.
- `{elevation.edge-highlight}` adds a 1px top-lit edge to raised surfaces (cards on hover, panels, secondary buttons); `{elevation.edge-highlight-strong}` does the same on the lime primary fill. It is a static inset line, not a glow.
- Atmospheric gradients are an illustration technique, **not** elevation. Do not put glass blur on every surface: the scrolled `top-nav` is the one translucent, blurred surface, and its blur never animates.

## Shapes & Imagery

- Default controls and compact rows: `{rounded.sm}`–`{rounded.md}` (6–8px). Feature cards/panels: `{rounded.lg}` (12px). Showcase art: `{rounded.xl}` (16px). Pills are reserved for chips, badges and the occasional isolated marketing CTA.
- Use **real, accurate component product images** when available, on neutral backgrounds with consistent containment. Never crop a GPU, CPU cooler, or motherboard so aggressively that it is difficult to identify.
- Distinguish real photographs from stylized renders. Do not fabricate product models, branding, ports, RGB layouts, or compatibility proof as decorative content.
- Every product image sits on an `image-plate`: `{colors.canvas}`, the blueprint grid, registration marks and a short category code. It has two states.
  - **Photographic plate** (a product photograph exists): the plate becomes a lit stage. A neutral `{colors.plate-light}` radial light sits behind the product and a 1px `{colors.plate-rim}` rim follows its silhouette, so dark and black hardware separates from the graphite. The photograph is contained, never cropped, and keeps its transparency. The light is neutral and static: no lime or blue tint on application surfaces, no glow, no animation. On showcase surfaces the plate may sit inside a stage that also uses `{effects.spotlight-art-zone}`.
  - **Glyph plate** (no photograph, or it failed to load): the category glyph in `{colors.ink-tertiary}`. It is an intentional neutral placeholder, not a misleading random PC part.
- A photograph is shown as supplied. Do not retouch it, recolour it, remove packaging from it or apply filters beyond the rim. A photograph that shows retail packaging or has poor edges is a catalog data issue to report, not something the UI disguises.
- Schematic illustration (the rig schematic and smaller diagrams in the same line style) is the approved illustration language. It is drawn in SVG with `{effects.schematic-stroke}`, stays generic, and never depicts a real product's layout, ports or branding.
- Feature sections can frame screenshots or faithful build previews as heroes, in the Linear/Raycast tradition. Do not automatically invent a full 3D viewer or require WebGL just for appearance.

## Components

### Buttons & actionable elements

**`button-primary`** — Lime fill, dark `on-primary` text, 8px radius; reserved for the next major action (e.g., add part, save build). One obvious primary action per decision area. Hover lightens the fill (`button-primary-hover`) and pressed darkens it (`button-primary-pressed`). Keyboard focus uses the shared focus ring with its 2px offset, so the ring sits on the dark background, not against the lime.

**`button-secondary`** — Raised charcoal background with a hairline border; for alternatives, comparison, and supporting actions.

**`button-quiet`** — Text-first action for removing filters, view details, and understated in-row controls. Destructive actions must be clearly labeled and verified before irreversible effects.

**`button-inverse-showcase`** — White pill with dark text for an isolated, high-contrast marketing area only. Do not use as the default application action.

**Interaction-state model.** Every interactive component inherits these rules unless its YAML entry overrides them. Buttons do not animate position on every hover in dense rows.

| State | Visual rule | Motion |
|---|---|---|
| Hover (fine pointer only) | Neutral controls: border one step stronger (`hairline` → `hairline-strong` → `control-border`) plus, where there is a fill, one surface step up. A surface step alone is too faint (about 1.04:1) to count as a hover state. Primary button: `primary-hover` fill. Quiet button: text `ink-muted` → `ink`, background `surface-2`. Inverse showcase button: `inverse-surface-hover`. | `duration-quick`, productive-standard |
| Pressed | Primary: `primary-pressed`. Inverse showcase: `inverse-surface-pressed`. Neutral: back to the default surface. Standalone buttons may use `scale(0.98)`; in-row controls may not. | `duration-instant` |
| Focus-visible | `outline: 2px solid {colors.focus-ring}; outline-offset: 2px` on every control. Text inputs also switch the border to `primary`. Never removed, and shown together with hover when both apply. | Appears instantly |
| Selected / active | Always a visible text or icon change, plus an indicator of 3:1 or better: `primary` border (cards), `ink-subtle` border and check icon (chips), 2px `primary` bar (rows, tabs). | `duration-short` |
| Disabled | Text and icons `ink-tertiary`, background `surface-1`, border `hairline`, no hover, `cursor: not-allowed`. Quiet buttons stay transparent and borderless, changing only their text. Never shown by opacity alone. If a reason exists ("Select a CPU first"), show it next to the control or in a tooltip. | None |
| Pending | Label stays; a 16px spinner replaces the leading icon; width is locked so nothing shifts; repeat activation is blocked. | Spinner only |
| Error | Border `semantic-danger`, plus an icon and a message in words below the field. | Appears instantly; no shake |

### Part catalogue & selection

**`part-card`** — Linear-style dark surfaced card with a clear image region, component title, manufacturer/model information, relevant specs, price/availability when known, and one obvious action. The amount of data can be denser in list mode.

**`part-card-hover`** — Border strengthens to `hairline-strong` and the card gains `edge-highlight`; the surface does not change, so hover never resembles selection. The image plate's glyph brightens one step, its registration marks appear, and the "View details" affordance gains its arrow.

**`image-plate`** — The image region of a part, as a photographic plate or a glyph plate (see Shapes & Imagery). Photographs load lazily with their recorded dimensions and fade in (`{motion.duration-standard}`); on card hover the photograph may scale up to 4%, inside the plate, with nothing else moving. In catalog cards and on the part page the plate is the shared visual anchor for the part-detail transition, so only one plate per part may carry that role on a page.

**`part-card-selected`** — The same geometry, one surface notch higher, a lime `primary` border (11.4:1), and a plain check glyph with a visible "Selected" label. The plain check is reserved for selection; compatibility uses the circle-check inside a status pill. Do not enlarge selected cards enough to reflow a whole catalog.

**`spec-row`** — Thin divider, muted label on one side, readable aligned value on the other. Use tabular numbers for aligned numeric values. Long values wrap or reveal details instead of vanishing behind clipping.

**`filter-chip`** / **`filter-chip-active`** — Raycast-inspired compact neutral chips. The active state adds a leading check icon, `ink` text and an `ink-subtle` border (5.4:1 or better), so it reads at a glance while staying neutral; filters should not turn into a wall of glowing green pills.

**`text-input`** — Surface-2 dark field, 1px `control-border` edge, readable placeholder, 44px target. Focus adds the lime border and focus ring. Error/valid states supplement rather than replace clear messages. Field messages sit below the field, in the semantic colour of their meaning (danger, warning, success or info) with the matching icon; only an error also changes the border.

**`select`** / **`checkbox`** / **`toggle`** / **`range-slider`** / **`tabs`** — Compact form controls for filters (socket, chipset, price and wattage ranges, grid/list view). They share `control-border` edges, a lime `primary` fill when checked or on (with a dark check mark or thumb), and the shared state model. Range values are shown as text with tabular numbers, never only by thumb position. In narrow rails, keep option labels short and put the category in the field label ("Power supply" → "750 W"), so selected values never truncate.

### Builder status & summary

**`build-summary`** — A bordered charcoal panel showing selected categories, major identifiers, known total, and compatibility overview. A missing selection is explicit and neutral. A total that cannot be computed is labeled unknown or partial, never a fake €0.

**`compatibility-status`** — Four distinct semantic states: *compatible*, *incompatible*, *conditional*, *not evaluated*. The text identifies the basis of the result or explains what is missing. An incompatibility should lead to a comprehensible detail/next action, not just a red dot. Each state uses its semantic colour as text and icon on the matching tint, with a distinct icon per state (circle-check, triangle-alert, circle-x, dashed circle). Never use brand lime here.

**`power-estimate`** — Shows estimated system draw against the selected PSU's rating, as a bar plus words, e.g. "≈ 520 W estimated · 750 W PSU · 31% headroom". The headroom *thresholds* come from the product specification. This component only maps their result to the four `compatibility-status` states. No PSU selected, or missing wattage data, shows *not evaluated*, never an empty green bar. The bar uses semantic colours, never brand lime.

**`price-total`** — Format through the app's shared number formatter, never by hand. If some parts lack prices, show "Partial total · 6 of 8 parts priced". Going over a user budget is a **warning**, with the amount over stated ("€85 over budget"). It is never *danger*, which is reserved for incompatibility.

**`comparison-table`** — Clear column headers and consistent spec rows; mild tonal column separation, narrow dividers, sticky identifying headers when genuinely helpful. Keep values readable and comparable instead of turning data into colorful feature cards. Products of one category sit side by side on the same typed specifications the rest of the catalog shows: photograph, price, fit with the build, then one row per specification, ending in the same select action a result row has. A row whose recorded values differ carries a 2px `primary` tick on its label and full-`ink` values; rows that agree stay `ink-muted`, and an "Only differences" toggle removes them. Where a figure can be ranked, the extreme is labelled "Highest" or "Lowest" with an arrow, which names the figure and never a verdict. A value the catalog does not hold reads "Not recorded" in italic `ink-tertiary`; it is never ranked and never drawn as worse. The table opens as a bottom sheet over the list; below 768px the label column stays pinned and the products scroll sideways at a readable width.

**`compare-tray`** — The products ticked for comparison (at most four, one category), kept in the `build-dock` while the list scrolls: thumbnail, name, a remove control each, then "Clear" and "Compare". "Compare" is disabled with the reason in words until two are ticked.

**`status-badge`** — Neutral pill for state and metadata, compact and quiet. Semantic color is opt-in only when the meaning warrants it.

### Configurator workspace

The configurator is two application surfaces that share one build: the **build overview** and the **part browser**. Productive motion only, no spotlights, no blueprint grid. Its schematic character comes from the slot index, the annotation labels and the rig schematic beside the slots. Nothing in the workspace scrolls inside a fixed-height box: the page is the only vertical scroller, and a sticky element must fit the viewport without one of its own.

**`instrument-strip`** — The `build-summary` of the overview: one bordered panel across the full width, four cells separated by hairlines, each opened by an `annotation` label. In order: the compatibility verdict in words with its counts, the reference total with the budget field and its bar, the estimated power against the selected supply, and progress as one segment per required part. It is one instrument panel, not four metric cards. Each figure is set in `headline` and crossfades when it changes; the bars are 6px tracks that fill from the left, a tick marks the recommended PSU rating, and every bar is repeated in words. The strip is two by two from 1100px down, and on a phone the verdict takes the first row to itself.

**`build-slot`** — One numbered slot per component category, in assembly order. The nine slots are the rows of one bordered table, so a whole build reads on a single desktop screen: a label column (index, glyph, the slot's name and "Required", "Optional" or the server's total such as "32 GiB in 4 modules") and a content column. An empty slot is one dashed line holding the action in words ("Choose a motherboard"), one line on what the part does and a plus mark; the whole line is the target and opens that slot's part browser. A filled slot shows each selected product as a line: 48px photograph, brand, name, three labelled specifications, quantity where the slot counts units, price, and "Replace" and remove. Multi-product slots (memory, storage, case fans) stack lines under one label and end with an "Add another" link. Only a conflict or a warning is spelled out on a line: a `compatibility-status` pill, a 2px leading bar on the slot in the semantic colour, and the finding as one plain sentence under the part, which opens its `check-card`. A part with no finding shows a single quiet status icon; "not verified" is never a pill here. Brand lime never marks a slot's status. Below 900px the label sits above its lines and each line wraps onto two rows.

**`quantity-stepper`** — Minus, number, unit, plus. The number is a typed field with tabular numerals and the unit is always written ("2 kits", "1 drive", "2 packs"), because a quantity of memory counts kits and a quantity of fans counts retail packs. The control is 36px tall, 44px on touch layouts; arrow keys step the field.

**`build-aside`** — Beside the slots from 1180px, sticky and short enough never to scroll: first what to do, then the build as a drawing. The first panel is "Needs attention" when a check is flagged (each finding as a tinted row with its icon, title and two lines of the message, opening its `check-card`), otherwise "Next step" (the next empty required slot, with one line on what its list will be checked against), otherwise "Complete" with a link to the review. The second panel is the rig schematic at reduced size: parts fill with `ink` strokes as slots are filled and take the semantic colour of a slot's worst result; each is a button that goes to its slot. Below 1180px the first panel moves above the slots and the drawing is dropped.

**`summary-bar`** — Below 1180px a fixed bar above the bottom edge carries the verdict icon and words, the known total and required-part progress, and one primary action: the next empty slot ("Add motherboard") or "Review" once every required part is chosen. The verdict half scrolls to the compatibility report. It opens nothing; the page reserves space so the bar never covers the last slot.

**`part-browser`** — The component selection workspace: a page of its own per slot, never an overlay, and the same component the catalog uses without a slot. From the top: a back link to the build, the slot's index and a title that says what will happen ("Choose a motherboard", "Replace the case", "Add or change memory"), the `slot-strip`, then one row holding a large search field, the sort select and a list/grid toggle. Below it the `filter-rail` and the results share the width; the `build-dock` stays at the bottom edge. The result count is always in words above the list, active filters appear beside it as removable chips, and every choice (search, filters, sort, page, fit, comparison, the open product) lives in the URL so a list can be reloaded, linked and restored with Back. When the build has parts that bear on the category, a one-line notice says what the list was checked against and how many products are hidden, with one link to show them. Hidden never means gone: incompatible and unverified hardware is one click away and is labelled, not removed, in the catalog.

**`slot-strip`** — The nine slots as one row above the browser: glyph, slot name and the selected part's name or "Empty". The current slot sits one surface up with a 2px `primary` edge beneath; a filled slot carries a small plain check; a slot named by a conflict or warning carries a 6px dot in the semantic colour. Every cell links to that slot's browser, so a build can be assembled slot by slot without returning to the overview. Narrower than nine readable cells the row scrolls sideways; on a phone only the current cell keeps its text.

**`filter-rail`** — 264px beside the results from 1024px; below that the same content in a bottom sheet behind one "Filters (n)" button with a "Show n results" action. Groups are native disclosure sections in this order: fit with the build (three radio choices in words, with a tally), brand, price, then the category's own facets as the server returns them. Only brands and values that exist in the current category are offered; each option shows the number of products it would add, and an option that would add none is left out until it would. Ranges are two typed bounds with the recorded minimum and maximum as placeholders and the unit written beside them; a facet whose value is missing for some products says so ("Not recorded for 12 products") instead of silently dropping them.

**`result-row`** / **result card** — One product in the browser. The row (list view, the default while building) is one dense line: 64px photograph, brand, name and three labelled specifications; the `fit-badge` with its reason; price; a compare tick and the action. Rows share one set of columns, so fit, price and action line up down the page. The card (grid view, the default in the catalog) is `part-card` with the fit badge and the same action. The name and photograph open the `quick-view`. A product already in the build takes `primary-tint` and a 2px `primary` leading bar (row) or a `primary` border (card); an incompatible product stays fully legible but its photograph and name drop to 60% so the list reads as "these fit, these do not" at a glance.

**`fit-badge`** — How one product fits the build being assembled, as a `compatibility-status` pill with a second line of reason. The wording is fixed: "Fits your build" (success) only when every check that applies ran and passed; "No conflicts found" (neutral, dashed-circle icon) when nothing failed but some checks could not run, with "2 of 3 checks passed. 1 could not be verified."; "Fits with a note" (warning); "Does not fit" (danger) with the failing check's sentence; "Not verified" (neutral) when no check could run. No badge at all when nothing in the build bears on the product. Never lime, and never a pass by omission.

**`quick-view`** — A product's details in a sheet from the right (full screen on a phone) without leaving the list: photograph beside price and the action, then "Fit with your build" as the badge plus every check that ran as a `check-card` row, then the recorded specifications as `spec-row`s with "Not recorded" for gaps, and a link to the product's own page. It is a history entry, so Back closes it and the list is as it was.

**`build-dock`** — The sticky bar at the bottom of the part browser. Its build half shows the verdict icon and words and the known total, links back to the overview, and offers one primary action: "Next: memory kit" (the next empty required slot in assembly order) once the current slot is filled, or "Back to the build" when nothing is left. The `compare-tray` shares the bar when products are ticked. Selecting a part never navigates by itself; the dock makes the next step one click.

**`check-card`** — One compatibility check in words. Title (the server's name for the rule), status pill, one sentence in plain language, then whatever the server measured: a `measure-bar`, labelled facts in `mono` ("Processor AM4 · Motherboard LGA1700"), and any condition the catalog records as a hairline-ruled note ("Case note: without the front fans installed"). A flagged card ends with the parts it names (each scrolls to its slot) and one action per part ("Replace the motherboard"), which opens that slot's browser already checked against the rest of the build. The card variant has a 2px leading bar in the semantic colour; the row variant is the same content on one hairline-separated line, used in grouped lists and the quick view.

**`measure-bar`** — A measured value against the limit it must stay within, drawn from the two figures the server judged so the picture and the verdict cannot disagree: card length in case clearance, cooler height, estimated draw against a supply's rating, modules in slots, memory against a board's maximum. A 6px track whose fill takes the check's semantic colour, a legend with both figures and their labels, and the margin in words ("82 mm to spare", "74 W over"). When the value exceeds the limit the track is rescaled to the value and a tick marks where the limit falls. Counted things (slots, drives) are written without a unit.

**`compatibility-report`** — The section under the slots. Findings first: every conflict and warning as a `check-card`, two across on a desktop. When nothing is flagged, one calm line says so, and says in the same breath how many checks could not run. Everything else is grouped beneath in one bordered list of native disclosure rows, closed by default, each with its count and a one-line meaning: "Not verified", "Passed", "Waiting for parts", "Does not apply". A group opens by itself when a finding inside it is asked for. The section always ends with the scope note: the checks compare recorded specifications, passing them is not a guarantee, and "not verified" is unknown, not a pass.

**`build-review`** — The finished-build presentation, and the one showcase surface inside the product. The selected hardware's own photographs form a composition on image plates, the case (or the largest part chosen) as the hero, followed by a title block in the manner of an engineering drawing (build name, date, verdict, totals) and the parts list. Expressive motion is allowed here: plates enter in a stagger, once. An incomplete build shows its empty plates as links back to the slot instead of hiding them, and open findings are listed, never omitted for the sake of the picture.

### Navigation & search

**`top-nav`** — Approximately 56px tall, dark continuous surface, restrained bottom rule, the RigWorks brand lockup (no tagline), relevant top-level destinations and a clear current-page state. The current destination sits on a `surface-3` pill that slides to the new destination on navigation. At the top of a showcase page the bar is transparent so the hero runs underneath; once the page scrolls it becomes the translucent, blurred surface described in the YAML. No excessive marketing links in the builder.

**`command-palette`** — Borrow Raycast's compact search-and-command model: dark floating panel, search input, grouped actionable rows, selected row one level lighter, optional keyboard shortcuts displayed as `keycap`. Use only if actual navigation/actions support it; not as a nonfunctional demo.

**`menu` / `popover` / `modal`** — Surface lift, clear edge, restrained entrance/exit motion. Manage focus, restore it on close, and provide keyboard dismissal where appropriate. For destructive decisions, use direct explanatory language rather than dramatic animation.

**`tooltip`** / **`drawer`** / **`toast`** — Tooltips are short supplementary text, never the only place essential information lives. Drawers hold secondary rails on narrow screens and slide from their edge. Save and share confirmations use a toast, announced to screen readers, which stays at least 5 seconds and pauses on hover or focus.

### Marketing/showcase

**`rig-schematic`** — The signature showcase illustration (see Visual identity). Each part is a real link to its catalog category, highlights on hover and focus, and is named by a callout and a legend, so the drawing is navigation rather than decoration. It draws itself in once when it enters view, then keeps at most the ambient loops allowed in Motion.

**`showcase-frame`** — A hairline panel with registration-mark corners for showcase art and authentic product previews. Previews inside it use live catalog data and real components, never mock values.

**`section-index`** — An `annotation` label such as `02 / Catalog` with a hairline rule, opening each showcase section like a sheet of a drawing set.

**`showcase-card`** — Framer-inspired atmospheric tile used sparingly among otherwise monochrome cards. One focal product composition or authentic UI preview, a lime/blue spotlight within the `effects` caps, an optional brand edge, a strong short heading and minimal text. It is *not* a template for catalog cards.

**`empty-state`** — Useful explanation plus a real next action. A small category illustration is acceptable; full cinematic effects are not necessary for routine empty results.

**`loading-state`** — Match the final layout with neutral skeletons or a small indicator; avoid an endless animated skeleton wall. Skeletons are static `surface-2` blocks, or pulse their opacity between surface-2 and surface-3 at most. No moving shimmer, and static under reduced motion. Keep layout stable and announce relevant results when ready.

## Motion & Animation

### Motion philosophy

**Two modes, following IBM Carbon:**

- **Productive motion** supports work: selection, menus, filter changes, panels, sorting, feedback. It is short, quiet and repeatable.
- **Expressive motion** is the language of showcase surfaces and of rare moments inside the application (opening a finished-build view, a build becoming valid). It may be noticeable and layered, but it never delays a task or hides content.

The surface class decides the mode. On **application surfaces** productive motion is the only mode in normal use: a user repeatedly selecting components should not have to sit through a show. On **showcase surfaces** expressive motion is expected: a static showcase page is as much a defect as a theatrical catalog.

### Duration & easing tokens

Use the exact values in `motion:` rather than arbitrary per-component transitions. They come from the published IBM Carbon motion scale.

| Token | Time | Primary use |
|---|---:|---|
| `{motion.duration-instant}` | 70ms | Immediate press feedback |
| `{motion.duration-quick}` | 110ms | Hover, focus, simple opacity |
| `{motion.duration-short}` | 150ms | Small content/selection shift |
| `{motion.duration-standard}` | 240ms | Popovers, drawers, status messages, summary transitions |
| `{motion.duration-emphasis}` | 400ms | Important large reveal or a showcase entry |
| `{motion.duration-atmosphere}` | 700ms | Rare, non-blocking background dim/atmospheric introduction |
| `{motion.duration-draw}` | 1100ms | Showcase only: one group of schematic strokes drawing in |
| `{motion.duration-signal}` | 3600ms | Showcase only: one signal pulse along a trace (loops) |
| `{motion.duration-ambient}` | 16000ms | Showcase only: one turn of the ambient fan loop |

`{motion.stagger-productive}` (30ms) and `{motion.stagger-showcase}` (70ms) are the only stagger steps. The three showcase durations are RigWorks' own, not Carbon's.

Use productive easing for most actions. Use expressive easing only when the larger visual event earns it. No elastic bounce or spring overshoot by default.

**Easing assignment.** Use *standard* when an element stays visible, *enter* when it arrives, and *exit* when it leaves for good. Panels that leave but stay nearby (drawers, the summary rail) use *standard*, per Carbon. Exits run one step shorter than entrances.

| Event | Duration | Easing |
|---|---|---|
| Press feedback | instant | productive-standard |
| Hover, focus, chip toggle | quick | productive-standard |
| Selection border, row emphasis, results crossfade | short | productive-standard |
| Tooltip in / out | short / quick | productive-enter / productive-exit |
| Menu, popover, toast in / out | standard / short | productive-enter / productive-exit |
| Modal in / out | standard / short | productive-enter / productive-exit |
| Drawer, summary rail open / close | standard | productive-standard |
| Page content swap | short–standard | productive-standard |
| Hero reveal, completed-build reveal | emphasis | expressive-enter |
| Scroll reveal of a showcase block | emphasis | expressive-enter |
| Showcase headline line reveal | atmosphere | expressive-enter |
| Schematic stroke group drawing in | draw | expressive-standard |
| Navigation indicator, results reflow | standard | productive-standard |
| Part-detail shared element | standard | expressive-standard |
| Showcase element leaving | standard | expressive-exit |
| Atmospheric fade-in (once) | atmosphere | expressive-enter |

### Interaction choreography

**Part-card hover (productive):** 110–150ms border/surface emphasis. If the card is a primary clickable target, an optional tiny upward transform (maximum 2px) is permitted in roomy grids, but *not* in tightly packed comparison tables. Inside the card, the image-plate glyph, registration marks and the details arrow respond together (quick to short); nothing else moves.

**Part selected (productive):** respond instantly to the action. Over 150–240ms, show the selected border/state and update the build summary. The card itself should remain at a stable size. Never postpone the actual data update until animation completes.

**Build-summary update (productive):** update price, part name, and status together from the same current data state. A 110–240ms soft crossfade or small local position transition can clarify the change. Do not animate each digit for several seconds or imply unverified totals.

**Compatibility feedback (productive):** show labeled state immediately. A short 150–240ms local transition may emphasize a changed row. Confirmed errors must remain visible after animation; no red flashing, shaking, or repeated pulses.

**Filters/search (productive):** focus states at 110ms. When results change, parts that stay move to their new positions (a layout transition, standard), parts that leave fade out (quick) and new parts fade in (short); the result count crossfades. This must never interrupt keyboard navigation or scrolling, and controls outside the results do not move.

**Menus, tooltips, popovers (productive):** 110–240ms fade with a small 4–8px translation where useful; avoid scaling from zero. Preserve sensible placement and focus throughout.

**Page transitions (productive):** 150–240ms, optional slight fade/translation of *nonpersistent* content; navigation, headings and key controls should feel stable. The navigation indicator slides to the new destination in the same transition. Do not force full-screen page wipe animations for every builder step.

**Hero / feature showcase (expressive):** a coordinated entrance, once per visit to the page: the brand assembly, the headline rising line by line from behind a mask, supporting copy and actions in a showcase stagger, the rig schematic drawing itself, and the atmosphere fading in. The whole sequence settles within about 2 seconds and the primary action is usable from the first frame. No infinite marquee of effects competing with the CTA. The first meaningful content must not depend on the animation finishing. Full rules are in Showcase choreography.

**Completed-build reveal (expressive):** an optional single 400ms coordinated transition bringing the selected components into an attractive review composition; preserve exact component identity and data. Provide an immediate, static equivalent.

### Showcase choreography

These patterns apply **only on showcase surfaces**. They are the reusable vocabulary; new showcase sections combine them rather than inventing others.

- **Scroll reveal.** A block enters once when about a fifth of it is in view: opacity 0→1 and translateY 24px→0 (emphasis, expressive-enter). It never reverses or replays on scroll back, and nothing is hidden from assistive technology while it waits.
- **Showcase stagger.** Siblings in a revealed group follow in `stagger-showcase` steps, adding no more than 560ms in total. Use it for up to 8 items; larger sets reveal as one block.
- **Headline line reveal.** Each line of a `display-hero` or `display-lg` heading rises from behind its own mask (translateY 105%→0, atmosphere, expressive-enter), lines offset by one stagger step. Words stay real, selectable text.
- **Rule draw.** Hairline rules and `section-index` rules grow from the left with `transform: scaleX` (emphasis, expressive-enter).
- **Schematic draw.** The rig schematic's strokes draw in by group (draw, expressive-standard), structure first, then parts, then traces, with callouts fading in last. It runs once, when the drawing enters view.
- **Ambient loops.** A drawing may keep at most two looping details: signal pulses along traces (signal) and one slowly turning fan (ambient, linear). They use `transform`, `opacity` or `stroke-dashoffset` only, live in the art zone, never sit behind body text or controls, and stop under reduced motion.
- **Depth.** Showcase art may respond to a fine pointer with a small tilt and layer offset, and to scroll with a vertical offset, both within `{effects.parallax-limits}` and driven by `transform` on one overdamped follower (no overshoot). Text blocks longer than a heading do not move.
- **Pointer light.** One `{effects.pointer-light}` may follow a fine pointer across hero art. It is absent on touch devices and under reduced motion.
- **Interactive showcase.** Hover and focus on a schematic part or a preview tab respond within quick to short. Keyboard focus produces the same result as hover, and touch gets the same content by tapping.
- **Brand-edge sweep.** A `brand-edge` may cross the top of one showcase frame once as it enters view (atmosphere, expressive-standard).
- **Scroll-linked progress.** A trace may fill as its section scrolls (`transform: scaleY` bound to scroll position). The page itself always scrolls natively: no scroll-jacking, no pinned sections longer than their content, no horizontal scroll hijack.

### Signature RigWorks moments

These are **project-specific interaction patterns**, constrained by the source-based visual and motion systems. They are not claims about Linear, Raycast or Framer.

- **Part-detail reveal:** when opening a real part page, the card's image plate travels and grows into the page's plate as one continuous anchor (standard, expressive-standard) while the rest of the page crossfades and the details follow in a productive stagger. Use the browser's view transitions for this, so the two layouts may differ; where they are unavailable or motion is reduced, the page swaps with a plain fade.
- **Part-to-build handoff:** after selecting a component, the source card registers selection immediately and its corresponding summary slot receives a brief, coordinated 150–240ms reveal. An optional restrained image handoff is allowed only when it is smooth, accurate, and does not shift surrounding rows.
- **Finished-build composition:** on the dedicated build-review surface, real selected components may assemble into a unified product presentation once (400ms). No fabricated 3D representation, no looping celebration, and no dependency on motion for comprehending the result.
- **Brand assembly (showcase only):** on the landing hero, the symbol's two brackets slide 4px into place around the core, then the lime core and wordmark fade in (emphasis, expressive-enter, once). Never replay it on app navigation. Under reduced motion the lockup appears complete.
- **Build validated:** when a build changes into a state where every evaluated check is compatible, the summary shows the success status in words ("All checks passed"). A single `brand-edge` highlight then crosses the summary's top edge once (emphasis, expressive-standard). It does not repeat while the build stays valid, never loops, and is skipped under reduced motion. The success *status* carries the meaning; the lime edge is the brand flourish, tied to "the rig works".

**Productive signatures.** These repeat many times per session, so each finishes within 240ms and never delays data.

- **Slot fill:** the new content in the summary slot enters with opacity 0→1 and translateY 4px→0 (short, productive-enter). The slot border fades from `primary` back to `hairline` over standard. The price total updates in the same frame.
- **Selection mark:** the check icon enters with opacity and scale 0.8→1 (short, productive-enter). No overshoot, and never from scale 0.
- **Compatibility change:** the label, icon and tint switch with the data. The row may fade in its new tint over short. Persistent states (incompatible, conditional) keep their tint; nothing flashes or pulses.
- **Power bar:** the fill is a full-width element scaled with `transform: scaleX(load / capacity)` from the left (standard, productive-standard). The state label changes immediately, not when the bar arrives.
- **Price change:** crossfade old and new values (quick), with an optional 4px offset in the direction of change. No counting animation.
- **Stagger:** only on first render of 8 or fewer items (summary slots, the first row of results, the sections of a part page). Steps of `stagger-productive`, adding no more than 240ms in total. Never on filter or sort updates.
- **Results reflow:** see Filters/search. Parts keep their identity across a filter or sort change, so the eye can follow what stayed.
- **Navigation indicator:** the current-destination pill moves to the new destination (standard, productive-standard). It is one element changing place, not two fading.
- **Count change:** a result count or similar figure crossfades with a 4px vertical offset (quick). No counting animation.
- **Menus and drawers leaving:** every menu, popover, dialog and drawer has an exit as well as an entrance, one step shorter, so nothing vanishes abruptly.
- **Inline messages:** a field error or form message fades in with a 4px offset (short, productive-enter). It never shakes.

**Reduced motion:** every item above, and every showcase pattern, becomes an instant state change, except that opacity fades of quick (110ms) or less may stay. Scroll reveals show their content immediately, the schematic appears fully drawn, ambient loops and pointer effects are removed, and view transitions are skipped.

**Coverage rule:** every major interactive state—selection, deselection, panel opening, search result update, save feedback, and compatibility change—needs deliberate visual feedback. Use the relevant productive motion pattern instead of leaving the application entirely static; reduce or eliminate motion when accessibility preferences require it.

### Restraint & sequencing

- On application surfaces, animate **one focal event at a time**. On showcase surfaces one *sequence* at a time: a hero entrance or a section reveal, not both competing in the same viewport. Never stagger every row in a 100-item results list.
- Keep interaction-to-feedback immediate; animation follows state, not the other way around.
- Never loop decorative effects behind controls, tables, forms or technical explanations.
- **Application surfaces:** no parallax, pointer light, scroll-linked animation or ambient loops. **Showcase surfaces:** these are allowed within Showcase choreography and `{effects.parallax-limits}`.
- **Everywhere:** no scroll-jacking, giant bouncing cards, spring overshoot, auto-rotating 3D products, long full-screen transitions, floating gradient blobs or effects that exist only to fill space.
- Use subtle hover changes consistently rather than different choreography for every card type.

### Performance & accessibility

- Prefer `transform` and `opacity` for movement and fades; avoid animating `top`, `left`, width, height, large shadows or expensive blur across many elements. Use browser profiling rather than assuming an effect is fast.
- Do not add `will-change` to every component. Use it sparingly when measured performance warrants it.
- Showcase effects run on the compositor (`transform`, `opacity`); SVG stroke drawing is limited to the schematic's own box. Ambient loops pause while their drawing is off-screen. Pointer effects are bound to fine pointers and read the pointer at most once per frame.
- Respect `prefers-reduced-motion: reduce`: remove decorative motion, large translations, zoom, parallax and automated atmospheric movement. Important state changes remain instant or use a minimal non-spatial change.
- Motion must never be the only indicator of a change. Use text, shape and state labels in addition to color or animation.
- Keep the UI functional on mid-range laptops and phones. If an effect harms scrolling, input latency, or responsiveness, reduce or remove the effect before sacrificing usability.
- Animation library choices are made in CLAUDE.md. Whatever implements motion must use these tokens and honour the reduced-motion rule. Do not introduce a 3D engine for decoration.

## Responsive Behavior

| Range | Layout intention |
|---|---|
| ≥1440px | Comfortable desktop builder, optional persistent summary rail |
| 1024–1439px | Compact multi-column layout if real content fits; otherwise collapse filters |
| 768–1023px | Main catalog emphasized; secondary panels become tabs/drawers |
| <768px | Single main column, discoverable build summary, full-width controls where needed |
| <480px | Reduce hero display scale, stack card actions, prioritize critical specs |

These are layout **guides**, not a mandate to implement brittle device categories. Breakpoints should respond to content constraints. Marketing card grids can follow Linear's broad 3 → 2 → 1 pattern.

- Display type scales down to approximately 34–36px on the narrowest screens; app text remains readable rather than artificially shrinking.
- Touch controls must remain operable without hover. Target roughly 44px for common tap areas.
- On coarse pointers, controls drawn smaller than 44px (chips, quiet buttons, row actions) extend their hit area to 44×44px without changing their visual size.
- Dense comparison data should use a deliberate narrow-screen pattern (horizontal scrolling with clearly visible column identity, or one-part-at-a-time comparison), not unreadably small fonts.
- Keep product images contained and avoid cropping essential detail at each breakpoint.
- Hover enhancements are optional; selected, active, and focus states are **not** optional.

## Accessibility & Content Integrity

- Aim for WCAG AA readability: normal text ≥4.5:1 and essential non-text indicators ≥3:1. Lime fills always use dark `{colors.on-primary}` text (9:1 or better across states); white on lime (1.37:1) is never allowed. Lime as text, link or focus ring on dark surfaces is 10.4:1 or better.
- Keep readable labels, keyboard focus order, accessible names, form error text and screen-reader announcements for consequential changes.
- Semantic statuses must be expressed in words, not only icons, hue, or motion. This matters doubly with a green brand: brand lime and success green must stay distinguishable by form and wording, not hue alone (see Colors → Brand lime versus success).
- Do not render unsupported claims of compatibility, price, availability or performance as visually authoritative. If the data is unavailable, design the unknown/partial state explicitly.
- Icons should come from a coherent icon set with consistent stroke treatment. Decorative 3D/gradient imagery should not pretend to communicate verified hardware properties.
- UI copy is English. Labels, buttons and table cells must survive long strings (part names, user-named builds) without clipping.

## Do's and Don'ts

### Do

- Start every screen with the graphite canvas, readable text hierarchy and tonal surface ladder.
- Keep lime scarce and meaningful: one lime fill per decision area, plus thin indicators.
- Use the wordmark, tagline and symbol exactly as specified in Brand Identity.
- Treat hardware imagery and authentic interface previews as the visual center.
- Borrow Raycast's command/search clarity, keyboard hints and understated active rows when relevant.
- Give showcase surfaces the schematic identity and expressive choreography; keep atmosphere off application data.
- Use Carbon-based concise motion timings; make repeated configurator work feel instantaneous.
- Show clear compatibility reasoning and distinguish *unknown* from *valid*.
- Build reusable variants from the named components and tokens above.

### Don't

- Drift into neon-green RGB-gaming styling: glowing edges, lime body text, green-on-green panels, lime gradients behind content. Don't mix unrelated saturated accents, and don't reintroduce purple.
- Use brand lime to communicate compatibility, or success green for actions and selection.
- Build a generic dashboard made of huge, identical rounded metric cards.
- Copy Linear/Raycast/Framer logos, proprietary fonts, brand illustrations or page layouts verbatim, or design a symbol that resembles another company's mark.
- Use animations to conceal loading, delay component selection, or repeatedly celebrate basic actions.
- Override accessibility focus, text contrast, semantics or reduced-motion settings for aesthetics.
- Infer technical facts from decorative imagery or pretend missing data has been validated.
- Overwrite these deliberate design rules with a component library's default theme.

## Implementation & Iteration Guide

1. Treat this file as the visual specification. If an implementation choice conflicts with a token or explicit rule, follow the rule unless a concrete accessibility or usability issue requires adaptation.
2. Build tokens first, then shared buttons/fields/cards, then page-specific layouts. Do not duplicate the same design values in unrelated CSS files.
3. Decide whether a new screen is an *application surface* or a *showcase surface* (see Surface classes). The former uses the restrained Linear/Raycast language and productive motion; the latter uses the schematic identity and Showcase choreography.
4. When adding a component, reuse a named variant or define one consistent new variant. Never generate a different corner radius, accent colour, shadow or animation on a whim.
5. Verify states: normal, hover, focus, active, disabled, loading, empty, error, conditional and unknown where applicable.
6. Check narrow widths, long part and build names, keyboard operation, visible status labels, reduced-motion mode and contrast.
7. Profile nontrivial effects on real hardware. If motion causes visible dropped frames or input lag, simplify it.
8. Keep content density intentional. Visual polish does not justify hiding essential specifications or compatibility rationale.

## Known Gaps & Boundaries

- The **structural tokens** (spacing, radii, type-scale structure) are predominantly from Linear; Raycast/Framer patterns are selective. Since v2.0 the colour palette is RigWorks' own. This is a designed synthesis, **not** a claimed extraction of a live RigWorks UI.
- The exact layout for every future feature is not dictated here. New pages should derive their styling from these foundations rather than introducing another visual language.
- The **symbol is provisional** (lead exploration: interlock) and the **display typeface is provisional** (Archivo). Icon set, imagery library, illustration assets, chart palette and any true 3D hardware viewer have not been chosen; do not fabricate them as if already approved.
- Source documents predominantly analyze **marketing pages**. RigWorks-specific configurator controls and their choreography are explicitly derived adaptations, not source-company components.
- **RigWorks decisions from v1.1 that remain in force:** `control-border`, the 14% semantic tints, the overlay opacity, both `elevation` shadows, the interaction-state model, the easing-assignment table (it applies Carbon's standard/enter/exit rule, but the event mapping is RigWorks'), the productive signature motions and the 30ms stagger, and em-based tracking. Their v1.1 colour values were superseded in v2.0.
- **RigWorks decisions in v2.0:** the lime brand palette and its states, the graphite neutral ladder, the semantic hues (chosen for contrast and colour-vision separation from lime; the hex values coincide with steps of Tailwind CSS's default palette, but no Tailwind system is implied), the spotlight colours and caps, `brand-edge`, the lime budget, the brand-lime-versus-success rules, the Brand Identity section, the provisional Archivo display tokens, and the brand-assembly and build-validated moments. Contrast figures in this file were computed for these values.
- **RigWorks decisions in v2.4:** the configurator became two pages. The `part-picker` sheet and the `build-sheet` rail of v2.3 are withdrawn: choosing parts inside a sheet left no room for real filters, and a tall sticky rail forced a second scroller beside the slots. In their place: `instrument-strip`, the tabular `build-slot`, `build-aside`, `part-browser` with `slot-strip`, `filter-rail`, `result-row`, `fit-badge`, `quick-view`, `compare-tray` and `build-dock`, the `check-card` and `measure-bar`, the grouped `compatibility-report`, the side-by-side rules for `comparison-table`, and the 1560px workspace width. All are compositions of existing tokens; no colour, type, spacing or motion token was added.
- **RigWorks decisions in v2.3:** the configurator workspace: `build-slot`, `quantity-stepper`, `summary-bar` and `build-review` (its `part-picker` and `build-sheet` were replaced in v2.4). They are RigWorks compositions of existing tokens; no colour, type or motion token was added.
- **RigWorks decisions in v2.2:** the photographic image plate (lit stage, rim light, containment rules) and its `plate-light` and `plate-rim` colours. v2.1 defined the image plate only as a placeholder for a missing photograph; the real catalog made the photographic state the normal one.
- **RigWorks decisions in v2.1:** the two surface classes; the schematic visual identity (rig schematic, callouts, registration marks, blueprint grid, image plate); the `display-hero` and `annotation` type roles; the edge highlights; the scrolled `top-nav`; Showcase choreography with its draw, signal, ambient and stagger tokens and the parallax limits; and the productive additions (results reflow, navigation indicator, count change, exits, inline messages). v2.0 limited expressive motion to a single restrained hero reveal and banned parallax, pointer light and scroll-linked animation outright. That kept the application calm but left showcase pages indistinct, so v2.1 lifts those limits for showcase surfaces only and keeps them for application surfaces.
- Some component fields are descriptions rather than values (for example `selectionMark`, `indicator`, `track`, `fill`). They tell implementers what to build; they are not machine-readable tokens.
- This file defines appearance and interaction behavior, **not** compatibility algorithms, application architecture, feature completion, or test assertions. Those belong in product specifications and engineering documentation.
