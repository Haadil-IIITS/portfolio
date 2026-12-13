// Quiet Web Audio synthesizer for Swarm Rebuild effects (no external assets)

const MUTE_KEY = 'hb:swarm-muted'

class SwarmSoundEngine {
  private ctx: AudioContext | null = null
  private muted = false
  private lastTickAt = 0
  private lastClickAt = 0
  private activeVoices = 0
  private readonly maxVoices = 5

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        this.muted = localStorage.getItem(MUTE_KEY) === '1'
      } catch {
        this.muted = false
      }
    }
  }

  isMuted(): boolean {
    return this.muted
  }

  setMuted(next: boolean): void {
    this.muted = next
    try {
      localStorage.setItem(MUTE_KEY, next ? '1' : '0')
    } catch {
      // ignore storage errors
    }
  }

  unlock(): void {
    if (typeof window === 'undefined' || this.muted) return
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AC) return
      if (!this.ctx) {
        this.ctx = new AC()
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {})
      }
    } catch {
      // ignore audio block
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null
    if (!this.ctx) {
      this.unlock()
    }
    if (!this.ctx || this.ctx.state !== 'running') return null
    if (this.activeVoices >= this.maxVoices) return null
    return this.ctx
  }

  private tone(freq: number, duration: number, gainVal: number, type: OscillatorType = 'sine', delay = 0) {
    const ctx = this.getCtx()
    if (!ctx) return
    try {
      const now = ctx.currentTime + delay
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      this.activeVoices += 1
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1)
        osc.disconnect()
        gain.disconnect()
      }
      osc.start(now)
      osc.stop(now + duration + 0.02)
    } catch {
      // ignore
    }
  }

  playTick(speed: 1 | 2 | 3 = 1): void {
    const now = performance.now()
    const minInterval = speed === 3 ? 110 : speed === 2 ? 90 : 75
    if (now - this.lastTickAt < minInterval) return
    this.lastTickAt = now
    const jitter = 680 + Math.random() * 240
    this.tone(jitter, 0.032, 0.018, 'triangle')
  }

  playClick(): void {
    const now = performance.now()
    if (now - this.lastClickAt < 70) return
    this.lastClickAt = now
    this.tone(520, 0.045, 0.026, 'sine')
  }

  playLand(): void {
    const now = performance.now()
    if (now - this.lastClickAt < 80) return
    this.lastClickAt = now
    this.tone(330, 0.075, 0.022, 'sine')
  }

  playCompleteChord(): void {
    if (this.muted) return
    this.tone(440, 0.45, 0.024, 'sine', 0)
    this.tone(554.37, 0.45, 0.02, 'sine', 0.05)
    this.tone(659.25, 0.55, 0.022, 'sine', 0.1)
  }

  dispose(): void {
    if (this.ctx) {
      const c = this.ctx
      this.ctx = null
      this.activeVoices = 0
      void c.close().catch(() => {})
    }
  }
}

export const swarmSound = new SwarmSoundEngine()
