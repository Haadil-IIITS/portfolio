import { gsap } from 'gsap'
import { swarmSound } from './sound'

export type Speed = 1 | 2 | 3
export type TaskKind =
  | 'surface'
  | 'box'
  | 'headline'
  | 'text'
  | 'image'
  | 'row'
  | 'pen'
  | 'pop'
  | 'fade'

export interface Task {
  id: string
  el: HTMLElement
  kind: TaskKind
  parentEl: HTMLElement | null
  order: number
}

export interface StashRecord {
  opacity: string
  opacityPriority: string
  visibility: string
  visibilityPriority: string
  clipPath: string
  clipPathPriority: string
  transform: string
  transformPriority: string
  transformOrigin: string
  transformOriginPriority: string
  pointerEvents: string
  pointerEventsPriority: string
  hadInert: boolean
}

export const CURSORS = [
  { id: 'haadil', name: 'Haadil', colour: '#4da3ff', showLabel: true },
  { id: 'purple', name: '', colour: '#a06bff', showLabel: false },
  { id: 'green', name: '', colour: '#3ddc84', showLabel: false },
  { id: 'orange', name: '', colour: '#ff8a3d', showLabel: false },
  { id: 'cyan', name: '', colour: '#81e7ee', showLabel: false },
  { id: 'pink', name: '', colour: '#ff5ca8', showLabel: false },
  { id: 'gold', name: '', colour: '#f1fa8c', showLabel: false },
  { id: 'coral', name: '', colour: '#ff6b6b', showLabel: false },
  { id: 'mint', name: '', colour: '#5ef2c8', showLabel: false },
  { id: 'indigo', name: '', colour: '#7c8cff', showLabel: false },
] as const

const stashMap = new Map<HTMLElement, StashRecord>()

export function collectTasks(): Task[] {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-swarm]'))
  const nodeSet = new Set(nodes)

  return nodes
    .filter((el) => el.getClientRects().length > 0)
    .map((el, index) => {
      let parentEl: HTMLElement | null = null
      let curr = el.parentElement
      while (curr) {
        if (nodeSet.has(curr)) {
          parentEl = curr
          break
        }
        curr = curr.parentElement
      }
      const rawKind = el.dataset.swarm as TaskKind | undefined
      const kind: TaskKind = rawKind || 'box'
      return {
        id: el.dataset.swarmId || `swarm-${index}`,
        el,
        kind,
        parentEl,
        order: index,
      }
    })
}

function stashElement(el: HTMLElement) {
  if (stashMap.has(el)) return
  stashMap.set(el, {
    opacity: el.style.getPropertyValue('opacity'),
    opacityPriority: el.style.getPropertyPriority('opacity'),
    visibility: el.style.getPropertyValue('visibility'),
    visibilityPriority: el.style.getPropertyPriority('visibility'),
    clipPath: el.style.getPropertyValue('clip-path'),
    clipPathPriority: el.style.getPropertyPriority('clip-path'),
    transform: el.style.getPropertyValue('transform'),
    transformPriority: el.style.getPropertyPriority('transform'),
    transformOrigin: el.style.getPropertyValue('transform-origin'),
    transformOriginPriority: el.style.getPropertyPriority('transform-origin'),
    pointerEvents: el.style.getPropertyValue('pointer-events'),
    pointerEventsPriority: el.style.getPropertyPriority('pointer-events'),
    hadInert: el.inert,
  })
}

export function restoreElement(el: HTMLElement) {
  const rec = stashMap.get(el)
  if (!rec) return

  const restoreProp = (prop: string, val: string, prio: string) => {
    if (val) el.style.setProperty(prop, val, prio)
    else el.style.removeProperty(prop)
  }

  restoreProp('opacity', rec.opacity, rec.opacityPriority)
  restoreProp('visibility', rec.visibility, rec.visibilityPriority)
  restoreProp('clip-path', rec.clipPath, rec.clipPathPriority)
  restoreProp('transform', rec.transform, rec.transformPriority)
  restoreProp('transform-origin', rec.transformOrigin, rec.transformOriginPriority)
  restoreProp('pointer-events', rec.pointerEvents, rec.pointerEventsPriority)
  el.inert = rec.hadInert
  stashMap.delete(el)
}

export function hideTargets(tasks: Task[]) {
  for (const { el } of tasks) {
    stashElement(el)
    el.style.setProperty('opacity', '0', 'important')
    el.style.setProperty('pointer-events', 'none')
    el.inert = true
  }
}

export function restoreAllTargets() {
  for (const el of Array.from(stashMap.keys())) {
    restoreElement(el)
  }
}

export function setCursorPos(cursor: HTMLElement, x: number, y: number) {
  cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`
  cursor.dataset.cx = String(x)
  cursor.dataset.cy = String(y)
}

export function getCursorPos(cursor: HTMLElement): { x: number; y: number } {
  return {
    x: Number(cursor.dataset.cx ?? window.innerWidth / 2),
    y: Number(cursor.dataset.cy ?? window.innerHeight / 2),
  }
}

// Measure wrapped lines & character caret positions via DOM Range
interface CharSample {
  x: number
  y: number
  h: number
  lineIdx: number
}

interface LineBand {
  top: number
  bottom: number
  startIdx: number
  endIdx: number
}

interface TextGeometry {
  width: number
  height: number
  chars: CharSample[]
  lines: LineBand[]
}

function measureTextGeometry(el: HTMLElement): TextGeometry | null {
  const elRect = el.getBoundingClientRect()
  if (elRect.width < 2 || elRect.height < 2) return null

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      if (parent.closest('.sr-only')) return NodeFilter.FILTER_REJECT
      if (!node.textContent || !node.textContent.trim().length) return NodeFilter.FILTER_SKIP
      return NodeFilter.FILTER_ACCEPT
    },
  })

  const rawChars: { left: number; right: number; top: number; bottom: number }[] = []
  const range = document.createRange()

  let node: Node | null = walker.nextNode()
  while (node) {
    const text = node.textContent || ''
    // Step through characters; coalesce whitespace cleanly
    for (let i = 0; i < text.length; i++) {
      try {
        range.setStart(node, i)
        range.setEnd(node, i + 1)
        const rects = range.getClientRects()
        const r = rects[0]
        if (r && r.height > 0) {
          rawChars.push({
            left: r.left - elRect.left,
            right: r.right - elRect.left,
            top: r.top - elRect.top,
            bottom: r.bottom - elRect.top,
          })
        }
      } catch {
        // ignore range boundary errors
      }
    }
    node = walker.nextNode()
  }

  if (rawChars.length === 0) return null

  // Group characters into wrapped visual lines
  const lines: LineBand[] = []
  const chars: CharSample[] = []
  let currentLineTop = rawChars[0].top
  let currentLineBottom = rawChars[0].bottom
  let lineStartIdx = 0

  for (let i = 0; i < rawChars.length; i++) {
    const c = rawChars[i]
    const midY = (c.top + c.bottom) * 0.5
    const lineH = Math.max(8, currentLineBottom - currentLineTop)
    const isSameLine = midY >= currentLineTop - lineH * 0.35 && midY <= currentLineBottom + lineH * 0.35

    if (!isSameLine && chars.length > lineStartIdx) {
      lines.push({
        top: currentLineTop,
        bottom: currentLineBottom,
        startIdx: lineStartIdx,
        endIdx: chars.length - 1,
      })
      currentLineTop = c.top
      currentLineBottom = c.bottom
      lineStartIdx = chars.length
    } else {
      currentLineTop = Math.min(currentLineTop, c.top)
      currentLineBottom = Math.max(currentLineBottom, c.bottom)
    }

    chars.push({
      x: c.right,
      y: c.top,
      h: Math.max(10, c.bottom - c.top),
      lineIdx: lines.length,
    })
  }

  lines.push({
    top: currentLineTop,
    bottom: currentLineBottom,
    startIdx: lineStartIdx,
    endIdx: chars.length - 1,
  })

  // Expand line vertical bounds cleanly so ascenders/descenders never clip
  for (let l = 0; l < lines.length; l++) {
    const prev = lines[l - 1]
    const next = lines[l + 1]
    lines[l].top = prev ? (prev.bottom + lines[l].top) * 0.5 : -6
    lines[l].bottom = next ? (lines[l].bottom + next.top) * 0.5 : elRect.height + 6
  }

  return {
    width: elRect.width,
    height: elRect.height,
    chars,
    lines,
  }
}

export interface TaskHandle {
  setSpeed: (next: Speed) => void
  finishNow: () => void
  cancel: () => void
  getEl: () => HTMLElement
}

export interface RunTaskArgs {
  task: Task
  cursor: HTMLElement
  colour: string
  overlay: HTMLElement
  speed: Speed
  onDone: () => void
}

export function runTask({
  task,
  cursor,
  colour,
  overlay,
  speed,
  onDone,
}: RunTaskArgs): TaskHandle {
  const { el, kind } = task
  const origin = getCursorPos(cursor)
  let cleaned = false
  let completed = false

  // Ensure parent paper section background reveals when first child builds
  const paperSection = el.closest<HTMLElement>('section.paper')
  if (paperSection && !paperSection.classList.contains('swarm-surface-ready')) {
    paperSection.classList.add('swarm-surface-ready')
  }

  const state = { approach: 0, act: 0 }
  let activePhase = false
  let lastBadge = ''
  let lastCharSoundIdx = -1

  const helper = document.createElement('div')
  helper.className = `swarm-helper swarm-helper--${kind}`
  helper.style.setProperty('--c', colour)
  helper.setAttribute('aria-hidden', 'true')
  helper.style.visibility = 'hidden'
  overlay.append(helper)

  const badge = document.createElement('span')
  badge.className = 'swarm-badge'

  // Optional corner handles for DRAW / box
  const handles: HTMLElement[] = []
  if (kind === 'surface' || kind === 'box') {
    for (const pos of ['tl', 'tr', 'bl', 'br']) {
      const h = document.createElement('i')
      h.className = `swarm-handle swarm-handle--${pos}`
      helper.append(h)
      handles.push(h)
    }
    helper.append(badge)
  } else if (kind === 'row') {
    helper.append(badge)
  }

  // Caret element for TYPE
  let caret: HTMLDivElement | null = null
  let textGeo: TextGeometry | null = null
  if (kind === 'text' || kind === 'headline') {
    // Temporarily unhide invisibly to measure Range cleanly at scale 1
    const prevOp = el.style.getPropertyValue('opacity')
    el.style.setProperty('opacity', '0', 'important')
    el.style.removeProperty('clip-path')
    textGeo = measureTextGeometry(el)
    el.style.setProperty('opacity', prevOp || '0', 'important')

    caret = document.createElement('div')
    caret.className = 'swarm-caret'
    caret.style.setProperty('--c', colour)
    caret.style.visibility = 'hidden'
    overlay.append(caret)
  }

  // Ghost element for DUPLICATE (row)
  let ghost: HTMLElement | null = null
  let gapBar: HTMLElement | null = null
  let prevSibling: HTMLElement | null = null
  if (kind === 'row') {
    const prev = el.previousElementSibling as HTMLElement | null
    if (prev && prev.getClientRects().length > 0 && !stashMap.has(prev)) {
      prevSibling = prev
      ghost = document.createElement('div')
      ghost.className = 'swarm-dup-ghost'
      ghost.style.setProperty('--c', colour)
      ghost.style.visibility = 'hidden'
      overlay.append(ghost)

      gapBar = document.createElement('div')
      gapBar.className = 'swarm-gap-bar'
      gapBar.style.visibility = 'hidden'
      gapBar.append(badge)
      overlay.append(gapBar)
    }
  }

  // Pen endpoints
  let penStartDot: HTMLElement | null = null
  let penEndDot: HTMLElement | null = null
  if (kind === 'pen') {
    penStartDot = document.createElement('span')
    penStartDot.className = 'swarm-pen-dot'
    penStartDot.style.setProperty('--c', colour)
    penStartDot.style.visibility = 'hidden'
    penEndDot = document.createElement('span')
    penEndDot.className = 'swarm-pen-dot'
    penEndDot.style.setProperty('--c', colour)
    penEndDot.style.visibility = 'hidden'
    overlay.append(penStartDot, penEndDot)
  }

  // Click ripple for POP
  let ripple: HTMLElement | null = null
  if (kind === 'pop') {
    ripple = document.createElement('span')
    ripple.className = 'swarm-ripple'
    ripple.style.setProperty('--c', colour)
    ripple.style.visibility = 'hidden'
    overlay.append(ripple)
  }

  function travelDuration(): number {
    const r = el.getBoundingClientRect()
    const dx = r.left - origin.x
    const dy = r.top - origin.y
    const dist = Math.hypot(dx, dy)
    return Math.max(0.24, Math.min(0.68, 0.22 + dist / 1900))
  }

  function cleanup(restore = true) {
    if (cleaned) return
    cleaned = true
    cursor.classList.remove('is-crosshair', 'is-pen')
    helper.remove()
    caret?.remove()
    ghost?.remove()
    gapBar?.remove()
    penStartDot?.remove()
    penEndDot?.remove()
    ripple?.remove()
    if (restore) {
      restoreElement(el)
    }
  }

  function paint() {
    if (cleaned) return
    const r = el.getBoundingClientRect()

    // Approach phase: travel smoothly to target's entry point
    if (!activePhase) {
      const targetX = kind === 'headline' || kind === 'text' ? r.left : r.left
      const targetY = kind === 'headline' || kind === 'text' ? r.top + Math.min(18, r.height * 0.5) : r.top
      const cx = origin.x + (targetX - origin.x) * state.approach
      const cy = origin.y + (targetY - origin.y) * state.approach
      setCursorPos(cursor, cx, cy)
      return
    }

    const p = state.act

    if (kind === 'surface' || kind === 'box') {
      // Reveal real surface incrementally with neutral-grey wireframe -> real surface
      el.style.setProperty('opacity', '1', 'important')
      el.style.setProperty('clip-path', `inset(0 ${(1 - p) * 100}% ${(1 - p) * 100}% 0)`)

      const w = Math.max(2, r.width * p)
      const h = Math.max(2, r.height * p)
      helper.style.visibility = 'visible'
      helper.style.transform = `translate3d(${r.left}px, ${r.top}px, 0)`
      helper.style.width = `${w}px`
      helper.style.height = `${h}px`

      // Transition from neutral-grey wireframe to real surface near completion
      if (p < 0.88) {
        helper.classList.add('is-wireframe')
      } else {
        helper.classList.remove('is-wireframe')
      }

      const label = `${Math.round(w)} × ${Math.round(h)}`
      if (label !== lastBadge) {
        badge.textContent = label
        lastBadge = label
      }
      setCursorPos(cursor, r.left + w, r.top + h)
    } else if (kind === 'headline' || kind === 'text') {
      el.style.setProperty('opacity', '1', 'important')

      // Headline starts at ~40% scale and steps up in 4 crisp increments
      let scale = 1
      if (kind === 'headline') {
        el.style.setProperty('transform-origin', 'left top')
        if (p < 0.25) scale = 0.42
        else if (p < 0.5) scale = 0.58
        else if (p < 0.75) scale = 0.76
        else if (p < 0.94) scale = 0.9
        else scale = 1
        el.style.setProperty('transform', `scale(${scale})`)
      }

      const curRect = el.getBoundingClientRect()

      if (textGeo && textGeo.chars.length > 0) {
        const totalChars = textGeo.chars.length
        const charIdx = Math.min(totalChars - 1, Math.floor(p * totalChars))
        const ch = textGeo.chars[charIdx]
        const line = textGeo.lines[ch.lineIdx]
        const w = textGeo.width + 6

        if (ch.lineIdx === 0) {
          el.style.setProperty(
            'clip-path',
            `polygon(-4px -4px, ${ch.x}px -4px, ${ch.x}px ${line.bottom}px, -4px ${line.bottom}px)`,
          )
        } else {
          el.style.setProperty(
            'clip-path',
            `polygon(-4px -4px, ${w}px -4px, ${w}px ${line.top}px, ${ch.x}px ${line.top}px, ${ch.x}px ${line.bottom}px, -4px ${line.bottom}px)`,
          )
        }

        const vx = curRect.left + ch.x * scale
        const vy = curRect.top + ch.y * scale
        const vh = ch.h * scale

        if (caret) {
          caret.style.visibility = 'visible'
          caret.style.transform = `translate3d(${vx}px, ${vy}px, 0)`
          caret.style.height = `${Math.max(12, vh)}px`
        }

        setCursorPos(cursor, vx + 3, vy + vh * 0.75)

        if (charIdx !== lastCharSoundIdx && charIdx % 2 === 0) {
          lastCharSoundIdx = charIdx
          swarmSound.playTick(speed)
        }
      } else {
        el.style.setProperty('clip-path', `inset(0 ${(1 - p) * 100}% 0 0)`)
        const vx = curRect.left + curRect.width * p
        const vy = curRect.top
        if (caret) {
          caret.style.visibility = 'visible'
          caret.style.transform = `translate3d(${vx}px, ${vy}px, 0)`
          caret.style.height = `${Math.max(14, curRect.height)}px`
        }
        setCursorPos(cursor, vx, vy + curRect.height * 0.5)
      }
    } else if (kind === 'image') {
      el.style.setProperty('opacity', '1', 'important')
      el.style.setProperty('clip-path', `inset(0 0 ${(1 - p) * 100}% 0)`)
      const sweepY = r.top + r.height * p
      helper.style.visibility = 'visible'
      helper.style.transform = `translate3d(${r.left}px, ${sweepY}px, 0)`
      helper.style.width = `${r.width}px`
      helper.style.height = '2px'
      setCursorPos(cursor, r.left + r.width * (0.2 + 0.8 * p), sweepY)
    } else if (kind === 'pen') {
      el.style.setProperty('opacity', '1', 'important')
      el.style.setProperty('clip-path', `inset(0 ${(1 - p) * 100}% 0 0)`)
      const tipX = r.left + r.width * p
      const midY = r.top + r.height * 0.5
      helper.style.visibility = 'visible'
      helper.style.transform = `translate3d(${r.left}px, ${midY}px, 0)`
      helper.style.width = `${Math.max(1, r.width * p)}px`
      helper.style.height = '1px'
      if (penStartDot && penEndDot) {
        penStartDot.style.visibility = 'visible'
        penStartDot.style.transform = `translate3d(${r.left - 3}px, ${midY - 3}px, 0)`
        penEndDot.style.visibility = 'visible'
        penEndDot.style.transform = `translate3d(${tipX - 3}px, ${midY - 3}px, 0)`
      }
      setCursorPos(cursor, tipX, midY)
    } else if (kind === 'pop') {
      el.style.setProperty('opacity', '1', 'important')
      // Restrained overshoot: 0.76 -> 1.04 -> 1.0
      const s = p < 0.72 ? 0.76 + (p / 0.72) * 0.28 : 1.04 - ((p - 0.72) / 0.28) * 0.04
      el.style.setProperty('transform', `scale(${s})`)
      const cx = r.left + r.width * 0.5
      const cy = r.top + r.height * 0.5
      if (ripple) {
        ripple.style.visibility = 'visible'
        const rs = 0.4 + p * 1.4
        ripple.style.transform = `translate3d(${r.left}px, ${r.top}px, 0) scale(${rs})`
        ripple.style.opacity = String(Math.max(0, 1 - p))
      }
      setCursorPos(cursor, cx, cy)
    } else if (kind === 'row') {
      if (prevSibling && ghost && gapBar) {
        const pr = prevSibling.getBoundingClientRect()
        const gx = pr.left + (r.left - pr.left) * p
        const gy = pr.top + (r.top - pr.top) * p

        ghost.style.visibility = p < 0.92 ? 'visible' : 'hidden'
        ghost.style.transform = `translate3d(${gx}px, ${gy}px, 0)`
        ghost.style.width = `${r.width}px`
        ghost.style.height = `${r.height}px`

        // Show red measured gap between prevSibling and target
        const isVertical = Math.abs(r.top - pr.bottom) >= Math.abs(r.left - pr.right)
        gapBar.style.visibility = 'visible'
        if (isVertical) {
          const gap = Math.max(0, Math.round(r.top - pr.bottom))
          const midX = r.left + r.width * 0.5
          gapBar.style.transform = `translate3d(${midX}px, ${pr.bottom}px, 0)`
          gapBar.style.width = '1px'
          gapBar.style.height = `${Math.max(2, r.top - pr.bottom)}px`
          const lbl = `↕ ${gap}px`
          if (lbl !== lastBadge) {
            badge.textContent = lbl
            lastBadge = lbl
          }
        } else {
          const gap = Math.max(0, Math.round(r.left - pr.right))
          const midY = r.top + r.height * 0.5
          gapBar.style.transform = `translate3d(${pr.right}px, ${midY}px, 0)`
          gapBar.style.width = `${Math.max(2, r.left - pr.right)}px`
          gapBar.style.height = '1px'
          const lbl = `↔ ${gap}px`
          if (lbl !== lastBadge) {
            badge.textContent = lbl
            lastBadge = lbl
          }
        }

        if (p > 0.72) {
          el.style.setProperty('opacity', '1', 'important')
          el.style.setProperty('clip-path', `inset(0 ${(1 - (p - 0.72) / 0.28) * 100}% 0 0)`)
        }
        setCursorPos(cursor, gx + r.width * 0.4, gy + r.height * 0.5)
      } else {
        // First sibling: draw compact box
        el.style.setProperty('opacity', '1', 'important')
        el.style.setProperty('clip-path', `inset(0 ${(1 - p) * 100}% ${(1 - p) * 100}% 0)`)
        const w = Math.max(2, r.width * p)
        const h = Math.max(2, r.height * p)
        helper.style.visibility = 'visible'
        helper.style.transform = `translate3d(${r.left}px, ${r.top}px, 0)`
        helper.style.width = `${w}px`
        helper.style.height = `${h}px`
        const lbl = `${Math.round(w)} × ${Math.round(h)}`
        if (lbl !== lastBadge) {
          badge.textContent = lbl
          lastBadge = lbl
        }
        setCursorPos(cursor, r.left + w, r.top + h)
      }
    } else {
      // FADE
      el.style.setProperty('opacity', String(p), 'important')
      setCursorPos(cursor, r.left + r.width * 0.5, r.top + r.height * 0.5)
    }
  }

  const durations: Record<TaskKind, number> = {
    surface: 0.85,
    box: 0.82,
    headline: 1.05,
    text: 0.58,
    image: 0.65,
    row: 0.58,
    pen: 0.55,
    pop: 0.38,
    fade: 0.55,
  }

  const tl = gsap.timeline({
    paused: true,
    onComplete: () => {
      if (completed) return
      completed = true
      cleanup(true)
      swarmSound.playLand()
      onDone()
    },
  })

  tl.to(state, {
    approach: 1,
    duration: travelDuration(),
    ease: 'power2.out',
    onUpdate: paint,
  })
    .call(() => {
      activePhase = true
      if (kind === 'surface' || kind === 'box') {
        cursor.classList.add('is-crosshair')
        swarmSound.playClick()
      } else if (kind === 'pen') {
        cursor.classList.add('is-pen')
      } else if (kind === 'pop') {
        swarmSound.playClick()
      }
      paint()
    })
    .to(state, {
      act: 1,
      duration: durations[kind],
      ease: kind === 'headline' ? 'none' : 'power1.inOut',
      onUpdate: paint,
    })
    .to({}, { duration: 0.2 })

  tl.timeScale(speed).play()

  return {
    setSpeed(next: Speed) {
      tl.timeScale(next)
    },
    finishNow() {
      if (completed) return
      completed = true
      tl.kill()
      cleanup(true)
      onDone()
    },
    cancel() {
      tl.kill()
      cleanup(true)
    },
    getEl() {
      return el
    },
  }
}

// Red alignment guide dragged from left viewport edge to a layout target's real left margin
export function runGuide({
  target,
  cursor,
  overlay,
  speed,
  onDone,
}: {
  target: HTMLElement
  cursor: HTMLElement
  overlay: HTMLElement
  speed: Speed
  onDone?: () => void
}) {
  const origin = getCursorPos(cursor)
  const guide = document.createElement('div')
  guide.className = 'swarm-guide'
  guide.setAttribute('aria-hidden', 'true')
  const tag = document.createElement('span')
  tag.className = 'swarm-guide-tag'
  guide.append(tag)
  overlay.append(guide)

  const state = { approach: 0, drag: 0 }
  let dragging = false
  let cleaned = false

  function paint() {
    if (cleaned) return
    const r = target.getBoundingClientRect()
    const targetX = Math.max(12, r.left)
    const anchorY = Math.max(84, Math.min(window.innerHeight - 100, r.top + 24))

    if (!dragging) {
      setCursorPos(cursor, origin.x * (1 - state.approach), origin.y + (anchorY - origin.y) * state.approach)
      return
    }

    const curX = targetX * state.drag
    guide.style.left = `${curX}px`
    guide.style.opacity = String(0.35 + 0.65 * state.drag)
    tag.textContent = `${Math.round(curX)}px`
    tag.style.top = `${anchorY - 12}px`
    setCursorPos(cursor, curX, anchorY)
  }

  const tl = gsap.timeline({
    paused: true,
    onComplete: () => onDone?.(),
  })

  tl.to(state, { approach: 1, duration: 0.25, ease: 'power2.out', onUpdate: paint })
    .call(() => {
      dragging = true
      swarmSound.playClick()
      paint()
    })
    .to(state, { drag: 1, duration: 0.48, ease: 'power2.inOut', onUpdate: paint })

  tl.timeScale(speed).play()

  return {
    setSpeed(next: Speed) {
      tl.timeScale(next)
    },
    fadeOut() {
      gsap.to(guide, {
        opacity: 0,
        duration: 0.35,
        onComplete: () => {
          cleaned = true
          guide.remove()
        },
      })
    },
    cancel() {
      cleaned = true
      tl.kill()
      guide.remove()
    },
  }
}

// Harmless decorative typo correction overlay near the end of the opening sequence
export function runDecorativeEdit({
  anchor,
  cursor,
  colour,
  overlay,
  speed,
  onDone,
}: {
  anchor: HTMLElement
  cursor: HTMLElement
  colour: string
  overlay: HTMLElement
  speed: Speed
  onDone: () => void
}) {
  const origin = getCursorPos(cursor)
  const chip = document.createElement('div')
  chip.className = 'swarm-edit-chip'
  chip.style.setProperty('--c', colour)
  chip.setAttribute('aria-hidden', 'true')
  chip.style.visibility = 'hidden'
  const prefix = document.createElement('span')
  prefix.textContent = 'STATUS // '
  const word = document.createElement('span')
  word.className = 'swarm-edit-word'
  word.textContent = 'onlne'
  chip.append(prefix, word)
  overlay.append(chip)

  let cleaned = false
  const state = { t: 0 }

  function positionChip() {
    if (cleaned) return
    const r = anchor.getBoundingClientRect()
    const x = Math.max(12, Math.min(window.innerWidth - 175, r.right + 12))
    const y = r.right + 175 > window.innerWidth ? Math.max(68, r.top - 28) : r.top - 2
    chip.style.transform = `translate3d(${x}px, ${y}px, 0)`
  }

  const tl = gsap.timeline({
    paused: true,
    onComplete: () => {
      cleaned = true
      chip.remove()
      onDone()
    },
  })

  tl.call(() => {
    positionChip()
    chip.style.visibility = 'visible'
    const cr = word.getBoundingClientRect()
    gsap.to(state, {
      t: 1,
      duration: 0.25,
      onUpdate: () => {
        positionChip()
        const wr = word.getBoundingClientRect()
        setCursorPos(cursor, origin.x + (wr.left + wr.width * 0.5 - origin.x) * state.t, origin.y + (wr.top + wr.height * 0.5 - origin.y) * state.t)
      },
    })
  })
    .to({}, { duration: 0.28 })
    .call(() => {
      positionChip()
      word.classList.add('is-selected')
      swarmSound.playClick()
    })
    .to({}, { duration: 0.24 })
    .call(() => {
      positionChip()
      word.classList.remove('is-selected')
      word.textContent = 'onli'
      swarmSound.playTick(speed)
    })
    .to({}, { duration: 0.09 })
    .call(() => {
      positionChip()
      word.textContent = 'online'
      swarmSound.playTick(speed)
    })
    .to({}, { duration: 0.24 })
    .to(chip, { opacity: 0, duration: 0.25 })

  tl.timeScale(speed).play()

  return {
    setSpeed(next: Speed) {
      tl.timeScale(next)
    },
    cancel() {
      cleaned = true
      tl.kill()
      chip.remove()
    },
  }
}
