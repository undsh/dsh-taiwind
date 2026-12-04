import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { Context } from '@deepseek-ai/cordis'
import { ConnectionAuthentication, HostConnectionService } from '@deepseek-ai/dsh-client-connection'
import { WebServer } from '@deepseek-ai/dsh-host-webserver'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { apply, inject } from '../src/index'

/**
 * 真实宿主链路：0.2.3 起 WebServer 在派发前按路由的 `auth` 策略走
 * `webserver/authorize`，凭据校验来自 `connection.authentication`。
 * 这条用例把真实的 WebServer 与 Connection 装起来，确认样式表路由
 * 既不是匿名可取，也不会因为插件自己校验凭据而 400。
 */

const clientBundle = fileURLToPath(new URL('../examples/example-1/lib/client.js', import.meta.url))
const originalHome = process.env.DSH_HOME
let dshHome = ''
let fiber: { dispose: () => Promise<void> } | undefined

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
  await fiber?.dispose()
  fiber = undefined
  if (originalHome === undefined)
    delete process.env.DSH_HOME
  else
    process.env.DSH_HOME = originalHome
  await removeHome(dshHome)
})

it('serves the stylesheet only to a Peer the connection authentication provider admits', async () => {
  const root = new Context()
  const authentication = new ConnectionAuthentication(root)
  const connection = new HostConnectionService(root, [])
  fiber = root.plugin(WebServer, { host: '127.0.0.1', port: 0 }) as unknown as { dispose: () => Promise<void> }
  for (let attempt = 0; attempt < 500 && root.webServer?.port === undefined; attempt++)
    await new Promise(resolve => setTimeout(resolve, 10))
  const port = root.webServer.port
  expect(port).toBeTypeOf('number')

  // 只认注入的 provider：没有它，任何请求都拿不到 Peer。
  authentication.register({
    authenticate(request) {
      const headers = request.headers as Record<string, string | undefined>
      return headers['x-test-token'] === 'ok' ? connection.browserPeer : undefined
    },
  })
  root.provide('clientModules', {
    graph: () => ({ entries: [{ id: 'example-1' }] }),
    clientPath: () => clientBundle,
    onGraphChanged: () => () => {},
    onRebuilt: () => () => {},
  })

  await apply(root as never)

  const url = `http://127.0.0.1:${port}/plugins/taiwind.css`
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

it('declares the authentication service and a required-auth route', () => {
  expect(inject).toEqual(['clientModules', 'webServer', 'connection.authentication'])
})
