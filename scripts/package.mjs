import { readdir, rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { buildPlans, buildView } from './build.mjs'

await rm(resolve(import.meta.dirname, '../out/cete-plans'), { recursive: true, force: true })
await buildPlans(resolve(import.meta.dirname, '../out/cete-plans'))

const views = resolve(import.meta.dirname, '../views')
for (const item of await readdir(views, { withFileTypes: true })) {
  if (item.isDirectory()) await buildView(resolve(views, item.name), resolve(import.meta.dirname, '../out/cete-plans'))
}
