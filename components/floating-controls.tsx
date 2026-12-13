'use client'

import {
  useCallback, useEffect, useId, useRef, useState, type RefObject,
} from 'react'
import type Lenis from 'lenis'
import {
  Disc3, Network, Pause, Play, Volume2, VolumeX, X,
} from 'lucide-react'
import { gsap } from '@/lib/scroll-fx'
import { SwarmRebuild } from '@/components/swarm/swarm-rebuild'
import './floating-controls.scss'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

function MiniMusicPlayer({
  audioRef,
}: {
  audioRef: RefObject<HTMLAudioElement | null>
}) {
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [volume, setVolume] = useState(0.55)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [status, setStatus] = useState('')

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    el.volume = 0.55
    try {
      el.muted = localStorage.getItem('hb:music-muted') === '1'
      setMuted(el.muted)
    } catch {
      /* Storage may be disabled. */
    }
    return () => {
      el.pause()
      gsap.killTweensOf(el)
    }
  }, [audioRef])

  useEffect(() => {
    const node = panel.current
    if (!node) return
    const tween = gsap.to(node, {
      autoAlpha: open ? 1 : 0,
      y: open ? 0 : 7,
      scale: open ? 1 : 0.97,
      duration: reduced() ? 0 : 0.18,
      overwrite: true,
    })
    return () => {
      tween.kill()
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  async function togglePlayback() {
    const el = audioRef.current
    if (!el) return
    if (!el.paused) {
      el.pause()
      return
    }
    setStatus('Loading audio…')
    try {
      if (el.error) el.load()
      await el.play()
    } catch {
      setStatus('Playback unavailable. Press Play to retry.')
    }
  }

  function toggleMute() {
    const el = audioRef.current
    if (!el) return
    el.muted = !el.muted
    setMuted(el.muted)
    try {
      localStorage.setItem('hb:music-muted', el.muted ? '1' : '0')
    } catch {
      /* ignore */
    }
  }

  return (
    <div ref={root} className="hb-music" data-playing={playing}>
      <audio
        ref={audioRef}
        src="/audio/loser.mp3"
        preload="metadata"
        onPlaying={() => {
          setPlaying(true)
          setStatus('')
        }}
        onWaiting={() => setStatus('Buffering…')}
        onPause={() => {
          setPlaying(false)
          setStatus('')
        }}
        onEnded={() => {
          setPlaying(false)
          setStatus('')
        }}
        onError={() => {
          setPlaying(false)
          setStatus('Audio unavailable. Press Play to retry.')
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration
          setDuration(Number.isFinite(d) ? d : 0)
        }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
      />
      <button
        ref={trigger}
        type="button"
        className="hb-orb"
        aria-controls={panelId}
        aria-expanded={open}
        aria-label={`Music player, ${playing ? 'playing' : 'paused'}`}
        onClick={() => setOpen((v) => !v)}
      >
        <Disc3 className="hb-disc-icon" size={21} />
        {playing && (
          <span className="hb-eq" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </button>

      <div
        ref={panel}
        id={panelId}
        role="region"
        aria-label="Music player"
        inert={!open}
        aria-hidden={!open}
        className="hb-deck"
      >
        <div className="hb-plinth" aria-hidden="true">
          <div className="hb-record" />
          <span className="hb-arm" />
        </div>
        <div className="hb-track">
          <strong>LOSER</strong>
          <small>Tame Impala</small>
          <div className="hb-transport">
            <button
              type="button"
              aria-label={playing ? 'Pause Loser' : 'Play Loser'}
              onClick={togglePlayback}
            >
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              type="button"
              aria-label={muted ? 'Unmute' : 'Mute'}
              onClick={toggleMute}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </button>
            <input
              aria-label="Volume"
              type="range"
              min="0"
              max="1"
              step=".01"
              value={volume}
              onChange={(e) => {
                const v = Number(e.target.value)
                setVolume(v)
                if (audioRef.current) {
                  gsap.to(audioRef.current, { volume: v, duration: 0.12, overwrite: true })
                }
              }}
            />
          </div>
          <input
            aria-label="Playback position"
            type="range"
            min="0"
            max={duration || 1}
            step=".1"
            disabled={!duration}
            value={Math.min(time, duration)}
            onChange={(e) => {
              const t = Number(e.target.value)
              if (audioRef.current) audioRef.current.currentTime = t
              setTime(t)
            }}
          />
          <small>
            {clock(time)} / {duration ? clock(duration) : '--:--'}
          </small>
          <small role="status">{status}</small>
        </div>
        <button
          type="button"
          className="hb-close"
          aria-label="Collapse player"
          onClick={() => {
            setOpen(false)
            trigger.current?.focus()
          }}
        >
          <X />
        </button>
      </div>
    </div>
  )
}

export function FloatingControls({ scroll }: { scroll: RefObject<Lenis | null> }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const playSoundtrackFromGesture = useCallback(async (): Promise<boolean> => {
    const el = audioRef.current
    if (!el) return false
    if (!el.paused) return true
    try {
      if (el.error) el.load()
      await el.play()
      return true
    } catch {
      return false
    }
  }, [])

  return (
    <aside className="hb-controls" aria-label="Portfolio controls">
      <MiniMusicPlayer audioRef={audioRef} />
      <SwarmRebuild
        scroll={scroll}
        onGestureStartSoundtrack={playSoundtrackFromGesture}
        onRetrySoundtrack={playSoundtrackFromGesture}
      />
    </aside>
  )
}
