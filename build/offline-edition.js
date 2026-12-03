import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'

const workerName = 'offline-worker.js'
const workerFile = new URL('../src/offline-worker.js', import.meta.url)

export function offlineEdition() {
  return {
    name: 'juanjian-offline-edition',
    apply: 'build',
    async writeBundle(output) {
      const directory = resolve(output.dir)
      const files = await readdir(directory, { recursive: true, withFileTypes: true })
      const assets = files
        .filter((file) => file.isFile() && file.name !== workerName && !file.name.endsWith('.map'))
        .map((file) => join(file.parentPath, file.name).slice(directory.length + 1).split(sep).join('/'))
        .sort()
      const source = await readFile(workerFile, 'utf8')
      const contents = await Promise.all(assets.map((file) => readFile(join(directory, file))))
      const hash = createHash('sha256').update(source)
      const filesWithIntegrity = assets.map((path, index) => {
        const integrity = `sha256-${createHash('sha256').update(contents[index]).digest('base64')}`
        hash.update(path).update(integrity)
        return { path, integrity }
      })
      const revision = hash.digest('hex').slice(0, 16)
      const manifest = JSON.stringify({ assets: filesWithIntegrity, revision })
      await writeFile(join(directory, workerName), source.replace('OFFLINE_EDITION_MANIFEST', manifest))
    },
  }
}
