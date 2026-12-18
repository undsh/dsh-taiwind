import { Check } from 'lucide-react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { SceneBackdrop } from '../components/backdrop'
import { TaiwindLogo } from '../components/brand-icons'
import { ARCHITECTURE_PLUGINS, CHAPTERS, PRODUCT } from '../copy'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'

const OUTPUT_CSS_LINES = [
  { selector: '.w-xl', body: ' { width: 36rem; } ', comment: '/* 仅 1 条 */' },
  { selector: '.w-full', body: ' { width: 100%; }', comment: '' },
  { selector: '.flex', body: ' { display: flex; }', comment: '' },
  { selector: '', body: '', comment: '/* 磁盘缓存 ~/.dsh/taiwind/styles.css */' },
] as const

export const SceneArchitecture: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const headerSpring = spring({ frame, fps, config: SPRINGS.headline })
  const windowSpring = spring({ frame: Math.max(0, frame - 4), fps, config: SPRINGS.container })
  const hubSpring = spring({ frame: Math.max(0, frame - 32), fps, config: SPRINGS.container })
  const outputSpring = spring({ frame: Math.max(0, frame - 92), fps, config: SPRINGS.container })
  const noteSpring = spring({ frame: Math.max(0, frame - 156), fps, config: SPRINGS.container })

  const leftDraw = interpolate(frame, [20, 48], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const rightDraw = interpolate(frame, [84, 106], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const flowShift = (frame * 5.5) % 100
  const statusPulse = interpolate(Math.sin(frame / 12), [-1, 1], [0.55, 1])

  const hostStepDone = (idx: number) => frame >= 44 + idx * 18

  const takeaway =
    frame < 88
      ? '插件图变化时，宿主从各插件产物收集完整类名与 CSS-first 定义'
      : frame < 168
        ? '同一个官方 Tailwind 4.3.3 编译器统一编译去重，输出唯一共享样式表'
        : '首帧内联 + 磁盘缓存兜底 · ETag 304 免刷新 · 零轮询 · 不删其他插件样式'

  return (
    <SceneBackdrop chapterLabel={CHAPTERS[1].label} stepIndex={1} takeaway={takeaway}>
      <AbsoluteFill
        style={{
          padding: `96px ${SAFE_MARGIN.x}px 118px`,
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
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
              HOW IT WORKS · HOST-SIDE PIPELINE
            </div>
            <div
              style={{
                fontSize: 50,
                fontWeight: 900,
                color: COLORS.ink,
                letterSpacing: '-0.02em',
              }}
            >
              宿主统一收集 · 共享编译去重 · 单标签注入
            </div>
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 17,
              fontWeight: 700,
              color: COLORS.cyanInk,
              padding: '9px 18px',
              borderRadius: 999,
              backgroundColor: COLORS.cyanSoft,
              border: `1.5px solid ${COLORS.cyanBorder}`,
            }}
          >
            无需 monorepo · 无需统一构建工具
          </div>
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: COLORS.bgSurface,
            borderRadius: 28,
            border: `1.5px solid ${COLORS.border}`,
            boxShadow: COLORS.shadowFloat,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            opacity: windowSpring,
            transform: `translateY(${interpolate(windowSpring, [0, 1], [20, 0])}px)`,
          }}
        >
          <div
            style={{
              padding: '13px 26px',
              backgroundColor: COLORS.bgCodeBar,
              borderBottom: `1.5px solid ${COLORS.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: COLORS.borderStrong }} />
              <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: COLORS.borderStrong }} />
              <div style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: COLORS.borderStrong }} />
              <span
                style={{
                  marginLeft: 10,
                  fontFamily: FONTS.mono,
                  fontSize: 16,
                  fontWeight: 700,
                  color: COLORS.ink,
                }}
              >
                Host Style Pipeline · {PRODUCT.name}
              </span>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 700,
                color: COLORS.cyanInk,
              }}
            >
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: '50%',
                  backgroundColor: COLORS.cyan,
                  opacity: statusPulse,
                }}
              />
              ETag 304 · Event-Driven
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              flex: 1,
              padding: '26px 34px',
              display: 'grid',
              gridTemplateColumns: '440px 1fr 460px',
              gap: 24,
              alignItems: 'center',
            }}
          >
            <svg
              width="1660"
              height="490"
              viewBox="0 0 1660 490"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 1,
              }}
            >
              {[86, 245, 404].map((y, idx) => (
                <g key={y} opacity={leftDraw}>
                  <path
                    d={`M 472 ${y} C 542 ${y}, 554 245, 608 245`}
                    fill="none"
                    stroke={COLORS.cyan}
                    strokeWidth="2.5"
                    strokeDasharray="8 8"
                    strokeDashoffset={-flowShift - idx * 12}
                  />
                  {leftDraw >= 0.85 && (
                    <circle
                      cx={472 + 136 * (((flowShift + idx * 33) % 100) / 100)}
                      cy={y + (245 - y) * Math.pow(((flowShift + idx * 33) % 100) / 100, 1.35)}
                      r="5"
                      fill={COLORS.cyan}
                    />
                  )}
                </g>
              ))}

              <g opacity={rightDraw}>
                <path
                  d={`M 1052 245 L ${1052 + 114 * rightDraw} 245`}
                  fill="none"
                  stroke={COLORS.cyan}
                  strokeWidth="3"
                  strokeDasharray="9 8"
                  strokeDashoffset={-flowShift * 1.3}
                />
                {rightDraw > 0.7 && (
                  <polygon points="1166,245 1150,236 1150,254" fill={COLORS.cyan} />
                )}
              </g>
            </svg>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, zIndex: 2 }}>
              {ARCHITECTURE_PLUGINS.map((item, idx) => {
                const s = spring({
                  frame: Math.max(0, frame - 6 - idx * 7),
                  fps,
                  config: SPRINGS.container,
                })
                return (
                  <div
                    key={item.name}
                    style={{
                      backgroundColor: COLORS.bgSubtle,
                      borderRadius: 18,
                      border: `1.5px solid ${COLORS.border}`,
                      padding: '16px 20px',
                      transform: `translateX(${interpolate(s, [0, 1], [-24, 0])}px)`,
                      opacity: s,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginBottom: 10,
                      }}
                    >
                      <div>
                        <span style={{ fontSize: 20, fontWeight: 800, color: COLORS.ink }}>
                          {item.name}
                        </span>
                        <span
                          style={{
                            marginLeft: 8,
                            fontFamily: FONTS.mono,
                            fontSize: 14,
                            color: COLORS.inkMuted,
                          }}
                        >
                          {item.pkg}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 700,
                          color: COLORS.inkSecondary,
                          backgroundColor: COLORS.bgSurface,
                          border: `1px solid ${COLORS.border}`,
                          padding: '3px 10px',
                          borderRadius: 999,
                        }}
                      >
                        {item.extra}
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {item.tokens.map((tok, tokIdx) => {
                        const isSharedDup = tok === 'w-xl'
                        const tokP = spring({
                          frame: Math.max(0, frame - 12 - idx * 7 - tokIdx * 3),
                          fps,
                          config: SPRINGS.snappy,
                        })
                        return (
                          <span
                            key={tok}
                            style={{
                              opacity: tokP,
                              transform: `scale(${interpolate(tokP, [0, 1], [0.88, 1])})`,
                              fontFamily: FONTS.mono,
                              fontSize: 16,
                              fontWeight: 700,
                              padding: '5px 11px',
                              borderRadius: 9,
                              backgroundColor: isSharedDup ? COLORS.cyanSoft : COLORS.bgSurface,
                              border: `1.5px solid ${isSharedDup ? COLORS.cyanBorder : COLORS.border}`,
                              color: isSharedDup ? COLORS.cyanInk : COLORS.ink,
                            }}
                          >
                            {tok}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                zIndex: 2,
                opacity: hubSpring,
                transform: `scale(${interpolate(hubSpring, [0, 1], [0.92, 1])})`,
              }}
            >
              <div
                style={{
                  width: 430,
                  borderRadius: 24,
                  padding: '26px 26px',
                  backgroundColor: COLORS.bgSurface,
                  border: `2px solid ${COLORS.cyan}`,
                  boxShadow: COLORS.shadowFloat,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 14,
                  textAlign: 'center',
                }}
              >
                <div
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 20,
                    backgroundColor: COLORS.cyanSoft,
                    border: `1.5px solid ${COLORS.cyanBorder}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <TaiwindLogo size={54} />
                </div>

                <div>
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 14,
                      fontWeight: 700,
                      color: COLORS.cyanInk,
                      letterSpacing: '0.08em',
                    }}
                  >
                    HOST PROCESS
                  </div>
                  <div style={{ fontSize: 27, fontWeight: 800, color: COLORS.ink, marginTop: 4 }}>
                    宿主侧共享编译核心
                  </div>
                </div>

                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 9,
                    marginTop: 4,
                  }}
                >
                  {[
                    '1. 监听客户端插件图变化',
                    '2. 收集完整类名并集 + main.css',
                    '3. 官方 Tailwind 4.3.3 编译去重',
                  ].map((stepText, idx) => {
                    const done = hostStepDone(idx)
                    return (
                      <div
                        key={stepText}
                        style={{
                          padding: '10px 15px',
                          borderRadius: 12,
                          backgroundColor: done ? COLORS.cyanSoft : COLORS.bgSubtle,
                          border: `1.5px solid ${done ? COLORS.cyanBorder : COLORS.border}`,
                          fontSize: 17,
                          fontWeight: 700,
                          color: done ? COLORS.cyanInk : COLORS.inkMuted,
                          textAlign: 'left',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <span>{stepText}</span>
                        {done && <Check size={17} color={COLORS.cyan} />}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            <div
              style={{
                zIndex: 2,
                opacity: outputSpring,
                transform: `translateX(${interpolate(outputSpring, [0, 1], [28, 0])}px)`,
              }}
            >
              <div
                style={{
                  backgroundColor: COLORS.bgSurface,
                  borderRadius: 22,
                  border: `2px solid ${COLORS.cyanBorder}`,
                  boxShadow: COLORS.shadowSubtle,
                  padding: '24px 24px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 14,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontSize: 25, fontWeight: 800, color: COLORS.ink }}>
                    唯一共享样式输出
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 13,
                      fontWeight: 700,
                      color: COLORS.cyanInk,
                      backgroundColor: COLORS.cyanSoft,
                      border: `1px solid ${COLORS.cyanBorder}`,
                      padding: '4px 12px',
                      borderRadius: 999,
                    }}
                  >
                    1× DEDUPED
                  </span>
                </div>

                <div
                  style={{
                    opacity: interpolate(frame, [104, 114], [0, 1], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    }),
                    fontFamily: FONTS.mono,
                    fontSize: 15,
                    fontWeight: 700,
                    color: COLORS.ink,
                    backgroundColor: COLORS.bgSubtle,
                    borderRadius: 10,
                    padding: '9px 14px',
                    border: `1px solid ${COLORS.border}`,
                  }}
                >
                  GET {PRODUCT.styleEndpoint} · 304
                </div>

                <div
                  style={{
                    opacity: interpolate(frame, [114, 124], [0, 1], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    }),
                    fontFamily: FONTS.mono,
                    fontSize: 15,
                    fontWeight: 700,
                    color: COLORS.cyanInk,
                    backgroundColor: COLORS.cyanSoft,
                    borderRadius: 10,
                    padding: '9px 14px',
                    border: `1px solid ${COLORS.cyanBorder}`,
                  }}
                >
                  {PRODUCT.styleTag}
                </div>

                <div
                  style={{
                    backgroundColor: COLORS.bgSubtle,
                    borderRadius: 12,
                    border: `1px solid ${COLORS.border}`,
                    padding: '13px 16px',
                    fontFamily: FONTS.mono,
                    fontSize: 16,
                    lineHeight: 1.65,
                    color: COLORS.ink,
                  }}
                >
                  {OUTPUT_CSS_LINES.map((row, idx) => {
                    const lineP = interpolate(frame, [124 + idx * 12, 134 + idx * 12], [0, 1], {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    })
                    return (
                      <div
                        key={idx}
                        style={{
                          opacity: lineP,
                          transform: `translateY(${interpolate(lineP, [0, 1], [6, 0])}px)`,
                        }}
                      >
                        {row.selector && (
                          <span style={{ color: COLORS.cyanInk, fontWeight: 700 }}>{row.selector}</span>
                        )}
                        {row.body}
                        {row.comment && (
                          <span style={{ color: COLORS.inkMuted, fontWeight: 700 }}>{row.comment}</span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 18,
            opacity: noteSpring,
            transform: `translateY(${interpolate(noteSpring, [0, 1], [12, 0])}px)`,
          }}
        >
          {[
            '去重针对共享编译的工具类，并非拼接 CSS 删重复字符串',
            '不加载 Preflight · 不改宿主 · 编译失败降级下发上一版',
          ].map((note) => (
            <div
              key={note}
              style={{
                flex: 1,
                textAlign: 'center',
                padding: '9px 20px',
                borderRadius: 12,
                backgroundColor: COLORS.bgSurface,
                border: `1.5px solid ${COLORS.border}`,
                fontSize: 18,
                fontWeight: 600,
                color: COLORS.inkSecondary,
              }}
            >
              {note}
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </SceneBackdrop>
  )
}
