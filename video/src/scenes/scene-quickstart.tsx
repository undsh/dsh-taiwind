import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import { SceneBackdrop } from '../components/backdrop'
import { CodeWindow } from '../components/code-window'
import { MinimalCursor } from '../components/cursor'
import { CHAPTERS, QUICKSTART_STEPS } from '../copy'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'

const STEP_DURATION = 86
const CARD_ROW_PITCH = 166

export const SceneQuickstart: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const activeIndex = Math.min(QUICKSTART_STEPS.length - 1, Math.floor(frame / STEP_DURATION))
  const localFrame = frame - activeIndex * STEP_DURATION
  const step = QUICKSTART_STEPS[activeIndex]

  const headerSpring = spring({ frame, fps, config: SPRINGS.headline })
  const codeSpring = spring({ frame: localFrame, fps, config: SPRINGS.container })

  const typedCmdChars = Math.floor(
    interpolate(localFrame, [2, 24], [0, step.command.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )
  const typedCommand = step.command.slice(0, typedCmdChars)

  const step1To2Lead = spring({
    frame: Math.max(0, frame - STEP_DURATION),
    fps,
    config: SPRINGS.snappy,
  })
  const step1To2Trail = spring({
    frame: Math.max(0, frame - STEP_DURATION),
    fps,
    config: SPRINGS.trailing,
  })
  const step2To3Lead = spring({
    frame: Math.max(0, frame - STEP_DURATION * 2),
    fps,
    config: SPRINGS.snappy,
  })
  const step2To3Trail = spring({
    frame: Math.max(0, frame - STEP_DURATION * 2),
    fps,
    config: SPRINGS.trailing,
  })

  const leadTop = (step1To2Lead + step2To3Lead) * CARD_ROW_PITCH
  const trailTop = (step1To2Trail + step2To3Trail) * CARD_ROW_PITCH
  const barTop = Math.min(leadTop, trailTop) + 22
  const barHeight = Math.abs(leadTop - trailTop) + 104

  let cursorX = 480
  let cursorY = 390
  let clickProgress = 0
  let cursorVisible = 0

  if (frame >= 56 && frame <= 112) {
    const move = interpolate(frame, [60, 82], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    })
    cursorX = interpolate(move, [0, 1], [590, 488])
    cursorY = interpolate(move, [0, 1], [375, 540])
    clickProgress = interpolate(frame, [83, 100], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    cursorVisible =
      interpolate(frame, [56, 64], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }) *
      interpolate(frame, [102, 112], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
  } else if (frame >= 142 && frame <= 198) {
    const move = interpolate(frame, [146, 168], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
      easing: Easing.bezier(0.22, 1, 0.36, 1),
    })
    cursorX = interpolate(move, [0, 1], [540, 488])
    cursorY = interpolate(move, [0, 1], [540, 706])
    clickProgress = interpolate(frame, [169, 186], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
    cursorVisible =
      interpolate(frame, [142, 150], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      }) *
      interpolate(frame, [188, 198], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
  }

  return (
    <SceneBackdrop
      chapterLabel={CHAPTERS[6].label}
      stepIndex={6}
      takeaway={`${step.step} · ${step.title}：${step.subtitle}`}
    >
      <AbsoluteFill
        style={{
          padding: `96px ${SAFE_MARGIN.x}px 124px`,
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [18, 0])}px)`,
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
              QUICK START · 3 STEPS
            </div>
            <div
              style={{
                fontSize: 48,
                fontWeight: 900,
                color: COLORS.ink,
                letterSpacing: '-0.02em',
              }}
            >
              三步接入，立即可用共享 Tailwind
            </div>
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
              color: COLORS.cyanInk,
              padding: '9px 20px',
              borderRadius: 999,
              backgroundColor: COLORS.cyanSoft,
              border: `1.5px solid ${COLORS.cyanBorder}`,
            }}
          >
            $ pnpm add dsh-taiwind@latest
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '560px 1fr',
            gap: 34,
            flex: 1,
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative', paddingLeft: 18 }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 22,
                bottom: 22,
                width: 4,
                borderRadius: 999,
                backgroundColor: COLORS.border,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: barTop,
                width: 5,
                height: barHeight,
                borderRadius: 999,
                backgroundColor: COLORS.cyan,
              }}
            />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              {QUICKSTART_STEPS.map((item, idx) => {
                const isActive = idx === activeIndex
                const isDone = idx < activeIndex

                return (
                  <div
                    key={item.step}
                    style={{
                      height: 148,
                      boxSizing: 'border-box',
                      padding: '20px 24px',
                      borderRadius: 20,
                      backgroundColor: isActive ? COLORS.bgSurface : 'rgba(255, 255, 255, 0.6)',
                      border: `2px solid ${
                        isActive
                          ? COLORS.cyan
                          : isDone
                            ? COLORS.borderStrong
                            : COLORS.border
                      }`,
                      boxShadow: isActive ? COLORS.shadowFloat : 'none',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      gap: 8,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 15,
                          fontWeight: 700,
                          letterSpacing: '0.07em',
                          color: isActive ? COLORS.cyanInk : COLORS.inkMuted,
                        }}
                      >
                        {item.step}
                      </span>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 15,
                          fontWeight: 600,
                          color: isActive ? COLORS.cyanInk : COLORS.inkMuted,
                        }}
                      >
                        {item.fileName}
                      </span>
                    </div>

                    <div
                      style={{
                        fontSize: 25,
                        fontWeight: 800,
                        color: isActive ? COLORS.ink : COLORS.inkSecondary,
                      }}
                    >
                      {item.title}
                    </div>

                    <div style={{ fontSize: 18, color: COLORS.inkMuted, lineHeight: 1.35 }}>
                      {item.subtitle}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              gap: 16,
              opacity: codeSpring,
              transform: `translateY(${interpolate(codeSpring, [0, 1], [18, 0])}px)`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 22px',
                borderRadius: 16,
                backgroundColor: COLORS.bgSurface,
                border: `1.5px solid ${COLORS.border}`,
                boxShadow: COLORS.shadowSubtle,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 19,
                  fontWeight: 700,
                  color: COLORS.cyanInk,
                }}
              >
                {typedCommand}
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 700,
                  color: COLORS.inkMuted,
                }}
              >
                {activeIndex + 1} / {QUICKSTART_STEPS.length}
              </span>
            </div>

            <CodeWindow
              title={step.fileName}
              badge={step.step}
              lines={step.lines}
              highlightLines={step.highlightLines}
              fontSize={24}
              minHeight={350}
              revealFrame={Math.max(0, localFrame - 4)}
              framesPerLine={5}
            />

            {activeIndex === 2 && (
              <div
                style={{
                  opacity: interpolate(localFrame, [32, 46], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  }),
                  padding: '13px 22px',
                  borderRadius: 16,
                  backgroundColor: COLORS.cyanSoft,
                  border: `1.5px solid ${COLORS.cyanBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: 19, fontWeight: 700, color: COLORS.cyanInk }}>
                  客户端直接写类名即可生效：
                </span>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 18,
                    fontWeight: 700,
                    color: COLORS.ink,
                    backgroundColor: COLORS.bgSurface,
                    border: `1px solid ${COLORS.cyanBorder}`,
                    padding: '6px 14px',
                    borderRadius: 10,
                  }}
                >
                  bg-notes-accent w-notes-panel notes-compact
                </span>
              </div>
            )}
          </div>
        </div>
      </AbsoluteFill>

      <MinimalCursor
        x={cursorX}
        y={cursorY}
        clickProgress={clickProgress}
        visible={cursorVisible}
      />
    </SceneBackdrop>
  )
}
