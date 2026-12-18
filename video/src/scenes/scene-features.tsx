import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { SceneBackdrop } from '../components/backdrop'
import { CHAPTERS, FEATURES } from '../copy'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'

const FOCUS_START = 20
const FOCUS_SPAN = 36

export const SceneFeatures: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const headerSpring = spring({ frame, fps, config: SPRINGS.headline })
  const activeFeatureIndex = Math.min(
    FEATURES.length - 1,
    Math.floor(Math.max(0, frame - FOCUS_START) / FOCUS_SPAN),
  )

  const takeaway = FEATURES[activeFeatureIndex]?.desc ?? FEATURES[0].desc

  const renderCard = (feature: (typeof FEATURES)[number], index: number) => {
    const appear = spring({
      frame: Math.max(0, frame - 4 - index * 5),
      fps,
      config: SPRINGS.container,
    })
    const isFocused = index === activeFeatureIndex && frame >= FOCUS_START
    const focusStart = FOCUS_START + index * FOCUS_SPAN
    const focusFill = isFocused
      ? interpolate(frame, [focusStart, focusStart + FOCUS_SPAN], [0, 100], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : index < activeFeatureIndex && frame >= FOCUS_START
        ? 100
        : 0

    return (
      <div
        key={feature.badge}
        style={{
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: COLORS.bgSurface,
          borderRadius: 24,
          border: `2px solid ${isFocused ? COLORS.cyan : COLORS.border}`,
          boxShadow: isFocused ? COLORS.shadowFloat : 'none',
          padding: '24px 28px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 12,
          transform: `translateY(${interpolate(appear, [0, 1], [24, 0]) - (isFocused ? 4 : 0)}px)`,
          opacity: appear,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            height: 3.5,
            width: `${focusFill}%`,
            backgroundColor: COLORS.cyan,
            opacity: isFocused ? 1 : 0.35,
          }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: '0.07em',
                padding: '4px 12px',
                borderRadius: 999,
                backgroundColor: isFocused ? COLORS.cyanSoft : COLORS.bgSubtle,
                border: `1px solid ${isFocused ? COLORS.cyanBorder : COLORS.border}`,
                color: isFocused ? COLORS.cyanInk : COLORS.inkMuted,
              }}
            >
              {feature.badge}
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 700,
                color: isFocused ? COLORS.cyanInk : COLORS.inkFaint,
              }}
            >
              0{index + 1}
            </span>
          </div>

          <div
            style={{
              fontSize: 28,
              fontWeight: 800,
              color: COLORS.ink,
              lineHeight: 1.24,
            }}
          >
            {feature.title}
          </div>

          <div
            style={{
              fontSize: 20,
              fontWeight: 500,
              color: COLORS.inkSecondary,
              lineHeight: 1.5,
            }}
          >
            {feature.desc}
          </div>
        </div>

        <div
          style={{
            fontFamily: FONTS.mono,
            fontSize: 16,
            fontWeight: 700,
            color: isFocused ? COLORS.cyanInk : COLORS.inkSecondary,
            backgroundColor: isFocused ? COLORS.cyanSoft : COLORS.bgSubtle,
            border: `1.5px solid ${isFocused ? COLORS.cyanBorder : COLORS.border}`,
            borderRadius: 10,
            padding: '7px 14px',
            alignSelf: 'flex-start',
          }}
        >
          {feature.highlight}
        </div>
      </div>
    )
  }

  return (
    <SceneBackdrop chapterLabel={CHAPTERS[5].label} stepIndex={5} takeaway={takeaway}>
      <AbsoluteFill
        style={{
          padding: `96px ${SAFE_MARGIN.x}px 118px`,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <div
          style={{
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [18, 0])}px)`,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 700,
                color: COLORS.cyanInk,
                letterSpacing: '0.08em',
                marginBottom: 6,
              }}
            >
              PRODUCTION-READY CAPABILITIES
            </div>
            <div
              style={{
                fontSize: 48,
                fontWeight: 900,
                color: COLORS.ink,
                letterSpacing: '-0.02em',
              }}
            >
              面向真实桌面宿主的核心特性
            </div>
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 17,
              fontWeight: 700,
              color: COLORS.inkSecondary,
              padding: '9px 18px',
              borderRadius: 999,
              backgroundColor: COLORS.bgSurface,
              border: `1.5px solid ${COLORS.border}`,
            }}
          >
            稳态零定时器 · 停用完整清理
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 20,
            flex: 1,
          }}
        >
          {renderCard(FEATURES[0], 0)}
          {renderCard(FEATURES[1], 1)}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 20,
            flex: 1.06,
          }}
        >
          {renderCard(FEATURES[2], 2)}
          {renderCard(FEATURES[3], 3)}
          {renderCard(FEATURES[4], 4)}
        </div>
      </AbsoluteFill>
    </SceneBackdrop>
  )
}
