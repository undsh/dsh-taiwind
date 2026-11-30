import type { Context } from '@deepseek-ai/cordis'
// 激活 `connection.authentication` 的 Context 合并：`inject` 声明的服务名来自这里。
import type {} from '@deepseek-ai/dsh-client-connection'
import type { ClientModuleRegistry } from '@deepseek-ai/dsh-client-modules'
import type { WebServer } from '@deepseek-ai/dsh-host-webserver'

export type HostContext = Context & {
  clientModules: ClientModuleRegistry
  webServer: WebServer
}
