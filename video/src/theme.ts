export const VIDEO_WIDTH = 1920
export const VIDEO_HEIGHT = 1080
export const VIDEO_FPS = 30

export const TRANSITION_FRAMES = 15

export const SCENE_DURATIONS = {
  hook: 225,
  architecture: 255,
  gallery: 345,
  bridge: 240,
  aiTailwind: 285,
  features: 225,
  quickstart: 270,
  ecosystem: 165,
  outro: 150,
} as const

export const TOTAL_DURATION_FRAMES =
  SCENE_DURATIONS.hook +
  SCENE_DURATIONS.architecture +
  SCENE_DURATIONS.gallery +
  SCENE_DURATIONS.bridge +
  SCENE_DURATIONS.aiTailwind +
  SCENE_DURATIONS.features +
  SCENE_DURATIONS.quickstart +
  SCENE_DURATIONS.ecosystem +
  SCENE_DURATIONS.outro -
  TRANSITION_FRAMES * 8

export const SPRINGS = {
  snappy: { damping: 18, stiffness: 260, mass: 0.7 },
  container: { damping: 16, stiffness: 160, mass: 0.85 },
  headline: { damping: 24, stiffness: 120, mass: 0.95 },
  trailing: { damping: 22, stiffness: 120, mass: 1.05 },
} as const

export const COLORS = {
  bgStage: 'var(--color-gray-50)',
  bgSurface: 'var(--color-white)',
  bgSubtle: 'var(--color-gray-100)',
  bgMuted: 'var(--color-gray-200)',
  bgCode: 'var(--color-white)',
  bgCodeBar: 'var(--color-gray-50)',
  ink: 'var(--color-gray-950)',
  inkSecondary: 'var(--color-gray-700)',
  inkMuted: 'var(--color-gray-500)',
  inkFaint: 'var(--color-gray-400)',
  border: 'var(--color-gray-200)',
  borderStrong: 'var(--color-gray-300)',
  cyan: 'var(--color-sky-500)',
  cyanInk: 'var(--color-sky-700)',
  cyanSoft: 'var(--color-sky-50)',
  cyanBorder: 'var(--color-sky-200)',
  shadowFloat:
    '0 20px 60px color-mix(in oklab, var(--color-gray-950) 8%, transparent), 0 2px 8px color-mix(in oklab, var(--color-gray-950) 4%, transparent)',
  shadowSubtle: '0 8px 24px color-mix(in oklab, var(--color-gray-950) 5%, transparent)',
} as const

export const FONTS = {
  sans: 'var(--font-sans)',
  mono: 'var(--font-mono)',
} as const

export const SAFE_MARGIN = {
  x: 96,
  top: 56,
  bottom: 64,
} as const
