'use client'

import {
  useCallback, useEffect, useRef, useState, type RefObject,
} from 'react'
import type Lenis from 'lenis'
import { Network, Volume2, VolumeX, Play, X } from 'lucide-react'
import { gsap, hasFinePointer, ScrollTrigger } from '@/lib/scroll-fx'
import {
  CURSORS,
  collectTasks,
  getCursorPos,
  hideTargets,
  restoreAllTargets,
  restoreElement,
  runDecorativeEdit,
  runGuide,
  runTask,
  setCursorPos,
  type Speed,
  type Task,
  type TaskHandle,
} from './engine'
import { swarmSound } from './sound'
import './swarm.scss'

const SPEED_KEY = 'hb:swarm-speed'

type ScrollRef = RefObject<Lenis | null>

export interface SwarmRebuildProps {
  scroll: ScrollRef
  onGestureStartSoundtrack?: () => Promise<boolean>
  onRetrySoundtrack?: () => Promise<boolean>
}

interface DisabledTriggerRecord {
  st: ScrollTrigger
  wasEnabled: boolean
}

export function SwarmRebuild({
  scroll,
  onGestureStartSoundtrack,
  onRetrySoundtrack,
}: SwarmRebuildProps) {
  const [active, setActive] = useState(false)
  const [speed, setSpeedState] = useState<Speed>(() => {
    if (typeof window === 'undefined') return 1
    try {
      const saved = Number(localStorage.getItem(SPEED_KEY))
      return saved === 2 || saved === 3 ? saved : 1
    } catch {
      return 1
    }
  })
  const [tour, setTourState] = useState(false)
  const [soundMuted, setSoundMuted] = useState(false)
  const [showSoundtrackRetry, setShowSoundtrackRetry] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [complete, setComplete] = useState(false)

  const overlayRef = useRef<HTMLDivElement>(null)
  const toolbarRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const activeRef = useRef(false)
  const speedRef = useRef<Speed>(speed)
  const tourRef = useRef(false)
  const prevFocusRef = useRef<HTMLElement | null>(null)
  const flockRafRef = useRef<number | null>(null)
  const scrollCooldownRef = useRef<number | null>(null)
  const tourTimerRef = useRef<number | null>(null)
  const reducedTimersRef = useRef<number[]>([])
  const scheduleRef = useRef<() => void>(() => {})

  const sessionRef = useRef({
    tasks: [] as Task[],
    pending: new Set<Task>(),
    completedEls: new Set<HTMLElement>(),
    activeHandles: new Map<number, TaskHandle>(),
    cursorEls: [] as HTMLElement[],
    busyCursors: new Set<number>(),
    maxActiveCursors: 2,
    lastScrollY: 0,
    lastScrollTime: 0,
    inOpening: false,
    openingDone: false,
    openingTl: null as gsap.core.Timeline | null,
    openingHandles: [] as TaskHandle[],
    guideHandle: null as ReturnType<typeof runGuide> | null,
    editHandle: null as ReturnType<typeof runDecorativeEdit> | null,
    disabledTriggers: [] as DisabledTriggerRecord[],
    tourScrolling: false,
    flocking: false,
    pointer: { x: 0, y: 0 },
  })

  useEffect(() => {
    setSoundMuted(swarmSound.isMuted())
  }, [])

  const isInViewport = (el: HTMLElement, pad = 40) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && r.top < window.innerHeight + pad && r.bottom > -pad
  }

  const restoreScrollTriggers = useCallback(() => {
    const s = sessionRef.current
    if (s.disabledTriggers.length === 0) return
    for (const rec of s.disabledTriggers) {
      try {
        if (rec.wasEnabled) rec.st.enable(false)
      } catch {
        // ignore disposed triggers
      }
    }
    s.disabledTriggers = []
    ScrollTrigger.refresh()
  }, [])

  const freezeScrollTriggersForSwarm = useCallback(() => {
    const s = sessionRef.current
    s.disabledTriggers = []
    for (const st of ScrollTrigger.getAll()) {
      const wasEnabled = st.enabled
      try {
        if (st.animation) st.animation.progress(1)
        st.disable(false)
        s.disabledTriggers.push({ st, wasEnabled })
      } catch {
        // ignore
      }
    }
    const main = document.getElementById('main')
    if (main) {
      gsap.getTweensOf(main.querySelectorAll('*')).forEach((tw) => {
        if (!tw.scrollTrigger) tw.progress(1)
      })
    }
  }, [])

  const stopFlocking = useCallback(() => {
    sessionRef.current.flocking = false
    if (flockRafRef.current !== null) {
      cancelAnimationFrame(flockRafRef.current)
      flockRafRef.current = null
    }
  }, [])

  const startFlocking = useCallback(() => {
    const s = sessionRef.current
    if (!activeRef.current || s.flocking) return
    s.flocking = true
    setComplete(true)
    setStatusMsg('Swarm rebuild complete')
    swarmSound.playCompleteChord()

    const fine = hasFinePointer()
    const tbRect = toolbarRef.current?.getBoundingClientRect()
    const fallbackTarget = {
      x: tbRect ? tbRect.left + tbRect.width * 0.5 : window.innerWidth * 0.5,
      y: tbRect ? tbRect.bottom + 26 : 74,
    }

    const offsets = [
      { dx: -22, dy: -18 },
      { dx: 26, dy: -14 },
      { dx: -28, dy: 22 },
      { dx: 24, dy: 26 },
      { dx: 0, dy: -34 },
      { dx: 44, dy: 6 },
      { dx: -44, dy: -4 },
      { dx: 8, dy: 42 },
      { dx: 42, dy: -32 },
      { dx: -38, dy: 38 },
    ]

    const tick = () => {
      if (!activeRef.current || !s.flocking) return
      const target =
        fine && (s.pointer.x || s.pointer.y)
          ? s.pointer
          : fine
            ? { x: window.innerWidth * 0.5, y: window.innerHeight * 0.42 }
            : fallbackTarget

      s.cursorEls.forEach((cur, i) => {
        const pos = getCursorPos(cur)
        const off = offsets[i % offsets.length]
        const tx = Math.max(12, Math.min(window.innerWidth - 40, target.x + off.dx))
        const ty = Math.max(12, Math.min(window.innerHeight - 28, target.y + off.dy))
        const ease = 0.08 + i * 0.015
        setCursorPos(cur, pos.x + (tx - pos.x) * ease, pos.y + (ty - pos.y) * ease)
      })

      flockRafRef.current = requestAnimationFrame(tick)
    }
    flockRafRef.current = requestAnimationFrame(tick)
  }, [])

  const cleanupSession = useCallback(
    (restoreFocus = true) => {
      const s = sessionRef.current
      activeRef.current = false
      s.inOpening = false
      s.openingDone = false
      s.tourScrolling = false
      stopFlocking()

      s.openingTl?.kill()
      s.openingTl = null

      for (const id of reducedTimersRef.current) window.clearTimeout(id)
      reducedTimersRef.current = []
      if (scrollCooldownRef.current !== null) {
        window.clearTimeout(scrollCooldownRef.current)
        scrollCooldownRef.current = null
      }
      if (tourTimerRef.current !== null) {
        window.clearTimeout(tourTimerRef.current)
        tourTimerRef.current = null
      }

      for (const h of s.openingHandles) h.cancel()
      s.openingHandles = []
      for (const h of s.activeHandles.values()) h.cancel()
      s.activeHandles.clear()

      s.guideHandle?.cancel()
      s.guideHandle = null
      s.editHandle?.cancel()
      s.editHandle = null

      s.busyCursors.clear()
      s.pending.clear()
      s.completedEls.clear()
      s.tasks = []

      for (const c of s.cursorEls) c.remove()
      s.cursorEls = []

      if (overlayRef.current) {
        overlayRef.current.innerHTML = ''
        overlayRef.current.classList.remove('is-on')
      }

      restoreAllTargets()
      document.querySelectorAll('.swarm-surface-ready').forEach((el) => {
        el.classList.remove('swarm-surface-ready')
      })
      document.body.classList.remove('swarm-active', 'swarm-done')

      restoreScrollTriggers()

      if (restoreFocus) {
        const target = prevFocusRef.current
        if (target && document.contains(target) && !toolbarRef.current?.contains(target)) {
          target.focus({ preventScroll: true })
        } else {
          triggerRef.current?.focus({ preventScroll: true })
        }
      }
    },
    [restoreScrollTriggers, stopFlocking],
  )

  const pickNextVisibleTask = useCallback((): Task | null => {
    const s = sessionRef.current
    const eligible: Task[] = []
    for (const t of s.pending) {
      if (t.parentEl && !s.completedEls.has(t.parentEl)) continue
      if (isInViewport(t.el, 32)) {
        eligible.push(t)
      }
    }
    if (eligible.length === 0) return null

    eligible.sort((a, b) => {
      const ra = a.el.getBoundingClientRect()
      const rb = b.el.getBoundingClientRect()
      const yDiff = ra.top - rb.top
      if (Math.abs(yDiff) > 28) return yDiff
      if (a.kind === 'surface' && b.kind !== 'surface') return -1
      if (b.kind === 'surface' && a.kind !== 'surface') return 1
      return ra.left - rb.left
    })

    return eligible[0]
  }, [])

  const scrollToNextUnbuiltCluster = useCallback(() => {
    const s = sessionRef.current
    if (!activeRef.current || !tourRef.current || s.tourScrolling) return
    if (s.pending.size === 0) return

    const remaining = Array.from(s.pending).filter(
      (t) => !t.parentEl || s.completedEls.has(t.parentEl),
    )
    if (remaining.length === 0) return

    const below = remaining
      .filter((t) => t.el.getBoundingClientRect().top >= window.innerHeight * 0.5)
      .sort((a, b) => a.el.getBoundingClientRect().top - b.el.getBoundingClientRect().top)
    const candidate = below[0] || remaining[0]
    if (!candidate) return

    s.tourScrolling = true
    const targetTop = Math.max(0, window.scrollY + candidate.el.getBoundingClientRect().top - 96)

    if (tourTimerRef.current !== null) {
      window.clearTimeout(tourTimerRef.current)
      tourTimerRef.current = null
    }

    if (scroll.current) {
      scroll.current.scrollTo(targetTop, {
        duration: 0.9 / speedRef.current,
        onComplete: () => {
          s.tourScrolling = false
          if (activeRef.current && !s.inOpening) scheduleRef.current()
        },
      })
      tourTimerRef.current = window.setTimeout(() => {
        s.tourScrolling = false
        if (activeRef.current && !s.inOpening) scheduleRef.current()
      }, 1050)
    } else {
      window.scrollTo({ top: targetTop, behavior: 'smooth' })
      tourTimerRef.current = window.setTimeout(() => {
        s.tourScrolling = false
        if (activeRef.current && !s.inOpening) scheduleRef.current()
      }, 650)
    }
  }, [scroll])

  const schedule = useCallback(() => {
    const s = sessionRef.current
    if (!activeRef.current || s.inOpening) return

    if (s.pending.size === 0 && s.busyCursors.size === 0) {
      startFlocking()
      return
    }

    const targetConcurrency = Math.min(CURSORS.length, s.maxActiveCursors)
    let safety = 0

    while (s.busyCursors.size < targetConcurrency && safety < 16) {
      safety++
      const nextTask = pickNextVisibleTask()
      if (!nextTask) break

      const nr = nextTask.el.getBoundingClientRect()
      let chosenIdx = -1
      let bestDist = Infinity
      for (let i = 0; i < s.cursorEls.length; i++) {
        if (s.busyCursors.has(i)) continue
        const cp = getCursorPos(s.cursorEls[i])
        const dist = Math.hypot(nr.left - cp.x, nr.top - cp.y)
        if (dist < bestDist) {
          bestDist = dist
          chosenIdx = i
        }
      }
      if (chosenIdx === -1) break

      s.pending.delete(nextTask)
      s.busyCursors.add(chosenIdx)

      const cfg = CURSORS[chosenIdx]
      const handle = runTask({
        task: nextTask,
        cursor: s.cursorEls[chosenIdx],
        colour: cfg.colour,
        overlay: overlayRef.current!,
        speed: speedRef.current,
        onDone: () => {
          s.activeHandles.delete(chosenIdx)
          s.busyCursors.delete(chosenIdx)
          s.completedEls.add(nextTask.el)
          if (activeRef.current) scheduleRef.current()
        },
      })
      s.activeHandles.set(chosenIdx, handle)
    }

    if (
      tourRef.current &&
      s.busyCursors.size === 0 &&
      s.pending.size > 0 &&
      !pickNextVisibleTask()
    ) {
      scrollToNextUnbuiltCluster()
    }
  }, [pickNextVisibleTask, scrollToNextUnbuiltCluster, startFlocking])

  useEffect(() => {
    scheduleRef.current = schedule
  }, [schedule])

  const finishOpeningAndSwitchToScheduler = useCallback(() => {
    const s = sessionRef.current
    if (!s.inOpening) return
    s.inOpening = false
    s.openingDone = true
    s.openingTl?.kill()
    s.openingTl = null

    for (const h of s.openingHandles) {
      const el = h.getEl()
      h.finishNow()
      s.completedEls.add(el)
    }
    s.openingHandles = []
    s.busyCursors.clear()
    s.guideHandle?.fadeOut()
    s.guideHandle = null
    s.editHandle?.cancel()
    s.editHandle = null

    scheduleRef.current()
  }, [])

  const runOpeningChoreography = useCallback(() => {
    const s = sessionRef.current
    const ov = overlayRef.current
    if (!ov) return

    s.inOpening = true
    const byId = (id: string) => s.tasks.find((t) => t.id === id) || null

    const markComplete = (task: Task | null) => {
      if (!task) return
      s.pending.delete(task)
      s.completedEls.add(task.el)
    }

    const launchOpeningTask = (
      cursorIdx: number,
      task: Task | null,
      onComplete?: () => void,
    ) => {
      if (!activeRef.current || !s.inOpening) return
      if (!task || !s.pending.has(task)) {
        onComplete?.()
        return
      }
      if (!isInViewport(task.el, 120)) {
        s.pending.delete(task)
        restoreElement(task.el)
        s.completedEls.add(task.el)
        onComplete?.()
        return
      }
      s.pending.delete(task)
      s.busyCursors.add(cursorIdx)
      const handle = runTask({
        task,
        cursor: s.cursorEls[cursorIdx],
        colour: CURSORS[cursorIdx].colour,
        overlay: ov,
        speed: speedRef.current,
        onDone: () => {
          s.busyCursors.delete(cursorIdx)
          s.completedEls.add(task.el)
          const idx = s.openingHandles.indexOf(handle)
          if (idx >= 0) s.openingHandles.splice(idx, 1)
          onComplete?.()
        },
      })
      s.openingHandles.push(handle)
    }

    const heroCopyEl = document.querySelector<HTMLElement>('.hero__copy')
    const eyebrowTask = byId('hero-eyebrow')
    const titleTask = byId('hero-title')
    const ledeTask = byId('hero-lede')
    const cta1Task = byId('hero-cta-1')
    const cta2Task = byId('hero-cta-2')
    const badge0 = byId('hero-badge-0')
    const badge1 = byId('hero-badge-1')
    const badge2 = byId('hero-badge-2')
    const bioStage = byId('bio-stage')
    const bioHeader = byId('bio-header')
    const bioRings = byId('bio-rings')
    const bioPortrait = byId('bio-portrait')
    const bioReadout = byId('bio-readout')
    const calloutTasks = [
      byId('bio-callout-0'),
      byId('bio-callout-1'),
      byId('bio-callout-2'),
      byId('bio-callout-3'),
    ]
    const navTasks = [
      byId('nav-link-0'),
      byId('nav-link-1'),
      byId('nav-link-2'),
      byId('nav-link-3'),
    ]

    // Master opening timeline scaled dynamically by speedRef.current
    const tl = gsap.timeline({ paused: true })
    s.openingTl = tl

    // 0.0s - 0.55s: Blank canvas, all 10 cursors glide in from viewport edges
    const vw = window.innerWidth
    const vh = window.innerHeight
    const entryTargets = [
      { x: Math.max(40, vw * 0.14), y: vh * 0.25 },
      { x: vw * 0.72, y: vh * 0.28 },
      { x: vw * 0.6, y: vh * 0.64 },
      { x: vw * 0.22, y: vh * 0.68 },
      { x: vw * 0.45, y: vh * 0.16 },
      { x: vw * 0.82, y: vh * 0.72 },
      { x: vw * 0.12, y: vh * 0.52 },
      { x: vw * 0.86, y: vh * 0.44 },
      { x: vw * 0.34, y: vh * 0.82 },
      { x: vw * 0.64, y: vh * 0.14 },
    ]
    s.cursorEls.forEach((cur, i) => {
      const startPos = getCursorPos(cur)
      const dest = entryTargets[i]
      const state = { t: 0 }
      tl.to(
        state,
        {
          t: 1,
          duration: 0.52,
          ease: 'power2.out',
          onUpdate: () => {
            if (!activeRef.current) return
            setCursorPos(
              cur,
              startPos.x + (dest.x - startPos.x) * state.t,
              startPos.y + (dest.y - startPos.y) * state.t,
            )
          },
        },
        0,
      )
    })

    // 0.58s: Red alignment guide + bio-stage draw + eyebrow pop
    tl.call(
      () => {
        if (!activeRef.current || !s.inOpening) return
        if (heroCopyEl) {
          s.guideHandle = runGuide({
            target: heroCopyEl,
            cursor: s.cursorEls[0],
            overlay: ov,
            speed: speedRef.current,
          })
        }
      },
      [],
      0.58,
    )
    tl.call(() => launchOpeningTask(1, bioStage), [], 0.65)
    tl.call(() => launchOpeningTask(2, eyebrowTask), [], 0.8)

    // 1.4s: Headline (40% -> 100% in 4 steps), bio header, rings -> portrait sweep
    tl.call(() => launchOpeningTask(0, titleTask), [], 1.4)
    tl.call(() => launchOpeningTask(3, bioHeader), [], 1.5)
    tl.call(
      () =>
        launchOpeningTask(2, bioRings, () => {
          launchOpeningTask(2, bioPortrait)
        }),
      [],
      1.6,
    )

    // 2.6s: Nav links duplicate (cursors 4 & 6); 3.1s: Hero body lede (cursor 3)
    tl.call(
      () =>
        launchOpeningTask(4, navTasks[0], () => {
          launchOpeningTask(4, navTasks[1], () => {
            launchOpeningTask(6, navTasks[2], () => {
              launchOpeningTask(6, navTasks[3])
            })
          })
        }),
      [],
      2.6,
    )
    tl.call(() => launchOpeningTask(3, ledeTask), [], 3.1)

    // 4.2s: Callouts & readout (cursors 5, 7, 8); 4.6s: CTAs (0 & 9); 5.3s: Milestone badges
    tl.call(
      () =>
        launchOpeningTask(5, calloutTasks[0], () => {
          launchOpeningTask(5, calloutTasks[1], () => {
            launchOpeningTask(7, calloutTasks[2], () => {
              launchOpeningTask(7, calloutTasks[3], () => {
                launchOpeningTask(8, bioReadout)
              })
            })
          })
        }),
      [],
      4.2,
    )

    tl.call(
      () =>
        launchOpeningTask(0, cta1Task, () => {
          launchOpeningTask(9, cta2Task)
        }),
      [],
      4.6,
    )

    tl.call(
      () =>
        launchOpeningTask(8, badge0, () => {
          launchOpeningTask(9, badge1, () => {
            launchOpeningTask(3, badge2)
          })
        }),
      [],
      5.3,
    )

    // 8.8s: Harmless decorative edit chip beside eyebrow, then fade guide
    tl.call(
      () => {
        if (!activeRef.current || !s.inOpening) return
        const anchor = eyebrowTask?.el
        if (anchor && isInViewport(anchor, 50)) {
          s.editHandle = runDecorativeEdit({
            anchor,
            cursor: s.cursorEls[0],
            colour: CURSORS[0].colour,
            overlay: ov,
            speed: speedRef.current,
            onDone: () => {
              s.editHandle = null
              s.guideHandle?.fadeOut()
              s.guideHandle = null
            },
          })
        } else {
          s.guideHandle?.fadeOut()
          s.guideHandle = null
        }
      },
      [],
      8.8,
    )

    // ~11.4s: Conclude opening choreography and hand over to viewport-priority scheduler
    tl.call(
      () => {
        if (!activeRef.current || !s.inOpening) return
        ;[
          eyebrowTask,
          titleTask,
          ledeTask,
          cta1Task,
          cta2Task,
          badge0,
          badge1,
          badge2,
          bioStage,
          bioHeader,
          bioRings,
          bioPortrait,
          bioReadout,
          ...calloutTasks,
          ...navTasks,
        ].forEach(markComplete)
        finishOpeningAndSwitchToScheduler()
      },
      [],
      11.4,
    )

    tl.timeScale(speedRef.current).play()
  }, [finishOpeningAndSwitchToScheduler])

  const beginVisualBuild = useCallback(() => {
    const tasks = collectTasks()
    if (tasks.length === 0) return

    const s = sessionRef.current
    s.tasks = tasks
    s.pending = new Set(tasks)
    s.completedEls.clear()
    s.activeHandles.clear()
    s.busyCursors.clear()
    s.maxActiveCursors = 2
    s.lastScrollY = window.scrollY
    s.lastScrollTime = performance.now()
    s.flocking = false

    setComplete(false)
    setStatusMsg('Swarm rebuild started')

    freezeScrollTriggersForSwarm()
    hideTargets(tasks)
    document.body.classList.add('swarm-active')
    activeRef.current = true
    setActive(true)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const sorted = [...tasks].sort(
        (a, b) => a.el.getBoundingClientRect().top - b.el.getBoundingClientRect().top,
      )
      const batchSize = Math.max(1, Math.ceil(sorted.length / 5))
      for (let b = 0; b < 5; b++) {
        const tid = window.setTimeout(() => {
          if (!activeRef.current) return
          const slice = sorted.slice(b * batchSize, (b + 1) * batchSize)
          for (const item of slice) {
            restoreElement(item.el)
            const paper = item.el.closest<HTMLElement>('section.paper')
            paper?.classList.add('swarm-surface-ready')
            s.pending.delete(item)
            s.completedEls.add(item.el)
          }
          if (b === 4) {
            setComplete(true)
            setStatusMsg('Swarm rebuild complete')
          }
        }, b * 110)
        reducedTimersRef.current.push(tid)
      }
      return
    }

    const ov = overlayRef.current
    if (!ov) {
      cleanupSession(false)
      setActive(false)
      return
    }
    ov.innerHTML = ''
    ov.classList.add('is-on')

    const vw = window.innerWidth
    const vh = window.innerHeight
    const edgeStarts = [
      { x: -32, y: Math.min(180, vh * 0.25) },
      { x: vw + 32, y: Math.min(200, vh * 0.3) },
      { x: vw * 0.3, y: vh + 32 },
      { x: vw * 0.78, y: -32 },
      { x: vw * 0.28, y: -32 },
      { x: vw + 32, y: vh * 0.72 },
      { x: -32, y: vh * 0.56 },
      { x: vw + 32, y: vh * 0.48 },
      { x: vw * 0.55, y: vh + 32 },
      { x: vw * 0.54, y: -32 },
    ]

    s.cursorEls = CURSORS.map((cfg, i) => {
      const el = document.createElement('div')
      el.className = 'swarm-cursor'
      el.style.setProperty('--c', cfg.colour)
      if (cfg.showLabel && cfg.name) {
        const tag = document.createElement('span')
        tag.className = 'swarm-tag'
        tag.textContent = cfg.name
        el.append(tag)
      }
      setCursorPos(el, edgeStarts[i].x, edgeStarts[i].y)
      ov.append(el)
      return el
    })

    const heroEl = document.getElementById('top')
    if (heroEl && heroEl.getBoundingClientRect().bottom < 160) {
      s.inOpening = false
      s.openingDone = true
      scheduleRef.current()
    } else {
      runOpeningChoreography()
    }
  }, [cleanupSession, freezeScrollTriggersForSwarm, runOpeningChoreography])

  const start = useCallback(() => {
    if (activeRef.current) return

    if (onGestureStartSoundtrack) {
      void onGestureStartSoundtrack().then((ok) => {
        setShowSoundtrackRetry(!ok)
      })
    }

    swarmSound.unlock()

    try {
      prevFocusRef.current = document.activeElement as HTMLElement | null
      beginVisualBuild()
    } catch {
      cleanupSession(false)
      setActive(false)
    }
  }, [beginVisualBuild, cleanupSession, onGestureStartSoundtrack])

  const goLive = useCallback(() => {
    cleanupSession(true)
    setActive(false)
    setComplete(false)
    setStatusMsg('')
  }, [cleanupSession])

  const replay = useCallback(() => {
    cleanupSession(false)
    setActive(false)
    setComplete(false)
    window.setTimeout(() => {
      if (!activeRef.current) {
        try {
          beginVisualBuild()
        } catch {
          cleanupSession(false)
          setActive(false)
        }
      }
    }, 55)
  }, [beginVisualBuild, cleanupSession])

  const setSpeed = useCallback((next: Speed) => {
    setSpeedState(next)
    speedRef.current = next
    try {
      localStorage.setItem(SPEED_KEY, String(next))
    } catch {
      // ignore
    }
    const s = sessionRef.current
    s.openingTl?.timeScale(next)
    s.activeHandles.forEach((h) => h.setSpeed(next))
    s.openingHandles.forEach((h) => h.setSpeed(next))
    s.guideHandle?.setSpeed(next)
    s.editHandle?.setSpeed(next)
  }, [])

  const toggleTour = useCallback(() => {
    setTourState((prev) => {
      const next = !prev
      tourRef.current = next
      if (next && activeRef.current) {
        if (sessionRef.current.inOpening) {
          finishOpeningAndSwitchToScheduler()
        } else {
          scheduleRef.current()
        }
      }
      return next
    })
  }, [finishOpeningAndSwitchToScheduler])

  const toggleSound = useCallback(() => {
    const next = !swarmSound.isMuted()
    swarmSound.setMuted(next)
    setSoundMuted(next)
    if (!next) swarmSound.unlock()
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return

      if (e.altKey && e.shiftKey && e.code === 'KeyS') {
        e.preventDefault()
        if (activeRef.current) goLive()
        else start()
        return
      }
      if (!activeRef.current) return

      if (e.key === 'Escape') {
        e.preventDefault()
        goLive()
      } else if (e.code === 'Digit1') {
        setSpeed(1)
      } else if (e.code === 'Digit2') {
        setSpeed(2)
      } else if (e.code === 'Digit3') {
        setSpeed(3)
      } else if (e.code === 'KeyT') {
        toggleTour()
      } else if (e.code === 'KeyM') {
        toggleSound()
      } else if (e.code === 'KeyR') {
        replay()
      } else if (e.code === 'KeyL') {
        goLive()
      } else if (
        tourRef.current &&
        ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', 'Home', 'End'].includes(e.code)
      ) {
        tourRef.current = false
        setTourState(false)
        sessionRef.current.tourScrolling = false
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [start, goLive, replay, setSpeed, toggleTour, toggleSound])

  useEffect(() => {
    if (!active) return

    const onScroll = () => {
      if (!activeRef.current) return
      const s = sessionRef.current
      const now = performance.now()
      const dy = Math.abs(window.scrollY - s.lastScrollY)
      const dt = Math.max(16, now - s.lastScrollTime)
      const velocity = (dy / dt) * 16
      s.lastScrollY = window.scrollY
      s.lastScrollTime = now

      if (velocity > 18) s.maxActiveCursors = 10
      else if (velocity > 12) s.maxActiveCursors = 8
      else if (velocity > 6) s.maxActiveCursors = 6

      if (scrollCooldownRef.current !== null) window.clearTimeout(scrollCooldownRef.current)
      scrollCooldownRef.current = window.setTimeout(() => {
        s.maxActiveCursors = 4
      }, 450)

      const heroEl = document.getElementById('top')
      if (s.inOpening && heroEl && heroEl.getBoundingClientRect().bottom < 160) {
        finishOpeningAndSwitchToScheduler()
      }

      s.activeHandles.forEach((handle) => {
        const el = handle.getEl()
        if (!isInViewport(el, 80)) {
          handle.finishNow()
        }
      })

      if (!s.inOpening) {
        scheduleRef.current()
      }
    }

    const onResize = () => {
      if (!activeRef.current) return
      if (!sessionRef.current.inOpening) {
        scheduleRef.current()
      }
    }

    const cancelTourOnManualInput = () => {
      if (tourRef.current) {
        tourRef.current = false
        setTourState(false)
        if (tourTimerRef.current !== null) {
          window.clearTimeout(tourTimerRef.current)
          tourTimerRef.current = null
        }
        if (sessionRef.current.tourScrolling) {
          sessionRef.current.tourScrolling = false
          scroll.current?.scrollTo(window.scrollY, { immediate: true, force: true })
        }
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      sessionRef.current.pointer.x = e.clientX
      sessionRef.current.pointer.y = e.clientY
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('wheel', cancelTourOnManualInput, { passive: true })
    window.addEventListener('touchstart', cancelTourOnManualInput, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('wheel', cancelTourOnManualInput)
      window.removeEventListener('touchstart', cancelTourOnManualInput)
      window.removeEventListener('pointermove', onPointerMove)
    }
  }, [active, finishOpeningAndSwitchToScheduler, scroll])

  useEffect(() => () => {
    cleanupSession(false)
    swarmSound.dispose()
  }, [cleanupSession])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="hb-orb hb-network swarm-trigger-btn"
        aria-label="Start rebuild with music"
        title="Start rebuild with music (Alt+Shift+S)"
        aria-pressed={active}
        onClick={() => {
          if (activeRef.current) goLive()
          else start()
        }}
      >
        <Network size={16} aria-hidden="true" />
      </button>

      <div className="sr-only" role="status" aria-live="polite">
        {statusMsg}
      </div>

      {active && (
        <div
          ref={toolbarRef}
          className="swarm-toolbar"
          role="toolbar"
          aria-label="Swarm rebuild controls"
        >
          <div className="swarm-toolbar__group">
            <span className={complete ? 'swarm-dot is-done' : 'swarm-dot'} aria-hidden="true" />
            <span className="swarm-toolbar__label">
              {complete ? 'SYNCED' : 'REBUILDING'}
            </span>
          </div>

          <div className="swarm-toolbar__group">
            {([1, 2, 3] as Speed[]).map((s) => (
              <button
                key={s}
                type="button"
                className="swarm-btn"
                data-on={speed === s}
                aria-pressed={speed === s}
                onClick={() => setSpeed(s)}
              >
                {s}×
              </button>
            ))}
          </div>

          <div className="swarm-toolbar__group">
            <button
              type="button"
              className="swarm-btn"
              data-on={tour}
              aria-pressed={tour}
              onClick={toggleTour}
              title="Toggle Tour (T)"
            >
              Tour
            </button>
            <button
              type="button"
              className="swarm-btn swarm-btn--icon"
              data-on={!soundMuted}
              aria-pressed={!soundMuted}
              onClick={toggleSound}
              aria-label={soundMuted ? 'Unmute swarm effects (M)' : 'Mute swarm effects (M)'}
              title={soundMuted ? 'Unmute swarm effects (M)' : 'Mute swarm effects (M)'}
            >
              {soundMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            {showSoundtrackRetry && onRetrySoundtrack && (
              <button
                type="button"
                className="swarm-btn swarm-btn--accent"
                onClick={() => {
                  void onRetrySoundtrack().then((ok) => {
                    if (ok) setShowSoundtrackRetry(false)
                  })
                }}
              >
                <Play size={11} aria-hidden="true" />
                <span>Play soundtrack</span>
              </button>
            )}
            <button type="button" className="swarm-btn" onClick={replay} title="Replay (R)">
              Replay
            </button>
            <button
              type="button"
              className="swarm-btn swarm-btn--primary"
              onClick={goLive}
              title="Go live (L)"
            >
              Go live
            </button>
            <button
              type="button"
              className="swarm-btn swarm-btn--icon"
              onClick={goLive}
              aria-label="Exit Swarm Rebuild (Escape)"
              title="Exit (Esc)"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      <div ref={overlayRef} className="swarm-overlay" aria-hidden="true" />
    </>
  )
}
