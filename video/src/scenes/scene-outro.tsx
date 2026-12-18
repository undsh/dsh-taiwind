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
import { CHAPTERS, ECOSYSTEM_LABELS, PRODUCT } from '../copy'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'

const COPY_CLICK_FRAME = 72

export const SceneOutro: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const panelSpring = spring({ frame, fps, config: SPRINGS.headline })
  const copiedSpring = spring({
    frame: Math.max(0, frame - COPY_CLICK_FRAME),
    fps,
    config: SPRINGS.snappy,
  })

  const typedChars = Math.floor(
    interpolate(frame, [6, 38], [0, PRODUCT.npmInstall.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )
  const typedCommand = PRODUCT.npmInstall.slice(0, typedChars)
  const caretVisible = frame < 52 || Math.floor(frame / 12) % 2 === 0
  const isCopied = frame >= COPY_CLICK_FRAME

  const cursorMove = interpolate(frame, [42, 68], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  })
  const cursorVisible =
    interpolate(frame, [38, 46], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }) *
    interpolate(frame, [104, 118], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  const cursorX = interpolate(cursorMove, [0, 1], [1080, 1416])
  const cursorY = interpolate(cursorMove, [0, 1], [690, 520])
  const clickProgress = interpolate(frame, [COPY_CLICK_FRAME - 4, COPY_CLICK_FRAME + 16], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  return (
    <SceneBackdrop chapterLabel={CHAPTERS[8].label} stepIndex={8} showChrome={false}>
      <AbsoluteFill
        style={{
          padding: `72px ${SAFE_MARGIN.x}px`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            opacity: panelSpring,
            transform: `translateY(${interpolate(panelSpring, [0, 1], [16, 0])}px)`,
          }}
        >
          <div
            style={{
              width: 78,
              height: 78,
              borderRadius: 20,
              backgroundColor: COLORS.bgSurface,
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: COLORS.shadowSubtle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <DshLogo size={54} />
          </div>

          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: 22,
              backgroundColor: COLORS.cyanSoft,
              border: `2px solid ${COLORS.cyan}`,
              boxShadow: COLORS.shadowSubtle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TaiwindLogo size={66} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginLeft: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 64,
                  fontWeight: 900,
                  letterSpacing: '-0.03em',
                  color: COLORS.ink,
                  lineHeight: 1,
                }}
              >
                {PRODUCT.name}
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 22,
                  fontWeight: 800,
                  padding: '6px 18px',
                  borderRadius: 999,
                  backgroundColor: COLORS.cyanSoft,
                  border: `1.5px solid ${COLORS.cyanBorder}`,
                  color: COLORS.cyanInk,
                }}
              >
                {PRODUCT.version}
              </span>
            </div>
            <span style={{ fontSize: 29, fontWeight: 800, color: COLORS.inkSecondary }}>
              {PRODUCT.outroLine}
            </span>
          </div>
        </div>

        <div
          style={{
            width: 1180,
            backgroundColor: COLORS.bgSurface,
            borderRadius: 28,
            border: `1.5px solid ${COLORS.border}`,
            boxShadow: COLORS.shadowFloat,
            overflow: 'hidden',
            opacity: panelSpring,
            transform: `translateY(${interpolate(panelSpring, [0, 1], [22, 0])}px)`,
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
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 700,
                color: COLORS.inkMuted,
              }}
            >
              COMMAND PALETTE · INSTALL PACKAGE
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {['⌘', 'K'].map((keyCap) => (
                <span
                  key={keyCap}
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 14,
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: 7,
                    backgroundColor: COLORS.bgSurface,
                    border: `1px solid ${COLORS.borderStrong}`,
                    color: COLORS.inkSecondary,
                  }}
                >
                  {keyCap}
                </span>
              ))}
            </div>
          </div>

          <div
            style={{
              padding: '26px 34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
              borderBottom: `1.5px solid ${COLORS.border}`,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                fontFamily: FONTS.mono,
                fontSize: 34,
                fontWeight: 800,
                color: COLORS.ink,
              }}
            >
              <span style={{ color: COLORS.cyan }}>$</span>
              <span>{typedCommand}</span>
              <span
                style={{
                  display: 'inline-block',
                  width: 3,
                  height: 36,
                  backgroundColor: COLORS.cyan,
                  opacity: caretVisible ? 1 : 0,
                }}
              />
            </div>

            <div
              style={{
                padding: '12px 26px',
                borderRadius: 14,
                backgroundColor: isCopied ? COLORS.cyan : COLORS.cyanSoft,
                border: `2px solid ${COLORS.cyan}`,
                color: isCopied ? '#FFFFFF' : COLORS.cyanInk,
                fontSize: 20,
                fontWeight: 800,
                transform: `scale(${interpolate(copiedSpring, [0, 0.5, 1], [1, 0.94, 1])})`,
                flexShrink: 0,
              }}
            >
              {isCopied ? '已复制命令' : '复制命令'}
            </div>
          </div>

          <div
            style={{
              padding: '18px 34px',
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 16,
              backgroundColor: '#ffffff',
            }}
          >
            {[
              { label: 'GitHub 开源仓库', value: PRODUCT.repoSlug },
              { label: 'npm 安装简写', value: PRODUCT.npmShort },
              { label: '引擎与协议', value: `${PRODUCT.tailwindVersion} · ${PRODUCT.license}` },
            ].map((row, idx) => {
              const rowP = spring({
                frame: Math.max(0, frame - 16 - idx * 6),
                fps,
                config: SPRINGS.container,
              })
              return (
                <div
                  key={row.label}
                  style={{
                    opacity: rowP,
                    transform: `translateY(${interpolate(rowP, [0, 1], [10, 0])}px)`,
                    padding: '13px 18px',
                    borderRadius: 14,
                    backgroundColor: COLORS.bgSurface,
                    border: `1.5px solid ${COLORS.border}`,
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.inkMuted }}>
                    {row.label}
                  </div>
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 18,
                      fontWeight: 700,
                      color: COLORS.ink,
                      marginTop: 4,
                    }}
                  >
                    {row.value}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          {ECOSYSTEM_LABELS.map((item, idx) => {
            const pillP = spring({
              frame: Math.max(0, frame - 24 - idx * 4),
              fps,
              config: SPRINGS.snappy,
            })
            return (
              <span
                key={item.name}
                style={{
                  opacity: pillP,
                  transform: `translateY(${interpolate(pillP, [0, 1], [8, 0])}px)`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 16px',
                  borderRadius: 999,
                  backgroundColor: COLORS.bgSurface,
                  border: `1.5px solid ${COLORS.border}`,
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 700,
                  color: COLORS.ink,
                }}
              >
                <span>{item.name}</span>
                <span style={{ fontSize: 12, fontWeight: 600, color: COLORS.inkMuted }}>
                  {item.note}
                </span>
              </span>
            )
          })}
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
