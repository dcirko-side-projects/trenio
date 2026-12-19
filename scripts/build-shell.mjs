import { readFile, readdir, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

if (process.argv[2]) process.chdir(process.argv[2])
const path = 'dist/task-push-sw.js'
const files = ['/', '/manifest.webmanifest']
for (const dir of ['assets', 'icons']) {
  for (const file of (await readdir('dist/' + dir)).sort()) files.push('/' + dir + '/' + file)
}
const source = await readFile(path, 'utf8')
const hash = createHash('sha256').update(source)
for (const url of files) hash.update(await readFile(url === '/' ? 'dist/index.html' : 'dist' + url))
await writeFile(path, source.replace('/*BUILD_FILES*/[]', JSON.stringify(files)).replace('shell-dev', 'shell-' + hash.digest('hex').slice(0, 16)))
