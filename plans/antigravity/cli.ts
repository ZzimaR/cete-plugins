import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'
import { AntigravityAccounts, antigravity as adapter, type AntigravityProbe } from './index.ts'
import type { GroupModels, QuotaProvider } from '../sdk.ts'
import { acquireSignedCli, withSignedCli } from '../cli.ts'

const run = promisify(execFile)
const client = {
  executable: 'agy.exe',
  windows: String.raw`$file = Join-Path $env:LOCALAPPDATA 'agy\bin\agy.exe'
$publisher = 'Google LLC'`,
  unix: (home: string) => [
    join(home, '.local', 'bin', 'agy'),
    join(home, '.antigravity', 'bin', 'agy'),
    '/opt/homebrew/bin/agy',
    '/usr/local/bin/agy',
  ],
}

/** QuotaProvider implementation for the Antigravity plugin. */
export const antigravityQuotaProvider: QuotaProvider = {
  source: adapter.quotaSource,
  async read() {
    if (process.platform !== 'win32') return
    const result = await withSignedCli(client, async ({ file, env, cwd }) => {
      const { stdout } = await run(file, ['usage', '--json'], { env, cwd, timeout: 12_000, maxBuffer: 256 * 1024, windowsHide: true })
      return adapter.quota(JSON.parse(stdout.trim()))
    })
    return result.status === 'ok' ? result.value : undefined
  },
}

/** ACP harness descriptor for the Antigravity plugin. */
export const antigravityHarness = {
  id: adapter.id,
  async resolve() {
    const cli = await acquireSignedCli(client, 0)
    if (cli.status !== 'ok') return
    return { command: cli.file, args: ['acp'], env: cli.env, cwd: cli.cwd, release: cli.release }
  },
}

export function parseAntigravityModels(stdout: string, group: GroupModels) {
  return adapter.models(stdout, group)
}

export async function defaultAntigravityProbe(group: GroupModels): ReturnType<AntigravityProbe> {
  const result = await withSignedCli(client, async ({ file, env, cwd }) => {
    try {
      const { stdout } = await run(file, ['models'], { env, cwd, timeout: 15_000, maxBuffer: 512 * 1024, windowsHide: true })
      const models = parseAntigravityModels(stdout, group)
      if (!models.length) return { status: 'unauthenticated' as const }
      return { status: 'ok' as const, models }
    } catch (error) {
      const stderr = String((error as { stderr?: unknown })?.stderr ?? '')
      const stdout = String((error as { stdout?: unknown })?.stdout ?? '')
      if (adapter.needsLogin(stderr + '\n' + stdout)) return { status: 'unauthenticated' as const }
      return { status: 'failed' as const }
    }
  })
  if (result.status !== 'ok') {
    if (result.status === 'unsupported') return { status: 'unsupported' }
    if (result.status === 'unverified') return { status: 'failed' }
    return { status: 'missing' }
  }
  return result.value
}

/** The adapter gets a single profile slot, never a path or the user's CLI credentials. */
export function antigravityAccounts(file: string, probe: AntigravityProbe) {
  return new AntigravityAccounts({
    read() {
      if (existsSync(file)) {
        try { return JSON.parse(readFileSync(file, 'utf8')) } catch {}
      }
    },
    write(data) {
      writeFileSync(file + '.tmp', JSON.stringify(data, null, 2), { mode: 0o600 })
      renameSync(file + '.tmp', file)
    },
  }, probe)
}
