'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { AlertTriangle, ExternalLink, RefreshCw } from 'lucide-react'
import { ScrambleText } from '@/components/scramble-text'
import { getActivityLabel, type GitHubContributionDay } from '@/lib/github'
import { gsap, prefersReducedMotion, ScrollTrigger } from '@/lib/scroll-fx'
import { useGitHubStats } from '@/lib/use-github'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatContributionDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  if (!y || !m || !d) return dateKey
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)))
}

export function GithubStats() {
  const sectionRef = useRef<HTMLElement>(null)
  const hasAnimatedRef = useRef(false)
  const { data, isLoading, isSyncing, error, refresh } = useGitHubStats()
  const [activeDay, setActiveDay] = useState<GitHubContributionDay | null>(null)

  const weeks = useMemo(() => {
    if (!data?.calendar?.days.length) return []
    const grouped: GitHubContributionDay[][] = []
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

    if (prefersReducedMotion()) {
      ScrollTrigger.refresh()
      return
    }

    const ctx = gsap.context(() => {
      const card = root.querySelector('[data-gh-matrix]')
      if (card) {
        gsap.from(card, {
          y: 36,
          autoAlpha: 0,
          duration: 1.1,
          ease: 'expo.out',
          immediateRender: false,
          scrollTrigger: { trigger: root, start: 'top 84%', once: true },
        })
      }

      gsap.utils.toArray<HTMLElement>(root.querySelectorAll('[data-gh-count]')).forEach((el) => {
        const target = Number(el.dataset.ghCount)
        const suffix = el.dataset.ghSuffix ?? ''
        if (!Number.isFinite(target) || target <= 0) return

        ScrollTrigger.create({
          trigger: el,
          start: 'top 94%',
          once: true,
          onEnter: () => {
            const counter = { val: 0 }
            gsap.to(counter, {
              val: target,
              duration: 1.4,
              ease: 'power3.out',
              onUpdate: () => {
                el.textContent = `${Math.round(counter.val).toLocaleString()}${suffix}`
              },
              onComplete: () => {
                el.textContent = `${target.toLocaleString()}${suffix}`
              },
            })
          },
        })
      })

      const cells = root.querySelectorAll('[data-gh-cell]')
      if (cells.length) {
        gsap.from(cells, {
          autoAlpha: 0,
          duration: 0.45,
          stagger: { amount: 0.5, from: 'start' },
          ease: 'power2.out',
          immediateRender: false,
          scrollTrigger: { trigger: root.querySelector('[data-gh-grid]'), start: 'top 90%', once: true },
        })
      }
    }, root)

    ScrollTrigger.refresh()
    return () => ctx.revert()
  }, [data])

  const connectedStatus = error && !data ? 'OFFLINE' : isSyncing ? 'SYNCING' : 'CONNECTED'

  return (
    <section ref={sectionRef} className="github-stats" id="github" aria-labelledby="github-title">
      <div className="container">
        <header className="section-head">
          <div className="github-stats__head-row">
            <div>
              <p className="section-head__tag" data-swarm="text">
                <ScrambleText text="04 // SOURCE CONTROLLER" />
              </p>
              <h2 className="section-head__title" id="github-title" data-reveal data-swarm="headline">
                GitHub telemetry
              </h2>
            </div>

            <div className="github-stats__head-actions">
              <button
                type="button"
                className="github-stats__refresh"
                onClick={() => void refresh()}
                disabled={isSyncing || isLoading}
                aria-label="Refresh GitHub contribution matrix"
                title="Refresh GitHub telemetry"
              >
                <RefreshCw
                  size={14}
                  className={isSyncing ? 'github-stats__spin' : undefined}
                  aria-hidden="true"
                />
              </button>

              <a
                href={data?.user.profileUrl ?? 'https://github.com/Haadil-IIITS'}
                target="_blank"
                rel="noopener noreferrer"
                className="github-stats__profile-link"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" width="16" height="16">
                  <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                </svg>
                <span>@{data?.user.login ?? 'Haadil-IIITS'}</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
          </div>
          <span className="section-head__rule" data-draw aria-hidden="true" data-swarm="pen" />
        </header>

        {error && data && (
          <div className="github-stats__notice" role="status">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Refresh failed ({error}). Preserving last synchronized contribution matrix.</span>
          </div>
        )}

        {isLoading && !data ? (
          <div className="github-stats__skeleton" aria-busy="true" aria-label="Loading GitHub contribution matrix" />
        ) : !data ? (
          <div className="github-stats__matrix-card github-stats__unavailable">
            <AlertTriangle size={24} aria-hidden="true" />
            <p>{error || 'GitHub contribution telemetry is currently unavailable.'}</p>
            <button type="button" className="github-stats__retry-btn" onClick={() => void refresh()}>
              Retry Sync
            </button>
          </div>
        ) : (
          <article className="github-stats__matrix-card" data-gh-matrix data-swarm="fade">
              <header className="github-stats__terminal-bar">
                <h3 className="github-stats__matrix-title">GITHUB CONTRIBUTION MATRIX</h3>

                <div className="github-stats__terminal-tags" role="status" aria-live="polite">
                  <span
                    className={
                      error && !data
                        ? 'github-stats__terminal-tag github-stats__terminal-tag--error'
                        : 'github-stats__terminal-tag github-stats__terminal-tag--connected'
                    }
                  >
                    <span
                      className={
                        isSyncing
                          ? 'github-stats__sync-dot github-stats__sync-dot--syncing'
                          : error
                            ? 'github-stats__sync-dot github-stats__sync-dot--error'
                            : 'github-stats__sync-dot'
                      }
                      aria-hidden="true"
                    />
                    [{connectedStatus}] GITHUB
                  </span>
                  <span className="github-stats__terminal-tag">[USER] {data.user.login}</span>
                  <span className="github-stats__terminal-tag">[PERIOD] LAST 365 DAYS</span>
                </div>
              </header>

              {data.calendar ? (
                <>
                  <div className="github-stats__metrics">
                    <div className="github-stats__metric">
                      <span className="github-stats__metric-label">Yearly Contributions</span>
                      <span
                        className="github-stats__metric-value github-stats__metric-value--emerald"
                        data-gh-count={data.calendar.totalContributions}
                      >
                        {data.calendar.totalContributions.toLocaleString()}
                      </span>
                    </div>
                    <div className="github-stats__metric">
                      <span className="github-stats__metric-label">Current Streak</span>
                      <span
                        className="github-stats__metric-value"
                        data-gh-count={data.calendar.currentStreak}
                        data-gh-suffix="d"
                      >
                        {data.calendar.currentStreak}d
                      </span>
                    </div>
                    <div className="github-stats__metric">
                      <span className="github-stats__metric-label">Longest Streak</span>
                      <span
                        className="github-stats__metric-value"
                        data-gh-count={data.calendar.longestStreak}
                        data-gh-suffix="d"
                      >
                        {data.calendar.longestStreak}d
                      </span>
                    </div>
                    <div className="github-stats__metric">
                      <span className="github-stats__metric-label">Active Days</span>
                      <span
                        className="github-stats__metric-value"
                        data-gh-count={data.calendar.totalActiveDays}
                      >
                        {data.calendar.totalActiveDays}
                      </span>
                    </div>
                  </div>

                  <div className="github-stats__calendar-wrap" data-gh-grid>
                    <div className="github-stats__calendar-scroll">
                      <div
                        className="github-stats__calendar-inner"
                        style={{ '--weeks': weeks.length } as CSSProperties}
                      >
                        <div className="github-stats__months" aria-hidden="true">
                          {monthMarkers.map((m) => (
                            <span
                              key={`${m.label}-${m.col}`}
                              className="github-stats__month-label"
                              style={{ gridColumnStart: m.col }}
                            >
                              {m.label}
                            </span>
                          ))}
                        </div>

                        <div className="github-stats__calendar-body">
                          <div className="github-stats__weekdays" aria-hidden="true">
                            <span>Mon</span>
                            <span>Wed</span>
                            <span>Fri</span>
                          </div>

                          <div
                            className="github-stats__weeks"
                            role="grid"
                            aria-label="GitHub 365-day contribution matrix"
                          >
                            {weeks.map((week, wIdx) => (
                              <div className="github-stats__week" key={wIdx} role="row">
                                {week.map((day) => {
                                  const isSelected = activeDay?.date === day.date
                                  return (
                                    <button
                                      key={day.date}
                                      type="button"
                                      data-gh-cell
                                      disabled={!day.inRange}
                                      aria-label={
                                        day.inRange
                                          ? `${formatContributionDate(day.date)}: ${day.count} contribution${day.count === 1 ? '' : 's'}, ${getActivityLabel(day.level)}`
                                          : undefined
                                      }
                                      className={[
                                        'github-stats__cell',
                                        !day.inRange && 'github-stats__cell--out',
                                        day.inRange && day.level > 0 && `github-stats__cell--l${day.level}`,
                                        isSelected && 'github-stats__cell--selected',
                                      ]
                                        .filter(Boolean)
                                        .join(' ')}
                                      onMouseEnter={() => day.inRange && setActiveDay(day)}
                                      onFocus={() => day.inRange && setActiveDay(day)}
                                      onClick={() => day.inRange && setActiveDay(day)}
                                    />
                                  )
                                })}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="github-stats__calendar-foot">
                      <div className="github-stats__tooltip-bar" aria-live="polite">
                        {activeDay ? (
                          <>
                            <span className="github-stats__tooltip-date">
                              {formatContributionDate(activeDay.date)}
                            </span>
                            <span className="github-stats__tooltip-count">
                              {activeDay.count} contribution{activeDay.count === 1 ? '' : 's'}
                            </span>
                            <span className="github-stats__tooltip-level">
                              {getActivityLabel(activeDay.level)}
                            </span>
                          </>
                        ) : (
                          <span className="github-stats__tooltip-hint">
                            Hover or tap any day cell to inspect date, contribution count, and activity level.
                          </span>
                        )}
                      </div>

                      <div className="github-stats__legend" aria-hidden="true">
                        <span>Less</span>
                        <span className="github-stats__legend-box github-stats__legend-box--0" />
                        <span className="github-stats__legend-box github-stats__legend-box--1" />
                        <span className="github-stats__legend-box github-stats__legend-box--2" />
                        <span className="github-stats__legend-box github-stats__legend-box--3" />
                        <span className="github-stats__legend-box github-stats__legend-box--4" />
                        <span>More</span>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="github-stats__unavailable">
                  <p>Contribution calendar data is currently unavailable.</p>
                </div>
              )}
            </article>
        )}
      </div>
    </section>
  )
}
