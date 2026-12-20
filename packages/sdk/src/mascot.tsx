import { Component } from 'preact'
import type { ComponentChildren } from 'preact'
export const states = [
  'idle',
  'hover',
  'greeting',
  'listening',
  'thinking',
  'speaking',
  'guiding',
  'pointing-left',
  'pointing-right',
  'pointing-up',
  'pointing-down',
  'waiting',
  'success',
  'confused',
  'error',
  'sleeping',
] as const
export type State = (typeof states)[number]
type Preset = 'mimo' | 'mochi' | 'boo' | 'orbit'
export type Options = {
  preset?: Preset
  name?: string
  size?: number
  color?: string
  accentColor?: string
  animations?: boolean
  position?: 'bottom-right' | 'bottom-left'
  followTarget?: boolean
  image?: string
  assets?: Partial<Record<State, string>>
  render?: (state: State) => ComponentChildren
}
export type Character = false | Preset | Options
export function CharacterView({ options: o, state: s }: { options: Options; state: State }) {
  const url = o.assets?.[s] ?? o.image ?? o.assets?.idle
  if (o.render) return <>{o.render(s)}</>
  if (url) return <img alt="" width="100%" src={url} />
  const p = o.preset ?? 'mimo',
    color = o.color ?? { mimo: '#8b92f8', boo: '#efeaff', mochi: '#fff0d6', orbit: '#395873' }[p],
    accent = o.accentColor ?? (p === 'mochi' ? '#ffae98' : '#73d69a')
  const ink = '#20294a',
    light = '#fff6e5',
    eyes = p === 'boo' || p === 'mochi' ? ink : light
  const dx = s === 'pointing-left' ? -5 : s === 'pointing-right' ? 5 : 0,
    dy = s === 'pointing-up' ? -5 : s === 'pointing-down' ? 5 : 0
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" data-preset={p} data-state={s}>
      <ellipse cx="50" cy="92" rx="26" ry="4" fill="#222852" opacity=".14" />
      <g class="float">
        {p === 'mimo' ? (
          <>
            <path d="M50 30Q46 6 69 5Q71 21 51 21Q30 24 31 9Q45 7 50 21" fill={accent} />
            <path
              fill={color}
              d="M12 49Q12 21 42 21H59Q88 21 88 50T58 80H42L27 88L28 78Q12 73 12 49"
            />
            <rect x="20" y="30" width="60" height="41" rx="19" fill={ink} />
          </>
        ) : (
          <Companion p={p} accent={accent} color={color} />
        )}
        <g transform={`translate(${dx} ${dy})`} fill={eyes}>
          <g class="blink">
            {[38, 62].map((x) => (
              <rect
                key={x}
                x={x - 4}
                y={s === 'confused' && x === 62 ? 36 : 41}
                width="8"
                height={s === 'sleeping' ? 2 : s === 'listening' ? 16 : 12}
                rx="4"
              />
            ))}
          </g>
          <path
            d={s === 'error' || s === 'confused' ? 'M45 62Q50 55 55 62' : 'M44 58Q50 65 56 58'}
            stroke={eyes}
            stroke-width="3"
            stroke-linecap="round"
            fill="none"
            class="mouth"
          />
        </g>
        {p !== 'orbit' &&
          [12, 88].map((x) => (
            <ellipse
              key={x}
              class={x === 88 ? 'hand' : 'paw'}
              cx={x}
              cy={68 + (x === 12 ? dx : -dx) * 3 + dy * 3}
              rx="9"
              ry="11"
              fill={color}
              stroke="#ffffff"
              stroke-width="2"
            />
          ))}
        {s === 'thinking' &&
          [37, 50, 63].map((x) => (
            <circle
              key={x}
              cx={x}
              cy="30"
              r="4"
              fill={accent}
              class="dot"
              style={{ animationDelay: x * 18 + 'ms' }}
            />
          ))}
        {s === 'success' && (
          <path
            d="M85 2l4 10 10 4-10 4-4 10-4-10-10-4 10-4M14 8l3 7 7 3-7 3-3 7-3-7-7-3 7-3"
            fill="#ffc857"
          />
        )}
        {s === 'error' && <circle cx="85" cy="21" r="8" fill="#fa6655" />}
      </g>
    </svg>
  )
}
export const motion = `
@keyframes float{50%{transform:translateY(-4px) scale(1.015)}}
@keyframes blink{0%,92%,98%,100%{transform:scaleY(1)}95%{transform:scaleY(.06)}}
@keyframes wave{to{transform:translate(-5px,-19px) rotate(25deg)}}
@keyframes pop{50%{transform:translateY(-6px) scale(1.08)}}
@keyframes talk{to{transform:scaleY(1.8)}}
.float,.blink,.hand,.mouth,.dot{transform-origin:center;transform-box:fill-box}
.float{animation:float 3s ease-in-out infinite}
.blink{animation:blink 4.7s infinite}
[data-state=greeting] .hand,[data-state=guiding] .hand{animation:wave .38s alternate 6}
[data-state=hover] .float,[data-state=success] .float{animation:pop .45s 2}
[data-state=speaking] .mouth,.dot{animation:talk .32s alternate infinite}
[data-state=sleeping] .float{animation-duration:6s;opacity:.76}
[data-state=waiting] .float{animation-duration:1.6s}
[data-state=confused] svg,[data-state=confused] .blink{rotate:-9deg}
.still *{animation:none!important;transition:none!important}
.paused *{animation-play-state:paused!important}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`

type BodyType = typeof import('./companions').Body
let body: BodyType | undefined
class Companion extends Component<Parameters<BodyType>[0]> {
  componentDidMount() {
    if (!body)
      void import('./companions').then(
        (m) => {
          body = m.Body
          this.forceUpdate()
        },
        () => this.setState({ failed: true }),
      )
  }
  render() {
    const Body = body
    return Body ? (
      <Body {...this.props} />
    ) : (
      <circle cx="50" cy="50" r="36" fill={this.props.color} />
    )
  }
}
