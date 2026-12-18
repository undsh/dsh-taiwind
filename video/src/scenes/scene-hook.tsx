import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import { SceneBackdrop } from '../components/backdrop'
import { DshLogo, TaiwindLogo } from '../components/brand-icons'
import { MinimalCursor } from '../components/cursor'
import { CHAPTERS, PRODUCT } from '../copy'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'

const CLICK_FRAME = 84

const UGLY_CSS_A = [
  '.plg_card__btn--v2-final {',
  '  display: flex !important;',
  '  gap: 8px; padding: 6px 12px;',
  '  border-radius: 6px; color: #364153;',
  '}',
] as const

const UGLY_CSS_B = [
  '.x-box > div.hdr .act-btn {',
  '  display: flex; gap: 8px;',
  '  width: 100% !important;',
  '  background: #e5e7eb; border: 1px solid #d1d5dc;',
  '}',
] as const

export const SceneHook: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const headlineSpring = spring({ frame, fps, config: SPRINGS.headline })
  const toggleSpring = spring({
    frame: Math.max(0, frame - CLICK_FRAME),
    fps,
    config: SPRINGS.snappy,
  })
  const isSharedOn = frame >= CLICK_FRAME

  const phase1Opacity = interpolate(frame, [CLICK_FRAME + 6, CLICK_FRAME + 18], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const phase1Scale = interpolate(frame, [CLICK_FRAME + 6, CLICK_FRAME + 18], [1, 0.96], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const revealSpring = spring({
    frame: Math.max(0, frame - (CLICK_FRAME + 10)),
    fps,
    config: SPRINGS.container,
  })
  const phase2Opacity = interpolate(frame, [CLICK_FRAME + 8, CLICK_FRAME + 20], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const cursorMove = interpolate(frame, [50, 80], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  })
  const cursorExit = interpolate(frame, [CLICK_FRAME + 14, CLICK_FRAME + 26], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })
  const cursorVisible =
    interpolate(frame, [44, 54], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) * cursorExit

  const cursorX = interpolate(cursorMove, [0, 1], [1340, 1742])
  const cursorY = interpolate(cursorMove, [0, 1], [620, 182])
  const clickProgress = interpolate(frame, [CLICK_FRAME - 4, CLICK_FRAME + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  const switchKnobX = interpolate(toggleSpring, [0, 1], [4, 38])

  const revealLocal = Math.max(0, frame - (CLICK_FRAME + 10))
  const titleReveal = spring({ frame: Math.max(0, revealLocal - 6), fps, config: SPRINGS.headline })
  const taglineReveal = spring({ frame: Math.max(0, revealLocal - 14), fps, config: SPRINGS.container })

  const takeaway = !isSharedOn
    ? '手写 CSS 命名混乱互不通用；各自打包 Tailwind 又让相同规则重复编译 N 次'
    : '开启 dsh-taiwind：为 DeepSeek Harness 插件提供一份共享的 Tailwind CSS'

  const renderProgressiveCss = (lines: readonly string[], startFrame: number) =>
    lines.map((line, idx) => {
      const p = interpolate(frame, [startFrame + idx * 5, startFrame + idx * 5 + 7], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
      const hasImportant = line.includes('!important')
      return (
        <div
          key={idx}
          style={{
            opacity: p,
            transform: `translateY(${interpolate(p, [0, 1], [6, 0])}px)`,
            color: hasImportant ? COLORS.ink : COLORS.inkSecondary,
            fontWeight: hasImportant ? 700 : 500,
          }}
        >
          {line}
        </div>
      )
    })

  return (
    <SceneBackdrop chapterLabel={CHAPTERS[0].label} stepIndex={0} takeaway={takeaway}>
      <AbsoluteFill
        style={{
          padding: `100px ${SAFE_MARGIN.x}px 124px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          opacity: phase1Opacity,
          transform: `scale(${phase1Scale})`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 32,
            opacity: headlineSpring,
            transform: `translateY(${interpolate(headlineSpring, [0, 1], [20, 0])}px)`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '5px 14px',
                borderRadius: 999,
                backgroundColor: COLORS.bgSurface,
                border: `1.5px solid ${COLORS.borderStrong}`,
                color: COLORS.inkSecondary,
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 700,
                alignSelf: 'flex-start',
              }}
            >
              HANDWRITTEN CSS VS DUPLICATE TAILWIND
            </div>
            <div
              style={{
                fontSize: 60,
                fontWeight: 900,
                lineHeight: 1.14,
                color: COLORS.ink,
                letterSpacing: '-0.02em',
              }}
            >
              告别样式重复打包，
              <span style={{ color: COLORS.cyanInk }}>写插件不再两难</span>
            </div>
            <div style={{ fontSize: 24, fontWeight: 500, color: COLORS.inkSecondary }}>
              手写 CSS 冗长混乱互不通用 · 各自打包 Tailwind 又让同一页面重复加载 N 份规则
            </div>
          </div>

          <div
            style={{
              backgroundColor: COLORS.bgSurface,
              borderRadius: 22,
              border: `1.5px solid ${isSharedOn ? COLORS.cyan : COLORS.border}`,
              boxShadow: COLORS.shadowFloat,
              padding: '20px 26px',
              display: 'flex',
              alignItems: 'center',
              gap: 22,
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 20, fontWeight: 800, color: COLORS.ink }}>
                共享样式模式
              </span>
              <span style={{ fontFamily: FONTS.mono, fontSize: 15, color: COLORS.inkMuted }}>
                dsh-taiwind
              </span>
            </div>

            <div
              style={{
                width: 74,
                height: 40,
                borderRadius: 999,
                backgroundColor: isSharedOn ? COLORS.cyan : COLORS.bgMuted,
                border: `1.5px solid ${isSharedOn ? COLORS.cyan : COLORS.borderStrong}`,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: switchKnobX,
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 2px 8px rgba(3, 7, 18, 0.16)',
                }}
              />
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 24,
            marginTop: 14,
          }}
        >
          {/* Card 1: Ugly handwritten CSS #1 */}
          <div
            style={{
              backgroundColor: COLORS.bgSurface,
              borderRadius: 24,
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: COLORS.shadowFloat,
              padding: '24px 26px',
              opacity: spring({ frame: Math.max(0, frame - 4), fps, config: SPRINGS.container }),
              transform: `translateY(${interpolate(spring({ frame: Math.max(0, frame - 4), fps, config: SPRINGS.container }), [0, 1], [28, 0])}px)`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, color: COLORS.ink }}>
                plugin-a/legacy.css
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#FFFFFF',
                  backgroundColor: COLORS.ink,
                  padding: '4px 10px',
                  borderRadius: 999,
                }}
              >
                手写 CSS · 命名混乱
              </span>
            </div>

            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 15,
                lineHeight: 1.65,
                backgroundColor: COLORS.bgSubtle,
                borderRadius: 14,
                padding: '14px 16px',
                border: `1px solid ${COLORS.border}`,
                whiteSpace: 'pre',
              }}
            >
              {renderProgressiveCss(UGLY_CSS_A, 6)}
            </div>

            <div style={{ fontSize: 16, fontWeight: 600, color: COLORS.inkMuted }}>
              自创前缀 + 硬编码像素 + !important 强覆盖，难以维护
            </div>
          </div>

          {/* Card 2: Ugly handwritten CSS #2 */}
          <div
            style={{
              backgroundColor: COLORS.bgSurface,
              borderRadius: 24,
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: COLORS.shadowFloat,
              padding: '24px 26px',
              opacity: spring({ frame: Math.max(0, frame - 10), fps, config: SPRINGS.container }),
              transform: `translateY(${interpolate(spring({ frame: Math.max(0, frame - 10), fps, config: SPRINGS.container }), [0, 1], [28, 0])}px)`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: FONTS.mono, fontSize: 19, fontWeight: 800, color: COLORS.ink }}>
                plugin-b/panel.css
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#FFFFFF',
                  backgroundColor: COLORS.ink,
                  padding: '4px 10px',
                  borderRadius: 999,
                }}
              >
                手写 CSS · 各自造轮子
              </span>
            </div>

            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 15,
                lineHeight: 1.65,
                backgroundColor: COLORS.bgSubtle,
                borderRadius: 14,
                padding: '14px 16px',
                border: `1px solid ${COLORS.border}`,
                whiteSpace: 'pre',
              }}
            >
              {renderProgressiveCss(UGLY_CSS_B, 14)}
            </div>

            <div style={{ fontSize: 16, fontWeight: 600, color: COLORS.inkMuted }}>
              深层选择器耦合 DOM，换个插件又要重写一遍布局与色值
            </div>
          </div>

          {/* Card 3: Duplicate Tailwind bundles */}
          <div
            style={{
              backgroundColor: COLORS.bgSurface,
              borderRadius: 24,
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: COLORS.shadowFloat,
              padding: '24px 26px',
              opacity: spring({ frame: Math.max(0, frame - 16), fps, config: SPRINGS.container }),
              transform: `translateY(${interpolate(spring({ frame: Math.max(0, frame - 16), fps, config: SPRINGS.container }), [0, 1], [28, 0])}px)`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 20, fontWeight: 800, color: COLORS.ink }}>
                各自打包 Tailwind
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 700,
                  color: '#FFFFFF',
                  backgroundColor: COLORS.ink,
                  padding: '4px 10px',
                  borderRadius: 999,
                }}
              >
                重复编译 ×N
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {['<style data-plugin="plugin-c">', '<style data-plugin="plugin-d">'].map((tag, rowIdx) => {
                const rowP = spring({
                  frame: Math.max(0, frame - 22 - rowIdx * 12),
                  fps,
                  config: SPRINGS.snappy,
                })
                return (
                  <div
                    key={tag}
                    style={{
                      opacity: rowP,
                      transform: `translateY(${interpolate(rowP, [0, 1], [10, 0])}px)`,
                      backgroundColor: COLORS.bgSubtle,
                      borderRadius: 12,
                      padding: '10px 12px',
                      border: `1px solid ${COLORS.border}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontFamily: FONTS.mono, fontSize: 13, color: COLORS.inkMuted }}>
                      {tag}
                    </span>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {['.flex', '.gap-2', '.w-full'].map((tok, tokIdx) => {
                        const tokP = spring({
                          frame: Math.max(0, frame - 28 - rowIdx * 12 - tokIdx * 4),
                          fps,
                          config: SPRINGS.snappy,
                        })
                        return (
                          <span
                            key={tok}
                            style={{
                              opacity: tokP,
                              transform: `scale(${interpolate(tokP, [0, 1], [0.85, 1])})`,
                              fontFamily: FONTS.mono,
                              fontSize: 14,
                              fontWeight: 700,
                              padding: '3px 10px',
                              borderRadius: 8,
                              backgroundColor: COLORS.ink,
                              color: '#FFFFFF',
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

            <div style={{ fontSize: 16, fontWeight: 600, color: COLORS.inkMuted }}>
              整份 Tailwind 塞进各插件包，同一页面重复编译加载 N 次
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 16,
              padding: '13px 26px',
              borderRadius: 16,
              backgroundColor: COLORS.bgSurface,
              border: `1.5px solid ${COLORS.borderStrong}`,
              boxShadow: COLORS.shadowSubtle,
              fontSize: 21,
              fontWeight: 700,
              color: COLORS.ink,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 17,
                padding: '4px 14px',
                borderRadius: 999,
                backgroundColor: COLORS.ink,
                color: '#FFFFFF',
              }}
            >
              两难困境
            </span>
            <span>手写 CSS 难维护互不通用 · 各自打包 Tailwind 又重复加载 N 份</span>
          </div>
        </div>
      </AbsoluteFill>

      <AbsoluteFill
        style={{
          padding: `100px ${SAFE_MARGIN.x}px 124px`,
          opacity: phase2Opacity,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 1480,
            backgroundColor: COLORS.bgSurface,
            borderRadius: 32,
            border: `2px solid ${COLORS.cyanBorder}`,
            boxShadow: COLORS.shadowFloat,
            padding: '56px 72px',
            transform: `translateY(${interpolate(revealSpring, [0, 1], [30, 0])}px) scale(${interpolate(revealSpring, [0, 1], [0.95, 1])})`,
            display: 'flex',
            flexDirection: 'column',
            gap: 30,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <div
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 22,
                  backgroundColor: COLORS.bgSubtle,
                  border: `1.5px solid ${COLORS.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <DshLogo size={58} />
              </div>

              <span style={{ fontFamily: FONTS.mono, fontSize: 32, color: COLORS.inkMuted }}>
                ×
              </span>

              <div
                style={{
                  width: 92,
                  height: 92,
                  borderRadius: 24,
                  backgroundColor: COLORS.cyanSoft,
                  border: `2px solid ${COLORS.cyan}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <TaiwindLogo size={68} />
              </div>
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 20px',
                borderRadius: 999,
                backgroundColor: COLORS.cyanSoft,
                border: `1.5px solid ${COLORS.cyanBorder}`,
                color: COLORS.cyanInk,
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  backgroundColor: COLORS.cyan,
                }}
              />
              SHARED STYLESHEET ACTIVE
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 20,
              opacity: titleReveal,
              transform: `translateY(${interpolate(titleReveal, [0, 1], [14, 0])}px)`,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 80,
                fontWeight: 900,
                letterSpacing: '-0.03em',
                color: COLORS.ink,
              }}
            >
              {PRODUCT.name}
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 26,
                fontWeight: 800,
                padding: '7px 20px',
                borderRadius: 999,
                backgroundColor: COLORS.cyanSoft,
                border: `1.5px solid ${COLORS.cyanBorder}`,
                color: COLORS.cyanInk,
              }}
            >
              {PRODUCT.version}
            </span>
          </div>

          <div
            style={{
              fontSize: 38,
              fontWeight: 800,
              color: COLORS.ink,
              lineHeight: 1.3,
              opacity: taglineReveal,
              transform: `translateY(${interpolate(taglineReveal, [0, 1], [12, 0])}px)`,
            }}
          >
            {PRODUCT.tagline}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
            {[PRODUCT.tailwindVersion, '宿主统一收集编译去重', '事件驱动 · 零轮询', PRODUCT.license].map(
              (chip, idx) => {
                const chipP = spring({
                  frame: Math.max(0, revealLocal - 20 - idx * 6),
                  fps,
                  config: SPRINGS.snappy,
                })
                return (
                  <span
                    key={chip}
                    style={{
                      opacity: chipP,
                      transform: `translateY(${interpolate(chipP, [0, 1], [10, 0])}px)`,
                      fontSize: 20,
                      fontWeight: 700,
                      padding: '10px 20px',
                      borderRadius: 12,
                      backgroundColor: idx === 0 ? COLORS.cyanSoft : COLORS.bgSubtle,
                      border: `1.5px solid ${idx === 0 ? COLORS.cyanBorder : COLORS.border}`,
                      color: idx === 0 ? COLORS.cyanInk : COLORS.inkSecondary,
                    }}
                  >
                    {chip}
                  </span>
                )
              },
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
