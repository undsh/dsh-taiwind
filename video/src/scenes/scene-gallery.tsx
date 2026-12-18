import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { SceneBackdrop } from '../components/backdrop'
import { CHAPTERS } from '../copy'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'
import { ClaimableBalance } from '../components/shadcn-home/cards/claimable-balance'
import { ContributionHistory } from '../components/shadcn-home/cards/contribution-history'
import { NewMilestone } from '../components/shadcn-home/cards/new-milestone'
import { NotificationSettings } from '../components/shadcn-home/cards/notification-settings'
import { QrConnect } from '../components/shadcn-home/cards/qr-connect'
import { FileTreeDemo } from '../components/shadcn-ai/demos/file-tree-demo'
import { MessageDemo } from '../components/shadcn-ai/demos/message-demo'
import { SuggestionDemo } from '../components/shadcn-ai/demos/suggestion-demo'
import { AlertDemo } from '../components/heroui-demos/alert-demo'
import { SelectDemo } from '../components/heroui-demos/select-demo'
import { SliderDemo } from '../components/heroui-demos/slider-demo'
import { TabsDemo1 } from '../components/heroui-demos/tabs-1-demo'
import { UIComponentsDemo } from '../components/heroui-demos/ui-components-demo'
import { ProInboxCard, ProPipelineKpis, ProRevenueExpenses } from '../components/heroui-pro/DashboardReplicas'

const CARD_WIDTH = 460
const CARD_HEIGHT = 350
const CARD_GAP = 22
const STRIDE = CARD_WIDTH + CARD_GAP
const TOP_COUNT = 8
const BOTTOM_COUNT = 8
const TOP_TRACK_WIDTH = TOP_COUNT * STRIDE
const BOTTOM_TRACK_WIDTH = BOTTOM_COUNT * STRIDE
const SCROLL_SPEED_PX_PER_FRAME = 4.8

interface GallerySlotProps {
  label: string
  theme?: string
  width?: number
  scale?: number
  children: React.ReactNode
}

const GallerySlot: React.FC<GallerySlotProps> = ({ theme, width = CARD_WIDTH, scale = 1, children }) => (
  <div
    style={{
      width: CARD_WIDTH,
      flexShrink: 0,
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: 'transparent',
    }}
  >
    <div
      style={{
        height: CARD_HEIGHT,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10px 10px',
        boxSizing: 'border-box',
        backgroundColor: 'transparent',
        overflow: 'hidden',
      }}
    >
      <div
        className={theme}
        style={{
          width,
          flexShrink: 0,
          transform: scale === 1 ? undefined : `scale(${scale})`,
          transformOrigin: 'center center',
        }}
      >
        {children}
      </div>
    </div>
  </div>
)

const DemoCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <div className={`flex w-full items-center justify-center rounded-2xl border border-gray-200 bg-white p-5 shadow-sm ${className ?? ''}`}>
    {children}
  </div>
)

export const SceneGallery: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const headerSpring = spring({ frame, fps, config: SPRINGS.headline })
  const marqueeSpring = spring({ frame: Math.max(0, frame - 6), fps, config: SPRINGS.container })

  const topOffset = -((frame * SCROLL_SPEED_PX_PER_FRAME) % TOP_TRACK_WIDTH)
  const bottomOffset = -BOTTOM_TRACK_WIDTH + ((frame * SCROLL_SPEED_PX_PER_FRAME) % BOTTOM_TRACK_WIDTH)

  const renderShadcnRow = (copyKey: string) => (
    <div key={copyKey} style={{ display: 'flex', gap: CARD_GAP, flexShrink: 0 }}>
      <GallerySlot theme="shadcn-official" label="shadcn/ui 首页 · Contribution History" width={500} scale={0.68}>
        <ContributionHistory />
      </GallerySlot>
      <GallerySlot theme="shadcn-official" label="shadcn/ui 首页 · Claimable Balance" width={430} scale={0.88}>
        <ClaimableBalance />
      </GallerySlot>
      <GallerySlot theme="shadcn-official" label="shadcn/ui AI Elements · Message" width={400}>
        <DemoCard>
          <MessageDemo />
        </DemoCard>
      </GallerySlot>
      <GallerySlot theme="shadcn-official" label="shadcn/ui AI Elements · File Tree" width={360}>
        <DemoCard>
          <FileTreeDemo />
        </DemoCard>
      </GallerySlot>
      <GallerySlot theme="shadcn-official" label="shadcn/ui AI Elements · Suggestion" width={430} scale={0.95}>
        <DemoCard>
          <SuggestionDemo />
        </DemoCard>
      </GallerySlot>
      <GallerySlot theme="shadcn-official" label="shadcn/ui 首页 · New Milestone" width={430} scale={0.86}>
        <NewMilestone />
      </GallerySlot>
      <GallerySlot theme="shadcn-official" label="shadcn/ui 首页 · Notifications" width={430} scale={0.80}>
        <NotificationSettings />
      </GallerySlot>
      <GallerySlot theme="shadcn-official" label="shadcn/ui 首页 · QR Connect" width={400} scale={0.84}>
        <QrConnect />
      </GallerySlot>
    </div>
  )

  const renderHeroRow = (copyKey: string) => (
    <div key={copyKey} style={{ display: 'flex', gap: CARD_GAP, flexShrink: 0 }}>
      <GallerySlot label="HeroUI Pro 风复刻 · Pipeline KPIs (recharts)" width={440}>
        <ProPipelineKpis />
      </GallerySlot>
      <GallerySlot label="HeroUI Themes · UI Components" width={400}>
        <DemoCard>
          <UIComponentsDemo />
        </DemoCard>
      </GallerySlot>
      <GallerySlot label="HeroUI Themes · Tabs" width={340}>
        <DemoCard>
          <TabsDemo1 />
        </DemoCard>
      </GallerySlot>
      <GallerySlot label="HeroUI Pro 风复刻 · Dashboard Inbox" width={430}>
        <ProInboxCard />
      </GallerySlot>
      <GallerySlot label="HeroUI Pro 风复刻 · Revenue & Expenses" width={430}>
        <ProRevenueExpenses />
      </GallerySlot>
      <GallerySlot label="HeroUI Themes · Select" width={360}>
        <DemoCard>
          <SelectDemo />
        </DemoCard>
      </GallerySlot>
      <GallerySlot label="HeroUI Themes · Alert" width={440}>
        <DemoCard>
          <AlertDemo />
        </DemoCard>
      </GallerySlot>
      <GallerySlot label="HeroUI Themes · Slider" width={360}>
        <DemoCard>
          <SliderDemo />
        </DemoCard>
      </GallerySlot>
    </div>
  )

  return (
    <SceneBackdrop
      chapterLabel={CHAPTERS[2].label}
      stepIndex={2}
      takeaway="shadcn 官方首页案例 · AI Elements · HeroUI Themes 官方示例与 Pro 仪表盘复刻"
    >
      <AbsoluteFill
        style={{
          padding: '72px 0 82px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div
          style={{
            padding: `0 ${SAFE_MARGIN.x}px`,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            opacity: headerSpring,
            transform: `translateY(${interpolate(headerSpring, [0, 1], [14, 0])}px)`,
          }}
        >
          <div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 13,
                fontWeight: 700,
                color: COLORS.cyanInk,
                letterSpacing: '0.08em',
                marginBottom: 3,
              }}
            >
              READY-MADE COMPONENT GALLERY · OFFICIAL EXAMPLES
            </div>
            <div
              style={{
                fontSize: 44,
                fontWeight: 900,
                color: COLORS.ink,
                letterSpacing: '-0.03em',
                lineHeight: 1.1,
              }}
            >
              官方现成组件案例，原生样式拿来即用
            </div>
          </div>

          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 14,
              fontWeight: 700,
              color: COLORS.cyanInk,
              backgroundColor: COLORS.cyanSoft,
              border: `1.5px solid ${COLORS.cyanBorder}`,
              borderRadius: 999,
              padding: '6px 16px',
            }}
          >
            16 个真实 DOM 实例 · 官方源码
          </span>
        </div>

        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-evenly',
            gap: 8,
            opacity: marqueeSpring,
            overflow: 'hidden',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div
              style={{
                padding: `0 ${SAFE_MARGIN.x}px`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 800, color: COLORS.ink }}>
                ← shadcn/ui 官方首页卡片 + AI Elements 官方示例（源码来自 shadcn-ui/ui apps/v4）
              </span>
            </div>

            <div style={{ width: '100%', overflow: 'hidden', padding: '4px 0' }}>
              <div
                style={{
                  display: 'flex',
                  gap: CARD_GAP,
                  width: TOP_TRACK_WIDTH * 2,
                  transform: `translate3d(${topOffset}px, 0, 0)`,
                }}
              >
                {renderShadcnRow('top-a')}
                {renderShadcnRow('top-b')}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div
              style={{
                padding: `0 ${SAFE_MARGIN.x}px`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontFamily: FONTS.mono, fontSize: 14, fontWeight: 800, color: COLORS.ink }}>
                → HeroUI Themes 页官方示例 + Pro Dashboard 模板风格复刻（recharts 图表）
              </span>
            </div>

            <div style={{ width: '100%', overflow: 'hidden', padding: '4px 0' }}>
              <div
                style={{
                  display: 'flex',
                  gap: CARD_GAP,
                  width: BOTTOM_TRACK_WIDTH * 2,
                  transform: `translate3d(${bottomOffset}px, 0, 0)`,
                }}
              >
                {renderHeroRow('bot-a')}
                {renderHeroRow('bot-b')}
              </div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </SceneBackdrop>
  )
}
