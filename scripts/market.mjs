import { isDeepStrictEqual } from 'node:util'
import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// Use the exact same parser as the desktop installer, including its secret checks.
const desktop = process.env.CETE_ROOT ? resolve(process.env.CETE_ROOT, 'apps/desktop') : dirname(root)
const { bundle } = await import(pathToFileURL(join(desktop, 'src/extensions/packages.ts')).href)
const reserved = new Set(readdirSync(join(root, 'plans'), { withFileTypes: true })
  .filter(item => item.isDirectory()).map(item => item.name))
const marketDir = join(root, 'market')
const indexPath = join(marketDir, 'index.json')
const checkOnly = process.argv.includes('--check')

const entries = readdirSync(marketDir, { withFileTypes: true })
  .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))

const items = []
for (const entry of entries) {
  const manifestPath = join(marketDir, entry.name, 'manifest.json')
  const stat = lstatSync(manifestPath, { throwIfNoEntry: false })
  if (!stat?.isFile() || stat.size > 256 * 1024) throw Error('Invalid manifest in ' + entry.name)
  const raw = readFileSync(manifestPath)
  const parsed = JSON.parse(raw.toString('utf8').replace(/^\uFEFF/, ''))
  const plugin = bundle(parsed)
  if (parsed.schemaVersion !== 1 || reserved.has(plugin.id)) throw Error('Invalid template ' + entry.name)
  for (const field of Object.keys(parsed)) {
    const value = field === 'homepage' ? new URL(parsed.homepage).href : parsed[field]
    if (!Object.hasOwn(plugin, field) || !isDeepStrictEqual(value, plugin[field])) {
      throw Error('Unexpected or noncanonical field in ' + entry.name + ' / ' + field)
    }
  }
  if (plugin.id !== entry.name) {
    throw new Error(`Directory "${entry.name}" does not match manifest id "${plugin.id}"`)
  }
  const chinese = plugin.locales?.zh
  if (!plugin.description || !chinese?.description || !/\p{Script=Han}/u.test(chinese.description) ||
      /\p{Script=Han}/u.test(plugin.name + plugin.description)) {
    throw Error('Keep English and Chinese catalog text separate in ' + entry.name)
  }
  const sha256 = createHash('sha256').update(raw).digest('hex')
  items.push({
    id: plugin.id,
    name: plugin.name,
    version: plugin.version,
    ...(plugin.description ? { description: plugin.description } : {}),
    ...(plugin.locales ? { locales: plugin.locales } : {}),
    ...(plugin.author ? { author: plugin.author } : {}),
    ...(plugin.platforms ? { platforms: plugin.platforms } : {}),
    ...(plugin.icon ? { icon: plugin.icon } : {}),
    sha256,
  })
}

const nextText = JSON.stringify(items, null, 2) + '\n'
if (!items.length || items.length > 100 || Buffer.byteLength(nextText) > 256 * 1024) throw Error('Invalid market size')
if (checkOnly) {
  const current = readFileSync(indexPath, 'utf8').replace(/\r\n/g, '\n')
  if (current !== nextText) {
    console.error('market/index.json is out of date. Run: pnpm run market:build')
    process.exit(1)
  }
  console.log(`market/index.json verified (${items.length} plugins).`)
} else {
  writeFileSync(indexPath, nextText, 'utf8')
  console.log(`Wrote market/index.json (${items.length} plugins).`)
}
