import type { StylesCacheEntry } from './cache'
import type { CompiledStyles } from './compiler'
import type { HostContext } from './types'
import { createHash } from 'node:crypto'
import { detach } from 'dsh-detach'
import { readStylesCache, stylesCachePath, writeStylesCache } from './cache'
import { compilePlugins } from './compiler'
import { BOOT_HINT, BOOT_REVEAL_DELAY_MS, BOOT_ROOT_ID, BOOT_STYLE_ID, BOOT_WORDMARK, PLUGIN_ID, STYLESHEET_PATH } from './constants'

export const name = PLUGIN_ID
/**
 * `connection:authentication` 是 0.4.0 起唯一的凭据校验入口（Cordis 4.3 起以 `:` 命名关联服务）：
 * 宿主 WebServer 在派发前用它准入本插件的样式表路由。服务缺席时插件不激活，而不是放行请求。
 */
export const inject = ['clientModules', 'webServer', 'connection:authentication']

/**
 * 首屏覆盖层，一比一复刻官方 Web boot 覆盖层（`_boot_u7vgf_3` 那套）：
 * 同样的「HARNESS 字标 + 20px 环形进度 + 12px 灰色提示」竖排卡片、同样的
 * 16px 字距 0.08em 字标、同样的 conic-gradient 旋转环，连官方那套
 * `--dsh-boot-label-*` 回退变量与 `body[data-ds-dark-theme]` 深色切换都照抄。
 * 只有三处刻意不同：类名换成插件前缀（官方的 `_boot_u7vgf_3` 是构建哈希，
 * 不可依赖）；根节点用 `position:fixed` 而不是官方的 `height:100%`——我们这段
 * head 行注入在官方样式表之前，首帧 `#root` 可能还没有高度；最后额外挂一个
 * `animation` 兜底，最坏情况晚 `BOOT_REVEAL_DELAY_MS` 毫秒自动揭晓，
 * 不可能永久白屏。
 */
function bootVeil(): string {
  const root = `#${BOOT_ROOT_ID}`
  const css = [
    `${root}{--dsh-boot-label-primary:#0f1115;--dsh-boot-label-secondary:#61666b;--dsh-boot-label-tertiary:#81858c;--dsh-boot-border:rgb(0 0 0 / 10%);--dsh-boot-brand:#0f1115;position:fixed;inset:0;z-index:2147483647;margin:0;display:grid;place-items:center;background:var(--dsw-alias-bg-base,var(--dsh-boot-bg,Canvas));animation:dsh-taiwind-boot-reveal 240ms ease ${BOOT_REVEAL_DELAY_MS}ms forwards}`,
    `body[data-ds-dark-theme] ${root}{--dsh-boot-label-primary:#f9fafb;--dsh-boot-label-secondary:#cfd3d6;--dsh-boot-label-tertiary:#adb2b8;--dsh-boot-border:rgb(255 255 255 / 12%);--dsh-boot-brand:#f9fafb}`,
    `${root} .dsh-taiwind-boot-card{display:flex;flex-direction:column;align-items:center;gap:16px}`,
    `${root} .dsh-taiwind-boot-wordmark{font-size:16px;line-height:24px;font-weight:600;letter-spacing:.08em;color:var(--dsw-alias-label-primary,var(--dsh-boot-label-primary))}`,
    `${root} .dsh-taiwind-boot-hint{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,var(--dsh-boot-label-tertiary))}`,
    `${root} .dsh-taiwind-boot-spinner{position:relative;width:20px;height:20px;border-radius:50%;corner-shape:round;border:2px solid var(--dsw-alias-border-l2,var(--dsh-boot-border));animation:dsh-taiwind-boot-spin .8s linear infinite}`,
    `${root} .dsh-taiwind-boot-spinner:after{content:"";position:absolute;inset:-2px;border-radius:inherit;background:conic-gradient(var(--dsw-alias-brand-primary,var(--dsh-boot-brand)) var(--dsh-boot-arc,72deg),transparent 0);-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 0);mask:radial-gradient(farthest-side,transparent calc(100% - 2px),#000 0)}`,
    '@keyframes dsh-taiwind-boot-spin{to{transform:rotate(360deg)}}',
    '@keyframes dsh-taiwind-boot-reveal{to{opacity:0;visibility:hidden}}',
  ].join('')
  return `<style id="${BOOT_STYLE_ID}">${css}</style>`
}

/**
 * 覆盖层标记，与官方 `zZ` 渲染出来的 DOM 同构：根 > 卡片 > 字标 / 环 / 提示。
 * 文案是写死的字面量（不做 i18n），与官方一致。
 */
function bootMarkup(): string {
  return `<div id="${BOOT_ROOT_ID}" role="status" aria-live="polite"><div class="dsh-taiwind-boot-card"><div class="dsh-taiwind-boot-wordmark">${BOOT_WORDMARK}</div><div class="dsh-taiwind-boot-spinner" aria-hidden="true"></div><div class="dsh-taiwind-boot-hint">${BOOT_HINT}</div></div></div>`
}

type Services = NonNullable<HostContext['fiber']['committed']>
const stylesheets = new WeakMap<Services[string], {
  services: Services
  refs: number
  worker: ReturnType<HostContext['plugin']>
}>()

export async function apply(ctx: HostContext): Promise<void> {
  const services = ctx.fiber?.committed
  if (!services?.webServer)
    return serveStyles(ctx)

  // 卸载检查跟随各自的 Loader 入口，而不是共享样式服务的生命周期。
  detach(ctx)

  // 同一服务在不同入口下有不同代理，按 Cordis 已绑定的服务记录共享路由。
  const { webServer } = services
  // 在 effect 内启动，确保即便插件发布时同步卸载入口，Cordis 也能回收它。
  let ready: ReturnType<HostContext['plugin']>
  ctx.effect(() => {
    let shared = stylesheets.get(webServer)
    if (!shared) {
      let scope = webServer.ctx
      for (const key of inject)
        scope = scope.isolate(key, services[key].isolate)
      const worker = scope.plugin({ name, inject, apply: serveStyles })
      shared = { services, refs: 0, worker }
      stylesheets.set(webServer, shared)
    }
    else {
      for (const key of inject) {
        if (shared.services[key] !== services[key])
          throw new Error(`${PLUGIN_ID}: cannot share /${STYLESHEET_PATH} across different ${key} services`)
      }
    }
    shared.refs++
    ready = shared.worker
    return () => {
      if (--shared.refs === 0) {
        stylesheets.delete(webServer)
        return shared.worker.dispose()
      }
    }
  })
  await ready!
}

async function serveStyles(ctx: HostContext): Promise<void> {
  let css = ''
  let inline = ''
  let etag = ''
  let disposed = false
  let generation = 0
  let pending: Promise<void> | undefined
  let lastError = ''
  let lastCacheError = ''
  let lastPersistedDigest = ''

  // ETag 只跟产物内容有关：磁盘缓存和本轮编译拿到同一份 CSS 时必须是同一个值。
  const etagOf = (value: string): string => `"${createHash('sha256').update(value).digest('hex')}"`

  // 内联内容与摘要一起更新：页面首屏直接带上 ETag，客户端第一次刷新就能命中 304，
  // 不必把刚内联过的几十 KB 再下一遍。
  const adopt = (value: string): void => {
    css = value
    etag = etagOf(value)
    inline = value.replace(/<\/style/gi, '<\\/style')
  }

  const persist = async (entry: StylesCacheEntry, files?: CompiledStyles['files']): Promise<boolean> => {
    // 落盘失败只影响下次冷启动的首屏速度，绝不阻断本次下发。
    try {
      await writeStylesCache(entry, files)
      return true
    }
    catch (error) {
      if (!disposed) {
        const message = error instanceof Error ? error.message : String(error)
        if (message !== lastCacheError) {
          lastCacheError = message
          ctx.logger.warn(`${PLUGIN_ID}: cannot cache stylesheet at ${stylesCachePath()}: ${message}`)
        }
      }
      return false
    }
  }

  const refresh = (): Promise<void> => {
    if (pending)
      return pending
    pending = (async () => {
      while (true) {
        const current = generation
        const entries = ctx.clientModules.graph().entries.map(({ id }) => {
          const path = ctx.clientModules.clientPath(id)
          if (!path)
            throw new Error(`Missing client bundle: ${id}`)
          return { id, path }
        })
        const warnings: string[] = []
        const compiled = await compilePlugins(entries, message => warnings.push(message))
        if (disposed)
          return
        if (generation !== current)
          continue
        adopt(compiled.css)
        // 落盘不阻塞下发：写失败只影响下次冷启动的首屏速度。摘要没变就不重写
        // 两份约 83 KB 的文件，也不再 readdir + 逐文件 stat 地 prune。
        if (compiled.digest !== lastPersistedDigest) {
          lastPersistedDigest = compiled.digest
          void persist(compiled, compiled.files).then((saved) => {
            if (!saved && lastPersistedDigest === compiled.digest)
              lastPersistedDigest = ''
          })
        }
        const warning = warnings.join('\n')
        if (warning && warning !== lastError)
          ctx.logger.warn(`${PLUGIN_ID}: ${warning}`)
        lastError = warning
        break
      }
    })().finally(() => { pending = undefined })
    return pending
  }

  ctx.effect(() => () => {
    disposed = true
  })

  const fail = (error: unknown): void => {
    if (disposed)
      return
    const message = error instanceof Error ? error.message : String(error)
    if (message !== lastError) {
      lastError = message
      ctx.logger.warn(`${PLUGIN_ID}: ${message}; keeping previous stylesheet`)
    }
  }

  // 只在插件图或产物真的变了才重编：没有轮询，空闲时零开销、零定时器。
  // 一次产物变化会同步先报 rebuilt、再报 graph：用微任务合并同一批事件，
  // 避免同一次重建跑两遍；编译期间到达的事件仍由 generation 触发补跑。
  let scheduled = false
  const invalidate = (): void => {
    if (disposed)
      return
    generation++
    if (pending || scheduled)
      return
    scheduled = true
    queueMicrotask(() => {
      scheduled = false
      if (disposed)
        return
      void refresh().catch(fail)
    })
  }

  ctx.effect(() => ctx.clientModules.onGraphChanged(invalidate))
  ctx.effect(() => ctx.clientModules.onRebuilt(invalidate))

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: `/${STYLESHEET_PATH}`,
    // 准入交给宿主：WebServer 派发前按 `auth` 策略走 `webserver/authorize`，
    // 由 `connection:authentication` 的 provider 决定放行还是回 401/403/503。
    // provider 缺席时回 503，不会退化成匿名放行。
    auth: 'required',
    handler: async (req, res) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD' })
        res.end()
        return
      }
      res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate')
      res.setHeader('X-Content-Type-Options', 'nosniff')
      // 有编译在飞就等它：没有轮询之后，客户端只会在图变化后取一次样式，
      // 提前返回上一版 CSS 就没有第二次机会补齐了。
      if (pending)
        await pending.catch(() => {})
      // 编译失败但手里还有上次的样式（内存或磁盘），照常下发：
      // 界面继续可用，等图变化/产物重建事件触发下一轮编译再生效。
      if (!css) {
        res.writeHead(503, { 'Retry-After': '2' })
        res.end()
        return
      }
      res.setHeader('ETag', etag)
      if (req.headers['if-none-match'] === etag) {
        res.writeHead(304)
        res.end()
        return
      }
      res.setHeader('Content-Type', 'text/css; charset=utf-8')
      res.writeHead(200)
      res.end(req.method === 'HEAD' ? undefined : css)
    },
  }))

  ctx.on('webserver/index-inject', (rows) => {
    // 首屏直接内联当前可用样式（本轮编译结果或磁盘缓存），第一帧就带样式：
    // 没有渲染阻塞的 <link>，也不用等客户端脚本把样式取回来。
    if (css) {
      rows.push({
        kind: 'html',
        placement: 'head',
        // ETag 用单引号包住（值本身带双引号），客户端接管标签后直接拿它做首个条件请求。
        html: `<style data-plugin="${PLUGIN_ID}" data-plugin-css="utilities" data-etag='${etag}'>${inline}</style>`,
      })
      return
    }
    rows.push({ kind: 'html', placement: 'head', html: bootVeil() })
    rows.push({ kind: 'html', placement: 'body', html: bootMarkup() })
  })

  // 本轮编译立刻开工（首屏请求可以挂在它上面），落盘缓存优先：
  // 命中就不必让宿主启动等这一轮编译。
  const compiling = refresh().catch(fail)
  try {
    const entry = await readStylesCache()
    if (!disposed && entry && !css) {
      adopt(entry.css)
      // 磁盘上已经是这份摘要了：本轮若算出同一个 digest，不必再写一遍同样两份文件。
      lastPersistedDigest = entry.digest
    }
  }
  catch (error) {
    fail(error)
  }
  // 手里没有可内联的样式时才等编译：宁可启动慢一拍，
  // 也不让首屏先出无样式内容再跳一下。
  if (!css)
    await compiling
}
