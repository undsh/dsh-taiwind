import { Context } from "@deepseek-ai/cordis";
import { ClientModuleRegistry } from "@deepseek-ai/dsh-client-modules";
import { WebServer } from "@deepseek-ai/dsh-host-webserver";
//#region src/types.d.ts
type HostContext = Context & {
  clientModules: ClientModuleRegistry;
  webServer: WebServer;
};
//#endregion
//#region src/index.d.ts
declare const name = "dsh-taiwind";
/**
 * `connection:authentication` 是 0.4.0 起唯一的凭据校验入口（Cordis 4.3 起以 `:` 命名关联服务）：
 * 宿主 WebServer 在派发前用它准入本插件的样式表路由。服务缺席时插件不激活，而不是放行请求。
 */
declare const inject: string[];
declare function apply(ctx: HostContext): Promise<void>;
//#endregion
export { apply, inject, name };