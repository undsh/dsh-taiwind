import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { SceneBackdrop } from '../components/backdrop'
import { DshLogo } from '../components/brand-icons'
import {
  CHAPTERS,
  DESKTOP_BUILTIN_PLUGINS,
  ECOSYSTEM_PLUGINS,
  RELEASE_MILESTONES,
} from '../copy'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'

export const SceneEcosystem: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const headerSpring = spring({ frame, fps, config: SPRINGS.headline })
  const rightSpring = spring({ frame: Math.max(0, frame - 14), fps, config: SPRINGS.container })
  const dotPulse = interpolate(Math.sin(frame / 10), [-1, 1], [0.55, 1])

  const dlVal = interpolate(frame, [6, 44], [0, 8.4], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  return (
    <SceneBackdrop
      chapterLabel={CHAPTERS[7].label}
      stepIndex={7}
      takeaway="已在多款 DSH 生态插件与桌面端内置插件中稳定运行，持续迭代打磨"
    >
      <AbsoluteFill
        style={{
          padding: `96px ${SAFE_MARGIN.x}px 124px`,
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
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
              PROVEN IN PRODUCTION · DSH ECOSYSTEM
            </div>
            <div
              style={{
                fontSize: 48,
                fontWeight: 900,
                color: COLORS.ink,
                letterSpacing: '-0.02em',
              }}
            >
              已接入 DSH 生态与桌面端内置插件
            </div>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 20px',
              borderRadius: 999,
              backgroundColor: COLORS.cyanSoft,
              border: `1.5px solid ${COLORS.cyanBorder}`,
              color: COLORS.cyanInk,
              fontFamily: FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
            }}
          >
            npm 下载 ~{dlVal.toFixed(1)}k / 月
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1.14fr 0.86fr',
            gap: 28,
            flex: 1,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 18,
              }}
            >
              {ECOSYSTEM_PLUGINS.map((plugin, idx) => {
                const s = spring({
                  frame: Math.max(0, frame - 4 - idx * 6),
                  fps,
                  config: SPRINGS.container,
                })
                return (
                  <div
                    key={plugin.name}
                    style={{
                      backgroundColor: COLORS.bgSurface,
                      borderRadius: 22,
                      border: `1.5px solid ${COLORS.border}`,
                      boxShadow: COLORS.shadowSubtle,
                      padding: '22px 26px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 10,
                      opacity: s,
                      transform: `translateY(${interpolate(s, [0, 1], [20, 0])}px)`,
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
                          fontSize: 22,
                          fontWeight: 800,
                          color: COLORS.ink,
                        }}
                      >
                        {plugin.name}
                      </span>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: '50%',
                          backgroundColor: COLORS.cyan,
                          opacity: dotPulse,
                        }}
                      />
                    </div>
                    <span style={{ fontSize: 18, color: COLORS.inkMuted, fontWeight: 600 }}>
                      {plugin.role}
                    </span>
                  </div>
                )
              })}
            </div>

            <div
              style={{
                flex: 1,
                backgroundColor: COLORS.bgSurface,
                borderRadius: 24,
                border: `1.5px solid ${COLORS.border}`,
                boxShadow: COLORS.shadowFloat,
                padding: '26px 28px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 24,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 14,
                    backgroundColor: COLORS.bgSubtle,
                    border: `1.5px solid ${COLORS.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <DshLogo size={40} />
                </div>
                <div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: COLORS.ink }}>
                    DSH 桌面端内置插件群
                  </div>
                  <div style={{ fontSize: 17, color: COLORS.inkMuted, marginTop: 2 }}>
                    桌面客户端多模块共享同一份编译结果
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                {DESKTOP_BUILTIN_PLUGINS.map((name, idx) => {
                  const chipSpring = spring({
                    frame: Math.max(0, frame - 20 - idx * 4),
                    fps,
                    config: SPRINGS.snappy,
                  })
                  return (
                    <span
                      key={name}
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 19,
                        fontWeight: 700,
                        padding: '9px 18px',
                        borderRadius: 12,
                        backgroundColor: COLORS.bgSubtle,
                        border: `1.5px solid ${COLORS.border}`,
                        color: COLORS.ink,
                        opacity: chipSpring,
                        transform: `scale(${interpolate(chipSpring, [0, 1], [0.9, 1])})`,
                      }}
                    >
                      builtin/{name}
                    </span>
                  )
                })}
              </div>
            </div>
          </div>

          <div
            style={{
              backgroundColor: COLORS.bgSurface,
              borderRadius: 26,
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: COLORS.shadowFloat,
              padding: '28px 30px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              opacity: rightSpring,
              transform: `translateX(${interpolate(rightSpring, [0, 1], [24, 0])}px)`,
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
                RELEASE HIGHLIGHTS
              </div>
              <div style={{ fontSize: 29, fontWeight: 800, color: COLORS.ink }}>
                持续演进的版本亮点
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              {RELEASE_MILESTONES.map((item, idx) => {
                const isLatest = idx === RELEASE_MILESTONES.length - 1
                const itemSpring = spring({
                  frame: Math.max(0, frame - 20 - idx * 10),
                  fps,
                  config: SPRINGS.container,
                })
                return (
                  <div
                    key={item.version}
                    style={{
                      padding: '17px 20px',
                      borderRadius: 18,
                      backgroundColor: isLatest ? COLORS.cyanSoft : COLORS.bgSubtle,
                      border: `1.5px solid ${isLatest ? COLORS.cyan : COLORS.border}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                      opacity: itemSpring,
                      transform: `translateY(${interpolate(itemSpring, [0, 1], [14, 0])}px)`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 20,
                          fontWeight: 800,
                          color: isLatest ? COLORS.cyanInk : COLORS.ink,
                        }}
                      >
                        {item.version}
                      </span>
                      {isLatest && (
                        <span
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 13,
                            fontWeight: 700,
                            padding: '3px 10px',
                            borderRadius: 999,
                            backgroundColor: COLORS.cyan,
                            color: '#FFFFFF',
                          }}
                        >
                          LATEST
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 19, fontWeight: 600, color: COLORS.inkSecondary }}>
                      {item.note}
                    </div>
                  </div>
                )
              })}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14 }}>
              {[
                { label: '引擎版本', value: 'Tailwind 4.3.3' },
                { label: '运行要求', value: 'Node ≥ 22.18.0' },
              ].map((meta) => (
                <div
                  key={meta.label}
                  style={{
                    padding: '13px 18px',
                    borderRadius: 14,
                    backgroundColor: COLORS.bgSubtle,
                    border: `1px solid ${COLORS.border}`,
                  }}
                >
                  <div style={{ fontSize: 15, color: COLORS.inkMuted, fontWeight: 600 }}>
                    {meta.label}
                  </div>
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 19,
                      fontWeight: 800,
                      color: COLORS.ink,
                      marginTop: 4,
                    }}
                  >
                    {meta.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </SceneBackdrop>
  )
}
