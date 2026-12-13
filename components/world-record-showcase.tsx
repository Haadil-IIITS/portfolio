'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import {
  Award,
  ChevronRight,
  Expand,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { ScrambleText } from '@/components/scramble-text'
import { hasFinePointer, prefersReducedMotion } from '@/lib/scroll-fx'
import { credential } from '@/lib/site-data'

type Sparkle = {
  id: number
  tx: string
  ty: string
  size: number
  delay: number
  duration: number
}

// Deterministic celebratory gold sparkles radiating softly from the frame on open
const SPARKLES: Sparkle[] = [
  { id: 1, tx: '-210px', ty: '-185px', size: 5, delay: 90, duration: 1150 },
  { id: 2, tx: '-140px', ty: '-245px', size: 4, delay: 140, duration: 1050 },
  { id: 3, tx: '0px', ty: '-260px', size: 6, delay: 110, duration: 1200 },
  { id: 4, tx: '135px', ty: '-240px', size: 4, delay: 170, duration: 1100 },
  { id: 5, tx: '215px', ty: '-175px', size: 5, delay: 120, duration: 1250 },
  { id: 6, tx: '260px', ty: '-65px', size: 4, delay: 190, duration: 1080 },
  { id: 7, tx: '270px', ty: '55px', size: 6, delay: 150, duration: 1180 },
  { id: 8, tx: '230px', ty: '175px', size: 4, delay: 210, duration: 1140 },
  { id: 9, tx: '145px', ty: '245px', size: 5, delay: 130, duration: 1220 },
  { id: 10, tx: '15px', ty: '265px', size: 4, delay: 180, duration: 1090 },
  { id: 11, tx: '-130px', ty: '245px', size: 6, delay: 100, duration: 1200 },
  { id: 12, tx: '-225px', ty: '170px', size: 4, delay: 160, duration: 1120 },
  { id: 13, tx: '-265px', ty: '50px', size: 5, delay: 140, duration: 1160 },
  { id: 14, tx: '-255px', ty: '-75px', size: 4, delay: 200, duration: 1060 },
  { id: 15, tx: '-95px', ty: '-190px', size: 3, delay: 230, duration: 980 },
  { id: 16, tx: '105px', ty: '195px', size: 3, delay: 220, duration: 990 },
]

const MIN_ZOOM = 1
const MAX_ZOOM = 2.5
const ZOOM_STEP = 0.35

export function WorldRecordShowcase() {
  const [mounted, setMounted] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [isClosing, setIsClosing] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [openKey, setOpenKey] = useState(0)

  const certTriggerRef = useRef<HTMLButtonElement>(null)
  const certTiltRef = useRef<HTMLDivElement>(null)
  const videoBtnRef = useRef<HTMLAnchorElement>(null)
  const originRectRef = useRef<DOMRect | null>(null)
  const lastFocusedRef = useRef<HTMLElement | null>(null)

  const modalShellRef = useRef<HTMLDivElement>(null)
  const modalCardRef = useRef<HTMLDivElement>(null)
  const modalScrollRef = useRef<HTMLDivElement>(null)
  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const closeTimerRef = useRef<number | null>(null)

  const dragStateRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
  })

  useEffect(() => {
    setMounted(true)
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  const openModal = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    lastFocusedRef.current = document.activeElement as HTMLElement | null
    originRectRef.current = certTriggerRef.current?.getBoundingClientRect() ?? null
    setZoom(1)
    setIsClosing(false)
    setOpenKey((prev) => prev + 1)
    setIsOpen(true)
  }, [])

  const closeModal = useCallback(() => {
    if (!isOpen || isClosing) return

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    }

    const finishClose = () => {
      setIsOpen(false)
      setIsClosing(false)
      setZoom(1)
      lastFocusedRef.current?.focus()
    }

    if (prefersReducedMotion()) {
      finishClose()
      return
    }

    setIsClosing(true)
    closeTimerRef.current = window.setTimeout(finishClose, 260)
  }, [isOpen, isClosing])

  // Lock page scrolling and bind Escape + fullscreen listener while modal is open
  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeModal()
      } else if (event.key === '+' || event.key === '=') {
        setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))))
      } else if (event.key === '-' || event.key === '_') {
        setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))))
      } else if (event.key === '0') {
        setZoom(1)
      }
    }

    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }

    window.addEventListener('keydown', onKeyDown)
    document.addEventListener('fullscreenchange', onFullscreenChange)

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus()
    }, 60)

    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.body.style.overflow = previousOverflow
    }
  }, [isOpen, closeModal])

  // FLIP + 3D perspective award-presentation opening animation
  useLayoutEffect(() => {
    if (!isOpen || isClosing) return
    const card = modalCardRef.current
    if (!card || prefersReducedMotion()) return

    const origin = originRectRef.current
    const target = card.getBoundingClientRect()

    let initialTransform = 'perspective(1400px) translate3d(0, 36px, 0) scale(0.76) rotateX(8deg) rotateY(-10deg)'

    if (origin && target.width > 0 && target.height > 0) {
      const originCenterX = origin.left + origin.width / 2
      const originCenterY = origin.top + origin.height / 2
      const targetCenterX = target.left + target.width / 2
      const targetCenterY = target.top + target.height / 2
      const dx = originCenterX - targetCenterX
      const dy = originCenterY - targetCenterY
      const scale = Math.max(0.28, Math.min(0.95, origin.width / target.width))

      initialTransform = `perspective(1400px) translate3d(${dx.toFixed(1)}px, ${dy.toFixed(
        1,
      )}px, 0) scale(${scale.toFixed(3)}) rotateY(-14deg) rotateX(6deg)`
    }

    const anim = card.animate(
      [
        {
          transform: initialTransform,
          opacity: 0.35,
          filter: 'brightness(0.85)',
        },
        {
          transform: 'perspective(1400px) translate3d(0, 0, 0) scale(1.015) rotateY(2deg) rotateX(-1deg)',
          opacity: 1,
          filter: 'brightness(1.04)',
          offset: 0.72,
        },
        {
          transform: 'perspective(1400px) translate3d(0, 0, 0) scale(1) rotateY(0deg) rotateX(0deg)',
          opacity: 1,
          filter: 'brightness(1)',
        },
      ],
      {
        duration: 720,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        fill: 'both',
      },
    )

    return () => {
      anim.cancel()
    }
  }, [isOpen, isClosing, openKey])

  // Subtle 3D tilt + gold specular parallax on mouse move over the certificate frame
  const handleCertPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!hasFinePointer() || prefersReducedMotion()) return
    const tiltEl = certTiltRef.current
    if (!tiltEl) return

    const rect = event.currentTarget.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    const rotateY = (px - 0.5) * 10
    const rotateX = (0.5 - py) * 8

    tiltEl.style.setProperty('--rx', `${rotateX.toFixed(2)}deg`)
    tiltEl.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`)
    tiltEl.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    tiltEl.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
  }

  const handleCertPointerLeave = () => {
    const tiltEl = certTiltRef.current
    if (!tiltEl) return
    tiltEl.style.setProperty('--rx', '0deg')
    tiltEl.style.setProperty('--ry', '0deg')
    tiltEl.style.setProperty('--mx', '50%')
    tiltEl.style.setProperty('--my', '50%')
  }

  // Subtle 3D tilt + specular tracking on mouse move over the liquid glass video button
  const handleVideoBtnPointerMove = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    if (!hasFinePointer() || prefersReducedMotion()) return
    const btn = videoBtnRef.current
    if (!btn) return

    const rect = btn.getBoundingClientRect()
    const px = (event.clientX - rect.left) / rect.width
    const py = (event.clientY - rect.top) / rect.height
    const rotateY = (px - 0.5) * 9
    const rotateX = (0.5 - py) * 7

    btn.style.setProperty('--btn-rx', `${rotateX.toFixed(2)}deg`)
    btn.style.setProperty('--btn-ry', `${rotateY.toFixed(2)}deg`)
    btn.style.setProperty('--btn-mx', `${(px * 100).toFixed(1)}%`)
    btn.style.setProperty('--btn-my', `${(py * 100).toFixed(1)}%`)
  }

  const handleVideoBtnPointerLeave = () => {
    const btn = videoBtnRef.current
    if (!btn) return
    btn.style.setProperty('--btn-rx', '0deg')
    btn.style.setProperty('--btn-ry', '0deg')
    btn.style.setProperty('--btn-mx', '50%')
    btn.style.setProperty('--btn-my', '50%')
    btn.classList.remove('is-pressing')
  }

  const handleVideoBtnPointerDown = () => {
    if (prefersReducedMotion()) return
    videoBtnRef.current?.classList.add('is-pressing')
  }

  const handleVideoBtnClick = () => {
    const btn = videoBtnRef.current
    if (!btn) return
    btn.classList.remove('is-pressing')
    if (prefersReducedMotion()) return

    btn.animate(
      [
        { transform: 'perspective(900px) scale(0.96) translateY(2px)' },
        { transform: 'perspective(900px) scale(1.02) translateY(-1px)', offset: 0.65 },
        { transform: 'perspective(900px) scale(1) translateY(0)' },
      ],
      {
        duration: 280,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    )
  }

  const toggleFullscreen = async () => {
    const shell = modalShellRef.current
    if (!shell) return

    try {
      if (!document.fullscreenElement) {
        await shell.requestFullscreen()
      } else {
        await document.exitFullscreen()
      }
    } catch {
      // Ignore if browser restricts fullscreen
    }
  }

  const handleBackdropClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      closeModal()
    }
  }

  const handleViewportPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return
    const container = modalScrollRef.current
    if (!container) return

    dragStateRef.current = {
      active: true,
      moved: false,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: container.scrollLeft,
      scrollTop: container.scrollTop,
    }
  }

  const handleViewportPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    if (!state.active) return
    const container = modalScrollRef.current
    if (!container) return

    const dx = event.clientX - state.startX
    const dy = event.clientY - state.startY
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      state.moved = true
    }
    container.scrollLeft = state.scrollLeft - dx
    container.scrollTop = state.scrollTop - dy
  }

  const handleViewportPointerUp = () => {
    dragStateRef.current.active = false
  }

  const handleCertificateClick = () => {
    if (dragStateRef.current.moved) {
      dragStateRef.current.moved = false
      return
    }
    setZoom((prev) => (prev > 1 ? 1 : 1.75))
  }

  return (
    <section
      className="world-record"
      id="world-record"
      aria-labelledby="world-record-title"
    >
      <div className="world-record__ambient" aria-hidden="true" />

      <div className="container world-record__inner">
        <header className="section-head world-record__head">
          <p className="section-head__tag world-record__tag" data-swarm="text">
            <ScrambleText text="ARCHIVE // GUINNESS WORLD RECORDS™" />
          </p>
          <h2 className="section-head__title" id="world-record-title" data-reveal data-swarm="headline">
            World Record Achievement
          </h2>
          <span className="section-head__rule world-record__rule" data-draw aria-hidden="true" data-swarm="pen" />
        </header>

        <div className="world-record__grid">
          {/* Main focal point: large, readable official certificate in museum gold frame */}
          <div className="wr-cert-stage" data-reveal>
            <div className="wr-cert-halo" aria-hidden="true" />

            <button
              ref={certTriggerRef}
              type="button"
              className="wr-cert-trigger"
              onClick={openModal}
              onPointerMove={handleCertPointerMove}
              onPointerLeave={handleCertPointerLeave}
              aria-haspopup="dialog"
              aria-expanded={isOpen}
              aria-label="Open official Guinness World Records certificate in full view"
            >
              <div ref={certTiltRef} className="wr-cert-float">
                <div className="wr-cert-frame">
                  <div className="wr-cert-mat">
                    <div className="wr-cert-media" data-swarm="image">
                      <Image
                        src={credential.image}
                        alt={credential.alt}
                        width={704}
                        height={1024}
                        sizes="(min-width: 1024px) 500px, (min-width: 640px) 80vw, 92vw"
                        className="wr-cert-img"
                        priority={false}
                      />
                      <div className="wr-cert-glare" aria-hidden="true" />
                      <div className="wr-cert-shine" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </div>

              <span className="wr-cert-cue" data-swarm="pop">
                <Expand aria-hidden="true" />
                <span>Click certificate to inspect &amp; zoom</span>
              </span>
            </button>
          </div>

          {/* Supporting content: glassmorphic panel + World Diabetes Day 2017 event image */}
          <div className="wr-panel" data-reveal data-swarm="surface">
            <div className="wr-panel__badge" data-swarm="pop">
              <Award aria-hidden="true" />
              <span>{credential.subtitle}</span>
            </div>

            <h3 className="wr-panel__heading" data-swarm="text">World Record Achievement</h3>
            <p className="wr-panel__desc" data-swarm="text">{credential.description}</p>

            <dl className="wr-stats">
              {credential.stats.map((stat) => (
                <div key={stat.key} className="wr-stats__item" data-swarm="row">
                  <dt>{stat.key}</dt>
                  <dd>{stat.value}</dd>
                </div>
              ))}
            </dl>

            <figure className="wr-event">
              <div className="wr-event__media" data-swarm="image">
                <Image
                  src={credential.eventImage}
                  alt={credential.eventAlt}
                  width={1024}
                  height={576}
                  sizes="(min-width: 1024px) 480px, 92vw"
                  className="wr-event__img"
                />
              </div>
              <figcaption className="wr-event__caption" data-swarm="text">
                <span>{credential.eventCaption}</span>
                <span>Jeddah • 14 Nov 2017</span>
              </figcaption>
            </figure>

            <div className="wr-panel__actions" data-swarm="pop">
              <div className="wr-liquid-wrap">
                <a
                  ref={videoBtnRef}
                  href={credential.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wr-liquid-btn"
                  onPointerMove={handleVideoBtnPointerMove}
                  onPointerLeave={handleVideoBtnPointerLeave}
                  onPointerDown={handleVideoBtnPointerDown}
                  onClick={handleVideoBtnClick}
                  aria-label="Watch World Record Video on YouTube (opens in a new tab)"
                >
                  <span className="wr-liquid-btn__rim" aria-hidden="true" />
                  <span className="wr-liquid-btn__glass" aria-hidden="true" />
                  <span className="wr-liquid-btn__meniscus" aria-hidden="true" />
                  <span className="wr-liquid-btn__streak" aria-hidden="true" />
                  <span className="wr-liquid-btn__spotlight" aria-hidden="true" />

                  <span className="wr-liquid-btn__content">
                    <span className="wr-liquid-btn__yt" aria-hidden="true">
                      <svg viewBox="0 0 28 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect width="28" height="20" rx="5.5" fill="url(#wr-yt-grad)" />
                        <path d="M11.5 6.2L18.2 10L11.5 13.8V6.2Z" fill="#FFFFFF" />
                        <defs>
                          <linearGradient
                            id="wr-yt-grad"
                            x1="14"
                            y1="0"
                            x2="14"
                            y2="20"
                            gradientUnits="userSpaceOnUse"
                          >
                            <stop stopColor="#FF3B30" />
                            <stop offset="1" stopColor="#CC0000" />
                          </linearGradient>
                        </defs>
                      </svg>
                    </span>

                    <span className="wr-liquid-btn__divider" aria-hidden="true" />

                    <span className="wr-liquid-btn__label">Watch World Record Video</span>

                    <span className="wr-liquid-btn__orb" aria-hidden="true">
                      <ChevronRight />
                    </span>
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {mounted && isOpen
        ? createPortal(
            <div
              ref={modalShellRef}
              className={`wr-modal ${isClosing ? 'is-closing' : 'is-open'}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="wr-modal-title"
              data-lenis-prevent
              onClick={handleBackdropClick}
            >
              <div className="wr-modal__bar">
                <div className="wr-modal__title-wrap">
                  <Award className="wr-modal__icon" aria-hidden="true" />
                  <div>
                    <p className="wr-modal__eyebrow">Official Recognition</p>
                    <h3 className="wr-modal__title" id="wr-modal-title">
                      Guinness World Records — Certificate of Participation
                    </h3>
                  </div>
                </div>

                <div className="wr-modal__controls" role="toolbar" aria-label="Certificate viewer controls">
                  <button
                    type="button"
                    className="wr-modal__btn"
                    onClick={() =>
                      setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))))
                    }
                    disabled={zoom <= MIN_ZOOM}
                    aria-label="Zoom out"
                    title="Zoom out (-)"
                  >
                    <ZoomOut aria-hidden="true" />
                  </button>
                  <span className="wr-modal__zoom-readout" aria-live="polite">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    className="wr-modal__btn"
                    onClick={() =>
                      setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))))
                    }
                    disabled={zoom >= MAX_ZOOM}
                    aria-label="Zoom in"
                    title="Zoom in (+)"
                  >
                    <ZoomIn aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="wr-modal__btn"
                    onClick={() => setZoom(1)}
                    disabled={zoom === 1}
                    aria-label="Reset zoom"
                    title="Reset zoom (0)"
                  >
                    <RotateCcw aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="wr-modal__btn"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'View in fullscreen'}
                    title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                  >
                    {isFullscreen ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
                  </button>
                  <button
                    ref={closeBtnRef}
                    type="button"
                    className="wr-modal__btn wr-modal__btn--close"
                    onClick={closeModal}
                    aria-label="Close certificate viewer"
                    title="Close (Esc)"
                  >
                    <X aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                ref={modalScrollRef}
                className={`wr-modal__viewport ${zoom > 1 ? 'is-zoomed' : ''}`}
                data-lenis-prevent
                onClick={handleBackdropClick}
                onPointerDown={handleViewportPointerDown}
                onPointerMove={handleViewportPointerMove}
                onPointerUp={handleViewportPointerUp}
                onPointerCancel={handleViewportPointerUp}
              >
                <div
                  key={openKey}
                  ref={modalCardRef}
                  className="wr-modal__stage"
                  style={{ '--zoom': zoom } as React.CSSProperties}
                >
                  <div className="wr-modal__sparkles" aria-hidden="true">
                    {SPARKLES.map((sparkle) => (
                      <span
                        key={sparkle.id}
                        className="wr-sparkle"
                        style={
                          {
                            '--tx': sparkle.tx,
                            '--ty': sparkle.ty,
                            '--size': `${sparkle.size}px`,
                            '--delay': `${sparkle.delay}ms`,
                            '--duration': `${sparkle.duration}ms`,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </div>

                  <div
                    className="wr-modal__frame"
                    onClick={handleCertificateClick}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleCertificateClick()
                      }
                    }}
                    aria-label={
                      zoom > 1 ? 'Click to reset certificate zoom' : 'Click to zoom into certificate'
                    }
                  >
                    <Image
                      src={credential.image}
                      alt={credential.alt}
                      width={704}
                      height={1024}
                      sizes="(min-width: 1024px) 704px, 94vw"
                      className="wr-modal__img"
                      priority
                    />
                    <div className="wr-modal__sweep" aria-hidden="true" />
                  </div>
                </div>
              </div>

              <p className="wr-modal__hint">
                {zoom > 1
                  ? 'Drag or scroll to inspect details • Click certificate to reset zoom • Press Esc to close'
                  : 'Click certificate or use + / - to zoom • Fullscreen supported • Press Esc to close'}
              </p>
            </div>,
            document.body,
          )
        : null}
    </section>
  )
}
