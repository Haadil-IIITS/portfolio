'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, CheckCircle2, Sparkles, X } from 'lucide-react'
import { ProjectAnimation } from '@/components/project-animation'
import { ScrambleText } from '@/components/scramble-text'
import { prefersReducedMotion } from '@/lib/scroll-fx'
import { projects, type Project } from '@/lib/site-data'

export function Deployments() {
  const [mounted, setMounted] = useState(false)
  const [activeProject, setActiveProject] = useState<Project | null>(null)
  const [isClosing, setIsClosing] = useState(false)

  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const lastTriggerRef = useRef<HTMLElement | null>(null)
  const closeTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setMounted(true)
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  const openProject = useCallback((project: Project, triggerEl: HTMLElement | null) => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
    lastTriggerRef.current = triggerEl
    setIsClosing(false)
    setActiveProject(project)
  }, [])

  const closeModal = useCallback(() => {
    if (!activeProject || isClosing) return

    const finish = () => {
      setActiveProject(null)
      setIsClosing(false)
      lastTriggerRef.current?.focus()
    }

    if (prefersReducedMotion()) {
      finish()
      return
    }

    setIsClosing(true)
    closeTimerRef.current = window.setTimeout(finish, 220)
  }, [activeProject, isClosing])

  useEffect(() => {
    if (!activeProject) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeModal()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 40)

    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [activeProject, closeModal])

  const handleBackdropClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      closeModal()
    }
  }

  return (
    <section className="deployments" id="deployments" aria-labelledby="deployments-title">
      <div className="container">
        <header className="section-head">
          <p className="section-head__tag" data-swarm="text">
            <ScrambleText text="02 // DEPLOYMENTS" />
          </p>
          <h2 className="section-head__title" id="deployments-title" data-reveal data-swarm="headline">
            Featured deployments
          </h2>
          <span className="section-head__rule" data-draw aria-hidden="true" data-swarm="pen" />
        </header>

        <div className="bento">
          {projects.map((project) => (
            <div className={`bento__cell bento__cell--${project.span}`} data-scrub-card key={project.id}>
              <article className="dossier" data-swarm="surface">
                <button
                  type="button"
                  className="dossier__trigger"
                  onClick={(event) => openProject(project, event.currentTarget)}
                  aria-haspopup="dialog"
                  aria-label={`Inspect ${project.name} project details, animation, features, and GitHub link`}
                >
                  <div className="dossier__bar" data-swarm="text">
                    <span>{project.id}</span>
                    <div className="dossier__bar-right">
                      <span className={`pill pill--${project.pill.tone}`}>{project.pill.label}</span>
                      <span className="dossier__inspect" aria-hidden="true">
                        <span>Inspect</span>
                        <ArrowUpRight />
                      </span>
                    </div>
                  </div>
                  <div className="dossier__schematic" data-swarm="fade">
                    <ProjectAnimation kind={project.schematic} variant="card" />
                  </div>
                  <div className="dossier__body">
                    <h3 className="dossier__name" data-swarm="text">{project.name}</h3>
                    <p className="dossier__sub" data-swarm="text">{project.subtitle}</p>
                    <p className="dossier__desc" data-swarm="text">{project.description}</p>
                    <dl className="dossier__metrics">
                      {project.metrics.map((metric) => (
                        <div key={metric.key} data-swarm="row">
                          <dt>{metric.key}</dt>
                          <dd>{metric.value}</dd>
                        </div>
                      ))}
                    </dl>
                    <ul className="dossier__stack" aria-label="Tech stack" data-swarm="pop">
                      {project.stack.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </button>
              </article>
            </div>
          ))}
        </div>
      </div>

      {mounted && activeProject
        ? createPortal(
            <div
              className={`project-modal ${isClosing ? 'is-closing' : 'is-open'}`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-modal-title"
              data-lenis-prevent
              onClick={handleBackdropClick}
            >
              <div className="project-modal__dialog">
                <header className="project-modal__head">
                  <div className="project-modal__meta">
                    <span className="project-modal__id">{activeProject.id}</span>
                    <span className={`pill pill--${activeProject.pill.tone}`}>
                      {activeProject.pill.label}
                    </span>
                  </div>
                  <button
                    ref={closeBtnRef}
                    type="button"
                    className="project-modal__close"
                    onClick={closeModal}
                    aria-label="Close project details"
                    title="Close (Esc)"
                  >
                    <X aria-hidden="true" />
                  </button>
                </header>

                <div className="project-modal__scroll" data-lenis-prevent>
                  <div className="project-modal__title-block">
                    <h3 className="project-modal__title" id="project-modal-title">
                      {activeProject.name}
                    </h3>
                    <p className="project-modal__sub">{activeProject.subtitle}</p>
                  </div>

                  <div className="project-modal__anim-box">
                    <div className="project-modal__anim-head">
                      <Sparkles aria-hidden="true" />
                      <span>LIVE SYSTEM SIMULATION</span>
                    </div>
                    <ProjectAnimation kind={activeProject.schematic} variant="modal" />
                  </div>

                  <div className="project-modal__grid">
                    <div className="project-modal__section">
                      <h4 className="project-modal__label">{'PROJECT INFO // OVERVIEW'}</h4>
                      <p className="project-modal__overview">{activeProject.overview}</p>

                      <dl className="project-modal__metrics">
                        {activeProject.metrics.map((metric) => (
                          <div key={metric.key}>
                            <dt>{metric.key}</dt>
                            <dd>{metric.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>

                    <div className="project-modal__section">
                      <h4 className="project-modal__label">{'KEY FEATURES // CAPABILITIES'}</h4>
                      <ul className="project-modal__features">
                        {activeProject.features.map((feature) => (
                          <li key={feature}>
                            <CheckCircle2 aria-hidden="true" />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <footer className="project-modal__foot">
                    <ul className="dossier__stack" aria-label="Tech stack">
                      {activeProject.stack.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>

                    <a
                      className="btn btn--primary project-modal__github"
                      href={activeProject.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                      </svg>
                      <span>{activeProject.githubLabel}</span>
                      <ArrowUpRight aria-hidden="true" />
                    </a>
                  </footer>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </section>
  )
}
