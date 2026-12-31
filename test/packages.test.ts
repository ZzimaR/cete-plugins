import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

test('independent packages contain the declared runtime, localized copy and opt-in artwork', async t => {
  const builder = '../scripts/build.mjs'
  const { buildPlans } = await import(builder)
  const output = mkdtempSync(join(tmpdir(), 'plan-build-'))
  t.after(() => rmSync(output, { recursive: true, force: true }))
  await buildPlans(output)
  const load = createRequire(import.meta.url)
  const sources = new Set<string>()
  const files = readdirSync(output).filter(file => file.endsWith('.json'))
  assert.ok(files.length >= 2)
  for (const file of files) {
    const { manifest, sha256 } = JSON.parse(readFileSync(join(output, file), 'utf8'))
    const entry = join(output, manifest.id + '.cjs')
    assert.equal(file, manifest.id + '.json')
    assert.equal(createHash('sha256').update(readFileSync(entry)).digest('hex'), sha256)
    const view = readFileSync(join(output, manifest.id + '.view.js'), 'utf8')
    assert.match(view, /cete\.view\.v1/)
    assert.doesNotMatch(view, /require\(|ceteDesktop|node:|innerHTML/)
    assert.ok(manifest.views.length > 0)
    const plugin = load(entry)
    assert.deepEqual(plugin.manifest, manifest)
    assert.equal(plugin.quota.source, manifest.quotaSource)
    assert.ok(!sources.has(manifest.quotaSource))
    sources.add(manifest.quotaSource)
    assert.equal(typeof plugin.activate, 'function')
    assert.equal(typeof (manifest.mode === 'local' ? plugin.harness.resolve : plugin.transport.stream), 'function')
    for (const item of Object.values(manifest.copy) as { en: string; zh: string }[]) assert.ok(item.en && item.zh)
    if (manifest.badge) {
      assert.match(manifest.badge.image, /\{\{percent\}\}/)
      assert.doesNotMatch(manifest.badge.staticImage, /@keyframes|<script/)
    }
  }
})

test('an independent view needs only a manifest and browser entry point', async t => {
  const builder = '../scripts/build.mjs'
  const { buildView } = await import(builder)
  const output = mkdtempSync(join(tmpdir(), 'view-build-'))
  t.after(() => rmSync(output, { recursive: true, force: true }))
  await buildView(join(import.meta.dirname, '../examples/view'), output)
  assert.deepEqual(readdirSync(output).sort(), ['sample_view.json', 'sample_view.view.js'])
  assert.match(readFileSync(join(output, 'sample_view.view.js'), 'utf8'), /cete\.view\.v1/)
})
