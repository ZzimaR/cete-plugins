import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { build } from 'esbuild'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

export async function buildPlans(output) {
  const root = resolve(import.meta.dirname, '../plans')
  const entries = (await readdir(root, { withFileTypes: true })).filter(item => item.isDirectory())
  await mkdir(output, { recursive: true })
  const result = await build({
    entryPoints: Object.fromEntries(entries.map(({ name }) => [name, join(root, name, 'runtime.ts')])),
    bundle: true, format: 'cjs', platform: 'node', target: 'node22', metafile: true,
    outdir: output, outExtension: { '.js': '.cjs' }, legalComments: 'eof',
  })
  const load = createRequire(import.meta.url)
  for (const { name } of entries) {
    const file = resolve(output, name + '.cjs')
    delete load.cache[file]
    const { manifest } = load(file)
    if (manifest.id !== name) throw Error('Plan ID must match directory ' + name)
    const sha256 = createHash('sha256').update(await readFile(file)).digest('hex')
    await writeFile(resolve(output, name + '.json'), JSON.stringify({ manifest, sha256 }) + '\n')
  }
  return result
}
