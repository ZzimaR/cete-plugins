import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve, relative, dirname, isAbsolute } from 'node:path'
import test from 'node:test'
import ts from 'typescript'

const shared = new Set([
  '@cete/contracts/plans.ts', '@cete/contracts/language.ts', '@cete/workbench/i18n/authorization', '@cete/workbench/themes',
  '@cete/contracts/desktop.ts', '@cete/contracts/plugins.ts', '@cete/contracts/providers.ts',
  '@cete/contracts/reasoning.ts', '@cete/contracts/secret-patterns.ts',
  '@cete/core/runtime/model.ts', '@cete/core/turns/telemetry.ts',
])

const capabilities: Record<string, string[]> = {
  'cli.ts': ['node:child_process', 'node:fs', 'node:path', 'node:events', 'node:readline'],
  'chatgpt/authorization.ts': ['node:http', 'node:crypto'],
  'chatgpt/accounts.ts': ['node:crypto', 'node:http', 'node:fs', 'node:timers/promises'],
  'chatgpt/quota.ts': ['node:child_process', 'node:path'],
  'antigravity/cli.ts': ['node:path', 'node:child_process', 'node:fs', 'node:util'],
}

test('plans depend on the SDK and public model contracts, never desktop internals', () => {
  const root = resolve(import.meta.dirname, '../plans')
  for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.ts')) continue
    const path = join(root, file)
    const code = readFileSync(path, 'utf8')
    for (const { fileName: spec } of ts.preProcessFile(code, true, true).importedFiles) {
      if (shared.has(spec)) continue
      if (capabilities[file.replaceAll('\\', '/')]?.includes(spec)) continue
      const target = relative(root, resolve(dirname(path), spec))
      assert.ok(spec.startsWith('.') && !target.startsWith('..') && !isAbsolute(target), file + ' imports ' + spec)
    }
  }
})
