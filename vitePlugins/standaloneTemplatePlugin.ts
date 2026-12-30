import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { build, type Plugin } from 'vite'

export function standaloneTemplatePlugin(): Plugin {
  let buildInProgress: ReturnType<typeof build> | undefined

  return {
    name: 'standalone-template',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(
        '/__chronicler/standalone-template',
        async (request, response, next) => {
          if (request.method !== 'GET') {
            next()
            return
          }

          try {
            if (!buildInProgress) {
              const configFile = server.config.configFile
              buildInProgress = build(configFile ? { configFile } : {}).finally(
                () => {
                  buildInProgress = undefined
                },
              )
            }
            await buildInProgress

            const templatePath = resolve(
              server.config.root,
              server.config.build.outDir,
              'index.html',
            )
            const template = await readFile(templatePath, 'utf8')
            response.statusCode = 200
            response.setHeader('Content-Type', 'text/html; charset=utf-8')
            response.setHeader('Cache-Control', 'no-store')
            response.end(template)
          } catch (error: unknown) {
            const message =
              error instanceof Error ? error.message : 'Unknown build error.'
            server.config.logger.error(
              `Could not prepare standalone export template: ${message}`,
            )
            response.statusCode = 500
            response.setHeader('Content-Type', 'text/plain; charset=utf-8')
            response.end(
              'Could not prepare the standalone viewer. Check the development server output.',
            )
          }
        },
      )
    },
  }
}
