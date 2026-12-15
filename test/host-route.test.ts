import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { Context } from '@deepseek-ai/cordis'
import { ConnectionAuthentication, HostConnectionService } from '@deepseek-ai/dsh-client-connection'
import { WebServer } from '@deepseek-ai/dsh-host-webserver'
import { afterEach, beforeEach, expect, it } from 'vitest'
import * as taiwind from '../src/index'

/**
 * 真实宿主链路：0.2.3 起 WebServer 在派发前按路由的 `auth` 策略走
 * `webserver/authorize`，凭据校验来自 `connection.authentication`。
 * 这条用例把真实的 WebServer 与 Connection 装起来，确认样式表路由
 * 既不是匿名可取，也不会因为插件自己校验凭据而 400。
 */

const originalHome = process.env.DSH_HOME
let dshHome = ''
const hosts: Context[] = []

beforeEach(async () => {
  dshHome = await mkdtemp(join(tmpdir(), 'dsh-taiwind-host-'))
  process.env.DSH_HOME = dshHome
})

/** 落盘是「不阻塞下发」的异步写：用例结束时那次写可能还在飞，带退避重试地清理。 */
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
  for (const root of hosts.splice(0))
    await root.fiber.dispose()
  if (originalHome === undefined)
    delete process.env.DSH_HOME
  else
    process.env.DSH_HOME = originalHome
  await removeHome(dshHome)
})

async function startHost() {
  const root = new Context()
  hosts.push(root)
  const authentication = new ConnectionAuthentication(root)
  const connection = new HostConnectionService(root, [])
  await root.plugin(WebServer, { host: '127.0.0.1', port: 0 })
  const port = root.webServer.port
  expect(port).toBeTypeOf('number')

  // 只认注入的 provider：没有它，任何请求都拿不到 Peer。
  authentication.register({
    authenticate(request) {
      const headers = request.headers as Record<string, string | undefined>
      return headers['x-test-token'] === 'ok' ? connection.browserPeer : undefined
    },
  })
  const entries = [{ id: 'example-1' }]
  const graph = new Set<() => void>()
  const rebuilt = new Set<() => void>()
  root.provide('clientModules', {
    graph: () => ({ entries }),
    clientPath: (id: string) => fileURLToPath(new URL(`../examples/${id}/lib/client.js`, import.meta.url)),
    onGraphChanged(callback: () => void) {
      graph.add(callback)
      return () => graph.delete(callback)
    },
    onRebuilt(callback: () => void) {
      rebuilt.add(callback)
      return () => rebuilt.delete(callback)
    },
  })
  const url = `http://127.0.0.1:${port}/plugins/taiwind.css`
  const request = () => fetch(url, { headers: { 'x-test-token': 'ok' } })
  const injections = () => root.webServer.collectIndexInjections(connection.browserPeer)
  return { root, url, request, injections, graph, rebuilt, entries }
}

it('serves the stylesheet only to a Peer the connection authentication provider admits', async () => {
  const { root, url } = await startHost()
  await root.plugin(taiwind)

  expect((await fetch(url)).status).toBe(401)

  const admitted = await fetch(url, { headers: { 'x-test-token': 'ok' } })
  expect(admitted.status).toBe(200)
  expect(admitted.headers.get('content-type')).toBe('text/css; charset=utf-8')
  expect(admitted.headers.get('cache-control')).toBe('private, max-age=0, must-revalidate')
  const css = await admitted.text()
  expect(css).toContain('.w-full')

  const etag = admitted.headers.get('etag')
  expect(etag).toBeTruthy()
  expect((await fetch(url, { headers: { 'x-test-token': 'ok', 'if-none-match': etag! } })).status).toBe(304)
  expect((await fetch(url, { method: 'HEAD', headers: { 'x-test-token': 'ok' } })).status).toBe(200)
  expect((await fetch(url, { method: 'POST', headers: { 'x-test-token': 'ok' } })).status).toBe(405)
})

it.each([0, 1])('keeps CSS live after removing entry %i and releases it after the last entry', async (first) => {
  const { root, request, injections, graph, rebuilt, entries } = await startHost()
  const plugins = [root.plugin(taiwind), root.plugin(taiwind)]
  await Promise.all(plugins)
  expect([graph.size, rebuilt.size]).toEqual([1, 1])
  expect(injections()).toHaveLength(1)
  const initial = await request()
  expect(initial.status).toBe(200)
  expect(await initial.text()).not.toContain('.w-notes-panel')

  await plugins[first].dispose()
  entries.push({ id: 'example-2' })
  for (const notify of graph)
    notify()
  const updated = await request()
  expect(updated.status).toBe(200)
  expect(await updated.text()).toContain('.w-notes-panel')
  expect(injections()).toHaveLength(1)

  await plugins[1 - first].dispose()
  expect([graph.size, rebuilt.size]).toEqual([0, 0])
  expect(injections()).toHaveLength(0)
  expect((await request()).status).toBe(404)
  await root.plugin(taiwind)
  expect((await request()).status).toBe(200)
})

it('keeps independent hosts alive separately', async () => {
  const a = await startHost()
  const b = await startHost()
  const plugin = a.root.plugin(taiwind)
  await Promise.all([plugin, b.root.plugin(taiwind)])
  await plugin.dispose()
  expect((await a.request()).status).toBe(404)
  expect((await b.request()).status).toBe(200)
})

it('retries after a failed shared activation without taking over an existing route', async () => {
  const { root, request, graph, rebuilt } = await startHost()
  const unregister = root.webServer.register({
    kind: 'exact',
    path: '/plugins/taiwind.css',
    auth: 'required',
    handler: (_req, res) => { res.end('existing') },
  })
  const results = await Promise.allSettled([root.plugin(taiwind), root.plugin(taiwind)])
  expect(results.map(r => r.status)).toEqual(['rejected', 'rejected'])
  expect([graph.size, rebuilt.size]).toEqual([0, 0])
  expect(await (await request()).text()).toBe('existing')
  unregister()
  await root.plugin(taiwind)
  expect(await (await request()).text()).toContain('.w-full')
})

it('refuses to serve a different graph on an occupied stylesheet URL', async () => {
  const { root, request } = await startHost()
  await root.plugin(taiwind)
  const isolated = root.isolate('clientModules')
  isolated.provide('clientModules', root.get('clientModules'))
  await expect(Promise.resolve(isolated.plugin(taiwind))).rejects.toThrow(/clientModules/)
  expect((await request()).status).toBe(200)
})

it('declares the authentication service and a required-auth route', () => {
  expect(taiwind.inject).toEqual(['clientModules', 'webServer', 'connection.authentication'])
})
