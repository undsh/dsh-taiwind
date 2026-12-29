import type { ClientContext } from '../src/client/types'
import type { CompiledStyles } from '../src/compiler'
import type { HostContext } from '../src/types'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { stylesCachePath, writeStylesCache } from '../src/cache'
import { mountStyles } from '../src/client/styles'
import { compilePlugins } from '../src/compiler'
import { apply } from '../src/index'

vi.mock('../src/compiler', () => ({ compilePlugins: vi.fn() }))

// 落盘次数要能被观察到：摘要没变就不该再写两份 ~83 KB 的文件。
const writeCache = vi.hoisted(() => vi.fn())
vi.mock('../src/cache', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/cache')>()
  writeCache.mockImplementation(actual.writeStylesCache)
  return { ...actual, writeStylesCache: writeCache }
})

const compile = vi.mocked(compilePlugins)
/** `compilePlugins` 现在返回产物加输入摘要；用例只关心 CSS，摘要按内容派生即可。 */
const styles = (css: string, entries: Record<string, string> = {}) => ({ css, digest: createHash('sha256').update(css).digest('hex'), entries })
const disposers: (() => void)[] = []
let dshHome = ''
const originalHome = process.env.DSH_HOME

beforeEach(async () => {
  vi.useFakeTimers()
  writeCache.mockClear()
  compile.mockReset().mockResolvedValue(styles('.w-full { width: 100%; }'))
  // 每个用例用独立的 `$DSH_HOME`，避免磁盘缓存互相污染。
  dshHome = await mkdtemp(join(tmpdir(), 'dsh-taiwind-home-'))
  process.env.DSH_HOME = dshHome
})

/**
 * 缓存落盘是「不阻塞下发」的异步写：用例结束时那次写可能还在飞，
 * 直接 rm 会撞上 ENOTEMPTY，所以带退避重试地清理。
 */
async function removeHome(directory: string): Promise<void> {
  for (let attempt = 0; attempt < 25; attempt++) {
    try {
      await rm(directory, { recursive: true, force: true })
      return
    }
    catch {
      await new Promise(resolve => setTimeout(resolve, 10))
    }
  }
}

afterEach(async () => {
  disposers.splice(0).reverse().forEach(dispose => dispose())
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  if (originalHome === undefined)
    delete process.env.DSH_HOME
  else
    process.env.DSH_HOME = originalHome
  await removeHome(dshHome)
})

/**
 * 假的 `ctx.modules.entries.state`：`begin()` / `settle()` 模拟页面控制器在
 * 应用新插件图前后各发布一次同步状态。
 */
function graphSync() {
  const subscribers = new Set<() => void>()
  let syncing = false
  const publish = (value: boolean): void => {
    syncing = value
    for (const listener of subscribers)
      listener()
  }
  const state = {
    getSnapshot: () => ({ syncing }),
    subscribe(listener: () => void) {
      subscribers.add(listener)
      return () => subscribers.delete(listener)
    },
  }
  return {
    ctx: { effect() {}, modules: { entries: { state } } } as unknown as ClientContext,
    /** 插件图开始应用（安装/卸载进行中）。 */
    begin: () => publish(true),
    /** 插件图同步收敛：这一批变化已经落到页面上了。 */
    settle: () => publish(false),
    listeners: () => subscribers.size,
  }
}

it('serves one authenticated stylesheet, updates its ETag, and keeps serving cached CSS after a failed rebuild', async () => {
  let route: any
  let graphChanged = (): void => {}
  let inject: any
  let entries = [{ id: 'first' }]
  const unregister = vi.fn()
  const unsubscribe = vi.fn()
  const warn = vi.fn()
  compile.mockImplementation(async (_entries, onWarning) => {
    onWarning?.('Tailwind CSS conflict at --color-brand: first and second; merging in plugin order')
    return styles('.w-full { width: 100%; }')
  })
  const ctx = {
    effect(callback: () => () => void) { disposers.push(callback()) },
    on(_event: string, callback: unknown) { inject = callback },
    logger: { warn },
    clientModules: {
      graph: () => ({ entries }),
      clientPath: (id: string) => `/plugins/${id}/dist/client.js`,
      onGraphChanged(callback: () => void) {
        graphChanged = callback
        return unsubscribe
      },
      onRebuilt: () => () => {},
    },
    webServer: {
      register(value: unknown) {
        route = value
        return unregister
      },
    },
  } as unknown as HostContext
  await apply(ctx)
  // 准入由宿主的 `webserver/authorize` 链完成，路由只声明策略，不再自己校验凭据。
  expect(route.auth).toBe('required')
  expect(compile).toHaveBeenCalledWith([{ id: 'first', path: '/plugins/first/dist/client.js' }], expect.any(Function))

  const request = async (method = 'GET', tag?: string) => {
    const headers: Record<string, string> = {}
    let status = 0
    let body: string | undefined
    await route.handler({ method, headers: { 'if-none-match': tag } }, {
      setHeader(key: string, value: string) { headers[key] = value },
      writeHead(value: number, extra?: Record<string, string>) {
        status = value
        Object.assign(headers, extra)
      },
      end(value?: string) { body = value },
    })
    return { status, headers, body }
  }
  const first = await request()
  expect(first.status).toBe(200)
  expect(first.body).toContain('.w-full')
  expect(first.headers['Content-Type']).toBe('text/css; charset=utf-8')
  expect(first.headers['Cache-Control']).toBe('private, max-age=0, must-revalidate')
  expect((await request('GET', first.headers.ETag)).status).toBe(304)
  expect((await request('HEAD')).body).toBeUndefined()
  expect((await request('POST')).status).toBe(405)

  const rows: { html: string }[] = []
  inject(rows)
  expect(rows).toHaveLength(1)
  expect(rows[0].html).toContain('<style data-plugin="dsh-taiwind"')
  expect(rows[0].html).toContain('.w-full')
  // 首屏内联同时带上 ETag：客户端第一次刷新可以直接 304。
  expect(rows[0].html).toContain(`data-etag='${first.headers.ETag}'`)
  expect(warn).toHaveBeenCalledWith('dsh-taiwind: Tailwind CSS conflict at --color-brand: first and second; merging in plugin order')

  // 编译结果落盘到 `$DSH_HOME/taiwind/styles.css`，签名写在首行注释里。
  await vi.waitFor(async () => {
    const cached = await readFile(stylesCachePath(), 'utf8')
    expect(cached).toContain('dsh-taiwind stylesheet digest:')
    expect(cached).toContain('.w-full')
  })

  graphChanged()
  await vi.advanceTimersByTimeAsync(0)
  expect(warn).toHaveBeenCalledTimes(1)
  // 重新编译失败：不再 503 永久白屏，而是继续下发上一次的样式。
  compile.mockRejectedValueOnce(new Error('invalid config'))
  graphChanged()
  await vi.advanceTimersByTimeAsync(0)
  const degraded = await request()
  expect(degraded.status).toBe(200)
  expect(degraded.body).toContain('.w-full')
  const stale: { html: string }[] = []
  inject(stale)
  expect(stale).toHaveLength(1)
  expect(stale[0].html).toContain('<style data-plugin="dsh-taiwind"')
  expect(stale[0].html).toContain('.w-full')
  expect(stale[0].html).not.toContain('dsh-taiwind-boot-style')
  expect(warn).toHaveBeenCalledTimes(2)

  // 插件卸载：图变成空，事件一到立刻重编，不需要任何定时器。
  entries = []
  compile.mockResolvedValue(styles('.w-xl { width: 36rem; }'))
  graphChanged()
  await vi.advanceTimersByTimeAsync(0)
  expect(compile).toHaveBeenLastCalledWith([], expect.any(Function))
  const updated = await request()
  expect(updated.status).toBe(200)
  expect(updated.body).toContain('.w-xl')
  expect(updated.headers.ETag).not.toBe(first.headers.ETag)
  disposers.splice(0).reverse().forEach(dispose => dispose())
  expect(unregister).toHaveBeenCalledOnce()
  expect(unsubscribe).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(0)
})

it('shows a non-blocking CSS veil when the first compilation fails with no cache', async () => {
  let route: any
  let inject: any
  let graphChanged = (): void => {}
  const warn = vi.fn()
  compile.mockRejectedValueOnce(new Error('multiple main.css entries found'))
  const ctx = {
    effect(callback: () => () => void) { disposers.push(callback()) },
    on(_event: string, callback: unknown) { inject = callback },
    logger: { warn },
    clientModules: {
      graph: () => ({ entries: [{ id: 'first' }] }),
      clientPath: (id: string) => `/plugins/${id}/dist/client.js`,
      onGraphChanged(callback: () => void) {
        graphChanged = callback
        return () => {}
      },
      onRebuilt: () => () => {},
    },
    webServer: {
      register(value: unknown) {
        route = value
        return () => {}
      },
    },
  } as unknown as HostContext
  await apply(ctx)

  const request = async () => {
    let status = 0
    let body: string | undefined
    await route.handler({ method: 'GET', headers: {} }, {
      setHeader() {},
      writeHead(value: number) { status = value },
      end(value?: string) { body = value },
    })
    return { status, body }
  }
  const rows: { html: string }[] = []
  inject(rows)
  expect(rows).toHaveLength(2)
  expect(rows[0].html).toContain('id="dsh-taiwind-boot-style"')
  expect(rows[0].html).toContain('@keyframes')
  // 覆盖层一比一复刻官方 Web boot 界面：HARNESS 字标 + 20px 环形进度 + 写死的英文提示。
  expect(rows[1].html).toContain('id="dsh-taiwind-boot"')
  expect(rows[1].html).toContain('role="status"')
  expect(rows[1].html).toContain('>HARNESS<')
  expect(rows[1].html).toContain('Loading appearance…')
  expect(rows[0].html).toContain('corner-shape:round')
  expect(rows[0].html).toContain('body[data-ds-dark-theme] #dsh-taiwind-boot')
  // 没有缓存兜底时才 503；且首屏不再有阻塞式 <link>，样式就绪前也没有东西能永久挡住界面。
  expect(rows[0].html).not.toContain('<link')
  expect((await request()).status).toBe(503)
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('multiple main.css entries found'))

  // 下一次重编译由图变化事件触发。
  compile.mockResolvedValue(styles('.w-full { width: 100%; }'))
  graphChanged()
  await vi.advanceTimersByTimeAsync(0)
  expect((await request()).status).toBe(200)
  expect((await request()).body).toContain('.w-full')
})

it('holds a stylesheet request during the first compile instead of failing it', async () => {
  let route: any
  let resolve!: (value: CompiledStyles) => void
  compile.mockReturnValueOnce(new Promise((done) => {
    resolve = done
  }))
  const ctx = {
    effect(callback: () => () => void) { disposers.push(callback()) },
    on() {},
    logger: { warn: vi.fn() },
    clientModules: {
      graph: () => ({ entries: [{ id: 'first' }] }),
      clientPath: (id: string) => `/plugins/${id}/dist/client.js`,
      onGraphChanged: () => () => {},
      onRebuilt: () => () => {},
    },
    webServer: {
      register(value: unknown) {
        route = value
        return () => {}
      },
    },
  } as unknown as HostContext
  const activation = apply(ctx)

  let status = 0
  let body: string | undefined
  const response = route.handler({ method: 'GET', headers: {} }, {
    setHeader() {},
    writeHead(value: number) { status = value },
    end(value?: string) { body = value },
  }) as Promise<void>
  expect(status).toBe(0)
  resolve(styles('.w-full { width: 100%; }'))
  await activation
  await response
  expect(status).toBe(200)
  expect(body).toContain('.w-full')
})

it('recompiles as soon as a client bundle is rebuilt', async () => {
  let route: any
  let rebuilt: ((id: string, rev: string) => void) | undefined
  compile.mockResolvedValueOnce(styles('.boot { color: red; }'))
  const ctx = {
    effect(callback: () => () => void) { disposers.push(callback()) },
    on() {},
    logger: { warn: vi.fn() },
    clientModules: {
      graph: () => ({ entries: [{ id: 'first' }] }),
      clientPath: (id: string) => `/plugins/${id}/dist/client.js`,
      onGraphChanged: () => () => {},
      onRebuilt(callback: (id: string, rev: string) => void) {
        rebuilt = callback
        return () => {}
      },
    },
    webServer: {
      register(value: unknown) {
        route = value
        return () => {}
      },
    },
  } as unknown as HostContext
  await apply(ctx)

  const body = async (): Promise<string | undefined> => {
    let text: string | undefined
    await route.handler({ method: 'GET', headers: {} }, {
      setHeader() {},
      writeHead() {},
      end(value?: string) { text = value },
    })
    return text
  }
  expect(await body()).toContain('.boot')

  compile.mockResolvedValue(styles('.rebuilt { color: blue; }'))
  rebuilt?.('first', 'rev-2')
  await vi.advanceTimersByTimeAsync(0)
  expect(await body()).toContain('.rebuilt')
})

it('recompiles on plugin install and uninstall, without any polling', async () => {
  let route: any
  let graphChanged = (): void => {}
  let rebuilt = (): void => {}
  let entries = [{ id: 'first', rev: 'rev-1' }]
  compile.mockResolvedValue(styles('.w-full { width: 100%; }'))
  const ctx = {
    effect(callback: () => () => void) { disposers.push(callback()) },
    on() {},
    logger: { warn: vi.fn() },
    clientModules: {
      graph: () => ({ entries }),
      clientPath: (id: string) => `/plugins/${id}/dist/client.js`,
      onGraphChanged(callback: () => void) {
        graphChanged = callback
        return () => {}
      },
      onRebuilt(callback: () => void) {
        rebuilt = callback
        return () => {}
      },
    },
    webServer: {
      register(value: unknown) {
        route = value
        return () => {}
      },
    },
  } as unknown as HostContext
  await apply(ctx)
  expect(compile).toHaveBeenCalledTimes(1)

  const body = async (): Promise<string | undefined> => {
    let text: string | undefined
    await route.handler({ method: 'GET', headers: {} }, {
      setHeader() {},
      writeHead() {},
      end(value?: string) { text = value },
    })
    return text
  }

  // 稳态：没有任何定时器，所以空闲多久都不会多编译一次。
  await vi.advanceTimersByTimeAsync(60000)
  expect(compile).toHaveBeenCalledTimes(1)
  expect(vi.getTimerCount()).toBe(0)

  // 安装插件：图新增一行，graph 事件触发一次重编，接口立刻带上新样式。
  compile.mockResolvedValue(styles('.w-xl { width: 36rem; }'))
  entries = [{ id: 'first', rev: 'rev-1' }, { id: 'notes', rev: 'rev-1' }]
  graphChanged()
  await vi.advanceTimersByTimeAsync(0)
  expect(compile).toHaveBeenCalledTimes(2)
  expect(compile).toHaveBeenLastCalledWith(
    [
      { id: 'first', path: '/plugins/first/dist/client.js' },
      { id: 'notes', path: '/plugins/notes/dist/client.js' },
    ],
    expect.any(Function),
  )
  expect(await body()).toContain('.w-xl')

  // 同一次产物变化经常先报 rebuilt 再报 graph：重复事件无害，
  // 内容没变时 compilePlugins 内部的内容哈希直接命中，不会再跑一遍 Tailwind。
  rebuilt()
  await vi.advanceTimersByTimeAsync(0)
  expect(await body()).toContain('.w-xl')

  // 卸载插件：图回到一行，同样由事件触发重编。
  compile.mockResolvedValue(styles('.w-grid { display: grid; }'))
  entries = [{ id: 'first', rev: 'rev-1' }]
  graphChanged()
  await vi.advanceTimersByTimeAsync(0)
  expect(compile).toHaveBeenLastCalledWith([{ id: 'first', path: '/plugins/first/dist/client.js' }], expect.any(Function))
  expect(await body()).toContain('.w-grid')

  // 产物重建不走 graph、只报 rebuilt：同样必须重编。
  compile.mockResolvedValue(styles('.w-sr { position: absolute; }'))
  entries = [{ id: 'first', rev: 'rev-2' }]
  rebuilt()
  await vi.advanceTimersByTimeAsync(0)
  expect(await body()).toContain('.w-sr')

  // 编译失败时继续下发上一版（降级），坏配置不会把界面打死。
  compile.mockRejectedValue(new Error('invalid config'))
  entries = [{ id: 'first', rev: 'rev-3' }]
  rebuilt()
  await vi.advanceTimersByTimeAsync(0)
  expect(await body()).toContain('.w-sr')

  // 签名/配置修好后，下一次事件立刻恢复。
  compile.mockResolvedValue(styles('.w-max { width: max-content; }'))
  entries = [{ id: 'first', rev: 'rev-4' }]
  rebuilt()
  await vi.advanceTimersByTimeAsync(0)
  expect(await body()).toContain('.w-max')

  expect(vi.getTimerCount()).toBe(0)
})

it('coalesces the rebuilt + graph event pair into one compile', async () => {
  let graphChanged = (): void => {}
  let rebuilt = (): void => {}
  const ctx = {
    effect(callback: () => () => void) { disposers.push(callback()) },
    on() {},
    logger: { warn: vi.fn() },
    clientModules: {
      graph: () => ({ entries: [{ id: 'first' }] }),
      clientPath: () => '/plugins/first/dist/client.js',
      onGraphChanged(callback: () => void) {
        graphChanged = callback
        return () => {}
      },
      onRebuilt(callback: () => void) {
        rebuilt = callback
        return () => {}
      },
    },
    webServer: { register: () => () => {} },
  } as unknown as HostContext
  await apply(ctx)
  expect(compile).toHaveBeenCalledOnce()

  // 宿主 rebuilt() 同步先报产物重建、再报图变化：同一批事件只跑一遍。
  rebuilt()
  graphChanged()
  await vi.advanceTimersByTimeAsync(0)
  expect(compile).toHaveBeenCalledTimes(2)
  expect(vi.getTimerCount()).toBe(0)
})

it('skips rewriting the cache when the digest did not change', async () => {
  let graphChanged = (): void => {}
  const ctx = {
    effect(callback: () => () => void) { disposers.push(callback()) },
    on() {},
    logger: { warn: vi.fn() },
    clientModules: {
      graph: () => ({ entries: [{ id: 'first' }] }),
      clientPath: () => '/plugins/first/dist/client.js',
      onGraphChanged(callback: () => void) {
        graphChanged = callback
        return () => {}
      },
      onRebuilt: () => () => {},
    },
    webServer: { register: () => () => {} },
  } as unknown as HostContext
  await apply(ctx)
  await vi.waitFor(() => expect(writeCache).toHaveBeenCalledOnce())

  // 同一次产物变化重复触发、内容没变：摘要相同，不再重写 styles.css / variants。
  graphChanged()
  await vi.advanceTimersByTimeAsync(0)
  expect(compile).toHaveBeenCalledTimes(2)
  expect(writeCache).toHaveBeenCalledOnce()
})

it('discards stale compilation when the graph changes during activation', async () => {
  let resolve!: (value: CompiledStyles) => void
  compile.mockReturnValueOnce(new Promise((done) => {
    resolve = done
  }))
  let changed = (): void => {}
  let entries = [{ id: 'removed' }]
  let inject: any
  const ctx = {
    effect(callback: () => () => void) { disposers.push(callback()) },
    on(_event: string, callback: unknown) { inject = callback },
    logger: { warn: vi.fn() },
    clientModules: {
      graph: () => ({ entries }),
      clientPath: (id: string) => `/plugins/${id}/client.js`,
      onGraphChanged(callback: () => void) {
        changed = callback
        return () => {}
      },
      onRebuilt: () => () => {},
    },
    webServer: { register: () => () => {} },
  } as unknown as HostContext
  const activation = apply(ctx)
  entries = []
  changed()
  resolve(styles('.removed {}'))
  await activation
  expect(compile).toHaveBeenCalledTimes(2)
  expect(compile).toHaveBeenLastCalledWith([], expect.any(Function))
  const rows: { html: string }[] = []
  inject(rows)
  expect(rows[0].html).not.toContain('.removed')
})

it('serves the on-disk cache on a cold start even when compilation fails', async () => {
  const cached = '.cached { color: red; }'
  await writeStylesCache({ digest: 'a'.repeat(64), css: cached, entries: {} })
  let route: any
  let inject: any
  compile.mockRejectedValue(new Error('boom'))
  const ctx = {
    effect(callback: () => () => void) { disposers.push(callback()) },
    on(_event: string, callback: unknown) { inject = callback },
    logger: { warn: vi.fn() },
    clientModules: {
      graph: () => ({ entries: [{ id: 'first' }] }),
      clientPath: (id: string) => `/plugins/${id}/dist/client.js`,
      onGraphChanged: () => () => {},
      onRebuilt: () => () => {},
    },
    webServer: {
      register(value: unknown) {
        route = value
        return () => {}
      },
    },
  } as unknown as HostContext
  await apply(ctx)

  const rows: { html: string }[] = []
  inject(rows)
  expect(rows).toHaveLength(1)
  expect(rows[0].html).toContain('<style data-plugin="dsh-taiwind"')
  expect(rows[0].html).toContain('.cached')

  let status = 0
  let body: string | undefined
  const headers: Record<string, string> = {}
  await route.handler({ method: 'GET', headers: {} }, {
    setHeader(key: string, value: string) { headers[key] = value },
    writeHead(value: number) { status = value },
    end(value?: string) { body = value },
  })
  expect(status).toBe(200)
  expect(body).toContain('.cached')
  // ETag 只跟产物内容有关：磁盘缓存和本轮编译拿到同一份 CSS 时是同一个值。
  expect(headers.ETag).toBe(`"${styles(cached).digest}"`)
})

it('hands a cold-start veil over to a real style on the first successful fetch', async () => {
  const style = { tagName: 'STYLE', dataset: {}, textContent: '', remove: vi.fn() }
  const link = { tagName: 'LINK', dataset: {}, textContent: '', remove: vi.fn() }
  const bootStyle = { remove: vi.fn() }
  const bootRoot = { remove: vi.fn() }
  const append = vi.fn()
  vi.stubGlobal('document', {
    baseURI: 'https://example.test/prefix/',
    head: {
      querySelector: (selector: string) => selector.startsWith('style') ? null : link,
      append,
    },
    getElementById: (id: string) => id === 'dsh-taiwind-boot-style' ? bootStyle : bootRoot,
    createElement: (tag: string) => {
      expect(tag).toBe('style')
      return style
    },
  })
  const sync = graphSync()
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(new Response('.w-full { width: 100%; }', { headers: { ETag: '"ready"' } }))
  vi.stubGlobal('fetch', fetcher)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  disposers.push(mountStyles(sync.ctx))
  await vi.advanceTimersByTimeAsync(0)
  expect(append).toHaveBeenCalledExactlyOnceWith(style)
  expect(style.textContent).toBe('')
  // 取样式失败也立刻揭晓引导层：界面照常显示，只是样式可能还是上次的。
  expect(bootStyle.remove).toHaveBeenCalledOnce()
  expect(bootRoot.remove).toHaveBeenCalledOnce()
  // 没有轮询：不会再自己重试第二次。
  await vi.advanceTimersByTimeAsync(60000)
  expect(fetcher).toHaveBeenCalledOnce()

  // 下一次插件图变化才补取，拿到样式后接管并移除阻塞式 link。
  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(style.textContent).toContain('.w-full')
  expect(link.remove).toHaveBeenCalledOnce()
  expect(fetcher.mock.calls[1][1].headers).toEqual({})
  expect(vi.getTimerCount()).toBe(0)
})

it('starts with the inline ETag so the first refresh can reuse the served stylesheet', async () => {
  const style = { dataset: { etag: '"inline"' }, textContent: '.inline {}', remove: vi.fn() }
  const append = vi.fn()
  vi.stubGlobal('document', {
    baseURI: 'https://example.test/',
    head: {
      querySelector: (selector: string) => selector.startsWith('style') ? style : null,
      append,
    },
    getElementById: () => null,
    createElement: vi.fn(),
  })
  const sync = graphSync()
  const fetcher = vi.fn().mockResolvedValueOnce(new Response(null, { status: 304 }))
  vi.stubGlobal('fetch', fetcher)
  disposers.push(mountStyles(sync.ctx))
  await vi.advanceTimersByTimeAsync(0)
  expect(append).not.toHaveBeenCalled()
  // 首屏已经内联过样式，客户端直接拿内联的 ETag 做条件请求。
  expect(fetcher).toHaveBeenCalledOnce()
  expect(fetcher.mock.calls[0][1].headers).toEqual({ 'If-None-Match': '"inline"' })
  expect(style.textContent).toBe('.inline {}')
  expect(style.remove).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
})

it('adopts the boot style, conditionally refreshes it, preserves it on failure, and aborts on disposal', async () => {
  const style = { dataset: {}, textContent: '.boot {}', remove: vi.fn() }
  const link = { remove: vi.fn() }
  const append = vi.fn()
  const createElement = vi.fn()
  vi.stubGlobal('document', {
    baseURI: 'https://example.test/prefix/',
    head: { querySelector: (selector: string) => selector === 'style[data-plugin="dsh-taiwind"][data-plugin-css="utilities"]' ? style : link, append },
    getElementById: () => null,
    createElement,
  })
  const sync = graphSync()
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response('.w-full {}', { headers: { ETag: '"one"' } }))
    .mockResolvedValueOnce(new Response(null, { status: 304 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
  vi.stubGlobal('fetch', fetcher)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  const dispose = mountStyles(sync.ctx)
  disposers.push(dispose)
  await vi.advanceTimersByTimeAsync(0)
  expect(createElement).not.toHaveBeenCalled()
  expect(append).not.toHaveBeenCalled()
  expect(String(fetcher.mock.calls[0][0])).toBe('https://example.test/prefix/plugins/taiwind.css')
  expect(style.textContent).toBe('.w-full {}')
  expect(link.remove).toHaveBeenCalledOnce()

  // 稳态零请求：没有定时器，空闲多久都不发请求。
  await vi.advanceTimersByTimeAsync(60000)
  expect(fetcher).toHaveBeenCalledOnce()

  // 同步中（插件安装/卸载进行中）不刷新；收敛后才带 ETag 条件请求一次。
  sync.begin()
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher).toHaveBeenCalledOnce()
  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(fetcher.mock.calls[1][1].headers).toEqual({ 'If-None-Match': '"one"' })
  expect(style.textContent).toBe('.w-full {}')

  // 接口报错时保留上一份样式，只告警一次。
  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher).toHaveBeenCalledTimes(3)
  expect(style.textContent).toBe('.w-full {}')
  expect(console.warn).toHaveBeenCalledOnce()

  // 在途请求期间的多条图变更合并成一次补跑。
  let finish!: (response: Response) => void
  fetcher.mockImplementationOnce(() => new Promise((done) => {
    finish = done
  }))
  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  sync.settle()
  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher).toHaveBeenCalledTimes(4)
  const signal = fetcher.mock.calls[3][1].signal as AbortSignal
  disposers.splice(0).forEach(cleanup => cleanup())
  expect(signal.aborted).toBe(true)
  expect(style.remove).toHaveBeenCalledOnce()
  expect(sync.listeners()).toBe(0)
  finish(new Response('.late {}'))
  await vi.advanceTimersByTimeAsync(0)
  expect(style.textContent).toBe('.w-full {}')
  expect(fetcher).toHaveBeenCalledTimes(4)
  expect(vi.getTimerCount()).toBe(0)
})

function stubStylesheetDom(initialText: string, initialEtag = '') {
  const style = { dataset: initialEtag ? { etag: initialEtag } : {}, textContent: initialText, remove: vi.fn() }
  const bootStyle = { remove: vi.fn() }
  const bootRoot = { remove: vi.fn() }
  vi.stubGlobal('document', {
    baseURI: 'https://example.test/prefix/',
    head: {
      querySelector: (selector: string) => selector.startsWith('style') ? style : null,
      append: vi.fn(),
    },
    getElementById: (id: string) => id === 'dsh-taiwind-boot-style' ? bootStyle : bootRoot,
    createElement: vi.fn(() => style),
  })
  return { style, bootStyle, bootRoot }
}

function errorResponseWithStream(status: number, text = 'error body') {
  let cancelCalls = 0
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text))
    },
    cancel() {
      cancelCalls += 1
    },
  })
  return { response: new Response(stream, { status }), cancelCalls: () => cancelCalls }
}

it('cancels error response bodies on 401/403/404/500, keeps style and ETag, and recovers on 200', async () => {
  const { style, bootStyle, bootRoot } = stubStylesheetDom('.initial {}', '"initial"')
  const failures = [401, 403, 404, 500].map(status => ({ status, ...errorResponseWithStream(status) }))
  const fetcher = vi.fn()
    .mockResolvedValueOnce(new Response('.first {}', { headers: { ETag: '"one"' } }))
  for (const failure of failures)
    fetcher.mockResolvedValueOnce(failure.response)
  fetcher.mockResolvedValueOnce(new Response('.recovered {}', { headers: { ETag: '"two"' } }))
  vi.stubGlobal('fetch', fetcher)
  vi.spyOn(console, 'warn').mockImplementation(() => {})

  const sync = graphSync()
  disposers.push(mountStyles(sync.ctx))
  await vi.advanceTimersByTimeAsync(0)
  expect(style.textContent).toBe('.first {}')

  for (let i = 0; i < failures.length; i++) {
    const { status } = failures[i]
    sync.settle()
    await vi.advanceTimersByTimeAsync(0)
    expect(failures[i].cancelCalls()).toBe(1)
    expect(style.textContent).toBe('.first {}')
    expect(console.warn).toHaveBeenLastCalledWith(`dsh-taiwind: Stylesheet request failed (${status}); keeping previous stylesheet`)
    expect(bootStyle.remove).toHaveBeenCalled()
    expect(bootRoot.remove).toHaveBeenCalled()
    // 失败不推进 ETag：本次与下一次条件请求仍带上一次成功响应的 ETag。
    expect(fetcher.mock.calls[i + 1][1].headers).toEqual({ 'If-None-Match': '"one"' })
  }

  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher).toHaveBeenCalledTimes(6)
  expect(fetcher.mock.calls[5][1].headers).toEqual({ 'If-None-Match': '"one"' })
  expect(style.textContent).toBe('.recovered {}')

  sync.settle()
  fetcher.mockResolvedValueOnce(new Response(null, { status: 304 }))
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher.mock.calls[6][1].headers).toEqual({ 'If-None-Match': '"two"' })
  expect(style.textContent).toBe('.recovered {}')
  expect(vi.getTimerCount()).toBe(0)
})

it('leaves 304 responses without reading body, cancelling, or updating style and ETag', async () => {
  const { style } = stubStylesheetDom('.one {}', '"one"')
  const first304 = new Response(null, { status: 304 })
  const firstText = vi.spyOn(first304, 'text')
  const second304 = new Response(null, { status: 304 })
  const secondText = vi.spyOn(second304, 'text')
  const fetcher = vi.fn()
    .mockResolvedValueOnce(first304)
    .mockResolvedValueOnce(new Response('.two {}', { headers: { ETag: '"two"' } }))
    .mockResolvedValueOnce(second304)
  vi.stubGlobal('fetch', fetcher)
  vi.spyOn(console, 'warn').mockImplementation(() => {})

  const sync = graphSync()
  disposers.push(mountStyles(sync.ctx))
  await vi.advanceTimersByTimeAsync(0)
  expect(first304.body).toBeNull()
  expect(firstText).not.toHaveBeenCalled()
  expect(style.textContent).toBe('.one {}')
  expect(console.warn).not.toHaveBeenCalled()

  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher.mock.calls[1][1].headers).toEqual({ 'If-None-Match': '"one"' })
  expect(style.textContent).toBe('.two {}')

  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  expect(fetcher.mock.calls[2][1].headers).toEqual({ 'If-None-Match': '"two"' })
  expect(secondText).not.toHaveBeenCalled()
  expect(style.textContent).toBe('.two {}')
  expect(vi.getTimerCount()).toBe(0)
})

it('swallows cancel() rejection without unhandled rejection and keeps the original error path', async () => {
  const { style } = stubStylesheetDom('.before {}')
  const failing = new Response('failure body', { status: 500 })
  const cancelSpy = vi.spyOn(failing.body!, 'cancel').mockRejectedValue(new Error('cancel failed'))
  const unhandled: unknown[] = []
  const onUnhandled = (reason: unknown): void => {
    unhandled.push(reason)
  }
  process.on('unhandledRejection', onUnhandled)
  const fetcher = vi.fn()
    .mockResolvedValueOnce(failing)
    .mockResolvedValueOnce(new Response('.after {}', { headers: { ETag: '"ok"' } }))
  vi.stubGlobal('fetch', fetcher)
  vi.spyOn(console, 'warn').mockImplementation(() => {})

  try {
    const sync = graphSync()
    disposers.push(mountStyles(sync.ctx))
    await vi.advanceTimersByTimeAsync(0)
    for (let i = 0; i < 5; i++)
      await Promise.resolve()
    expect(cancelSpy).toHaveBeenCalledOnce()
    expect(style.textContent).toBe('.before {}')
    expect(console.warn).toHaveBeenCalledExactlyOnceWith('dsh-taiwind: Stylesheet request failed (500); keeping previous stylesheet')

    sync.settle()
    await vi.advanceTimersByTimeAsync(0)
    for (let i = 0; i < 5; i++)
      await Promise.resolve()
    expect(unhandled).toEqual([])
    expect(style.textContent).toBe('.after {}')
  }
  finally {
    process.off('unhandledRejection', onUnhandled)
  }
})

it('consumes error responses when body is null or missing and tolerates text-less mocks', async () => {
  const { style } = stubStylesheetDom('.kept {}')
  const nullBodyResponse = new Response('body text', { status: 404 })
  Object.defineProperty(nullBodyResponse, 'body', { value: null })
  const textSpy = vi.spyOn(nullBodyResponse, 'text')
  const textlessMock = { ok: false, status: 502, body: null, headers: new Headers() } as unknown as Response
  const fetcher = vi.fn()
    .mockResolvedValueOnce(nullBodyResponse)
    .mockResolvedValueOnce(textlessMock)
    .mockResolvedValueOnce(new Response('.restored {}', { headers: { ETag: '"ok"' } }))
  vi.stubGlobal('fetch', fetcher)
  vi.spyOn(console, 'warn').mockImplementation(() => {})

  const sync = graphSync()
  disposers.push(mountStyles(sync.ctx))
  await vi.advanceTimersByTimeAsync(0)
  expect(textSpy).toHaveBeenCalledTimes(1)
  expect(style.textContent).toBe('.kept {}')
  expect(console.warn).toHaveBeenLastCalledWith('dsh-taiwind: Stylesheet request failed (404); keeping previous stylesheet')

  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  expect(style.textContent).toBe('.kept {}')
  expect(console.warn).toHaveBeenLastCalledWith('dsh-taiwind: Stylesheet request failed (502); keeping previous stylesheet')

  sync.settle()
  await vi.advanceTimersByTimeAsync(0)
  expect(style.textContent).toBe('.restored {}')
  expect(vi.getTimerCount()).toBe(0)
})
