import { Button as HeroButton, Chip } from '@heroui/react'
import { Bell } from 'lucide-react'
import { AbsoluteFill } from 'remotion'
import { DshLogo, TaiwindLogo } from '../components/brand-icons'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/card'
import { Switch } from '../components/ui/switch'
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs'
import { COVER_COPY, ECOSYSTEM_LABELS, PRODUCT } from '../copy'
import { useFontsReady } from '../hooks/use-fonts-ready'
import { COLORS, FONTS } from '../theme'

export const BilibiliCover: React.FC = () => {
  useFontsReady()

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgStage,
        fontFamily: FONTS.sans,
        color: COLORS.ink,
        overflow: 'hidden',
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: `
            radial-gradient(circle at 14% 16%, rgba(14, 165, 233, 0.13) 0%, transparent 45%),
            radial-gradient(circle at 86% 24%, rgba(14, 165, 233, 0.07) 0%, transparent 42%)
          `,
        }}
      />

      <AbsoluteFill
        style={{
          backgroundImage: 'radial-gradient(rgba(3, 7, 18, 0.085) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          opacity: 0.55,
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: '100%',
          height: '100%',
          padding: '70px 84px',
          display: 'grid',
          gridTemplateColumns: '1.08fr 0.92fr',
          gap: 50,
          alignItems: 'center',
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 18,
                backgroundColor: COLORS.bgSurface,
                border: `1.5px solid ${COLORS.border}`,
                boxShadow: COLORS.shadowSubtle,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <DshLogo size={48} />
            </div>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 18,
                backgroundColor: COLORS.cyanSoft,
                border: `2px solid ${COLORS.cyan}`,
                boxShadow: COLORS.shadowSubtle,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <TaiwindLogo size={50} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 34,
                    fontWeight: 900,
                    color: COLORS.ink,
                  }}
                >
                  {PRODUCT.name}
                </span>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 21,
                    fontWeight: 800,
                    padding: '4px 16px',
                    borderRadius: 999,
                    backgroundColor: COLORS.cyanSoft,
                    border: `1.5px solid ${COLORS.cyanBorder}`,
                    color: COLORS.cyanInk,
                  }}
                >
                  {PRODUCT.version}
                </span>
              </div>
              <span style={{ fontSize: 21, fontWeight: 700, color: COLORS.inkMuted }}>
                {COVER_COPY.eyebrow}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div
              style={{
                fontSize: 92,
                fontWeight: 900,
                lineHeight: 1.12,
                letterSpacing: '-0.03em',
                color: COLORS.ink,
              }}
            >
              {COVER_COPY.titleLine1}
            </div>
            <div
              style={{
                fontSize: 84,
                fontWeight: 900,
                lineHeight: 1.14,
                letterSpacing: '-0.02em',
                color: COLORS.cyanInk,
              }}
            >
              {COVER_COPY.titleLine2}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {COVER_COPY.pills.map((pill, idx) => (
              <span
                key={pill}
                style={{
                  fontSize: 25,
                  fontWeight: 800,
                  padding: '12px 22px',
                  borderRadius: 15,
                  backgroundColor: idx === 0 ? COLORS.cyanSoft : COLORS.bgSurface,
                  border: `2px solid ${idx === 0 ? COLORS.cyan : COLORS.border}`,
                  color: idx === 0 ? COLORS.cyanInk : COLORS.ink,
                  boxShadow: COLORS.shadowSubtle,
                }}
              >
                {pill}
              </span>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {ECOSYSTEM_LABELS.map((item) => (
              <span
                key={item.name}
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 18,
                  fontWeight: 700,
                  padding: '7px 14px',
                  borderRadius: 10,
                  backgroundColor: COLORS.bgSurface,
                  border: `1.5px solid ${COLORS.border}`,
                  color: COLORS.inkSecondary,
                }}
              >
                {item.name}
              </span>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
            paddingBottom: 62,
          }}
        >
          <div
            style={{
              backgroundColor: COLORS.bgSurface,
              borderRadius: 28,
              border: `1.5px solid ${COLORS.border}`,
              boxShadow: COLORS.shadowFloat,
              overflow: 'hidden',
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
                    fontSize: 17,
                    fontWeight: 800,
                    color: COLORS.ink,
                  }}
                >
                  我的 DSH 插件 · 现成生态组件
                </span>
              </div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 700,
                  color: COLORS.cyanInk,
                  backgroundColor: COLORS.cyanSoft,
                  border: `1px solid ${COLORS.cyanBorder}`,
                  padding: '4px 12px',
                  borderRadius: 999,
                }}
              >
                1× OUTPUT
              </span>
            </div>

            <div className="space-y-4 p-6">
              {/* Row 1: Harmonized shadcn/ui Card + Tabs/Switch */}
              <div className="shadcn-theme grid grid-cols-2 gap-3.5 items-stretch">
                <Card className="py-4 gap-2.5 justify-between">
                  <CardHeader className="px-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">Create project</CardTitle>
                      <Badge variant="secondary">shadcn/ui</Badge>
                    </div>
                    <CardDescription className="text-xs">
                      Deploy your new plugin UI.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="px-4">
                    <div className="flex items-center justify-between rounded-lg border bg-white px-2.5 py-1.5 text-[11px]">
                      <span className="text-muted-foreground">Engine</span>
                      <span className="font-mono font-semibold">Tailwind 4.3.3</span>
                    </div>
                  </CardContent>
                  <CardFooter className="justify-between px-4">
                    <Button variant="outline" size="sm">Cancel</Button>
                    <Button size="sm">Deploy</Button>
                  </CardFooter>
                </Card>

                <div className="flex flex-col justify-between gap-3">
                  <Tabs value="account" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="account">Account</TabsTrigger>
                      <TabsTrigger value="password">Password</TabsTrigger>
                    </TabsList>
                  </Tabs>

                  <div className="flex items-center space-x-3 rounded-xl border bg-card p-3.5 shadow-sm">
                    <Bell className="size-4 text-muted-foreground" />
                    <div className="flex-1 space-y-0.5">
                      <p className="text-xs font-medium leading-none">Notifications</p>
                      <p className="text-xs text-muted-foreground">Radix Switch</p>
                    </div>
                    <Switch checked={true} />
                  </div>
                </div>
              </div>

              {/* Row 2: HeroUI v3 official styles (independent style package showcase) */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3">
                <div className="flex items-center gap-2">
                  <HeroButton variant="primary" size="sm">Explore UI</HeroButton>
                  <HeroButton variant="secondary" size="sm">Docs</HeroButton>
                  <Chip color="accent" variant="soft" size="sm">HeroUI v3</Chip>
                </div>
                <span className="font-mono text-xs font-bold text-zinc-500">独立样式包示例</span>
              </div>

              {/* Row 3: Shared Output Bar */}
              <div
                style={{
                  padding: '15px 20px',
                  borderRadius: 16,
                  backgroundColor: COLORS.cyanSoft,
                  border: `2px solid ${COLORS.cyan}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <TaiwindLogo size={34} />
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 19,
                      fontWeight: 800,
                      color: COLORS.cyanInk,
                    }}
                  >
                    {PRODUCT.styleTag}
                  </span>
                </div>
                <span style={{ fontSize: 16, fontWeight: 800, color: COLORS.ink }}>
                  共享 1 份 CSS
                </span>
              </div>
            </div>
          </div>

          <div
            style={{
              fontSize: 20,
              fontWeight: 700,
              color: COLORS.inkMuted,
              paddingLeft: 8,
            }}
          >
            {COVER_COPY.footerNote}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  )
}
