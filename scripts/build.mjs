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
  await build({
    entryPoints: Object.fromEntries(entries.map(({ name }) => [name, join(root, name, 'view.ts')])),
    bundle: true, format: 'iife', platform: 'browser', target: 'chrome135', outdir: output,
    outExtension: { '.js': '.view.js' }, legalComments: 'eof',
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

/** A UI-only release has no server, native module, model registration or profile access. */
export async function buildView(directory, output) {
  const manifest = JSON.parse(await readFile(join(directory, 'manifest.json'), 'utf8'))
  const { id, mode, views } = manifest
  if (mode !== 'view' || !/^[a-z][a-z0-9_]{0,31}$/.test(id) || manifest.apiVersion !== 1 ||
      !manifest.name || !manifest.description?.zh || !manifest.description?.en || !views?.length ||
      !views.every(slot => ['page', 'panel', 'dialog'].includes(slot))) throw Error('Invalid view manifest')
  await mkdir(output, { recursive: true })
  await writeFile(join(output, id + '.json'), JSON.stringify({ manifest }), { flag: 'wx' })
  await build({ entryPoints: [join(directory, 'view.ts')], bundle: true, format: 'iife', platform: 'browser',
    target: 'chrome135', outfile: join(output, id + '.view.js'), legalComments: 'eof' })
}
