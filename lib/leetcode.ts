export interface DifficultyBreakdown {
  solved: number
  total: number
  acSubmissions: number
  totalSubmissions: number
}

export interface LeetCodeBadge {
  id: string
  displayName: string
  icon: string
  creationDate: string
}

export interface HeatmapDay {
  date: string // YYYY-MM-DD (UTC)
  count: number
  level: 0 | 1 | 2 | 3 | 4
  weekday: number // 0 = Sun .. 6 = Sat
  inRange: boolean
}

export interface LeetCodeCalendar {
  totalActiveDays: number
  currentStreak: number
  longestStreak: number
  totalSubmissionsLastYear: number
  days: HeatmapDay[]
}

export interface LeetCodeDashboardData {
  username: string
  profileUrl: string
  totalSolved: number
  totalQuestions: number
  easy: DifficultyBreakdown
  medium: DifficultyBreakdown
  hard: DifficultyBreakdown
  acceptanceRate: number | null
  ranking: number | null
  totalSubmissions: number | null
  badges: LeetCodeBadge[]
  calendar: LeetCodeCalendar | null
  fetchedAt: string
  source: 'leetcode-graphql' | 'leetcode-stats-fallback'
}

export interface LeetCodeApiResponse {
  ok: boolean
  data?: LeetCodeDashboardData
  error?: string
}

interface RawCountItem {
  difficulty: string
  count: number
  submissions?: number
}

export interface RawLeetCodeGraphQLResponse {
  data?: {
    allQuestionsCount?: RawCountItem[]
    matchedUser?: {
      username?: string
      profile?: {
        ranking?: number | null
        reputation?: number | null
      } | null
      submitStats?: {
        acSubmissionNum?: RawCountItem[]
        totalSubmissionNum?: RawCountItem[]
      } | null
      badges?: Array<{
        id?: string
        displayName?: string
        icon?: string
        creationDate?: string
      }> | null
      userCalendar?: {
        activeYears?: number[]
        streak?: number
        totalActiveDays?: number
        submissionCalendar?: string
      } | null
    } | null
  }
  errors?: Array<{ message?: string }>
}

function getCount(items: RawCountItem[] | undefined, difficulty: string): number {
  const found = items?.find((item) => item.difficulty === difficulty)
  return typeof found?.count === 'number' && Number.isFinite(found.count) ? found.count : 0
}

function getSubmissions(items: RawCountItem[] | undefined, difficulty: string): number {
  const found = items?.find((item) => item.difficulty === difficulty)
  return typeof found?.submissions === 'number' && Number.isFinite(found.submissions)
    ? found.submissions
    : 0
}

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function getIntensityLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0
  if (count <= 2) return 1
  if (count <= 4) return 2
  if (count <= 7) return 3
  return 4
}

export function buildSubmissionCalendar(
  rawCalendarJson: string | Record<string, unknown> | undefined,
  reportedStreak?: number,
  reportedActiveDays?: number,
): LeetCodeCalendar | null {
  if (!rawCalendarJson) return null

  let parsed: Record<string, unknown>
  if (typeof rawCalendarJson === 'string') {
    try {
      const json = JSON.parse(rawCalendarJson)
      if (!json || typeof json !== 'object' || Array.isArray(json)) return null
      parsed = json as Record<string, unknown>
    } catch {
      return null
    }
  } else if (typeof rawCalendarJson === 'object' && !Array.isArray(rawCalendarJson)) {
    parsed = rawCalendarJson
  } else {
    return null
  }

  const dailyCounts = new Map<string, number>()
  let latestEntryUtc: Date | null = null

  for (const [epochStr, rawCount] of Object.entries(parsed)) {
    const epochSec = Number(epochStr)
    const count = typeof rawCount === 'number' ? rawCount : Number(rawCount)
    if (!Number.isFinite(epochSec) || !Number.isFinite(count) || count < 0) continue
    const d = new Date(epochSec * 1000)
    const utcDay = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
    if (!latestEntryUtc || utcDay > latestEntryUtc) {
      latestEntryUtc = utcDay
    }
    const key = toUtcDateKey(utcDay)
    dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + count)
  }

  const now = new Date()
  const todayUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))

  // Anchor endUtc to latestEntryUtc if the host clock is ahead/behind LeetCode's submission window
  let endUtc = todayUtc
  if (latestEntryUtc) {
    const diffDays = Math.abs(todayUtc.getTime() - latestEntryUtc.getTime()) / 86_400_000
    if (diffDays > 3) {
      endUtc = latestEntryUtc
    }
  }

  const startUtc = new Date(endUtc)
  startUtc.setUTCDate(startUtc.getUTCDate() - 364)

  // Pad backward to Sunday so columns align cleanly as 7-row weeks
  const gridStartUtc = new Date(startUtc)
  gridStartUtc.setUTCDate(gridStartUtc.getUTCDate() - gridStartUtc.getUTCDay())

  const days: HeatmapDay[] = []
  let totalSubmissionsLastYear = 0
  let activeDaysInRange = 0
  let longestStreak = 0
  let runningStreak = 0

  const cursor = new Date(gridStartUtc)
  while (cursor <= endUtc) {
    const dateKey = toUtcDateKey(cursor)
    const inRange = cursor >= startUtc
    const count = inRange ? (dailyCounts.get(dateKey) ?? 0) : 0

    if (inRange) {
      totalSubmissionsLastYear += count
      if (count > 0) {
        activeDaysInRange += 1
        runningStreak += 1
        if (runningStreak > longestStreak) longestStreak = runningStreak
      } else {
        runningStreak = 0
      }
    }

    days.push({
      date: dateKey,
      count,
      level: getIntensityLevel(count),
      weekday: cursor.getUTCDay(),
      inRange,
    })

    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  // Calculate current streak ending today or yesterday if today has 0
  let currentStreak = 0
  const streakCursor = new Date(endUtc)
  if ((dailyCounts.get(toUtcDateKey(streakCursor)) ?? 0) === 0) {
    streakCursor.setUTCDate(streakCursor.getUTCDate() - 1)
  }
  while (streakCursor >= startUtc) {
    const count = dailyCounts.get(toUtcDateKey(streakCursor)) ?? 0
    if (count > 0) {
      currentStreak += 1
      streakCursor.setUTCDate(streakCursor.getUTCDate() - 1)
    } else {
      break
    }
  }

  return {
    totalActiveDays:
      typeof reportedActiveDays === 'number' && Number.isFinite(reportedActiveDays) && reportedActiveDays > 0
        ? reportedActiveDays
        : activeDaysInRange,
    currentStreak:
      typeof reportedStreak === 'number' && Number.isFinite(reportedStreak) && reportedStreak > 0
        ? reportedStreak
        : currentStreak,
    longestStreak,
    totalSubmissionsLastYear,
    days,
  }
}

export function normalizeLeetCodeResponse(
  raw: RawLeetCodeGraphQLResponse,
  username: string,
): LeetCodeDashboardData | null {
  const user = raw.data?.matchedUser
  if (!user) return null

  const allQuestions = raw.data?.allQuestionsCount
  const ac = user.submitStats?.acSubmissionNum
  const totalSub = user.submitStats?.totalSubmissionNum

  const easySolved = getCount(ac, 'Easy')
  const mediumSolved = getCount(ac, 'Medium')
  const hardSolved = getCount(ac, 'Hard')

  const easyTotal = getCount(allQuestions, 'Easy')
  const mediumTotal = getCount(allQuestions, 'Medium')
  const hardTotal = getCount(allQuestions, 'Hard')

  const rawTotalQuestions = getCount(allQuestions, 'All')
  const totalQuestions = rawTotalQuestions > 0 ? rawTotalQuestions : easyTotal + mediumTotal + hardTotal

  const rawTotalSolved = getCount(ac, 'All')
  const totalSolved = rawTotalSolved > 0 ? rawTotalSolved : easySolved + mediumSolved + hardSolved

  const acAllSubmissions = getSubmissions(ac, 'All')
  const totalAllSubmissions = getSubmissions(totalSub, 'All')

  const acceptanceRate =
    totalAllSubmissions > 0
      ? Number(((acAllSubmissions / totalAllSubmissions) * 100).toFixed(2))
      : null

  const badges: LeetCodeBadge[] = (user.badges ?? [])
    .filter((b): b is Required<Pick<typeof b, 'id' | 'displayName'>> & typeof b =>
      Boolean(b?.id && b?.displayName),
    )
    .map((b) => ({
      id: b.id,
      displayName: b.displayName,
      icon: b.icon
        ? b.icon.startsWith('http')
          ? b.icon
          : `https://leetcode.com${b.icon}`
        : '',
      creationDate: b.creationDate ?? '',
    }))
    .sort((a, b) => b.creationDate.localeCompare(a.creationDate))

  const calendar = buildSubmissionCalendar(
    user.userCalendar?.submissionCalendar,
    user.userCalendar?.streak,
    user.userCalendar?.totalActiveDays,
  )

  return {
    username: user.username || username,
    profileUrl: `https://leetcode.com/u/${encodeURIComponent(user.username || username)}/`,
    totalSolved,
    totalQuestions,
    easy: {
      solved: easySolved,
      total: easyTotal,
      acSubmissions: getSubmissions(ac, 'Easy'),
      totalSubmissions: getSubmissions(totalSub, 'Easy'),
    },
    medium: {
      solved: mediumSolved,
      total: mediumTotal,
      acSubmissions: getSubmissions(ac, 'Medium'),
      totalSubmissions: getSubmissions(totalSub, 'Medium'),
    },
    hard: {
      solved: hardSolved,
      total: hardTotal,
      acSubmissions: getSubmissions(ac, 'Hard'),
      totalSubmissions: getSubmissions(totalSub, 'Hard'),
    },
    acceptanceRate,
    ranking:
      typeof user.profile?.ranking === 'number' && Number.isFinite(user.profile.ranking)
        ? user.profile.ranking
        : null,
    totalSubmissions: totalAllSubmissions > 0 ? totalAllSubmissions : null,
    badges,
    calendar,
    fetchedAt: new Date().toISOString(),
    source: 'leetcode-graphql',
  }
}

export function normalizeFallbackLeetCodeStats(
  raw: Record<string, unknown>,
  username: string,
): LeetCodeDashboardData | null {
  if (raw.status === 'error') return null
  const easySolved = Number(raw.easySolved) || 0
  const mediumSolved = Number(raw.mediumSolved) || 0
  const hardSolved = Number(raw.hardSolved) || 0
  const totalSolved = Number(raw.totalSolved) || easySolved + mediumSolved + hardSolved
  const totalQuestions = Number(raw.totalQuestions) || 3500
  const easyTotal = Number(raw.totalEasy) || 850
  const mediumTotal = Number(raw.totalMedium) || 1800
  const hardTotal = Number(raw.totalHard) || 850
  const acceptanceRate =
    typeof raw.acceptanceRate === 'number' && Number.isFinite(raw.acceptanceRate)
      ? raw.acceptanceRate
      : null
  const ranking =
    typeof raw.ranking === 'number' && Number.isFinite(raw.ranking) ? raw.ranking : null

  const calendar = buildSubmissionCalendar(
    raw.submissionCalendar as string | Record<string, unknown> | undefined,
  )

  return {
    username,
    profileUrl: `https://leetcode.com/u/${encodeURIComponent(username)}/`,
    totalSolved,
    totalQuestions,
    easy: { solved: easySolved, total: easyTotal, acSubmissions: easySolved, totalSubmissions: 0 },
    medium: { solved: mediumSolved, total: mediumTotal, acSubmissions: mediumSolved, totalSubmissions: 0 },
    hard: { solved: hardSolved, total: hardTotal, acSubmissions: hardSolved, totalSubmissions: 0 },
    acceptanceRate,
    ranking,
    totalSubmissions: calendar?.totalSubmissionsLastYear ?? null,
    badges: [],
    calendar,
    fetchedAt: new Date().toISOString(),
    source: 'leetcode-stats-fallback',
  }
}
