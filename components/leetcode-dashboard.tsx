'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Award, ExternalLink, RefreshCw, AlertTriangle } from 'lucide-react'
import { ScrambleText } from '@/components/scramble-text'
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/scroll-fx'
import { useLeetCodeStats } from '@/lib/use-leetcode'
import type { HeatmapDay, LeetCodeBadge } from '@/lib/leetcode'

const RING_RADIUS = 72
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatUtcDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  if (!y || !m || !d) return dateKey
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)))
}

function formatSyncTime(iso: string | null): string {
  if (!iso) return '--:--:--'
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(iso))
}

function LeetCodeMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z" />
    </svg>
  )
}

export function LeetCodeDashboard() {
  const sectionRef = useRef<HTMLElement>(null)
  const hasAnimatedRef = useRef(false)
  const { data, isLoading, isSyncing, error, lastUpdatedAt, refresh } = useLeetCodeStats()
  const [selectedBadge, setSelectedBadge] = useState<LeetCodeBadge | null>(null)
  const [hoveredDay, setHoveredDay] = useState<HeatmapDay | null>(null)

  const weeks = useMemo(() => {
    if (!data?.calendar?.days.length) return []
    const grouped: HeatmapDay[][] = []
    for (let i = 0; i < data.calendar.days.length; i += 7) {
      grouped.push(data.calendar.days.slice(i, i + 7))
    }
    return grouped
  }, [data?.calendar?.days])

  const monthMarkers = useMemo(() => {
    const markers: Array<{ label: string; col: number }> = []
    let lastMonth = -1
    weeks.forEach((week, colIdx) => {
      const firstInRange = week.find((d) => d.inRange)
      if (!firstInRange) return
      const monthIdx = Number(firstInRange.date.slice(5, 7)) - 1
      if (monthIdx !== lastMonth && monthIdx >= 0 && monthIdx < 12) {
        markers.push({ label: MONTH_NAMES[monthIdx], col: colIdx + 2 })
        lastMonth = monthIdx
      }
    })
    return markers
  }, [weeks])

  useEffect(() => {
    if (!data || hasAnimatedRef.current) return
    const root = sectionRef.current
    if (!root) return
    hasAnimatedRef.current = true

    const ringTarget =
      data.totalQuestions > 0
        ? RING_CIRCUMFERENCE * (1 - Math.min(1, data.totalSolved / data.totalQuestions))
        : RING_CIRCUMFERENCE

    if (prefersReducedMotion()) {
      const ringEl = root.querySelector<SVGCircleElement>('[data-lc-ring]')
      if (ringEl) ringEl.style.strokeDashoffset = String(ringTarget)
      ScrollTrigger.refresh()
      return
    }

    const ctx = gsap.context(() => {
      gsap.from(root.querySelectorAll('[data-lc-card]'), {
        y: 36,
        autoAlpha: 0,
        duration: 1.1,
        ease: 'expo.out',
        stagger: 0.12,
        immediateRender: false,
        scrollTrigger: { trigger: root, start: 'top 82%', once: true },
      })

      const ringEl = root.querySelector<SVGCircleElement>('[data-lc-ring]')
      if (ringEl) {
        ringEl.style.strokeDashoffset = String(ringTarget)
        ScrollTrigger.create({
          trigger: ringEl,
          start: 'top 90%',
          once: true,
          onEnter: () => {
            gsap.fromTo(
              ringEl,
              { strokeDashoffset: RING_CIRCUMFERENCE },
              {
                strokeDashoffset: ringTarget,
                duration: 1.6,
                ease: 'expo.out',
              },
            )
          },
        })
      }

      gsap.utils.toArray<HTMLElement>(root.querySelectorAll('[data-lc-bar]')).forEach((bar) => {
        gsap.from(bar, {
          scaleX: 0,
          duration: 1.3,
          ease: 'expo.out',
          immediateRender: false,
          scrollTrigger: { trigger: bar, start: 'top 92%', once: true },
        })
      })

      gsap.utils.toArray<HTMLElement>(root.querySelectorAll('[data-lc-count]')).forEach((el) => {
        const target = Number(el.dataset.lcCount)
        if (!Number.isFinite(target) || target <= 0) return

        ScrollTrigger.create({
          trigger: el,
          start: 'top 94%',
          once: true,
          onEnter: () => {
            const counter = { val: 0 }
            gsap.to(counter, {
              val: target,
              duration: 1.5,
              ease: 'power3.out',
              onUpdate: () => {
                el.textContent = Math.round(counter.val).toLocaleString()
              },
              onComplete: () => {
                el.textContent = target.toLocaleString()
              },
            })
          },
        })
      })

      const cells = root.querySelectorAll('[data-lc-cell]')
      if (cells.length) {
        gsap.from(cells, {
          autoAlpha: 0,
          duration: 0.5,
          stagger: { amount: 0.45, from: 'start' },
          ease: 'power2.out',
          immediateRender: false,
          scrollTrigger: { trigger: root.querySelector('[data-lc-heatmap]'), start: 'top 90%', once: true },
        })
      }
    }, root)

    ScrollTrigger.refresh()
    return () => ctx.revert()
  }, [data])

  const statusLabel = isSyncing
    ? 'SYNCING'
    : error && data
      ? 'CACHED'
      : error
        ? 'UNAVAILABLE'
        : 'LIVE // SYNCED'

  const completionPct =
    data && data.totalQuestions > 0
      ? ((data.totalSolved / data.totalQuestions) * 100).toFixed(1)
      : null

  return (
    <section
      ref={sectionRef}
      className="leetcode"
      id="leetcode"
      aria-labelledby="leetcode-title"
    >
      <div className="container">
        <header className="section-head">
          <div className="leetcode__head-row">
            <div>
              <p className="section-head__tag" data-swarm="text">
                <ScrambleText text="03B // ALGORITHMIC TELEMETRY" />
              </p>
              <h2 className="section-head__title" id="leetcode-title" data-reveal data-swarm="headline">
                The Grind Never Stops.
              </h2>
              <p className="leetcode__subtitle" data-reveal data-swarm="text">
                Every problem solved. Every challenge conquered. Every day, getting better.
              </p>
            </div>

            <div className="leetcode__controls">
              <span
                className={
                  error && !data
                    ? 'leetcode__status leetcode__status--error'
                    : 'leetcode__status'
                }
                role="status"
                aria-live="polite"
              >
                <span
                  className={
                    isSyncing
                      ? 'leetcode__status-dot leetcode__status-dot--syncing'
                      : error
                        ? 'leetcode__status-dot leetcode__status-dot--error'
                        : 'leetcode__status-dot'
                  }
                  aria-hidden="true"
                />
                {statusLabel}
              </span>

              {lastUpdatedAt && (
                <span className="leetcode__timestamp" title={`Last synced at ${lastUpdatedAt}`}>
                  UPD {formatSyncTime(lastUpdatedAt)}
                </span>
              )}

              <button
                type="button"
                className="leetcode__refresh"
                onClick={() => void refresh()}
                disabled={isSyncing || isLoading}
                aria-label="Refresh LeetCode telemetry"
                title="Refresh telemetry"
              >
                <RefreshCw size={14} className={isSyncing ? 'leetcode__spin' : undefined} aria-hidden="true" />
              </button>

              <a
                href={data?.profileUrl ?? 'https://leetcode.com/u/ru6ALirAmx/'}
                target="_blank"
                rel="noopener noreferrer"
                className="leetcode__profile-link"
              >
                <LeetCodeMark />
                <span>@{data?.username ?? 'ru6ALirAmx'}</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
          </div>
          <span className="section-head__rule" data-draw aria-hidden="true" data-swarm="pen" />
        </header>

        {error && data && (
          <div className="leetcode__notice" role="status">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Refresh failed ({error}). Displaying last synced telemetry.</span>
          </div>
        )}

        {isLoading && !data ? (
          <div className="leetcode__skeleton" aria-busy="true" aria-label="Loading LeetCode dashboard">
            <div className="leetcode__skeleton-card" />
            <div className="leetcode__skeleton-card" />
            <div className="leetcode__skeleton-card leetcode__skeleton-card--wide" />
          </div>
        ) : !data ? (
          <div className="leetcode__card leetcode__unavailable">
            <AlertTriangle size={24} aria-hidden="true" />
            <p>{error || 'LeetCode telemetry is currently unavailable.'}</p>
            <button type="button" className="leetcode__retry-btn" onClick={() => void refresh()}>
              Retry Connection
            </button>
          </div>
        ) : (
          <div className="leetcode__grid">
            {/* B. Solved Problems Card */}
            <article className="leetcode__card" data-lc-card aria-labelledby="lc-solved-heading" data-swarm="fade">
              <header className="leetcode__card-head">
                <h3 className="leetcode__card-title" id="lc-solved-heading">
                  Solved Problems Matrix
                </h3>
                <span className="leetcode__card-id">
                  {completionPct ? `${completionPct}% COMPLETION` : 'ACTIVE TELEMETRY'}
                </span>
              </header>

              <div className="leetcode__solved-body">
                <div className="leetcode__ring-wrap">
                  <svg className="leetcode__ring" viewBox="0 0 168 168" aria-hidden="true">
                    <defs>
                      <linearGradient id="lc-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#00d9f5" />
                        <stop offset="100%" stopColor="#43f59a" />
                      </linearGradient>
                    </defs>
                    <circle className="leetcode__ring-track" cx="84" cy="84" r={RING_RADIUS} />
                    <circle
                      className="leetcode__ring-fill"
                      data-lc-ring
                      cx="84"
                      cy="84"
                      r={RING_RADIUS}
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={
                        data.totalQuestions > 0
                          ? RING_CIRCUMFERENCE * (1 - Math.min(1, data.totalSolved / data.totalQuestions))
                          : RING_CIRCUMFERENCE
                      }
                    />
                  </svg>
                  <div className="leetcode__ring-center">
                    <span className="leetcode__ring-total" data-lc-count={data.totalSolved}>
                      {data.totalSolved}
                    </span>
                    <span className="leetcode__ring-of">/ {data.totalQuestions.toLocaleString()}</span>
                    <span className="leetcode__ring-label">SOLVED</span>
                  </div>
                </div>

                <div className="leetcode__tiers">
                  {(
                    [
                      { key: 'easy', label: 'Easy', item: data.easy },
                      { key: 'medium', label: 'Medium', item: data.medium },
                      { key: 'hard', label: 'Hard', item: data.hard },
                    ] as const
                  ).map(({ key, label, item }) => {
                    const ratio = item.total > 0 ? Math.min(1, item.solved / item.total) : 0
                    return (
                      <div key={key}>
                        <div className="leetcode__tier-head">
                          <span className={`leetcode__tier-name leetcode__tier-name--${key}`}>
                            {label}
                          </span>
                          <span className="leetcode__tier-counts">
                            <strong data-lc-count={item.solved}>{item.solved}</strong>{' '}
                            <span>/ {item.total}</span>
                          </span>
                        </div>
                        <div
                          className="leetcode__bar"
                          role="meter"
                          aria-label={`${label} problems solved`}
                          aria-valuemin={0}
                          aria-valuemax={item.total}
                          aria-valuenow={item.solved}
                        >
                          <span
                            className={`leetcode__bar-fill leetcode__bar-fill--${key}`}
                            data-lc-bar
                            style={{ '--bar-scale': ratio } as CSSProperties}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* E. Additional Compact HUD Statistics */}
              <div className="leetcode__hud-strip">
                <div className="leetcode__hud-metric">
                  <span className="leetcode__hud-label">Acceptance</span>
                  <span className="leetcode__hud-value">
                    {data.acceptanceRate !== null ? `${data.acceptanceRate}%` : 'N/A'}
                  </span>
                </div>
                <div className="leetcode__hud-metric">
                  <span className="leetcode__hud-label">Global Rank</span>
                  <span className="leetcode__hud-value">
                    {data.ranking !== null ? `#${data.ranking.toLocaleString()}` : 'N/A'}
                  </span>
                </div>
                <div className="leetcode__hud-metric">
                  <span className="leetcode__hud-label">Submissions</span>
                  <span className="leetcode__hud-value">
                    {data.totalSubmissions !== null ? data.totalSubmissions.toLocaleString() : 'N/A'}
                  </span>
                </div>
                <div className="leetcode__hud-metric">
                  <span className="leetcode__hud-label">Solved</span>
                  <span className="leetcode__hud-value">{data.totalSolved.toLocaleString()}</span>
                </div>
              </div>
            </article>

            {/* C. Achievements / Badges Card */}
            <article
              className="leetcode__card leetcode__card--badges"
              data-lc-card
              data-swarm="surface"
              aria-labelledby="lc-badges-heading"
            >
              <header className="leetcode__card-head">
                <h3 className="leetcode__card-title" id="lc-badges-heading">
                  Achievements & Badges
                </h3>
                <span className="leetcode__card-id leetcode__card-id--gold">MILESTONES</span>
              </header>

              <div className="leetcode__badges-body">
                <div className="leetcode__badges-summary">
                  <div>
                    <span className="leetcode__badges-count" data-lc-count={data.badges.length}>
                      {data.badges.length}
                    </span>
                    <span className="leetcode__badges-caption"> EARNED BADGES</span>
                  </div>
                  <Award size={20} color="#ddba3b" aria-hidden="true" />
                </div>

                {data.badges.length === 0 ? (
                  <p className="leetcode__badges-caption">No public badges earned yet.</p>
                ) : (
                  <ul className="leetcode__badge-list">
                    {data.badges.slice(0, 4).map((badge) => {
                      const isActive = selectedBadge?.id === badge.id
                      return (
                        <li key={badge.id}>
                          <button
                            type="button"
                            className={
                              isActive
                                ? 'leetcode__badge-btn leetcode__badge-btn--active'
                                : 'leetcode__badge-btn'
                            }
                            onClick={() => setSelectedBadge(isActive ? null : badge)}
                            aria-expanded={isActive}
                            title={`${badge.displayName}${badge.creationDate ? ` — Earned ${badge.creationDate}` : ''}`}
                          >
                            {badge.icon ? (
                              <img
                                src={badge.icon}
                                alt={badge.displayName}
                                className="leetcode__badge-icon"
                                loading="lazy"
                              />
                            ) : (
                              <Award size={32} color="#ddba3b" aria-hidden="true" />
                            )}
                            <span className="leetcode__badge-info">
                              <span className="leetcode__badge-name">{badge.displayName}</span>
                              {badge.creationDate && (
                                <span className="leetcode__badge-date">
                                  Earned {formatUtcDate(badge.creationDate)}
                                </span>
                              )}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}

                {selectedBadge && (
                  <div className="leetcode__badge-detail" role="region" aria-label="Selected badge details">
                    <div className="leetcode__badge-detail-head">
                      <span>{selectedBadge.displayName}</span>
                      <span>ID #{selectedBadge.id}</span>
                    </div>
                    <p>
                      {selectedBadge.creationDate
                        ? `Awarded on ${formatUtcDate(selectedBadge.creationDate)} via LeetCode.`
                        : 'Verified LeetCode profile badge.'}
                    </p>
                  </div>
                )}
              </div>
            </article>

            {/* D. Coding Activity Heatmap */}
            <article
              className="leetcode__card leetcode__card--heatmap"
              data-lc-card
              data-lc-heatmap
              data-swarm="fade"
              aria-labelledby="lc-heatmap-heading"
            >
              <header className="leetcode__card-head">
                <h3 className="leetcode__card-title" id="lc-heatmap-heading">
                  365-Day Submission Activity
                </h3>
                {data.calendar && (
                  <div className="leetcode__heatmap-meta">
                    <span>
                      Submissions: <strong>{data.calendar.totalSubmissionsLastYear}</strong>
                    </span>
                    <span>
                      Active Days: <strong>{data.calendar.totalActiveDays}</strong>
                    </span>
                    <span>
                      Current Streak: <strong>{data.calendar.currentStreak}d</strong>
                    </span>
                    <span>
                      Longest Streak: <strong>{data.calendar.longestStreak}d</strong>
                    </span>
                  </div>
                )}
              </header>

              {!data.calendar ? (
                <div className="leetcode__unavailable">
                  <p>Daily submission calendar data is currently unavailable.</p>
                </div>
              ) : (
                <div className="leetcode__heatmap-wrap">
                  <div className="leetcode__heatmap-scroll">
                    <div
                      className="leetcode__heatmap-inner"
                      style={{ '--weeks': weeks.length } as CSSProperties}
                    >
                      <div className="leetcode__months" aria-hidden="true">
                        {monthMarkers.map((m) => (
                          <span
                            key={`${m.label}-${m.col}`}
                            className="leetcode__month-label"
                            style={{ gridColumnStart: m.col }}
                          >
                            {m.label}
                          </span>
                        ))}
                      </div>

                      <div className="leetcode__calendar-body">
                        <div className="leetcode__weekdays" aria-hidden="true">
                          <span>Mon</span>
                          <span>Wed</span>
                          <span>Fri</span>
                        </div>

                        <div className="leetcode__weeks" role="grid" aria-label="LeetCode submission heatmap">
                          {weeks.map((week, wIdx) => (
                            <div className="leetcode__week" key={wIdx} role="row">
                              {week.map((day) => (
                                <button
                                  key={day.date}
                                  type="button"
                                  data-lc-cell
                                  disabled={!day.inRange}
                                  aria-label={
                                    day.inRange
                                      ? `${day.count} submission${day.count === 1 ? '' : 's'} on ${formatUtcDate(day.date)}`
                                      : undefined
                                  }
                                  className={[
                                    'leetcode__cell',
                                    !day.inRange && 'leetcode__cell--out',
                                    day.inRange && day.level > 0 && `leetcode__cell--l${day.level}`,
                                  ]
                                    .filter(Boolean)
                                    .join(' ')}
                                  onMouseEnter={() => day.inRange && setHoveredDay(day)}
                                  onFocus={() => day.inRange && setHoveredDay(day)}
                                  onMouseLeave={() => setHoveredDay(null)}
                                />
                              ))}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="leetcode__heatmap-foot">
                    <div className="leetcode__tooltip" aria-live="polite">
                      {hoveredDay ? (
                        <>
                          <span>{hoveredDay.count}</span> submission
                          {hoveredDay.count === 1 ? '' : 's'} on {formatUtcDate(hoveredDay.date)}
                        </>
                      ) : (
                        'Hover or focus any day cell to inspect submission telemetry.'
                      )}
                    </div>

                    <div className="leetcode__legend" aria-hidden="true">
                      <span>Less</span>
                      <span className="leetcode__legend-swatch" />
                      <span className="leetcode__legend-swatch leetcode__legend-swatch--1" />
                      <span className="leetcode__legend-swatch leetcode__legend-swatch--2" />
                      <span className="leetcode__legend-swatch leetcode__legend-swatch--3" />
                      <span className="leetcode__legend-swatch leetcode__legend-swatch--4" />
                      <span>More</span>
                    </div>
                  </div>
                </div>
              )}
            </article>
          </div>
        )}
      </div>
    </section>
  )
}
