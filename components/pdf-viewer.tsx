'use client'

import { useEffect, useRef, useState } from 'react'
import { Download, FileText, Maximize2, X } from 'lucide-react'

interface PdfViewerProps {
  pdfUrl: string
  fileName: string
  downloadName: string
  variant?: 'inline' | 'modal'
  onOpenFullscreen?: () => void
  onCloseFullscreen?: () => void
}

interface RenderedPage {
  pageNumber: number
  width: number
  height: number
  dataUrl: string
}

export function PdfViewer({
  pdfUrl,
  fileName,
  downloadName,
  variant = 'inline',
  onOpenFullscreen,
  onCloseFullscreen,
}: PdfViewerProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<RenderedPage[]>([])
  const [numPages, setNumPages] = useState<number>(1)
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let cleanupTask: (() => Promise<void>) | null = null

    async function renderPdf() {
      setLoading(true)
      setError(null)

      try {
        const pdfjs = await import('pdfjs-dist')
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'

        const loadingTask = pdfjs.getDocument({ url: pdfUrl })
        cleanupTask = () => loadingTask.destroy()
        const doc = await loadingTask.promise

        if (cancelled) {
          await loadingTask.destroy()
          return
        }

        setNumPages(doc.numPages)
        const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
        const renderScale = Math.max(dpr, 2) * (variant === 'modal' ? 1.55 : 1.35)

        const rendered: RenderedPage[] = []
        for (let pageNum = 1; pageNum <= doc.numPages; pageNum += 1) {
          const page = await doc.getPage(pageNum)
          const viewport = page.getViewport({ scale: renderScale })

          const canvas = document.createElement('canvas')
          canvas.width = Math.floor(viewport.width)
          canvas.height = Math.floor(viewport.height)
          const ctx = canvas.getContext('2d')

          if (!ctx) continue

          await page.render({
            canvasContext: ctx,
            canvas,
            viewport,
          }).promise

          if (cancelled) return

          rendered.push({
            pageNumber: pageNum,
            width: viewport.width,
            height: viewport.height,
            dataUrl: canvas.toDataURL('image/png'),
          })
        }

        if (!cancelled) {
          setPages(rendered)
          setCurrentPage(1)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to render PDF preview.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void renderPdf()

    return () => {
      cancelled = true
      if (cleanupTask) {
        void cleanupTask()
      }
    }
  }, [pdfUrl, variant])

  // Track visible page while scrolling multi-page PDFs
  useEffect(() => {
    const container = scrollRef.current
    if (!container || pages.length <= 1) return

    const pageEls = Array.from(container.querySelectorAll<HTMLElement>('[data-pdf-page]'))
    if (!pageEls.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) {
          const num = Number(visible.target.getAttribute('data-pdf-page'))
          if (Number.isFinite(num)) setCurrentPage(num)
        }
      },
      { root: container, threshold: [0.35, 0.65] },
    )

    pageEls.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [pages])

  return (
    <div className={`pdf-viewer pdf-viewer--${variant}`}>
      {/* Sticky Custom PDF Toolbar */}
      <header className="pdf-viewer__toolbar">
        <div className="pdf-viewer__file">
          <span className="pdf-viewer__pdf-icon" aria-hidden="true">
            <FileText size={12} />
            <span>PDF</span>
          </span>
          <span className="pdf-viewer__filename" title={downloadName}>
            {fileName}
          </span>
        </div>

        <div className="pdf-viewer__controls">
          <span className="pdf-viewer__pages" aria-label={`Page ${currentPage} of ${numPages}`}>
            {currentPage} / {numPages}
          </span>

          {variant === 'inline' && onOpenFullscreen && (
            <button
              type="button"
              className="pdf-viewer__icon-btn"
              onClick={onOpenFullscreen}
              aria-label="Open resume in fullscreen"
              title="Fullscreen"
            >
              <Maximize2 size={15} aria-hidden="true" />
            </button>
          )}

          <a
            href={pdfUrl}
            download={downloadName}
            className="pdf-viewer__icon-btn"
            aria-label="Download resume PDF"
            title="Download PDF"
          >
            <Download size={15} aria-hidden="true" />
          </a>

          {variant === 'modal' && onCloseFullscreen && (
            <button
              type="button"
              className="pdf-viewer__icon-btn pdf-viewer__icon-btn--close"
              onClick={onCloseFullscreen}
              aria-label="Close fullscreen viewer"
              title="Close (Esc)"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* Dark Document Stage with Centered White PDF Page(s) */}
      <div
        ref={scrollRef}
        className={
          numPages > 1
            ? 'pdf-viewer__viewport pdf-viewer__viewport--scrollable'
            : 'pdf-viewer__viewport'
        }
      >
        {loading ? (
          <div className="pdf-viewer__loading" aria-busy="true" aria-label="Rendering resume PDF">
            <div className="pdf-viewer__skeleton-page" />
          </div>
        ) : error ? (
          <div className="pdf-viewer__error">
            <p>{error}</p>
            <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className="pdf-viewer__fallback">
              Open PDF directly
            </a>
          </div>
        ) : (
          <div className="pdf-viewer__pages-stack">
            {pages.map((page) => (
              <div
                key={page.pageNumber}
                data-pdf-page={page.pageNumber}
                className="pdf-viewer__page-sheet"
                onClick={variant === 'inline' ? onOpenFullscreen : undefined}
                role={variant === 'inline' && onOpenFullscreen ? 'button' : undefined}
                tabIndex={variant === 'inline' && onOpenFullscreen ? 0 : undefined}
                aria-label={
                  variant === 'inline' && onOpenFullscreen
                    ? `Resume page ${page.pageNumber} — click to expand fullscreen`
                    : `Resume page ${page.pageNumber}`
                }
                onKeyDown={(e) => {
                  if (
                    variant === 'inline' &&
                    onOpenFullscreen &&
                    (e.key === 'Enter' || e.key === ' ')
                  ) {
                    e.preventDefault()
                    onOpenFullscreen()
                  }
                }}
              >
                <img
                  src={page.dataUrl}
                  alt={`Haadil Hayath Basha Resume — Page ${page.pageNumber}`}
                  width={page.width}
                  height={page.height}
                  className="pdf-viewer__page-img"
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
