import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const runtime = fileURLToPath(new URL('./.preview/', import.meta.url))
const bundledJava = join(runtime, 'java/Contents/Home/bin/java')
const java = existsSync(bundledJava) ? bundledJava : process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin/java') : 'java'
const jar = process.env.HALO_JAR || join(runtime, 'halo.jar')
if (!existsSync(jar)) throw new Error('用 HALO_JAR 指定 Halo 社区版运行包，或放入 .preview/halo.jar。')
const server = spawn(java, [
  '-Xms64m', '-Xmx512m', '-Dfile.encoding=UTF-8', '-jar', jar,
  '--server.address=127.0.0.1', '--server.port=8090', '--halo.external-url=http://127.0.0.1:8090',
  '--halo.work-dir=' + join(runtime, 'home'), '--halo.security.basic-auth.disabled=false',
  '--management.endpoints.web.exposure.include=health',
], { stdio: 'inherit' })
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => server.kill(signal))
server.on('error', error => { console.error(error.message); process.exitCode = 1 })
server.on('exit', code => { process.exitCode = code ?? 0 })
