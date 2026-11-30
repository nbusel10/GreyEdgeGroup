/**
 * Loads the TypeScript route registry through Vite so scripts share the
 * same content imports as the app.
 */
import { createServer } from 'vite'

export async function loadRegistry() {
  const server = await createServer({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  })
  try {
    return await server.ssrLoadModule('/src/seo/registry.ts')
  } finally {
    await server.close()
  }
}
