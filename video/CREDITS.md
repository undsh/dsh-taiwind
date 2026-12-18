# 第三方素材、组件库与音频署名（CREDITS）

## 背景音乐（BGM）

- **文件**：`public/audio/bgm.mp3`
- **曲名**：Better Times are Coming
- **作者**：Alejandro Magaña (A. M.)
- **风格 / 节奏**：Synthpop（截取前 68 秒，带 0.8s 淡入与 2.5s 淡出，导出为 AAC 320kbps / 48kHz / Stereo）
- **来源页面**：https://mixkit.co/free-stock-music/tag/technology/
- **许可协议**：Mixkit Stock Music Free License（https://mixkit.co/license/#musicFree）
- **是否需要署名**：无需强制署名（本文件保留完整来源记录以便追溯）
- **允许用途**：可用于商业与非商业视频项目（包括 B 站、YouTube、社交媒体、产品宣传片等）；不可用于电视/广播、电子游戏、CD/DVD 发行，不可原样转售或作为纯音乐发行。

## 真实 DOM 第三方组件库

- **shadcn/ui**（MIT）：https://ui.shadcn.com/docs — 源码组件位于 `src/components/ui/`（搭配 Radix Primitives）
- **shadcn/ui 官方首页卡片与 AI Elements 示例**（MIT）：源码取自 https://github.com/shadcn-ui/ui/tree/main/apps/v4 （`app/(app)/(root)/cards/*` 与 `examples/radix/message-demo.tsx`、`file-tree-demo.tsx`、`suggestion-demo.tsx`）；配套 `base-rhea` / `radix-rhea` 组件取自官方 registry `https://ui.shadcn.com/r/styles/base-rhea/*`、`https://ui.shadcn.com/r/styles/radix-rhea/*`，均位于 `src/components/shadcn-home/` 与 `src/components/shadcn-ai/`
- **HeroUI v3**（Apache-2.0）：`@heroui/react@3.2.9`、`@heroui/styles@3.2.9`（对等依赖 `react-aria@3.54.0`、`react-aria-components@1.23.0`、`@internationalized/date@3.12.4`），官方文档来源：https://www.heroui.com/docs/components ；Themes 页官方示例组件源码取自 https://github.com/heroui-inc/heroui/tree/v3/apps/docs/src/components/demo （`src/components/heroui-demos/`）；独立样式包接入，不走 `dsh-taiwind` 共享编译链路
- **HeroUI Pro Dashboard 模板风格复刻**：参考 https://heroui.com/en/themes?template=dashboard 的公开预览截图重写（原模板为付费闭源，无源码复制）；图表使用 `recharts@3.11.3`（MIT）
- **图标与基础库**：`@hugeicons/react@1.1.11` + `@hugeicons/core-free-icons@4.5.0`（shadcn 官方首页卡片使用，Hugeicons License）、`radix-ui@1.9.0`（MIT）
- **DaisyUI**：已从 `video/package.json`、`src/video.css` 及全部场景/封面中彻底移除

## 品牌视觉资产

- `dsh-taiwind` 图标路径源自仓库根目录 `icon.svg`（MIT License）
- DeepSeek Harness 徽标路径源自 `dsh-tauri/public/logo.svg`

## 字体

- 中文与界面字体：系统字体 `Microsoft YaHei`（回退 `Segoe UI`、`PingFang SC`、`Noto Sans SC`）
- 等宽代码字体：系统字体 `Cascadia Code` / `Cascadia Mono`（回退 `Consolas`、`JetBrains Mono`）
