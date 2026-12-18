import {
  AlertCircle,
  CalendarDays,
  CircleDollarSign,
  Clock,
  Star,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import { Area, AreaChart } from 'recharts'

function MiniSparkline({
  data,
  color,
  fill,
  width = 92,
  height = 34,
}: {
  data: { v: number }[]
  color: string
  fill: string
  width?: number
  height?: number
}) {
  return (
    <AreaChart width={width} height={height} data={data} margin={{ top: 3, right: 2, bottom: 0, left: 2 }}>
      <defs>
        <linearGradient id={`spark-${color.replace(/[^a-z0-9]/gi, '')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={fill} stopOpacity={0.45} />
          <stop offset="100%" stopColor={fill} stopOpacity={0} />
        </linearGradient>
      </defs>
      <Area
        type="monotone"
        dataKey="v"
        stroke={color}
        strokeWidth={2}
        fill={`url(#spark-${color.replace(/[^a-z0-9]/gi, '')})`}
        isAnimationActive={false}
        dot={false}
      />
    </AreaChart>
  )
}

export function ProRevenueExpenses() {
  return (
    <div className="grid w-full grid-cols-2 gap-3">
      <div className="rounded-2xl bg-white p-4 ring-1 ring-gray-200">
        <div className="text-xs font-medium text-gray-500">Revenue</div>
        <div className="mt-3 flex items-end justify-between gap-2">
          <span className="text-2xl font-semibold tracking-tight text-gray-950 tabular-nums">US$228,441</span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-600">
            ↑ 3.3%
          </span>
        </div>
      </div>
      <div className="rounded-2xl bg-white p-4 ring-1 ring-gray-200">
        <div className="text-xs font-medium text-gray-500">Expenses</div>
        <div className="mt-3 flex items-end justify-between gap-2">
          <span className="text-2xl font-semibold tracking-tight text-gray-950 tabular-nums">US$25,108</span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600">
            ↓ 3.3%
          </span>
        </div>
      </div>
    </div>
  )
}

const kpis = [
  {
    label: 'Pipeline',
    icon: CircleDollarSign,
    iconBg: 'bg-gray-100 text-gray-600',
    badge: '↑ 8%',
    badgeClass: 'bg-emerald-50 text-emerald-600',
    value: '$8.4M',
    footer: '20 open · $1M won',
    chart: [18, 24, 20, 30, 26, 34, 30, 40].map((v) => ({ v })),
    chartColor: '#374151',
    fill: '#6b7280',
  },
  {
    label: 'Meetings Today',
    icon: CalendarDays,
    iconBg: 'bg-sky-50 text-sky-600',
    badge: '5',
    badgeClass: 'bg-gray-100 text-gray-600',
    value: '5',
    footer: 'Stripe · Adobe',
    chart: [14, 26, 18, 30, 22, 34, 20, 28].map((v) => ({ v })),
    chartColor: '#6366f1',
    fill: '#818cf8',
  },
  {
    label: 'Lost This Quarter',
    icon: XCircle,
    iconBg: 'bg-gray-100 text-gray-600',
    badge: '',
    badgeClass: '',
    value: '1',
    footer: '$276K · Zoom',
    chart: [8, 9, 8, 10, 12, 14, 22, 38].map((v) => ({ v })),
    chartColor: '#ef4444',
    fill: '#f87171',
  },
] as const

const bars = [
  {
    label: 'Win Rate',
    icon: TrendingUp,
    iconBg: 'bg-emerald-50 text-emerald-600',
    badge: '↑ 4%',
    badgeClass: 'bg-emerald-50 text-emerald-600',
    value: '67%',
    footer: '2 won · 1 lost',
    percent: 67,
    barClass: 'bg-emerald-500',
  },
  {
    label: 'At Risk',
    icon: AlertCircle,
    iconBg: 'bg-amber-50 text-amber-600',
    badge: '',
    badgeClass: '',
    value: '2',
    footer: '$549K slipping · 2 of 20 open',
    percent: 22,
    barClass: 'bg-amber-500',
  },
  {
    label: 'Overdue Follow-ups',
    icon: Clock,
    iconBg: 'bg-rose-50 text-rose-600',
    badge: '',
    badgeClass: '',
    value: '5',
    footer: 'Figma · Snowflake past due',
    percent: 48,
    barClass: 'bg-rose-500',
  },
] as const

export function ProPipelineKpis() {
  return (
    <div className="grid w-full grid-cols-2 gap-2.5">
      {kpis.slice(0, 2).map((k) => {
        const Icon = k.icon
        return (
          <div key={k.label} className="rounded-2xl bg-white p-3 ring-1 ring-gray-200">
            <div className="flex items-center gap-2">
              <span className={`flex size-6 items-center justify-center rounded-lg ${k.iconBg}`}>
                <Icon className="size-3.5" />
              </span>
              <span className="text-[11px] font-medium text-gray-600">{k.label}</span>
              {k.badge ? (
                <span className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${k.badgeClass}`}>
                  {k.badge}
                </span>
              ) : null}
            </div>
            <div className="mt-1.5 flex items-end justify-between gap-1">
              <div>
                <div className="text-xl font-semibold tracking-tight text-gray-950 tabular-nums">{k.value}</div>
                <div className="mt-0.5 text-[10px] text-gray-500">{k.footer}</div>
              </div>
              <MiniSparkline data={k.chart as { v: number }[]} color={k.chartColor} fill={k.fill} />
            </div>
          </div>
        )
      })}
      {bars.slice(0, 2).map((b) => {
        const Icon = b.icon
        return (
          <div key={b.label} className="rounded-2xl bg-white p-3 ring-1 ring-gray-200">
            <div className="flex items-center gap-2">
              <span className={`flex size-6 items-center justify-center rounded-lg ${b.iconBg}`}>
                <Icon className="size-3.5" />
              </span>
              <span className="text-[11px] font-medium text-gray-600">{b.label}</span>
              {b.badge ? (
                <span className={`ml-auto rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${b.badgeClass}`}>
                  {b.badge}
                </span>
              ) : null}
            </div>
            <div className="mt-1.5 text-xl font-semibold tracking-tight text-gray-950 tabular-nums">{b.value}</div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-gray-100">
              <div className={`h-full rounded-full ${b.barClass}`} style={{ width: `${b.percent}%` }} />
            </div>
            <div className="mt-1.5 text-[10px] text-gray-500">{b.footer}</div>
          </div>
        )
      })}
    </div>
  )
}

const inbox = [
  {
    name: 'Carlos Iglesias',
    time: '10:21 AM',
    subject: 'Launch recap + next steps',
    preview: 'We agreed on the final launch date and t...',
    initials: 'CI',
    gradient: 'from-emerald-300 to-emerald-600',
    starred: true,
  },
  {
    name: 'Stripe',
    time: 'Yesterday',
    subject: 'Your payout is on the way',
    preview: 'The transfer will appear within 1–2 business days.',
    initials: 'S',
    gradient: 'from-indigo-300 to-violet-500',
    starred: false,
  },
] as const

export function ProInboxCard() {
  return (
    <div className="flex w-full flex-col gap-2 rounded-2xl bg-white p-2 ring-1 ring-gray-200">
      {inbox.map((m) => (
        <div key={m.name} className="flex items-start gap-3 rounded-xl p-2">
          <span className={`flex size-10 shrink-0 items-center justify-center rounded-full bg-linear-to-br ${m.gradient} text-xs font-bold text-white`}>
            {m.initials}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-950">{m.name}</span>
              <span className="ml-auto text-[11px] text-gray-500">{m.time}</span>
              <span className="size-2 rounded-full bg-sky-500" />
            </div>
            <div className="mt-0.5 truncate text-xs font-medium text-gray-800">{m.subject}</div>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="truncate text-[11px] text-gray-500">{m.preview}</span>
              {m.starred ? <Star className="ml-auto size-4 shrink-0 fill-amber-400 text-amber-400" /> : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
