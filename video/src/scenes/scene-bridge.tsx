import { Bell, Check, RefreshCw, Terminal } from 'lucide-react'
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { SceneBackdrop } from '../components/backdrop'
import { DshLogo } from '../components/brand-icons'
import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert'
import { Avatar, AvatarFallback } from '../components/ui/avatar'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '../components/ui/card'
import { Progress } from '../components/ui/progress'
import { Separator } from '../components/ui/separator'
import { Switch } from '../components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { CHAPTERS } from '../copy'
import { COLORS, FONTS, SAFE_MARGIN, SPRINGS } from '../theme'

const PICKED_COMPONENTS = [
  { name: 'Card + Button', lib: 'shadcn/ui', slot: '操作卡片区', enterAt: 14 },
  { name: 'Tabs + Avatar', lib: 'shadcn/ui + Radix', slot: '视图切换区', enterAt: 44 },
  { name: 'Alert + Progress', lib: 'shadcn/ui', slot: '状态与进度区', enterAt: 74 },
  { name: 'Notification Switch', lib: 'shadcn/ui + Radix', slot: '交互开关区', enterAt: 104 },
] as const

export const SceneBridge: React.FC = () => {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const headerSpring = spring({ frame, fps, config: SPRINGS.headline })
  const pluginWinSpring = spring({ frame: Math.max(0, frame - 6), fps, config: SPRINGS.container })
  const noteSpring = spring({ frame: Math.max(0, frame - 126), fps, config: SPRINGS.container })

  const pluginTab = frame < 152 ? 'overview' : 'activity'
  const pluginSwitchOn = frame >= 136
  const progressVal = Math.round(
    interpolate(frame, [80, 215], [38, 92], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  )

  const slotReveal = (idx: number) =>
    spring({
      frame: Math.max(0, frame - (PICKED_COMPONENTS[idx].enterAt + 8)),
      fps,
      config: SPRINGS.snappy,
    })

  const slotFlash = (idx: number) => {
    const start = PICKED_COMPONENTS[idx].enterAt + 8
    return interpolate(frame, [start, start + 10, start + 30], [0, 1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    })
  }

  return (
    <SceneBackdrop
      chapterLabel={CHAPTERS[3].label}
      stepIndex={3}
      takeaway="挑好开源现成组件直接装进你的 DSH 插件，轻松拥有丰富好看的界面体验"
    >
      <AbsoluteFill
        style={{
          padding: `90px ${SAFE_MARGIN.x}px 104px`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 16,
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
              KIT-OF-PARTS ASSEMBLY · READY-MADE UI INSIDE DSH
            </div>
            <div
              style={{
                fontSize: 48,
                fontWeight: 900,
                color: COLORS.ink,
                letterSpacing: '-0.03em',
                lineHeight: 1.12,
              }}
            >
              挑好组件，像积木一样装进你的 DSH 插件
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
              padding: '7px 16px',
            }}
          >
            真实 DOM 装配效果 · 开箱即得丰富交互
          </span>
        </div>

        {/* Left compact pick-list + Right hero "我的 DSH 插件" live assembled window */}
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: '350px 1fr',
            gap: 28,
            alignItems: 'stretch',
          }}
        >
          {/* Left: Picked components rail */}
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {PICKED_COMPONENTS.map((item, idx) => {
                const s = spring({
                  frame: Math.max(0, frame - item.enterAt),
                  fps,
                  config: SPRINGS.container,
                })
                const installed = frame >= item.enterAt + 12
                return (
                  <div
                    key={item.name}
                    style={{
                      opacity: s,
                      transform: `translateX(${interpolate(s, [0, 1], [-20, 0])}px)`,
                      backgroundColor: installed ? COLORS.bgSurface : COLORS.bgSubtle,
                      borderRadius: 18,
                      border: `1.5px solid ${installed ? COLORS.cyanBorder : COLORS.border}`,
                      boxShadow: installed ? COLORS.shadowSubtle : 'none',
                      padding: '15px 18px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 18, fontWeight: 800, color: COLORS.ink }}>{item.name}</span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontFamily: FONTS.mono,
                          fontSize: 12,
                          fontWeight: 700,
                          color: installed ? COLORS.cyanInk : COLORS.inkMuted,
                          backgroundColor: installed ? COLORS.cyanSoft : COLORS.bgSurface,
                          padding: '3px 9px',
                          borderRadius: 999,
                        }}
                      >
                        {installed && <Check size={12} color={COLORS.cyan} />}
                        {installed ? '已装配' : '待装配'}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: FONTS.mono, fontSize: 12, fontWeight: 600, color: COLORS.inkMuted }}>
                        {item.lib}
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: COLORS.cyanInk }}>
                        → {item.slot}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            <div
              style={{
                borderRadius: 16,
                backgroundColor: COLORS.cyanSoft,
                border: `1.5px solid ${COLORS.cyanBorder}`,
                padding: '13px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              <span style={{ fontFamily: FONTS.mono, fontSize: 12, fontWeight: 800, color: COLORS.cyanInk }}>
                PLUGIN INTEGRATION
              </span>
              <span style={{ fontSize: 15, fontWeight: 700, color: COLORS.ink }}>
                仅需随行声明 cordis.patch.yml，组件类名立即可用
              </span>
            </div>
          </div>

          {/* Right: Spacious Hero "我的 DSH 插件" Window (densely filled cards, zero empty voids) */}
          <div
            style={{
              opacity: pluginWinSpring,
              transform: `translateY(${interpolate(pluginWinSpring, [0, 1], [18, 0])}px)`,
              backgroundColor: COLORS.bgSurface,
              borderRadius: 26,
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: COLORS.shadowFloat,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderBottom: `1.5px solid ${COLORS.border}`,
                backgroundColor: COLORS.bgCodeBar,
                padding: '13px 24px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 9,
                    border: `1px solid ${COLORS.border}`,
                    backgroundColor: COLORS.bgSurface,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <DshLogo size={22} />
                </div>
                <span style={{ fontSize: 19, fontWeight: 800, color: COLORS.ink }}>我的 DSH 插件</span>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 12,
                    fontWeight: 700,
                    color: COLORS.cyanInk,
                    backgroundColor: COLORS.cyanSoft,
                    border: `1px solid ${COLORS.cyanBorder}`,
                    borderRadius: 999,
                    padding: '3px 12px',
                  }}
                >
                  4 组现成组件已就位
                </span>
              </div>
              <span style={{ fontFamily: FONTS.mono, fontSize: 13, fontWeight: 700, color: COLORS.inkMuted }}>
                Real DOM · shadcn/ui + Radix
              </span>
            </div>

            <div
              className="shadcn-theme"
              style={{
                flex: 1,
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gridTemplateRows: '1.08fr 0.92fr',
                gap: 18,
                padding: 20,
                backgroundColor: 'var(--color-white)',
              }}
            >
              {/* Slot 1: Card + Button (filled with clean metadata rows) */}
              <div
                style={{
                  opacity: slotReveal(0),
                  transform: `scale(${interpolate(slotReveal(0), [0, 1], [0.92, 1])})`,
                  borderRadius: 14,
                  boxShadow:
                    slotFlash(0) > 0.05
                      ? `0 0 0 3px rgba(14, 165, 233, ${slotFlash(0) * 0.55})`
                      : 'none',
                }}
              >
                <Card className="h-full justify-between py-4 gap-3">
                  <CardHeader className="px-5">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Deploy Plugin</CardTitle>
                      <Badge variant="secondary">v0.4.1</Badge>
                    </div>
                    <CardDescription className="text-xs">
                      Ready-made shadcn/ui card assembled inside a DSH plugin view.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="px-5 space-y-2">
                    <div className="flex items-center justify-between rounded-lg border bg-white px-3.5 py-2 text-xs">
                      <span className="text-muted-foreground">Target Runtime</span>
                      <span className="font-mono font-semibold text-foreground">DSH Plugin Slot</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border bg-white px-3.5 py-2 text-xs">
                      <span className="text-muted-foreground">Stylesheet</span>
                      <span className="font-mono font-semibold text-foreground">Shared Tailwind 4.3.3</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border bg-white px-3.5 py-2 text-xs">
                      <span className="text-muted-foreground">Sync Mode</span>
                      <span className="font-mono font-semibold text-foreground">Event-Driven · ETag 304</span>
                    </div>
                  </CardContent>
                  <CardFooter className="justify-between px-5">
                    <Button variant="outline" size="sm">Cancel</Button>
                    <Button size="sm">Deploy</Button>
                  </CardFooter>
                </Card>
              </div>

              {/* Slot 2: Tabs + 2-member Team List / Sync Progress */}
              <div
                style={{
                  opacity: slotReveal(1),
                  transform: `scale(${interpolate(slotReveal(1), [0, 1], [0.92, 1])})`,
                  borderRadius: 14,
                  boxShadow:
                    slotFlash(1) > 0.05
                      ? `0 0 0 3px rgba(14, 165, 233, ${slotFlash(1) * 0.55})`
                      : 'none',
                }}
              >
                <Tabs value={pluginTab} className="w-full h-full flex flex-col gap-2.5">
                  <TabsList className="grid w-full grid-cols-2 h-10">
                    <TabsTrigger value="overview" className="text-sm">Overview</TabsTrigger>
                    <TabsTrigger value="activity" className="text-sm">Activity</TabsTrigger>
                  </TabsList>
                  <TabsContent value="overview" className="flex-1 mt-0">
                    <Card className="h-full justify-center py-4 gap-3">
                      <CardHeader className="px-5">
                        <CardTitle className="text-base">Team Access</CardTitle>
                      </CardHeader>
                      <CardContent className="px-5 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9"><AvatarFallback>SD</AvatarFallback></Avatar>
                            <div>
                              <p className="text-sm font-semibold leading-none">Sofia Davis</p>
                              <p className="text-xs text-muted-foreground mt-0.5">sofia@example.com</p>
                            </div>
                          </div>
                          <Badge variant="outline">Owner</Badge>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Avatar className="size-9"><AvatarFallback>JL</AvatarFallback></Avatar>
                            <div>
                              <p className="text-sm font-semibold leading-none">Jackson Lee</p>
                              <p className="text-xs text-muted-foreground mt-0.5">jackson@example.com</p>
                            </div>
                          </div>
                          <Badge variant="secondary">Member</Badge>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                  <TabsContent value="activity" className="flex-1 mt-0">
                    <Card className="h-full justify-between py-4 gap-3">
                      <CardHeader className="px-5">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Workspace Sync</CardTitle>
                          <span className="font-mono text-sm font-bold">{progressVal}%</span>
                        </div>
                        <CardDescription className="text-xs">
                          Live frame-driven Tabs &amp; Progress state
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="px-5 space-y-3">
                        <Progress value={progressVal} className="h-2.5" />
                        <div className="flex items-center justify-between rounded-lg border bg-white px-3 py-1.5 text-xs">
                          <span className="text-muted-foreground">ETag Cache</span>
                          <span className="font-mono font-semibold">304 Not Modified</span>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>
              </div>

              {/* Slot 3: Alert + Assets Sync (tightly stacked, zero blank void) */}
              <div
                style={{
                  opacity: slotReveal(2),
                  transform: `scale(${interpolate(slotReveal(2), [0, 1], [0.92, 1])})`,
                  borderRadius: 14,
                  boxShadow:
                    slotFlash(2) > 0.05
                      ? `0 0 0 3px rgba(14, 165, 233, ${slotFlash(2) * 0.55})`
                      : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                <Alert className="py-3.5 shadow-xs">
                  <Terminal />
                  <AlertTitle className="text-base">UI Components Mounted</AlertTitle>
                  <AlertDescription className="text-xs">
                    Accessible Radix behavior + unified Tailwind design tokens.
                  </AlertDescription>
                </Alert>
                <Card className="py-3.5 px-5 gap-2.5 flex-1 justify-center">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Assets Sync</span>
                    <span className="font-mono font-bold text-foreground">{progressVal}%</span>
                  </div>
                  <Progress value={progressVal} className="h-2" />
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>4 component blocks hydrated</span>
                    <span className="font-mono">0 duplicate rules</span>
                  </div>
                </Card>
              </div>

              {/* Slot 4: Switch Notification Card (2 clean rows, zero blank void) */}
              <div
                style={{
                  opacity: slotReveal(3),
                  transform: `scale(${interpolate(slotReveal(3), [0, 1], [0.92, 1])})`,
                  borderRadius: 14,
                  boxShadow:
                    slotFlash(3) > 0.05
                      ? `0 0 0 3px rgba(14, 165, 233, ${slotFlash(3) * 0.55})`
                      : 'none',
                }}
              >
                <Card className="h-full justify-center py-4">
                  <CardContent className="px-5 space-y-2.5">
                    <div className="flex items-center space-x-3.5 rounded-xl border px-4 py-3 bg-white">
                      <Bell className="size-4 text-muted-foreground shrink-0" />
                      <div className="flex-1 space-y-0.5">
                        <p className="text-sm font-semibold leading-none">Desktop Alerts</p>
                        <p className="text-xs text-muted-foreground">
                          {pluginSwitchOn ? 'Enabled · live notifications active' : 'Paused · toggle to activate'}
                        </p>
                      </div>
                      <Switch checked={pluginSwitchOn} />
                    </div>
                    <div className="flex items-center space-x-3.5 rounded-xl border px-4 py-3 bg-white">
                      <RefreshCw className="size-4 text-muted-foreground shrink-0" />
                      <div className="flex-1 space-y-0.5">
                        <p className="text-sm font-semibold leading-none">Hot Style Sync</p>
                        <p className="text-xs text-muted-foreground">Auto-update when plugin graph changes</p>
                      </div>
                      <Switch checked={true} />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom factual boundary note */}
        <div
          style={{
            opacity: noteSpring,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 18,
          }}
        >
          {[
            'Radix / Base UI / Headless UI / Ark UI 为无样式原语，行为由原语提供、样式由 Tailwind 赋予',
            'HeroUI v3 独立样式包示例（dsh-taiwind v0.4.1 暂不支持 npm CSS 导入与 @plugin）',
          ].map((note) => (
            <div
              key={note}
              style={{
                flex: 1,
                textAlign: 'center',
                padding: '9px 18px',
                borderRadius: 12,
                backgroundColor: COLORS.bgSurface,
                border: `1.5px solid ${COLORS.border}`,
                fontSize: 16,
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
