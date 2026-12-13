import { gsap } from '@/lib/scroll-fx'

export interface SwarmHandle {
  cancel: () => void
}

export interface SwarmOptions {
  reduced: boolean
  speed: 1 | 2 | 3
  onDone: () => void
}

type Kind = 'text' | 'media' | 'box'

interface DocRect {
  left: number
  top: number
  width: number
  height: number
}

interface Target {
  el: HTMLElement
  kind: Kind
  docRect: DocRect
  built: boolean
}

interface Cursor {
  el: HTMLDivElement
}

const NAMES = ['NOVA', 'PIXEL', 'RUNE', 'ECHO', 'VALE', 'JUNO']
const HUES = ['#00e5ff', '#305eff', '#d4af37', '#5ef2a0', '#e62e2d', '#c792ea']

const TEXT_TAGS = new Set([
  'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'SPAN', 'A', 'LI',
  'BLOCKQUOTE', 'FIGCAPTION', 'BUTTON', 'STRONG', 'EM', 'SMALL', 'LABEL',
  'DT', 'DD', 'TD', 'TH',
])

function classify(el: HTMLElement): Kind {
  if (el.tagName === 'IMG') return 'media'
  const text = (el.textContent || '').trim()
  if (!text && el.querySelector('img, svg')) return 'media'
  if (TEXT_TAGS.has(el.tagName) && text && el.children.length <= 1 && text.length < 240) {
    return 'text'
  }
  return 'box'
}

function docRectOf(el: HTMLElement): DocRect {
  const r = el.getBoundingClientRect()
  return {
    left: r.left + window.scrollX,
    top: r.top + window.scrollY,
    width: r.width,
    height: r.height,
  }
}

function collectTargets(root: HTMLElement): Target[] {
  const raw = new Set<HTMLElement>()

  root.querySelectorAll<HTMLElement>('[data-reveal-group]').forEach((group) => {
    const items = group.querySelectorAll<HTMLElement>('[data-reveal-item]')
    if (items.length) items.forEach((item) => raw.add(item))
    else raw.add(group)
  })
  root.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => raw.add(el))
  root.querySelectorAll<HTMLElement>('[data-draw], [data-gauge]').forEach((el) => raw.add(el))
  root.querySelectorAll<HTMLElement>('img').forEach((el) => raw.add(el))

  const all = Array.from(raw)
  // Keep only the innermost selected elements — drop any that merely wrap another selected one.
  const leaves = all.filter((el) => !all.some((other) => other !== el && el.contains(other)))

  leaves.sort((a, b) => {
    const pos = a.compareDocumentPosition(b)
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1
    return 0
  })

  return leaves
    .map((el) => ({ el, kind: classify(el), docRect: docRectOf(el), built: false }))
    .filter((t) => t.docRect.width > 4 && t.docRect.height > 4)
}

function createCursor(i: number): Cursor {
  const el = document.createElement('div')
  el.className = 'swarm-cursor'
  const hue = HUES[i % HUES.length]
  const name = NAMES[i % NAMES.length]
  el.style.setProperty('--swarm-cursor-color', hue)
  el.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" fill="${hue}" aria-hidden="true"><path d="M4 2l15 7.2-6.4 1.9-2 6.4L4 2z"/></svg><span class="swarm-cursor__tag">${name}</span>`
  return { el }
}

function renderPiece(stage: HTMLElement, target: Target, swarmBg: string) {
  const { docRect: rect, el, kind } = target
  const piece = document.createElement('div')
  piece.className = `swarm-piece swarm-piece--${kind}`
  piece.style.left = `${rect.left}px`
  piece.style.top = `${rect.top}px`
  piece.style.width = `${rect.width}px`
  piece.style.height = `${rect.height}px`
  const cs = window.getComputedStyle(el)
  piece.style.borderRadius = cs.borderRadius
  stage.appendChild(piece)

  const tl = gsap.timeline()
  tl.fromTo(
    piece,
    { scaleX: 0, transformOrigin: 'left top' },
    { scaleX: 1, duration: 0.16, ease: 'power2.out' },
  ).fromTo(
    piece,
    { scaleY: 0, transformOrigin: 'left top' },
    { scaleY: 1, duration: 0.12, ease: 'power2.out' },
  )

  if (rect.width > 40 && rect.height > 18) {
    const badge = document.createElement('span')
    badge.className = 'swarm-piece__badge'
    badge.textContent = `${Math.round(rect.width)}×${Math.round(rect.height)}`
    piece.appendChild(badge)
    tl.fromTo(badge, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, '-=0.08')
    tl.to(badge, { autoAlpha: 0, duration: 0.2 }, '+=0.3')
  }

  if (kind === 'text') {
    const span = document.createElement('span')
    span.className = 'swarm-piece__text'
    span.style.fontFamily = cs.fontFamily
    span.style.fontSize = cs.fontSize
    span.style.fontWeight = cs.fontWeight
    span.style.lineHeight = cs.lineHeight
    span.style.letterSpacing = cs.letterSpacing
    span.style.color = cs.color
    span.style.textAlign = cs.textAlign
    piece.style.background = 'transparent'
    piece.appendChild(span)
    const full = el.textContent || ''
    const dur = gsap.utils.clamp(0.22, 1.6, full.length * 0.018)
    const typing = { i: 0 }
    tl.to(typing, {
      i: full.length,
      duration: dur,
      ease: 'none',
      onUpdate: () => {
        const n = Math.round(typing.i)
        span.textContent = full.slice(0, n) + (n < full.length ? '▍' : '')
      },
    })
  } else if (kind === 'media') {
    const source = el.tagName === 'IMG' ? el : el.querySelector('img')
    if (source) {
      const img = source.cloneNode(false) as HTMLImageElement
      img.style.width = '100%'
      img.style.height = '100%'
      img.style.objectFit = window.getComputedStyle(source).objectFit || 'cover'
      img.removeAttribute('loading')
      piece.appendChild(img)
    }
    const mask = document.createElement('div')
    mask.className = 'swarm-piece__mask'
    mask.style.background = swarmBg
    piece.appendChild(mask)
    tl.fromTo(
      mask,
      { scaleY: 1, transformOrigin: 'top' },
      { scaleY: 0, duration: 0.5, ease: 'power2.inOut' },
      '+=0.05',
    )
  } else {
    const clone = el.cloneNode(true) as HTMLElement
    clone.style.margin = '0'
    clone.style.width = '100%'
    clone.style.height = '100%'
    clone.removeAttribute('data-reveal')
    clone.removeAttribute('data-reveal-item')
    piece.style.background = 'transparent'
    piece.appendChild(clone)
    tl.fromTo(clone, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }, '-=0.04')
  }
}

export function runSwarmRebuild(host: HTMLElement, opts: SwarmOptions): SwarmHandle {
  const { reduced, speed, onDone } = opts
  let finished = false

  const main = document.getElementById('main')
  if (!main) {
    opts.onDone()
    return { cancel: () => {} }
  }

  function finish() {
    if (finished) return
    finished = true
    host.innerHTML = ''
    onDone()
  }

  if (reduced) {
    const t = gsap.delayedCall(0.3, finish)
    return { cancel: () => { t.kill(); finish() } }
  }

  const docHeight = document.documentElement.scrollHeight
  const startY = window.scrollY
  const maxY = Math.max(0, docHeight - window.innerHeight)
  const swarmBg = window.getComputedStyle(host).getPropertyValue('--swarm-bg') || '#070b14'

  const targets = collectTargets(main)
  if (targets.length === 0) {
    const t = gsap.delayedCall(0.3, finish)
    return { cancel: () => { t.kill(); finish() } }
  }

  host.innerHTML = ''
  const stage = document.createElement('div')
  stage.className = 'swarm-stage'
  stage.style.height = `${docHeight}px`
  host.appendChild(stage)

  const cursorLayer = document.createElement('div')
  cursorLayer.className = 'swarm-cursors'
  host.appendChild(cursorLayer)

  const cursorCount = Math.min(5, Math.max(2, Math.round(targets.length / 9)))
  const cursors = Array.from({ length: cursorCount }, (_, i) => createCursor(i))
  cursors.forEach((c) => cursorLayer.appendChild(c.el))

  const proxy = { y: startY }
  let cursorIndex = 0
  let targetIndex = 0

  function applyScroll() {
    stage.style.transform = `translateY(${-proxy.y}px)`
  }

  function moveCursorTo(cursor: Cursor, vx: number, vy: number) {
    gsap.to(cursor.el, { x: vx, y: vy, duration: 0.32, ease: 'power2.out', overwrite: 'auto' })
  }

  function buildOne(target: Target) {
    target.built = true
    const cursor = cursors[cursorIndex % cursors.length]
    cursorIndex += 1
    const vx = target.docRect.left + target.docRect.width / 2
    const vy = target.docRect.top - proxy.y + Math.min(target.docRect.height, 36) / 2
    moveCursorTo(cursor, vx, vy)
    renderPiece(stage, target, swarmBg)
  }

  function checkTargets() {
    const threshold = proxy.y + window.innerHeight * 0.86
    while (targetIndex < targets.length && targets[targetIndex].docRect.top < threshold) {
      buildOne(targets[targetIndex])
      targetIndex += 1
    }
  }

  applyScroll()

  const timeline = gsap.timeline({ onComplete: finish })

  timeline.set(host, { autoAlpha: 0 })
  timeline.set(
    cursors.map((c) => c.el),
    { x: window.innerWidth / 2, y: window.innerHeight / 2, autoAlpha: 0, scale: 0.6 },
  )
  timeline.to(host, { autoAlpha: 1, duration: 0.32 })
  timeline.to(
    cursors.map((c) => c.el),
    { autoAlpha: 1, scale: 1, duration: 0.28, stagger: 0.06 },
    '<',
  )

  timeline.to(proxy, {
    y: 0,
    duration: gsap.utils.clamp(0.15, 0.6, startY / 2400),
    ease: 'power2.inOut',
    onUpdate: applyScroll,
  })

  const tourDuration = gsap.utils.clamp(6, 26, targets.length * 0.7) / speed
  timeline.to(proxy, {
    y: maxY,
    duration: tourDuration,
    ease: 'none',
    onUpdate: () => { applyScroll(); checkTargets() },
  })

  timeline.call(() => {
    while (targetIndex < targets.length) {
      buildOne(targets[targetIndex])
      targetIndex += 1
    }
  })

  timeline.to(proxy, {
    y: startY,
    duration: 0.7,
    ease: 'power2.inOut',
    onUpdate: applyScroll,
  }, '+=0.3')

  timeline.to(
    cursors.map((c) => c.el),
    { x: window.innerWidth / 2, y: window.innerHeight / 2, scale: 0.8, duration: 0.4, stagger: 0.04 },
    '-=0.3',
  )
  timeline.to(cursors.map((c) => c.el), { autoAlpha: 0, duration: 0.3 }, '-=0.12')
  timeline.to(host, { autoAlpha: 0, duration: 0.4 }, '-=0.18')

  return {
    cancel: () => {
      timeline.kill()
      finish()
    },
  }
}
