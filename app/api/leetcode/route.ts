import { NextResponse } from 'next/server'
import {
  normalizeFallbackLeetCodeStats,
  normalizeLeetCodeResponse,
  type LeetCodeDashboardData,
  type RawLeetCodeGraphQLResponse,
} from '@/lib/leetcode'

export const dynamic = 'force-dynamic'

const LEETCODE_USERNAME = 'ru6ALirAmx'
const LEETCODE_GRAPHQL_URL = 'https://leetcode.com/graphql'

const USER_PROFILE_QUERY = `
  query getUserProfile($username: String!) {
    allQuestionsCount {
      difficulty
      count
    }
    matchedUser(username: $username) {
      username
      profile {
        ranking
        reputation
      }
      submitStats: submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
          submissions
        }
        totalSubmissionNum {
          difficulty
          count
          submissions
        }
      }
      badges {
        id
        displayName
        icon
        creationDate
      }
      userCalendar {
        activeYears
        streak
        totalActiveDays
        submissionCalendar
      }
    }
  }
`

async function fetchFallbackStats(signal: AbortSignal): Promise<LeetCodeDashboardData | null> {
  try {
    const res = await fetch(`https://leetcode-stats-api.herokuapp.com/${LEETCODE_USERNAME}`, {
      cache: 'no-store',
      signal,
    })
    if (!res.ok) return null
    const json = (await res.json()) as Record<string, unknown>
    return normalizeFallbackLeetCodeStats(json, LEETCODE_USERNAME)
  } catch {
    return null
  }
}

export async function GET() {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 12000)

  try {
    const res = await fetch(LEETCODE_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: 'https://leetcode.com',
        Referer: `https://leetcode.com/u/${LEETCODE_USERNAME}/`,
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
      body: JSON.stringify({
        query: USER_PROFILE_QUERY,
        variables: { username: LEETCODE_USERNAME },
      }),
      cache: 'no-store',
      signal: controller.signal,
    })

    if (res.ok) {
      const raw = (await res.json()) as RawLeetCodeGraphQLResponse
      if (!raw.errors?.length) {
        const normalized = normalizeLeetCodeResponse(raw, LEETCODE_USERNAME)
        if (normalized && (normalized.totalSolved > 0 || normalized.calendar)) {
          return NextResponse.json({ ok: true, data: normalized })
        }
      }
    }

    // Fallback to public LeetCode stats endpoint if GraphQL fails or is blocked
    const fallback = await fetchFallbackStats(controller.signal)
    if (fallback) {
      return NextResponse.json({ ok: true, data: fallback })
    }

    if (!res.ok) {
      const status = res.status === 429 ? 429 : 502
      return NextResponse.json(
        {
          ok: false,
          error:
            res.status === 429
              ? 'LeetCode API rate limit reached. Retrying automatically.'
              : `Upstream LeetCode API returned HTTP ${res.status}.`,
        },
        { status },
      )
    }

    return NextResponse.json(
      { ok: false, error: `LeetCode profile "${LEETCODE_USERNAME}" could not be resolved.` },
      { status: 404 },
    )
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError'
    return NextResponse.json(
      {
        ok: false,
        error: isAbort
          ? 'LeetCode API request timed out.'
          : 'Unable to reach LeetCode telemetry service.',
      },
      { status: 504 },
    )
  } finally {
    clearTimeout(timeoutId)
  }
}
