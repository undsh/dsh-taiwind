import { Check, FolderOpen, Terminal } from 'lucide-react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { SceneBackdrop } from '../components/backdrop'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Switch } from '../components/ui/switch'
import { CHAPTERS } from '../copy'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'

const MCP_CMD = 'npx shadcn@latest mcp init'

const CODE_LINES = [
  'import { cn } from "@/lib/utils"',
  '',
  'export function ActionBtn({ variant, className }) {',
  '  return (',
  '    <Button',
  '      variant={variant}',
  '      className={cn("bg-primary text-primary-foreground", className)}',
  '    />',
  '  )',
  '}',
] as const

const EVIDENCE_CARDS = [
  {
    badge: 'OPEN CODE',
    source: 'ui.shadcn.com/llms.txt',
    title: '组件就是源码，AI 直接读改组合',
    desc: 'shadcn/ui 官方自述 Open Source · Open Code · AI-Ready，源码落盘项目，非黑盒封装。',
  },
  {
    badge: 'SKILLS · MCP',
    source: 'shadcn MCP / SKILL.md',
    title: '语义类名 + cn()，自然语言检索安装',
    desc: '官方 MCP 支持 Browse → Search → Install；SKILL.md 约束语义类名与 cn() 合并，AI 改样式更可控。',
  },
  {
    badge: 'DSH-TAIWIND',
    source: '宿主共享编译去重',
    title: 'AI 写得越多，页面依然只编 1 份 CSS',
    desc: '多插件 AI 生成的 Tailwind 工具类由宿主统一收集编译去重，不必每个插件各自打包重复样式。',
  },
] as const

export const SceneAiTailwind: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const headerSpring = spring({ frame, fps, config: SPRINGS.headline })
  const leftSpring = spring({ frame: Math.max(0, frame - 6), fps, config: SPRINGS.container })
  const rightSpring = spring({ frame: Math.max(0, frame - 12), fps, config: SPRINGS.container })

  const typedChars = Math.floor(
    interpolate(frame, [6, 42], [0, MCP_CMD.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )
  const typedCmd = MCP_CMD.slice(0, typedChars)
  const caretOn = frame < 52 || Math.floor(frame / 12) % 2 === 0

  const mcpStage = frame < 48 ? 0 : frame < 76 ? 1 : frame < 104 ? 2 : 3
  const variantSecondary = frame >= 148
  const focusedCard = Math.min(2, Math.floor(Math.max(0, frame - 40) / 76))

  return (
    <SceneBackdrop
      chapterLabel={CHAPTERS[4].label}
      stepIndex={4}
      takeaway="Open Code 源码 + 官方 MCP / SKILL.md + dsh-taiwind 共享编译，让 AI 写插件 UI 更可控、不重复打包"
    >
      <AbsoluteFill
        className="shadcn-theme"
        style={{
          padding: `90px ${SAFE_MARGIN.x}px 104px`,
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
            transform: `translateY(${interpolate(headerSpring, [0, 1], [16, 0])}px)`,
          }}
        >
          <div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 14,
                fontWeight: 700,
                color: COLORS.cyanInk,
                letterSpacing: '0.08em',
                marginBottom: 4,
              }}
            >
              AI × TAILWIND ECOSYSTEM · FIRST-PARTY WORKFLOW
            </div>
            <div
              style={{
                fontSize: 54,
                fontWeight: 900,
                color: COLORS.ink,
                letterSpacing: '-0.03em',
                lineHeight: 1.12,
              }}
            >
              为什么？
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {['Open Code', 'llms.txt', 'SKILL.md', 'MCP'].map((tag, idx) => (
              <span
                key={tag}
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 800,
                  padding: '5px 13px',
                  borderRadius: 999,
                  backgroundColor: idx === 0 ? COLORS.cyanSoft : COLORS.bgSurface,
                  border: `1.5px solid ${idx === 0 ? COLORS.cyanBorder : COLORS.border}`,
                  color: idx === 0 ? COLORS.cyanInk : COLORS.inkSecondary,
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', flex: 1, gridTemplateColumns: '1.04fr 0.96fr', gap: 24 }}>
          {/* Left: Progressive Terminal MCP + Progressive IDE Open Code */}
          <div
            style={{
              opacity: leftSpring,
              transform: `translateX(${interpolate(leftSpring, [0, 1], [-20, 0])}px)`,
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
            }}
          >
            {/* Terminal window */}
            <div
              style={{
                backgroundColor: COLORS.bgSurface,
                borderRadius: 24,
                border: `1.5px solid ${COLORS.border}`,
                boxShadow: COLORS.shadowFloat,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: `1.5px solid ${COLORS.border}`,
                  backgroundColor: COLORS.bgCodeBar,
                  padding: '11px 20px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: FONTS.mono, fontSize: 13, fontWeight: 800, color: COLORS.ink }}>
                  <Terminal size={16} color={COLORS.cyan} />
                  <span>SHADCN MCP · NATURAL LANGUAGE REGISTRY</span>
                </div>
                <span style={{ fontFamily: FONTS.mono, fontSize: 12, fontWeight: 700, color: COLORS.cyanInk }}>
                  Browse → Search → Install
                </span>
              </div>

              <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 9, fontFamily: FONTS.mono, fontSize: 15, fontWeight: 700 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: COLORS.ink }}>
                  <span style={{ color: COLORS.cyan }}>$</span>
                  <span>{typedCmd}</span>
                  {typedChars < MCP_CMD.length && (
                    <span
                      style={{
                        display: 'inline-block',
                        width: 2.5,
                        height: 17,
                        backgroundColor: COLORS.cyan,
                        opacity: caretOn ? 1 : 0,
                      }}
                    />
                  )}
                </div>

                {[
                  { text: 'Browse Components · Search Across Registries', done: mcpStage >= 1, at: 46 },
                  { text: 'Install with Natural Language → button / card / tabs', done: mcpStage >= 2, at: 74 },
                  { text: 'Synced to src/components/ui/ (Open Code 源码可编辑)', done: mcpStage >= 3, at: 102 },
                ].map((row) => {
                  const rowOpacity = interpolate(frame, [row.at - 8, row.at + 4], [0.25, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                  return (
                    <div
                      key={row.text}
                      style={{
                        opacity: rowOpacity,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        borderRadius: 10,
                        padding: '7px 12px',
                        fontSize: 13,
                        backgroundColor: row.done ? COLORS.cyanSoft : COLORS.bgSubtle,
                        border: `1px solid ${row.done ? COLORS.cyanBorder : COLORS.border}`,
                        color: row.done ? COLORS.cyanInk : COLORS.inkFaint,
                      }}
                    >
                      <Check size={14} color={row.done ? COLORS.cyan : COLORS.borderStrong} />
                      <span>{row.text}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* IDE Open Code window with line-by-line progressive reveal */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: COLORS.bgSurface,
                borderRadius: 24,
                border: `1.5px solid ${COLORS.border}`,
                boxShadow: COLORS.shadowFloat,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: `1.5px solid ${COLORS.border}`,
                  backgroundColor: COLORS.bgCodeBar,
                  padding: '11px 20px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: FONTS.mono, fontSize: 13, fontWeight: 800, color: COLORS.ink }}>
                  <FolderOpen size={16} color={COLORS.cyan} />
                  <span>src/components/ui/button.tsx</span>
                </div>
                <span style={{ fontFamily: FONTS.mono, fontSize: 12, fontWeight: 700, color: COLORS.inkMuted }}>
                  cn() + semantic tokens
                </span>
              </div>

              <div style={{ flex: 1, padding: '14px 0', fontFamily: FONTS.mono, fontSize: 16, lineHeight: 1.62 }}>
                {CODE_LINES.map((line, idx) => {
                  const lineP = interpolate(frame, [24 + idx * 8, 34 + idx * 8], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  })
                  const highlighted = (idx === 6 && lineP > 0.7) || (idx === 5 && variantSecondary)
                  return (
                    <div
                      key={idx}
                      style={{
                        opacity: lineP,
                        transform: `translateY(${interpolate(lineP, [0, 1], [6, 0])}px)`,
                        display: 'flex',
                        padding: '2px 20px',
                        backgroundColor: highlighted ? COLORS.cyanSoft : 'transparent',
                        borderLeft: highlighted ? `4px solid ${COLORS.cyan}` : '4px solid transparent',
                        color: highlighted ? COLORS.cyanInk : COLORS.ink,
                      }}
                    >
                      <span style={{ width: 30, fontSize: 13, fontWeight: 700, color: COLORS.inkFaint }}>
                        {idx + 1}
                      </span>
                      <span style={{ whiteSpace: 'pre', fontWeight: 600 }}>{line || ' '}</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right: 3 staggered evidence cards + live shadcn Button/Switch preview */}
          <div
            style={{
              opacity: rightSpring,
              transform: `translateX(${interpolate(rightSpring, [0, 1], [20, 0])}px)`,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {EVIDENCE_CARDS.map((card, idx) => {
                const cardS = spring({
                  frame: Math.max(0, frame - 14 - idx * 14),
                  fps,
                  config: SPRINGS.container,
                })
                const isFocused = idx === focusedCard && frame >= 40
                return (
                  <div
                    key={card.badge}
                    style={{
                      opacity: cardS,
                      transform: `translateY(${interpolate(cardS, [0, 1], [16, 0])}px)`,
                      backgroundColor: COLORS.bgSurface,
                      borderRadius: 20,
                      border: `2px solid ${isFocused ? COLORS.cyan : COLORS.border}`,
                      boxShadow: isFocused ? COLORS.shadowFloat : COLORS.shadowSubtle,
                      padding: '18px 22px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 12,
                          fontWeight: 800,
                          padding: '3px 10px',
                          borderRadius: 999,
                          backgroundColor: isFocused ? COLORS.cyanSoft : COLORS.bgSubtle,
                          border: `1px solid ${isFocused ? COLORS.cyanBorder : COLORS.border}`,
                          color: isFocused ? COLORS.cyanInk : COLORS.inkMuted,
                        }}
                      >
                        {card.badge}
                      </span>
                      <span style={{ fontFamily: FONTS.mono, fontSize: 12, fontWeight: 600, color: COLORS.inkFaint }}>
                        {card.source}
                      </span>
                    </div>
                    <div style={{ marginTop: 8, fontSize: 21, fontWeight: 800, color: COLORS.ink }}>
                      {card.title}
                    </div>
                    <div style={{ marginTop: 5, fontSize: 15, fontWeight: 500, lineHeight: 1.5, color: COLORS.inkSecondary }}>
                      {card.desc}
                    </div>
                  </div>
                )
              })}
            </div>

            <div
              style={{
                backgroundColor: COLORS.bgSurface,
                borderRadius: 20,
                border: `1.5px solid ${COLORS.border}`,
                boxShadow: COLORS.shadowFloat,
                padding: '16px 22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Badge variant="secondary">shadcn/ui 内置变体</Badge>
                  <span style={{ fontFamily: FONTS.mono, fontSize: 12, fontWeight: 700, color: COLORS.inkMuted }}>
                    variant=&quot;{variantSecondary ? 'outline' : 'default'}&quot;
                  </span>
                </div>
                <span style={{ fontSize: 14, fontWeight: 700, color: COLORS.inkSecondary }}>
                  AI 优先调用内置变体，语义清晰且样式可控
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Switch checked={variantSecondary} />
                <Button variant={variantSecondary ? 'outline' : 'default'} size="sm">
                  {variantSecondary ? 'Outline' : 'Primary'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </SceneBackdrop>
  )
}
