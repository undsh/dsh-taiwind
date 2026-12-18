import { interpolate } from 'remotion'
import { COLORS, FONTS } from '../theme'

interface CodeWindowProps {
  title: string
  badge?: string
  lines: readonly string[]
  highlightLines?: readonly number[]
  fontSize?: number
  minHeight?: number
  revealFrame?: number
  framesPerLine?: number
}

const renderHighlightedLine = (line: string) => {
  if (!line.trim()) {
    return '\u00A0'
  }
  if (line.trim().startsWith('@')) {
    const match = line.match(/^(\s*)(@[a-z-]+)(.*)$/)
    if (match) {
      return (
        <>
          <span>{match[1]}</span>
          <span style={{ color: COLORS.cyanInk, fontWeight: 800 }}>{match[2]}</span>
          <span style={{ color: COLORS.ink, fontWeight: 600 }}>{match[3]}</span>
        </>
      )
    }
  }
  if (line.includes(':')) {
    const idx = line.indexOf(':')
    const left = line.slice(0, idx)
    const right = line.slice(idx)
    return (
      <>
        <span style={{ color: COLORS.cyanInk, fontWeight: 700 }}>{left}</span>
        <span style={{ color: COLORS.ink }}>{right}</span>
      </>
    )
  }
  return <span style={{ color: COLORS.ink }}>{line}</span>
}

export const CodeWindow: React.FC<CodeWindowProps> = ({
  title,
  badge,
  lines,
  highlightLines = [],
  fontSize = 24,
  minHeight,
  revealFrame,
  framesPerLine = 5,
}) => {
  const highlightSet = new Set(highlightLines)

  return (
    <div
      style={{
        backgroundColor: COLORS.bgCode,
        borderRadius: 24,
        border: `1.5px solid ${COLORS.border}`,
        boxShadow: COLORS.shadowFloat,
        overflow: 'hidden',
        minHeight,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          padding: '14px 24px',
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
              fontSize: 18,
              fontWeight: 700,
              color: COLORS.ink,
            }}
          >
            {title}
          </span>
        </div>

        {badge && (
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 14,
              fontWeight: 700,
              color: COLORS.cyanInk,
              backgroundColor: COLORS.cyanSoft,
              border: `1.5px solid ${COLORS.cyanBorder}`,
              borderRadius: 999,
              padding: '4px 12px',
            }}
          >
            {badge}
          </span>
        )}
      </div>

      <div style={{ padding: '20px 0', flex: 1 }}>
        {lines.map((line, index) => {
          const isHighlighted = highlightSet.has(index)
          const lineStart = index * framesPerLine
          const lineProgress =
            revealFrame === undefined
              ? 1
              : interpolate(revealFrame, [lineStart, lineStart + framesPerLine + 2], [0, 1], {
                  extrapolateLeft: 'clamp',
                  extrapolateRight: 'clamp',
                })
          const showHighlight = isHighlighted && lineProgress > 0.7

          return (
            <div
              key={index}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '5px 26px',
                backgroundColor: showHighlight ? COLORS.cyanSoft : 'transparent',
                borderLeft: showHighlight
                  ? `3.5px solid ${COLORS.cyan}`
                  : '3.5px solid transparent',
                fontFamily: FONTS.mono,
                fontSize,
                lineHeight: 1.56,
                opacity: lineProgress,
                transform: `translateY(${interpolate(lineProgress, [0, 1], [8, 0])}px)`,
              }}
            >
              <span
                style={{
                  width: 40,
                  color: showHighlight ? COLORS.cyanInk : COLORS.inkFaint,
                  userSelect: 'none',
                  fontSize: Math.max(16, fontSize - 6),
                  fontWeight: 600,
                }}
              >
                {index + 1}
              </span>
              <span style={{ whiteSpace: 'pre' }}>{renderHighlightedLine(line)}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
