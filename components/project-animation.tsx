'use client'

import { useEffect, useState } from 'react'
import { prefersReducedMotion } from '@/lib/scroll-fx'
import type { SchematicKind } from '@/lib/site-data'

type Props = {
  kind: SchematicKind
  variant?: 'card' | 'modal'
}

const SMART_HIRE_PROFILES = [
  {
    label: 'CANDIDATE // #014',
    score: '91.4',
    dims: [
      { code: 'D1', name: 'Clarity', val: 92, r: 46 },
      { code: 'D2', name: 'Tech Depth', val: 94, r: 48 },
      { code: 'D3', name: 'Problem Solving', val: 88, r: 42 },
      { code: 'D4', name: 'Architecture', val: 90, r: 44 },
      { code: 'D5', name: 'Code Quality', val: 89, r: 43 },
      { code: 'D6', name: 'Role Fit', val: 95, r: 49 },
    ],
  },
  {
    label: 'CANDIDATE // #015',
    score: '84.8',
    dims: [
      { code: 'D1', name: 'Clarity', val: 86, r: 41 },
      { code: 'D2', name: 'Tech Depth', val: 80, r: 37 },
      { code: 'D3', name: 'Problem Solving', val: 91, r: 45 },
      { code: 'D4', name: 'Architecture', val: 78, r: 35 },
      { code: 'D5', name: 'Code Quality', val: 87, r: 42 },
      { code: 'D6', name: 'Role Fit', val: 87, r: 42 },
    ],
  },
  {
    label: 'CANDIDATE // #016',
    score: '88.6',
    dims: [
      { code: 'D1', name: 'Clarity', val: 84, r: 40 },
      { code: 'D2', name: 'Tech Depth', val: 93, r: 47 },
      { code: 'D3', name: 'Problem Solving', val: 90, r: 44 },
      { code: 'D4', name: 'Architecture', val: 92, r: 46 },
      { code: 'D5', name: 'Code Quality', val: 85, r: 40 },
      { code: 'D6', name: 'Role Fit', val: 88, r: 43 },
    ],
  },
]

const REGRESSION_STAGES = [
  {
    tag: 'STAGE 01 // k-NN IMPUTATION',
    detail: 'Nearest-neighbor distance fills missing tabular features',
    metric: 'k = 5 NEIGHBORS',
  },
  {
    tag: 'STAGE 02 // LOG TRANSFORMATION',
    detail: 'Compresses skewed feature & target tails toward normality',
    metric: 'SKEW: 2.84 -> 0.19',
  },
  {
    tag: 'STAGE 03 // REGRESSION FIT',
    detail: 'Fits calibrated linear & regularized weights on log(price)',
    metric: 'PIPELINE READY',
  },
]

function hexVertices(cx: number, cy: number, radii: number[]) {
  return radii.map((radius, index) => {
    const angle = (Math.PI / 180) * (60 * index - 90)
    return [
      Number((cx + radius * Math.cos(angle)).toFixed(1)),
      Number((cy + radius * Math.sin(angle)).toFixed(1)),
    ] as const
  })
}

function hexPoints(cx: number, cy: number, radii: number[]) {
  return hexVertices(cx, cy, radii)
    .map(([x, y]) => `${x},${y}`)
    .join(' ')
}

const uniform = (r: number) => [r, r, r, r, r, r]

function SmartHireAnimation({ variant }: { variant: 'card' | 'modal' }) {
  const [profileIdx, setProfileIdx] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const timer = window.setInterval(() => {
      setProfileIdx((prev) => (prev + 1) % SMART_HIRE_PROFILES.length)
    }, 2800)
    return () => window.clearInterval(timer)
  }, [])

  const current = SMART_HIRE_PROFILES[profileIdx]
  const cx = 216
  const cy = 74
  const axes = hexVertices(cx, cy, uniform(52))
  const labelPos = hexVertices(cx, cy, uniform(62))
  const dataVertices = hexVertices(
    cx,
    cy,
    current.dims.map((d) => d.r),
  )
  const dataPoly = dataVertices.map(([x, y]) => `${x},${y}`).join(' ')

  return (
    <div className={`pa-stage pa-stage--${variant} pa-stage--hire`}>
      <svg
        className="pa-svg"
        viewBox="0 0 320 148"
        role="img"
        aria-label="Animated Smart Hire AI pipeline showing response intake, FastAPI service, Gemini API scoring, and 6-dimensional candidate radar"
      >
        {/* Left pipeline nodes: JS Front End -> FastAPI -> Gemini API */}
        <g className="pa-flow">
          <path
            className="pa-track"
            d="M44 36 V60 M44 88 V112 M84 74 H146"
          />
          <path
            className="pa-track-pulse"
            d="M44 36 V60 M44 88 V112 M84 74 H146"
          />

          <rect className="pa-node-box" x="14" y="16" width="60" height="20" rx="2" />
          <text className="pa-node-text" x="44" y="29" textAnchor="middle">
            RESPONSE
          </text>

          <rect className="pa-node-box pa-node-box--active" x="14" y="62" width="68" height="24" rx="2" />
          <text className="pa-node-text pa-node-text--bright" x="48" y="77" textAnchor="middle">
            FASTAPI
          </text>

          <rect className="pa-node-box pa-node-box--crimson" x="14" y="112" width="68" height="20" rx="2" />
          <text className="pa-node-text" x="48" y="125" textAnchor="middle">
            GEMINI API
          </text>

          <circle className="pa-packet" cx="44" cy="48" r="2.2" />
          <circle className="pa-packet pa-packet--delay" cx="116" cy="74" r="2.4" />
        </g>

        {/* Right 6-dimensional scoring radar */}
        <g>
          {[52, 36, 20].map((r) => (
            <polygon className="pa-grid" key={r} points={hexPoints(cx, cy, uniform(r))} />
          ))}
          {axes.map(([x, y], i) => (
            <line className="pa-grid" key={i} x1={cx} y1={cy} x2={x} y2={y} />
          ))}

          <g className="pa-sweep" style={{ transformOrigin: `${cx}px ${cy}px` }}>
            <path
              className="pa-sweep-cone"
              d={`M${cx} ${cy} L${cx} ${cy - 52} A52 52 0 0 1 ${cx + 45} ${cy - 26} Z`}
            />
          </g>

          <polygon className="pa-radar-fill" points={dataPoly} />
          <polygon className="pa-radar-stroke" points={dataPoly} />

          {dataVertices.map(([x, y], i) => (
            <circle className="pa-vertex" key={i} cx={x} cy={y} r="2.6" />
          ))}

          {current.dims.map((dim, i) => {
            const [lx, ly] = labelPos[i]
            return (
              <text
                className="pa-label"
                key={dim.code}
                x={lx}
                y={ly + 2.5}
                textAnchor="middle"
              >
                {dim.code}
              </text>
            )
          })}
        </g>

        <text className="pa-hud-tag" x="14" y="143">
          {current.label}
        </text>
        <text className="pa-hud-score" x="306" y="143" textAnchor="end">
          {`6D SCORE // ${current.score}`}
        </text>
      </svg>

      {variant === 'modal' ? (
        <div className="pa-readout-grid" aria-live="polite">
          {current.dims.map((dim) => (
            <div className="pa-dim-pill" key={dim.code}>
              <div className="pa-dim-pill__head">
                <span>{`${dim.code} · ${dim.name}`}</span>
                <b>{dim.val}</b>
              </div>
              <div className="pa-dim-pill__bar">
                <span style={{ width: `${dim.val}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

const HOUSE_SCATTER = [
  [184, 114],
  [198, 102],
  [212, 98],
  [226, 86],
  [240, 82],
  [254, 70],
  [268, 62],
  [284, 52],
  [298, 40],
]

const HOUSE_MISSING: [number, number][] = [
  [206, 94],
  [248, 74],
  [276, 56],
]

function HousePriceAnimation({ variant }: { variant: 'card' | 'modal' }) {
  const [stageIdx, setStageIdx] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const timer = window.setInterval(() => {
      setStageIdx((prev) => (prev + 1) % REGRESSION_STAGES.length)
    }, 2600)
    return () => window.clearInterval(timer)
  }, [])

  const stage = REGRESSION_STAGES[stageIdx]

  return (
    <div className={`pa-stage pa-stage--${variant} pa-stage--house`} data-stage={stageIdx}>
      <svg
        className="pa-svg"
        viewBox="0 0 320 148"
        role="img"
        aria-label="Animated House Price Prediction pipeline showing k-NN imputation, log transformation, and regression line convergence"
      >
        {/* Stage 1: k-NN Imputation cluster */}
        <g className={`pa-block ${stageIdx === 0 ? 'is-active' : ''}`}>
          <rect className="pa-panel-box" x="12" y="14" width="76" height="96" rx="3" />
          <text className="pa-label" x="50" y="27" textAnchor="middle">
            k-NN IMPUTE
          </text>
          <line className="pa-knn-ray" x1="50" y1="62" x2="30" y2="44" />
          <line className="pa-knn-ray" x1="50" y1="62" x2="72" y2="48" />
          <line className="pa-knn-ray" x1="50" y1="62" x2="34" y2="86" />
          <line className="pa-knn-ray" x1="50" y1="62" x2="68" y2="88" />
          <circle className="pa-dot" cx="30" cy="44" r="3" />
          <circle className="pa-dot" cx="72" cy="48" r="3" />
          <circle className="pa-dot" cx="34" cy="86" r="3" />
          <circle className="pa-dot" cx="68" cy="88" r="3" />
          <circle className="pa-imputed" cx="50" cy="62" r="4.2" />
          <text className="pa-micro" x="50" y="102" textAnchor="middle">
            NaN → k-NN
          </text>
        </g>

        {/* Connector 1 -> 2 */}
        <path className="pa-track" d="M88 62 H102" />
        <path className="pa-track-pulse" d="M88 62 H102" />

        {/* Stage 2: Log Transformation (skewed -> balanced) */}
        <g className={`pa-block ${stageIdx === 1 ? 'is-active' : ''}`}>
          <rect className="pa-panel-box" x="102" y="14" width="64" height="96" rx="3" />
          <text className="pa-label" x="134" y="27" textAnchor="middle">
            LOG(X)
          </text>
          {[
            { x: 112, h: 18, delay: '0s' },
            { x: 121, h: 42, delay: '0.15s' },
            { x: 130, h: 52, delay: '0.3s' },
            { x: 139, h: 38, delay: '0.45s' },
            { x: 148, h: 20, delay: '0.6s' },
          ].map((bar) => (
            <rect
              key={bar.x}
              className="pa-log-bar"
              x={bar.x}
              y={94 - bar.h}
              width="6"
              height={bar.h}
              rx="1"
              style={{ animationDelay: bar.delay }}
            />
          ))}
          <text className="pa-micro" x="134" y="104" textAnchor="middle">
            DE-SKEW
          </text>
        </g>

        {/* Connector 2 -> 3 */}
        <path className="pa-track" d="M166 62 H178" />
        <path className="pa-track-pulse" d="M166 62 H178" />

        {/* Stage 3: Regression fit */}
        <g className={`pa-block ${stageIdx === 2 ? 'is-active' : ''}`}>
          <rect className="pa-panel-box" x="178" y="14" width="130" height="96" rx="3" />
          <path className="pa-grid" d="M188 26 V100 H298" />

          {HOUSE_SCATTER.map(([x, y]) => (
            <circle className="pa-dot" key={`${x}-${y}`} cx={x} cy={y} r="2.3" />
          ))}

          {HOUSE_MISSING.map(([x, y]) => (
            <circle className="pa-imputed" key={`m-${x}-${y}`} cx={x} cy={y} r="2.8" />
          ))}

          <path className="pa-reg-line" d="M188 100 L298 34" pathLength={1} />
          <text className="pa-label" x="242" y="96">
            LOG(PRICE)
          </text>
        </g>

        <text className="pa-hud-tag pa-hud-tag--gold" x="12" y="132">
          {stage.tag}
        </text>
        <text className="pa-hud-score" x="308" y="132" textAnchor="end">
          {stage.metric}
        </text>
      </svg>

      {variant === 'modal' ? (
        <div className="pa-stage-bar" aria-live="polite">
          {REGRESSION_STAGES.map((item, idx) => (
            <button
              type="button"
              key={item.tag}
              className={`pa-stage-step ${idx === stageIdx ? 'is-active' : ''}`}
              onClick={() => setStageIdx(idx)}
            >
              <span>{`0${idx + 1}`}</span>
              <strong>{item.tag.replace(/^STAGE \d+ \/\/ /, '')}</strong>
              <small>{item.detail}</small>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function OrbitAnimation({ variant }: { variant: 'card' | 'modal' }) {
  return (
    <div className={`pa-stage pa-stage--${variant} pa-stage--orbit`}>
      <svg
        className="pa-svg"
        viewBox="0 0 320 148"
        role="img"
        aria-label="Animated ISS orbital pass tracker over ground station"
      >
        <circle className="pa-orbit-earth" cx="160" cy="74" r="26" />
        <ellipse className="pa-grid" cx="160" cy="74" rx="11" ry="26" />
        <path className="pa-grid" d="M134 74 H186" />

        <g transform="rotate(-12 160 74)">
          <ellipse className="pa-orbit-path" cx="160" cy="74" rx="122" ry="42" />
          <ellipse className="pa-orbit-sweep" cx="160" cy="74" rx="122" ry="42" pathLength={1} />
        </g>

        <circle className="pa-ping-ring" cx="236" cy="29" r="9" />
        <circle className="pa-vertex" cx="236" cy="29" r="4" />
        <path className="pa-grid" d="M236 15 V43 M222 29 H250" />
        <text className="pa-label" x="255" y="25">
          ISS OVERHEAD
        </text>
        <text className="pa-hud-tag" x="14" y="138">
          PY // AUTOMATION DAEMON
        </text>
        <text className="pa-hud-score" x="306" y="138" textAnchor="end">
          PASS ALERT // ARMED
        </text>
      </svg>
    </div>
  )
}

export function ProjectAnimation({ kind, variant = 'card' }: Props) {
  if (kind === 'radar') return <SmartHireAnimation variant={variant} />
  if (kind === 'regression') return <HousePriceAnimation variant={variant} />
  return <OrbitAnimation variant={variant} />
}
