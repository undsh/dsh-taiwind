import { Easing, interpolate } from 'remotion'
import { COLORS } from '../theme'

interface CursorProps {
  x: number
  y: number
  clickProgress?: number
  visible?: number
}

export const MinimalCursor: React.FC<CursorProps> = ({
  x,
  y,
  clickProgress = 0,
  visible = 1,
}) => {
  if (visible <= 0.01) {
    return null
  }

  const pressScale =
    clickProgress > 0 && clickProgress < 1
      ? interpolate(clickProgress, [0, 0.28, 0.65, 1], [1, 0.86, 0.96, 1], {
          easing: Easing.out(Easing.cubic),
        })
      : 1

  const ringRadius = interpolate(clickProgress, [0.1, 1], [6, 34], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  })

  const ringOpacity = interpolate(clickProgress, [0.05, 0.25, 1], [0, 0.65, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        zIndex: 60,
        pointerEvents: 'none',
        opacity: visible,
      }}
    >
      {ringOpacity > 0.01 && (
        <div
          style={{
            position: 'absolute',
            left: -ringRadius,
            top: -ringRadius,
            width: ringRadius * 2,
            height: ringRadius * 2,
            borderRadius: '50%',
            border: `2.5px solid ${COLORS.cyan}`,
            backgroundColor: 'rgba(14, 165, 233, 0.08)',
            opacity: ringOpacity,
          }}
        />
      )}

      <svg
        width="34"
        height="38"
        viewBox="0 0 28 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          transform: `translate(-2px, -2px) scale(${pressScale})`,
          transformOrigin: '2px 2px',
          filter: 'drop-shadow(0 6px 12px rgba(3, 7, 18, 0.18))',
        }}
      >
        <path
          d="M3.5 2.5L23.5 16.5L14.4 17.6L18.2 26.8L14.5 28.4L10.7 19.2L3.5 24.4V2.5Z"
          fill="var(--color-gray-950)"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}
