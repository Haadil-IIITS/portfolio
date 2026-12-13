'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Code2,
  Cpu,
  Download,
  Eye,
  GraduationCap,
} from 'lucide-react'
import { Magnetic } from '@/components/magnetic'
import { PdfViewer } from '@/components/pdf-viewer'
import { ScrambleText } from '@/components/scramble-text'
import { gsap, hasFinePointer, prefersReducedMotion, ScrollTrigger } from '@/lib/scroll-fx'

const RESUME_PDF_PATH = '/resume.pdf'
const RESUME_FILE_LABEL = 'Resume.pdf'
const RESUME_DOWNLOAD_NAME = 'Haadil_Hayath_Basha_Resume.pdf'

export function ResumeDownload() {
  const sectionRef = useRef<HTMLElement>(null)
  const viewerShellRef = useRef<HTMLDivElement>(null)
  const modalDialogRef = useRef<HTMLDivElement>(null)
  const [modalOpen, setModalOpen] = useState(false)

  const closeModal = useCallback(() => setModalOpen(false), [])

  // Entrance animations
  useEffect(() => {
    const root = sectionRef.current
    if (!root || prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      gsap.from(root.querySelectorAll('[data-res-stagger]'), {
        y: 32,
        autoAlpha: 0,
        duration: 1.0,
        ease: 'expo.out',
        stagger: 0.1,
        scrollTrigger: { trigger: root, start: 'top 82%', once: true },
      })

      if (viewerShellRef.current) {
        gsap.fromTo(
          viewerShellRef.current,
          { y: 36, autoAlpha: 0, scale: 0.96 },
          {
            y: 0,
            autoAlpha: 1,
            scale: 1,
            duration: 1.25,
            ease: 'expo.out',
            scrollTrigger: { trigger: viewerShellRef.current, start: 'top 85%', once: true },
          },
        )
      }
    }, root)

    ScrollTrigger.refresh()
    return () => ctx.revert()
  }, [])

  // Very subtle mouse-follow 3D tilt on desktop
  useEffect(() => {
    const shell = viewerShellRef.current
    if (!shell || !hasFinePointer() || prefersReducedMotion()) return

    const rotX = gsap.quickTo(shell, 'rotateX', { duration: 0.6, ease: 'power3.out' })
    const rotY = gsap.quickTo(shell, 'rotateY', { duration: 0.6, ease: 'power3.out' })

    const onMove = (e: PointerEvent) => {
      const rect = shell.getBoundingClientRect()
      const nx = (e.clientX - rect.left) / rect.width - 0.5
      const ny = (e.clientY - rect.top) / rect.height - 0.5
      rotY(nx * 5)
      rotX(-ny * 4)
    }

    const onLeave = () => {
      rotY(0)
      rotX(0)
    }

    shell.addEventListener('pointermove', onMove)
    shell.addEventListener('pointerleave', onLeave)
    return () => {
      shell.removeEventListener('pointermove', onMove)
      shell.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  // Modal keyboard & body scroll lock + entrance animation
  useEffect(() => {
    if (!modalOpen) return

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal()
    }
    window.addEventListener('keydown', onKeyDown)

    if (modalDialogRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        modalDialogRef.current,
        { scale: 0.95, autoAlpha: 0, y: 18 },
        { scale: 1, autoAlpha: 1, y: 0, duration: 0.35, ease: 'expo.out' },
      )
    }

    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [modalOpen, closeModal])

  return (
    <section
      ref={sectionRef}
      className="resume-section"
      id="resume"
      aria-labelledby="resume-title"
    >
      <div className="container">
        <div className="resume-section__frame" data-swarm="surface">
          <div className="resume-section__top-bar">
            <p className="resume-section__tag" data-swarm="text">
              <ScrambleText text="06 // DOCUMENTATION" />
            </p>
            <span className="resume-section__status" data-swarm="pop">
              <span className="resume-section__status-dot" aria-hidden="true" />
              AVAILABLE
            </span>
          </div>

          <div className="resume-section__grid">
            {/* LEFT: Preserved Engineer Overview & Actions */}
            <div>
              <h2 className="resume-section__heading" id="resume-title" data-res-stagger data-swarm="headline">
                GET TO KNOW
                <span>THE ENGINEER.</span>
              </h2>

              <p className="resume-section__intro" data-res-stagger data-swarm="text">
                A closer look at my technical background, ML pipelines, and full-stack builds —
                from 6-dimensional LLM evaluation systems and neural networks from scratch to
                community leadership at IIIT Sri City.
              </p>

              <div className="resume-section__identity" data-res-stagger data-swarm="box">
                <h3 className="resume-section__name">Haadil Basha</h3>
                <p className="resume-section__role">AI/ML ENGINEER & DEVELOPER</p>
                <ul className="resume-section__facts">
                  <li>
                    <GraduationCap size={16} aria-hidden="true" />
                    <span>B.Tech CSE, IIIT Sri City (Expected 2029)</span>
                  </li>
                  <li>
                    <Cpu size={16} aria-hidden="true" />
                    <span>AI/ML, Deep Learning & Robotics</span>
                  </li>
                  <li>
                    <Code2 size={16} aria-hidden="true" />
                    <span>Software Development • Python, C++, FastAPI</span>
                  </li>
                </ul>
              </div>

              <div className="resume-section__actions" data-res-stagger data-swarm="pop">
                <Magnetic strength={0.25}>
                  <button
                    type="button"
                    className="resume-section__btn resume-section__btn--primary"
                    onClick={() => setModalOpen(true)}
                  >
                    <Eye size={16} aria-hidden="true" />
                    <span>VIEW RESUME</span>
                    <ArrowRight size={15} className="resume-section__btn-arrow" aria-hidden="true" />
                  </button>
                </Magnetic>

                <Magnetic strength={0.25}>
                  <a
                    href={RESUME_PDF_PATH}
                    download={RESUME_DOWNLOAD_NAME}
                    className="resume-section__btn resume-section__btn--ghost"
                  >
                    <Download size={16} aria-hidden="true" />
                    <span>DOWNLOAD PDF</span>
                    <ArrowRight size={15} className="resume-section__btn-arrow" aria-hidden="true" />
                  </a>
                </Magnetic>
              </div>

              <div className="resume-section__highlights" data-res-stagger>
                <div className="resume-section__highlight" data-swarm="row">
                  <span className="resume-section__highlight-num">2029</span>
                  <span className="resume-section__highlight-label">Graduation</span>
                </div>
                <div className="resume-section__highlight" data-swarm="row">
                  <span className="resume-section__highlight-num">5+</span>
                  <span className="resume-section__highlight-label">Projects</span>
                </div>
                <div className="resume-section__highlight" data-swarm="row">
                  <span className="resume-section__highlight-num">90+</span>
                  <span className="resume-section__highlight-label">LeetCode</span>
                </div>
              </div>
            </div>

            {/* RIGHT: Reference-Matched Dark PDF Viewer */}
            <div className="resume-section__stage">
              <div ref={viewerShellRef} className="resume-section__viewer-shell" data-swarm="box">
                <PdfViewer
                  pdfUrl={RESUME_PDF_PATH}
                  fileName={RESUME_FILE_LABEL}
                  downloadName={RESUME_DOWNLOAD_NAME}
                  variant="inline"
                  onOpenFullscreen={() => setModalOpen(true)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Modal PDF Viewer */}
      {modalOpen && (
        <div
          className="resume-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Resume PDF Fullscreen Viewer"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal()
          }}
        >
          <div ref={modalDialogRef} className="resume-modal__dialog">
            <PdfViewer
              pdfUrl={RESUME_PDF_PATH}
              fileName={RESUME_DOWNLOAD_NAME}
              downloadName={RESUME_DOWNLOAD_NAME}
              variant="modal"
              onCloseFullscreen={closeModal}
            />
          </div>
        </div>
      )}
    </section>
  )
}
