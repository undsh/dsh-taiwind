import type { ReactNode } from 'react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'
import { TaiwindLogo } from './brand-icons'

interface BackdropProps {
  chapterLabel?: string
  stepIndex?: number
  totalSteps?: number
  takeaway?: string
  showChrome?: boolean
  children: ReactNode
}

export const SceneBackdrop: React.FC<BackdropProps> = ({
  chapterLabel,
  stepIndex = 0,
  totalSteps = 9,
  takeaway,
  showChrome = true,
  children,
}) => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const dotPitch = 18
  const prevIndex = Math.max(0, stepIndex - 1)
  const leadSpring = spring({ frame, fps, config: SPRINGS.snappy })
  const trailSpring = spring({ frame, fps, config: SPRINGS.trailing })

  const leadPos = interpolate(leadSpring, [0, 1], [prevIndex * dotPitch, stepIndex * dotPitch])
  const trailPos = interpolate(trailSpring, [0, 1], [prevIndex * dotPitch, stepIndex * dotPitch])
  const pillLeft = Math.min(leadPos, trailPos)
  const pillWidth = Math.max(22, Math.abs(leadPos - trailPos) + 22)

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgStage,
        fontFamily: FONTS.sans,
        color: COLORS.ink,
        overflow: 'hidden',
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: `
            radial-gradient(circle at 10% 8%, rgba(14, 165, 233, 0.06) 0%, transparent 40%),
            radial-gradient(circle at 90% 92%, rgba(14, 165, 233, 0.045) 0%, transparent 38%)
          `,
        }}
      />

      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(3, 7, 18, 0.07) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          opacity: 0.5,
        }}
      />

      {showChrome && (
        <div
          style={{
            position: 'absolute',
            top: 26,
            left: SAFE_MARGIN.x,
            right: SAFE_MARGIN.x,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            zIndex: 25,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '6px 16px 6px 8px',
              borderRadius: 999,
              backgroundColor: COLORS.bgSurface,
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: COLORS.shadowSubtle,
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 999,
                backgroundColor: COLORS.cyanSoft,
                border: `1.5px solid ${COLORS.cyanBorder}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <TaiwindLogo size={22} />
            </div>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 17,
                fontWeight: 800,
                color: COLORS.ink,
              }}
            >
              dsh-taiwind
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 14,
                fontWeight: 700,
                padding: '2px 9px',
                borderRadius: 999,
                backgroundColor: COLORS.cyanSoft,
                color: COLORS.cyanInk,
              }}
            >
              v0.4.1
            </span>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 16,
              padding: '8px 18px',
              borderRadius: 999,
              backgroundColor: COLORS.bgSurface,
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: COLORS.shadowSubtle,
            }}
          >
            {chapterLabel && (
              <span
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  color: COLORS.inkSecondary,
                }}
              >
                {chapterLabel}
              </span>
            )}

            <div
              style={{
                position: 'relative',
                width: (totalSteps - 1) * dotPitch + 22,
                height: 10,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {Array.from({ length: totalSteps }).map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: idx * dotPitch + 7,
                    width: 7,
                    height: 7,
                    borderRadius: 999,
                    backgroundColor: idx < stepIndex ? COLORS.cyanBorder : COLORS.borderStrong,
                  }}
                />
              ))}
              <div
                style={{
                  position: 'absolute',
                  left: pillLeft,
                  width: pillWidth,
                  height: 7,
                  borderRadius: 999,
                  backgroundColor: COLORS.cyan,
                }}
              />
            </div>
          </div>
        </div>
      )}

      <AbsoluteFill style={{ zIndex: 10 }}>{children}</AbsoluteFill>

      {takeaway && (
        <div
          style={{
            position: 'absolute',
            left: SAFE_MARGIN.x,
            right: SAFE_MARGIN.x,
            bottom: 24,
            display: 'flex',
            justifyContent: 'center',
            zIndex: 35,
          }}
        >
          <div
            style={{
              padding: '10px 28px',
              borderRadius: 999,
              backgroundColor: 'rgba(255, 255, 255, 0.96)',
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: '0 12px 30px rgba(3, 7, 18, 0.08)',
              fontSize: 24,
              fontWeight: 800,
              color: COLORS.ink,
              textAlign: 'center',
            }}
          >
            {takeaway}
          </div>
        </div>
      )}
    </AbsoluteFill>
  )
}
