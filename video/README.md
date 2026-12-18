# dsh-taiwind B 站宣传视频（Remotion）

独立于根 workspace 的 Remotion 子项目，基于浅色极简界面（`minimal-ui`）v2 基线增量扩展。视频自有元素的 Palette 与主题变量来源为 Tailwind 官方文档仓库 [tailwindlabs/tailwindcss.com](https://github.com/tailwindlabs/tailwindcss.com)：`src/video.css` 用 `@import "tailwindcss" theme(static)` 输出官方 Tailwind 调色板变量（`--color-gray-*`、`--color-sky-*`、`--color-white`、`--color-red-600` 等），`src/theme.ts` 的 `COLORS` 与字体系列（Inter / Source Sans / IBM Plex Mono）均引用这些官方变量。**HeroUI v3 组件 100% 使用 `@heroui/styles` 官方默认样式，不做任何样式或主题覆盖**。03 画廊全部替换为官方示例：上排为 shadcn/ui 官方首页卡片源码 + AI Elements 官方示例，下排为 HeroUI Themes 页官方示例组件 + 按 heroui.com/en/themes?template=dashboard 截图复刻的 3 组 Pro 仪表盘卡片（图表使用 recharts）。全片 9 幕 68 秒（含免版税 BGM）及浅色封面图。

## 环境与真实组件库

- **运行时与渲染**：Node.js ≥ 22.18.0（已验证于 Node v24.24.0）、pnpm、Remotion `4.0.550`、React `19.1.0`
- **独立样式构建**（仅作用于 `video/` 项目自身）：`tailwindcss@4.3.3` + `@tailwindcss/cli@4.3.3` + `@heroui/styles@3.2.9`（`src/video.css` 以 `theme(static)` 开启官方主题变量；`:root` 放置仅 shadcn/ui 使用的非冲突变量，`.shadcn-theme` 用于本项目自有 shadcn 组件，`.shadcn-official` 仅为官方首页卡片 / AI Elements 提供 shadcn 官方主题令牌；HeroUI 不设任何覆盖，完全保持原生默认）
- **真实 DOM 渲染的第三方组件（03 画廊 16 个实例 + 装配/AI 场景实例）**：
  - **shadcn/ui 官方首页卡片**（源码来自 [shadcn-ui/ui apps/v4 官方首页 cards](https://github.com/shadcn-ui/ui/tree/main/apps/v4/app/%28app%29/%28root%29/cards)，配套 `base-rhea` 组件取自官方 registry `https://ui.shadcn.com/r/styles/base-rhea/*`，置于 `src/components/shadcn-home/`）：`ContributionHistory`、`ClaimableBalance`、`NewMilestone`、`NotificationSettings`、`QrConnect`
  - **shadcn/ui AI Elements 官方示例**（源码来自 [apps/v4/examples/radix](https://github.com/shadcn-ui/ui/tree/main/apps/v4/examples/radix)，配套 `radix-rhea` 组件取自 `https://ui.shadcn.com/r/styles/radix-rhea/*`，置于 `src/components/shadcn-ai/`）：`MessageDemo`、`FileTreeDemo`、`SuggestionDemo`（另加 `radix-ui@1.9.0`）
  - **HeroUI v3 官方 Themes 页示例组件**（`@heroui/react@3.2.9` + `@heroui/styles@3.2.9`；源码来自 [heroui-inc/heroui v3 apps/docs/src/components/demo](https://github.com/heroui-inc/heroui/tree/v3/apps/docs/src/components/demo)，置于 `src/components/heroui-demos/`）：`UIComponentsDemo`、`TabsDemo1`、`SelectDemo`、`SliderDemo`、`AlertDemo`
  - **HeroUI Pro Dashboard 模板截图复刻**（[heroui.com/en/themes?template=dashboard](https://heroui.com/en/themes?template=dashboard) 为付费模板、无公开源码；按截图在 `src/components/heroui-pro/DashboardReplicas.tsx` 用 Tailwind + `recharts@3.11.3` 复刻）：`ProInboxCard`、`ProRevenueExpenses`、`ProPipelineKpis`（含 3 个 recharts 迷你面积图 + 3 个进度条 KPI）
  - **旧 shadcn/ui 源码组件**（`src/components/ui/`，仍用于 04 装配、05 AI、封面等）：`Card`、`Button`、`Badge`、`Tabs`、`Switch`、`Alert`、`Table`、`Avatar`、`Separator`、`Progress`；已恢复官方 `transition-transform` / `transition-all` 类
  - **无样式原语定位标注**：Radix Primitives（`@radix-ui/react-tabs`、`@radix-ui/react-switch` 等）、Base UI（`@base-ui/react@1.9.0`）、Headless UI（`@headlessui/react@2.2.10`）、Ark UI（`@ark-ui/react@5.40.3`）均为无样式原语，提供行为与无障碍，视觉由 Tailwind 赋予
- 其它依赖：`@hugeicons/react@1.1.11` + `@hugeicons/core-free-icons@4.5.0`（shadcn 官方首页卡片图标）、`recharts@3.11.3`（Pro 仪表盘复刻图表）。

> **事实边界说明**：`dsh-taiwind` v0.4.1 当前明确不支持 npm CSS 导入与 `@plugin`，因此 HeroUI v3（`@import "@heroui/styles"`）仅作为**独立样式包生态示例**展示，不走 `dsh-taiwind` 共享编译链路。

## 常用命令

```bash
cd video
pnpm install

# 编译 video/ 自身的 Tailwind CSS v4 + HeroUI 样式表（输出至 src/generated/video.css）
pnpm run css

# 打开 Remotion Studio 实时预览（自动先编译 CSS）
pnpm run studio
# 或
pnpm run dev

# 类型检查
pnpm run typecheck

# 渲染 B 站成片（自动先编译 CSS；1920x1080 / 30fps / H.264 / yuv420p / CRF 17 + AAC 320kbps 48kHz Stereo，68s）
pnpm run render

# 渲染 B 站浅色封面 Still（自动先编译 CSS；1920x1080 PNG）
pnpm run cover
```

输出产物位于 `video/out/`（已加入 `video/.gitignore`）：

- 成片：`out/dsh-taiwind-promo.mp4`
- 封面：`out/dsh-taiwind-cover.png`

## 九幕结构（68s，紧凑快节奏 + 全片渐进式动效）

1. `src/scenes/scene-hook.tsx`（0.0–7.0s）：2 个丑陋手写 CSS 代码用例（`legacy.css` / `panel.css` 逐行渐显）+ 各自打包 Tailwind 重复编译 ×N → 2.8s 光标点击弹性开关揭晓 `dsh-taiwind v0.4.1`（标题与标签渐进展开）
2. `src/scenes/scene-architecture.tsx`（7.0–15.0s）：宿主统一收集、官方 Tailwind 4.3.3 共享编译去重、单标签 `<style data-plugin="dsh-taiwind">` 注入（连线渐进绘制、宿主 3 步逐项点亮、输出 CSS 逐行显现）
3. `src/scenes/scene-gallery.tsx`（15.0–26.0s）：双排无缝无限循环官方示例画廊（`4.8px/帧`，单槽 `460×350px`，无外层白卡与方形白底）——上排 8 个 **shadcn/ui 官方首页卡片 + AI Elements 官方示例**向左滚，下排 5 个 **HeroUI Themes 官方示例 + 3 个 Pro Dashboard 复刻**向右滚。组件全部保留原生样式与原生 CSS 动效（未加自定义淡入淡出或交叉淡化）；Slider/Progress 使用连续值变化；上排向左、下排向右无缝循环，不左右晃动
4. `src/scenes/scene-bridge.tsx`（26.0–33.5s）：去重后的「装配进插件」纯演示——左侧组件选单依次激活，右侧宽幅「我的 DSH 插件」窗口逐块弹性落位 4 组内容充实的真实 DOM 组件（不重复 02 幕编译原理图）
5. `src/scenes/scene-ai-tailwind.tsx`（33.5–42.5s）：主标题「为什么？」——终端逐字键入 `npx shadcn@latest mcp init`、MCP 步骤逐项勾选、IDE `button.tsx` 逐行显现与 `cn()` 高亮、一手证据卡片聚焦切换与实时变体联动
6. `src/scenes/scene-features.tsx`（42.5–49.5s）：五大核心特性 Bento 聚焦卡片（带顶部青色进度条逐卡扫过）
7. `src/scenes/scene-quickstart.tsx`（49.5–58.0s）：三步上手（光标切换 + 命令逐字键入 + 代码窗逐行渐显）
8. `src/scenes/scene-ecosystem.tsx`（58.0–63.0s）：已接入生态插件（`dsh-supermesh`、`dsh-unified-model`、`dsh-pet-lite`、`dsh-third-kernel` 与桌面端内置插件群）、下载量滚动计数及版本亮点
9. `src/scenes/scene-outro.tsx`（63.0–68.0s）：浅色命令面板逐字键入与光标点击复制 `$ pnpm add dsh-taiwind@latest` + 单色生态名称条

## 配乐与授权说明

成片已内置免版税 BGM，来源与授权详情见 [CREDITS.md](./CREDITS.md)：

- **曲目**：`public/audio/bgm.mp3` — *Better Times are Coming* by Alejandro Magaña (A. M.)
- **来源**：https://mixkit.co/free-stock-music/tag/technology/
- **许可**：Mixkit Stock Music Free License（https://mixkit.co/license/#musicFree ，允许商业与非商业视频使用，无需强制署名）
- **导出规格**：截取前 68 秒（原曲 100s，无需循环），0.8s 淡入 + 2.5s 淡出，AAC 320kbps、48kHz、立体声。

## B 站投稿建议

- **推荐分区**：科技 → 计算机技术（备选：科技 → 软件应用）
- **标题建议（56 字，< 80 字）**：
  > 把现成好看的组件装进你的 DSH 插件！dsh-taiwind v0.4.1：一份共享 Tailwind CSS
- **简介建议（245 字，< 250 字）**：
  > dsh-taiwind（MIT）为 DeepSeek Harness 插件提供一份共享 Tailwind 4.3.3：宿主统一收集工具类并编译去重，支持首帧内联、免刷新热更新与零轮询。结合 shadcn/ui 与无样式原语组件生态，让 DSH 插件轻松装配高颜值界面（HeroUI v3 仅作独立样式包示例）。
  > GitHub：https://github.com/undsh/dsh-taiwind
  > npm：https://www.npmjs.com/package/dsh-taiwind
- **标签建议（9 个，总长 68 字，≤ 10 个且 < 200 字）**：
  `dsh-taiwind`、`TailwindCSS`、`shadcn`、`HeroUI`、`DeepSeekHarness`、`前端工程化`、`AI编程`、`开源项目`、`UI组件库`
