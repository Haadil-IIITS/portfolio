import { NextResponse } from 'next/server'
import {
  mapGraphQLLevel,
  normalizeCalendarDays,
  type ContributionLevel,
  type GitHubCalendarData,
  type GitHubRepoSummary,
  type GitHubUserSummary,
} from '@/lib/github'

export const dynamic = 'force-dynamic'

const GITHUB_USERNAME = 'Haadil-IIITS'
const EXCLUDED_REPOS = new Set(['automated_birthday_wisher', 'snakegame'])

const CONTRIBUTION_CALENDAR_QUERY = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`

async function fetchGraphQLCalendar(
  token: string,
  signal: AbortSignal,
): Promise<GitHubCalendarData | null> {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'PortfolioTelemetry/1.0',
    },
    body: JSON.stringify({
      query: CONTRIBUTION_CALENDAR_QUERY,
      variables: { login: GITHUB_USERNAME },
    }),
    cache: 'no-store',
    signal,
  })

  if (!res.ok) return null
  const json = (await res.json()) as {
    data?: {
      user?: {
        contributionsCollection?: {
          contributionCalendar?: {
            totalContributions?: number
            weeks?: Array<{
              contributionDays?: Array<{
                date: string
                contributionCount: number
                contributionLevel: string
              }>
            }>
          }
        }
      }
    }
  }

  const cal = json.data?.user?.contributionsCollection?.contributionCalendar
  if (!cal?.weeks?.length) return null

  const entries = cal.weeks.flatMap((w) =>
    (w.contributionDays ?? []).map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: mapGraphQLLevel(d.contributionLevel),
    })),
  )

  return normalizeCalendarDays(entries, cal.totalContributions)
}

async function fetchGitHubHtmlCalendar(signal: AbortSignal): Promise<GitHubCalendarData | null> {
  try {
    const res = await fetch(`https://github.com/users/${GITHUB_USERNAME}/contributions`, {
      headers: {
        Accept: 'text/html',
        'User-Agent': 'Mozilla/5.0 (compatible; PortfolioTelemetry/1.0)',
      },
      cache: 'no-store',
      signal,
    })

    if (!res.ok) return null
    const html = await res.text()

    // Extract tooltip counts keyed by component id
    const countById = new Map<string, number>()
    const tipRegex = /<tool-tip\b[^>]*\bfor=["']([^"']+)["'][^>]*>([\s\S]*?)<\/tool-tip>/gi
    let tipMatch: RegExpExecArray | null
    while ((tipMatch = tipRegex.exec(html)) !== null) {
      const id = tipMatch[1]
      const text = tipMatch[2].replace(/<[^>]+>/g, ' ').trim()
      const numMatch = /^(\d[\d,]*)\s+contribution/i.exec(text)
      if (numMatch) {
        countById.set(id, Number(numMatch[1].replace(/,/g, '')) || 0)
      } else if (/^no\s+contribution/i.test(text)) {
        countById.set(id, 0)
      }
    }

    // Parse contribution cells
    const entries: Array<{ date: string; count: number; level: ContributionLevel }> = []
    const tdRegex = /<td\b([^>]*\bdata-date=["']\d{4}-\d{2}-\d{2}["'][^>]*)>/gi
    let tdMatch: RegExpExecArray | null
    while ((tdMatch = tdRegex.exec(html)) !== null) {
      const attrs = tdMatch[1]
      const dateMatch = /\bdata-date=["'](\d{4}-\d{2}-\d{2})["']/i.exec(attrs)
      const levelMatch = /\bdata-level=["'](\d)["']/i.exec(attrs)
      const idMatch = /\bid=["']([^"']+)["']/i.exec(attrs)
      if (!dateMatch) continue

      const date = dateMatch[1]
      const level = (Math.min(4, Math.max(0, Number(levelMatch?.[1] ?? 0))) as ContributionLevel)
      const mappedCount = idMatch ? countById.get(idMatch[1]) : undefined
      const fallbackCount = level === 0 ? 0 : level === 1 ? 1 : level === 2 ? 3 : level === 3 ? 6 : 10
      const count = typeof mappedCount === 'number' ? mappedCount : fallbackCount

      entries.push({ date, count, level })
    }

    if (!entries.length) return null

    const totalMatch = /([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i.exec(
      html.replace(/<[^>]+>/g, ' '),
    )
    const reportedTotal = totalMatch
      ? Number(totalMatch[1].replace(/,/g, ''))
      : undefined

    return normalizeCalendarDays(entries, reportedTotal)
  } catch {
    return null
  }
}

async function fetchPublicCalendar(signal: AbortSignal): Promise<GitHubCalendarData | null> {
  try {
    const res = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`,
      {
        cache: 'no-store',
        signal,
      },
    )

    if (!res.ok) return null
    const json = (await res.json()) as {
      total?: { lastYear?: number }
      contributions?: Array<{ date: string; count: number; level: number }>
    }

    if (!Array.isArray(json.contributions)) return null

    const entries = json.contributions.map((d) => ({
      date: d.date,
      count: d.count,
      level: (Math.min(4, Math.max(0, Number(d.level) || 0)) as ContributionLevel),
    }))

    return normalizeCalendarDays(entries, json.total?.lastYear)
  } catch {
    return null
  }
}

export async function GET() {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 12000)

  try {
    const token = process.env.GITHUB_TOKEN?.trim()
    const restHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'PortfolioTelemetry/1.0',
    }
    if (token) {
      restHeaders.Authorization = `Bearer ${token}`
    }

    let source: 'github-graphql' | 'github-public-html' | 'github-public-calendar' =
      'github-public-html'
    let calendar: GitHubCalendarData | null = null

    if (token) {
      calendar = await fetchGraphQLCalendar(token, controller.signal)
      if (calendar && calendar.totalContributions > 0) source = 'github-graphql'
    }

    if (!calendar || calendar.totalContributions === 0) {
      const htmlCal = await fetchGitHubHtmlCalendar(controller.signal)
      if (htmlCal && htmlCal.totalContributions >= (calendar?.totalContributions ?? 0)) {
        calendar = htmlCal
        source = 'github-public-html'
      }
    }

    if (!calendar || calendar.totalContributions === 0) {
      const pubCal = await fetchPublicCalendar(controller.signal)
      if (pubCal && pubCal.totalContributions >= (calendar?.totalContributions ?? 0)) {
        calendar = pubCal
        source = 'github-public-calendar'
      }
    }

    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USERNAME}`, {
        headers: restHeaders,
        cache: 'no-store',
        signal: controller.signal,
      }),
      fetch(`https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=10`, {
        headers: restHeaders,
        cache: 'no-store',
        signal: controller.signal,
      }),
    ])

    let user: GitHubUserSummary = {
      login: GITHUB_USERNAME,
      publicRepos: 0,
      followers: 0,
      profileUrl: `https://github.com/${GITHUB_USERNAME}`,
    }

    if (userRes.ok) {
      const u = (await userRes.json()) as {
        login?: string
        public_repos?: number
        followers?: number
        html_url?: string
      }
      user = {
        login: u.login || GITHUB_USERNAME,
        publicRepos: typeof u.public_repos === 'number' ? u.public_repos : 0,
        followers: typeof u.followers === 'number' ? u.followers : 0,
        profileUrl: u.html_url || `https://github.com/${GITHUB_USERNAME}`,
      }
    }

    let repos: GitHubRepoSummary[] = []
    if (reposRes.ok) {
      const rawRepos = (await reposRes.json()) as Array<{
        name: string
        stargazers_count: number
        forks_count: number
        language: string | null
        html_url: string
      }>
      if (Array.isArray(rawRepos)) {
        repos = rawRepos
          .filter((r) => !EXCLUDED_REPOS.has(r.name))
          .slice(0, 6)
          .map((r) => ({
            name: r.name,
            stargazersCount: r.stargazers_count ?? 0,
            forksCount: r.forks_count ?? 0,
            language: r.language ?? null,
            htmlUrl: r.html_url,
          }))
      }
    }

    if (!calendar && !userRes.ok) {
      return NextResponse.json(
        { ok: false, error: 'Unable to retrieve GitHub contribution telemetry.' },
        { status: 502 },
      )
    }

    return NextResponse.json({
      ok: true,
      data: {
        user,
        repos,
        calendar,
        fetchedAt: new Date().toISOString(),
        source,
      },
    })
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError'
    return NextResponse.json(
      {
        ok: false,
        error: isAbort
          ? 'GitHub telemetry request timed out.'
          : 'Unable to reach GitHub telemetry service.',
      },
      { status: 504 },
    )
  } finally {
    clearTimeout(timeoutId)
  }
}
