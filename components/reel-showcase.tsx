'use client'

import Image from 'next/image'
import { ScrambleText } from '@/components/scramble-text'

// Instagram icon as SVG
const INSTAGRAM_ICON = (
  <svg viewBox="0 0 24 24" fill="currentColor" width="20" height="20">
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
  </svg>
)

const REELS: Array<{
  id: string
  title: string
  thumbnail?: string
  views?: string
  url: string
}> = [
  {
    id: 'reel-01',
    title: 'How Internet Speed Works',
    thumbnail: '/reels/internet-speed-thumbnail.png',
    url: 'https://www.instagram.com/share/HVvbYrx__',
  },
  {
    id: 'reel-02',
    title: 'Code Tutorial Shorts',
    views: '8.2K',
    url: 'https://www.instagram.com/reel/IhTHrrZgq',
  },
  {
    id: 'reel-03',
    title: 'Tech Tips & Hacks',
    views: '15K',
    url: 'https://www.instagram.com/reel/IhTHrrZgq',
  },
]

// Note: Replace with your actual reel URLs from Instagram
const INSTAGRAM_PROFILE = 'https://www.instagram.com/codeby_h'

export function ReelShowcase() {
  return (
    <section className="reel-showcase" id="content">
      <div className="container">
        <header className="section-head">
          <p className="section-head__tag" data-swarm="text">
            <ScrambleText text="05 // CONTENT STUDIO" />
          </p>
          <h2 className="section-head__title" data-reveal data-swarm="headline">
            Latest from @codeby_h
          </h2>
          <span className="section-head__rule" data-draw aria-hidden="true" data-swarm="pen" />
        </header>

        <div className="reel-showcase__grid" data-reveal-group>
          {REELS.map((reel) => (
            <a
              key={reel.id}
              href={reel.url}
              target="_blank"
              rel="noopener noreferrer"
              className="reel-card"
              data-swarm="surface"
            >
              <div className="reel-thumbnail" data-swarm="image">
                {reel.thumbnail ? (
                  <Image
                    src={reel.thumbnail}
                    alt={reel.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="reel-thumbnail__img"
                  />
                ) : (
                  <div className="reel-placeholder coming-soon-container">
                    <span className="coming-soon">Coming Soon...</span>
                  </div>
                )}
                <div className="reel-overlay">
                  {INSTAGRAM_ICON}
                </div>
                {!reel.thumbnail && <span className="reel-views">counting</span>}
              </div>
              <div className="reel-info" data-swarm="text">
                <h3>{reel.title}</h3>
              </div>
              <span className="reel-id">{reel.id}</span>
            </a>
          ))}
        </div>

        <div className="reel-showcase__cta" data-reveal data-swarm="pop">
          <a
            href={INSTAGRAM_PROFILE}
            target="_blank"
            rel="noopener noreferrer"
            className="insta-channel-link"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="20" height="20">
              <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
            </svg>
            <span>Follow @codeby_h</span>
          </a>
        </div>
      </div>
    </section>
  )
}