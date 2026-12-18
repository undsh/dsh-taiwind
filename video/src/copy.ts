export const PRODUCT = {
  name: 'dsh-taiwind',
  version: 'v0.4.1',
  tailwindVersion: 'Tailwind CSS 4.3.3',
  nodeRequirement: 'Node.js ≥ 22.18.0',
  license: 'MIT',
  npmInstall: 'pnpm add dsh-taiwind@latest',
  npmShort: 'npm i dsh-taiwind',
  github: 'github.com/undsh/dsh-taiwind',
  repoSlug: 'undsh/dsh-taiwind',
  tagline: '为 DeepSeek Harness 插件提供一份共享的 Tailwind CSS',
  outroLine: '一份共享 Tailwind，让 DSH 插件装下更多好看组件',
  monthlyDownloads: '~8.4k / 月',
  styleEndpoint: 'plugins/taiwind.css',
  styleTag: '<style data-plugin="dsh-taiwind">',
  diskCachePath: '~/.dsh/taiwind/styles.css',
} as const

export const CHAPTERS = [
  { id: 'hook', label: '01 痛点与揭晓' },
  { id: 'architecture', label: '02 宿主编译原理' },
  { id: 'gallery', label: '03 现成组件画廊' },
  { id: 'bridge', label: '04 装配进插件' },
  { id: 'aiTailwind', label: '05 AI × Tailwind' },
  { id: 'features', label: '06 核心特性' },
  { id: 'quickstart', label: '07 三步上手' },
  { id: 'ecosystem', label: '08 已接入生态' },
  { id: 'outro', label: '09 立即使用' },
] as const

export const HOOK_PLUGINS = [
  {
    name: '插件 A',
    tag: '<style data-plugin="plugin-a">',
    classes: ['flex', 'gap-2', 'w-full', 'rounded-lg', 'p-4'],
    sizeLabel: '独立打包',
  },
  {
    name: '插件 B',
    tag: '<style data-plugin="plugin-b">',
    classes: ['flex', 'gap-2', 'w-full', 'text-sm', 'border'],
    sizeLabel: '独立打包',
  },
  {
    name: '插件 C',
    tag: '<style data-plugin="plugin-c">',
    classes: ['flex', 'gap-2', 'w-full', 'rounded-lg', 'px-3'],
    sizeLabel: '独立打包',
  },
] as const

export const ARCHITECTURE_PLUGINS = [
  {
    name: '插件 A',
    pkg: '独立构建产物',
    tokens: ['w-xl', 'flex', 'gap-2'],
    extra: '免 monorepo',
  },
  {
    name: '插件 B',
    pkg: '独立 npm 发布',
    tokens: ['w-full', 'w-xl', 'bg-notes-accent'],
    extra: '免统一打包',
  },
  {
    name: 'CSS-first 入口',
    pkg: 'src/main.css',
    tokens: ['@theme', '@utility', '@apply'],
    extra: '原样保留',
  },
] as const

export const FEATURES = [
  {
    badge: 'CSS-FIRST',
    title: '原生 Tailwind 4.3.3',
    desc: '直接读取 main.css，完整支持 @theme、@utility 与 @apply，无需额外编译管线。',
    highlight: '@theme · @utility · @apply',
  },
  {
    badge: 'FIRST PAINT',
    title: '首帧内联 · 磁盘缓存兜底',
    desc: '客户端直接接管同一 style 标签；冷启动优先加载本地缓存，减少首屏抖动。',
    highlight: '~/.dsh/taiwind/styles.css',
  },
  {
    badge: 'HOT RELOAD',
    title: '免刷新热更新 · 完整清理',
    desc: '插件与 main.css 变动自动重编译，ETag 命中返回 304；停用后彻底清理标签。',
    highlight: 'Auto Rebuild · ETag 304',
  },
  {
    badge: 'ZERO POLLING',
    title: '事件驱动 · 零轮询开销',
    desc: '仅监听插件图变化与产物重建事件，稳态下无定时器、不发任何周期请求。',
    highlight: 'Event-Driven · 0 Timers',
  },
  {
    badge: 'RESILIENT',
    title: '安全隔离 · 失败优雅降级',
    desc: '不加载 Preflight 不改宿主；编译失败继续下发上一版仅 warn，取样式失败保留现状。',
    highlight: 'No Preflight · Graceful Fallback',
  },
] as const

export const QUICKSTART_STEPS = [
  {
    step: 'STEP 01',
    title: '安装并配置随行启用',
    subtitle: '用户启用你的插件时，dsh-taiwind 自动随行挂载',
    fileName: 'cordis.patch.yml',
    command: 'pnpm add dsh-taiwind@latest',
    lines: [
      '- insert:',
      '    - id: my-plugin',
      '      name: dsh-my-plugin',
      '    - id: dsh-taiwind',
      '      name: dsh-taiwind',
    ],
    highlightLines: [3, 4],
  },
  {
    step: 'STEP 02',
    title: '声明入口并随包发布',
    subtitle: '在 package.json 指出未编译 CSS 入口，打包时一并带上',
    fileName: 'package.json',
    command: '相对包根声明 src/main.css',
    lines: [
      '{',
      '  "dsh": {',
      '    "taiwind": "src/main.css"',
      '  },',
      '  "files": ["dist", "src/main.css"]',
      '}',
    ],
    highlightLines: [2, 4],
  },
  {
    step: 'STEP 03',
    title: '编写 CSS-first，直接写类名',
    subtitle: '客户端直接使用 @theme 与 @utility 生成的共享类名',
    fileName: 'src/main.css',
    command: '宿主统一收集类名并共享编译去重',
    lines: [
      '@import "tailwindcss";',
      '',
      '@theme {',
      '  --color-notes-accent: #0ea5e9;',
      '  --container-notes-panel: 28rem;',
      '}',
      '@utility notes-compact { padding: 3px; }',
    ],
    highlightLines: [3, 4, 6],
  },
] as const

export const ECOSYSTEM_PLUGINS = [
  { name: 'dsh-supermesh', role: '插件生态项目' },
  { name: 'dsh-unified-model', role: '统一模型插件' },
  { name: 'dsh-pet-lite', role: '轻量桌宠插件' },
  { name: 'dsh-third-kernel', role: '第三方内核插件' },
] as const

export const DESKTOP_BUILTIN_PLUGINS = [
  'ui',
  'remote',
  'model',
  'notification',
  'extension',
  'archive',
] as const

export const RELEASE_MILESTONES = [
  { version: 'v0.3.9', note: '样式管线增量编译' },
  { version: 'v0.4.0', note: '适配新一代 DSH 运行时' },
  { version: 'v0.4.1', note: '修复多 loader 入口共享样式运行时' },
] as const

export const ECOSYSTEM_LABELS = [
  { name: 'shadcn/ui', note: 'Open Code' },
  { name: 'HeroUI v3', note: '独立样式包' },
  { name: 'Radix', note: '无样式原语' },
  { name: 'Base UI', note: '无样式原语' },
  { name: 'Headless UI', note: '无样式原语' },
  { name: 'Ark UI', note: 'Zag.js 原语' },
] as const

export const AI_ADVANTAGES = [
  {
    tag: 'OPEN CODE',
    title: '组件就是源码，AI 可直接读改',
    detail: 'shadcn/ui 源码落盘项目，非黑盒依赖',
  },
  {
    tag: 'MCP · SKILLS',
    title: 'npx shadcn@latest mcp init',
    detail: 'Browse → Search → Install · 官方 llms.txt',
  },
  {
    tag: 'SHARED CSS',
    title: '语义类名 + cn()，统一编译去重',
    detail: 'AI 写的插件组件全共享同一份样式表',
  },
] as const

export const COVER_COPY = {
  eyebrow: 'DeepSeek Harness 插件样式基础设施 · Tailwind 4.3.3',
  titleLine1: '把现成好看的组件',
  titleLine2: '装进你的 DSH 插件',
  pills: ['一份共享 Tailwind CSS', '宿主统一编译去重', '事件驱动 · 零轮询'],
  footerNote: '开源 MIT · 独立插件免 monorepo 直接接入',
} as const
