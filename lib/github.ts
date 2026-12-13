export type ContributionLevel = 0 | 1 | 2 | 3 | 4

export interface GitHubContributionDay {
  date: string // YYYY-MM-DD
  count: number
  level: ContributionLevel
  weekday: number // 0 = Sun .. 6 = Sat
  inRange: boolean
}

export interface GitHubCalendarData {
  totalContributions: number
  totalActiveDays: number
  currentStreak: number
  longestStreak: number
  days: GitHubContributionDay[]
}

export interface GitHubUserSummary {
  login: string
  publicRepos: number
  followers: number
  profileUrl: string
}

export interface GitHubRepoSummary {
  name: string
  stargazersCount: number
  forksCount: number
  language: string | null
  htmlUrl: string
}

export interface GitHubTelemetryData {
  user: GitHubUserSummary
  repos: GitHubRepoSummary[]
  calendar: GitHubCalendarData | null
  fetchedAt: string
  source: 'github-graphql' | 'github-public-html' | 'github-public-calendar'
}

export interface GitHubApiResponse {
  ok: boolean
  data?: GitHubTelemetryData
  error?: string
}

const GRAPHQL_LEVEL_MAP: Record<string, ContributionLevel> = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
}

export function getActivityLabel(level: ContributionLevel): string {
  switch (level) {
    case 0:
      return 'No activity'
    case 1:
      return 'Low activity'
    case 2:
      return 'Moderate activity'
    case 3:
      return 'High activity'
    case 4:
      return 'Peak activity'
  }
}

function parseUtcDateKey(dateKey: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  if (!m) return null
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
}

export function normalizeCalendarDays(
  entries: Array<{ date: string; count: number; level: ContributionLevel }>,
  reportedTotal?: number,
): GitHubCalendarData | null {
  if (!entries.length) return null

  const byDate = new Map<string, { count: number; level: ContributionLevel }>()
  let latestEntryUtc: Date | null = null

  for (const entry of entries) {
    if (!entry.date) continue
    const parsed = parseUtcDateKey(entry.date)
    if (parsed && (!latestEntryUtc || parsed > latestEntryUtc)) {
      latestEntryUtc = parsed
    }
    const existing = byDate.get(entry.date)
    const count = Math.max(0, entry.count)
    byDate.set(entry.date, {
      count: existing ? Math.max(existing.count, count) : count,
      level: existing ? (Math.max(existing.level, entry.level) as ContributionLevel) : entry.level,
    })
  }

  const now = new Date()
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))

  // Anchor endUtc to latestEntryUtc if the host clock is ahead/behind the API's calendar window
  let endUtc = todayUtc
  if (latestEntryUtc) {
    const diffDays = Math.abs(todayUtc.getTime() - latestEntryUtc.getTime()) / 86_400_000
    if (diffDays > 3) {
      endUtc = latestEntryUtc
    }
  }

  const startUtc = new Date(endUtc)
  startUtc.setUTCDate(startUtc.getUTCDate() - 364)

  const gridStartUtc = new Date(startUtc)
  gridStartUtc.setUTCDate(gridStartUtc.getUTCDate() - gridStartUtc.getUTCDay())

  const days: GitHubContributionDay[] = []
  let computedTotal = 0
  let totalActiveDays = 0
  let longestStreak = 0
  let runningStreak = 0

  const cursor = new Date(gridStartUtc)
  while (cursor <= endUtc) {
    const dateKey = cursor.toISOString().slice(0, 10)
    const inRange = cursor >= startUtc
    const found = byDate.get(dateKey)
    const count = inRange && found ? found.count : 0
    const level: ContributionLevel =
      inRange && found
        ? found.level > 0
          ? found.level
          : count > 0
            ? 1
            : 0
        : 0

    if (inRange) {
      computedTotal += count
      if (count > 0) {
        totalActiveDays += 1
        runningStreak += 1
        if (runningStreak > longestStreak) longestStreak = runningStreak
      } else {
        runningStreak = 0
      }
    }

    days.push({
      date: dateKey,
      count,
      level,
      weekday: cursor.getUTCDay(),
      inRange,
    })

    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  let currentStreak = 0
  const streakCursor = new Date(endUtc)
  if ((byDate.get(streakCursor.toISOString().slice(0, 10))?.count ?? 0) === 0) {
    streakCursor.setUTCDate(streakCursor.getUTCDate() - 1)
  }
  while (streakCursor >= startUtc) {
    const c = byDate.get(streakCursor.toISOString().slice(0, 10))?.count ?? 0
    if (c > 0) {
      currentStreak += 1
      streakCursor.setUTCDate(streakCursor.getUTCDate() - 1)
    } else {
      break
    }
  }

  const totalContributions =
    typeof reportedTotal === 'number' && Number.isFinite(reportedTotal) && reportedTotal > 0
      ? Math.max(reportedTotal, computedTotal)
      : computedTotal

  return {
    totalContributions,
    totalActiveDays,
    currentStreak,
    longestStreak,
    days,
  }
}

export function mapGraphQLLevel(raw: string | undefined): ContributionLevel {
  if (!raw) return 0
  return GRAPHQL_LEVEL_MAP[raw] ?? 0
}
