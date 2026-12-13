import { BlogSection } from '@/components/blog-section'
import { Community } from '@/components/community'
import { ContactTerminal } from '@/components/contact-terminal'
import { Deployments } from '@/components/deployments'
import { Experience } from '@/components/experience'
import { GithubStats } from '@/components/github-stats'
import { Hero } from '@/components/hero'
import { HudNav } from '@/components/hud-nav'
import { LeetCodeDashboard } from '@/components/leetcode-dashboard'
import { Philosophy } from '@/components/philosophy'
import { ReelShowcase } from '@/components/reel-showcase'
import { ResumeDownload } from '@/components/resume-download'
import { StackMatrix } from '@/components/stack-matrix'
import { Ticker } from '@/components/ticker'
import { WorldRecordShowcase } from '@/components/world-record-showcase'

export default function Page() {
  return (
    <Experience>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <HudNav />
      <main id="main">
        <Hero />
        <Ticker />
        <Philosophy />
        <WorldRecordShowcase />
        <Deployments />
        <StackMatrix />
        <LeetCodeDashboard />
        <GithubStats />
        <ResumeDownload />
        <ReelShowcase />
        <BlogSection />
        <Community />
        <ContactTerminal />
      </main>
    </Experience>
  )
}
