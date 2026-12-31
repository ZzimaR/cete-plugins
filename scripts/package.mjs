import { resolve } from 'node:path'
import { buildPlans } from './build.mjs'

await buildPlans(resolve(import.meta.dirname, '../out/cete-plans'))
