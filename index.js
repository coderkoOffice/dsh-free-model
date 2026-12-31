/**
 * Host half of the free-model guide.
 *
 * Registers one authenticated prefix route on DSH's web server. The browser
 * half only talks to that same-origin route; all configuration and credential
 * writes go through DSH's configEditor and credentials services.
 */

import { API_PREFIX, createFreeModelsRuntime } from './lib/runtime.js'

export const inject = ['webServer', 'configEditor', 'credentials', 'llm']

export function apply(ctx) {
  const runtime = createFreeModelsRuntime(ctx)
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    // Only the version-only health probe is anonymous; every configuration,
    // model-list, and credential operation uses the default required auth.
    auth: request => request.url.pathname === `${API_PREFIX}/health` ? 'anonymous' : 'required',
    handler: (req, res) => runtime.handle(req, res),
  }), 'free-models-guide: same-origin API')
}
