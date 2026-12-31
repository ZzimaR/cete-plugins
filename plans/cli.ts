import { spawn } from 'node:child_process'
import { accessSync, constants, lstatSync } from 'node:fs'
import { basename, isAbsolute, join } from 'node:path'
import { once } from 'node:events'
import { createInterface } from 'node:readline'

// The package supplies fixed publisher and location checks. Never accept script text from a profile.
export interface ClientLocation {
  windows: string
  executable: string
  unix?: (home: string) => string[]
  acceptsHome?: (profile?: string) => boolean
}

export type SignedCliResult =
  | { status: 'ok'; file: string; env: Record<string, string>; cwd: string; release: () => void }
  | { status: 'missing' | 'unverified' | 'unsupported' }

function cleanWinEnv() {
  const { SystemRoot, LOCALAPPDATA, APPDATA, USERPROFILE, ProgramData, ProgramFiles, TEMP, TMP } = process.env
  if (!SystemRoot || !isAbsolute(SystemRoot)) return
  const env: Record<string, string> = {}
  for (const [key, value] of Object.entries({ SystemRoot, LOCALAPPDATA, APPDATA, USERPROFILE, ProgramData, ProgramFiles, TEMP, TMP })) {
    if (value) env[key] = value
  }
  return { env, cwd: join(SystemRoot, 'System32') }
}

function unixPath(resolve: (home: string) => string[]): { file: string; env: Record<string, string>; cwd: string } | undefined {
  const home = process.env.HOME
  if (!home || !isAbsolute(home)) return
  const candidates = resolve(home)
  for (const file of candidates) {
    try {
      const stat = lstatSync(file)
      if (!stat.isFile() && !stat.isSymbolicLink()) continue
      accessSync(file, constants.X_OK)
      const env: Record<string, string> = {}
      for (const key of ['HOME', 'PATH', 'TMPDIR', 'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'USER', 'LANG']) {
        if (process.env[key]) env[key] = process.env[key]!
      }
      return { file, env, cwd: home }
    } catch {}
  }
}

/**
 * Locate and verify an officially signed local CLI without searching PATH or open workspaces.
 * On Windows, holds a read lock on the verified executable until `release()` is called.
 */
export async function acquireSignedCli(source: ClientLocation, lockTimeoutMs = 25_000): Promise<SignedCliResult> {
  if (process.platform !== 'win32') {
    if (!source.unix) return { status: 'unsupported' }
    const found = unixPath(source.unix)
    if (!found) return { status: 'missing' }
    return { status: 'ok', ...found, release() {} }
  }
  const base = cleanWinEnv()
  if (!base) return { status: 'unsupported' }
  const { env, cwd } = base
  if (source.acceptsHome && !source.acceptsHome(env.USERPROFILE)) return { status: 'unverified' }
  const script = `$ErrorActionPreference = 'Stop'
$env:PSModulePath = "$PSHOME\\Modules"
[Console]::OutputEncoding = [Text.Encoding]::UTF8
` + source.windows + `
if (-not $file -or $file -notmatch '^[A-Za-z]:\\\\') { [Console]::WriteLine('MISSING'); exit 0 }
if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { [Console]::WriteLine('MISSING'); exit 0 }
for ($path = $file; $path; $path = Split-Path -Parent $path) {
  if ((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { [Console]::WriteLine('UNVERIFIED'); exit 0 }
}
$lock = [IO.File]::Open($file, 'Open', 'Read', 'Read')
$sig = Get-AuthenticodeSignature -LiteralPath $file
if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.GetNameInfo('SimpleName', $false) -ne $publisher) {
  $lock.Dispose()
  [Console]::WriteLine('UNVERIFIED')
  exit 0
}
[Console]::WriteLine('OK:' + $file)
[Console]::ReadLine() | Out-Null
$lock.Dispose()`

  const check = spawn(join(cwd, 'WindowsPowerShell', 'v1.0', 'powershell.exe'),
    ['-NoProfile', '-NonInteractive', '-Command', script],
    { env, cwd, ...(lockTimeoutMs > 0 ? { timeout: lockTimeoutMs } : {}), windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] })
  const lines = createInterface({ input: check.stdout })
  check.stdin.on('error', () => {})
  const release = () => {
    lines.close()
    try { check.stdin.end() } catch {}
    setTimeout(() => { try { check.kill() } catch {} }, 1500).unref()
  }
  try {
    const line = await Promise.race([
      once(lines, 'line').then(([value]) => String(value).trim()),
      once(check, 'close').then(() => ''),
    ])
    if (line === 'MISSING') { release(); return { status: 'missing' } }
    if (line === 'UNVERIFIED') { release(); return { status: 'unverified' } }
    if (!line.startsWith('OK:')) { release(); return { status: 'missing' } }
    const file = line.slice(3).trim()
    const expected = source.executable
    if (!isAbsolute(file) || basename(file).toLowerCase() !== expected) {
      release()
      return { status: 'unverified' }
    }
    return { status: 'ok', file, env, cwd, release }
  } catch {
    release()
    return { status: 'missing' }
  }
}

export async function withSignedCli<T>(
  source: ClientLocation,
  fn: (cli: { file: string; env: Record<string, string>; cwd: string }) => Promise<T>,
  timeoutMs = 25_000,
): Promise<{ status: 'ok'; value: T } | { status: 'missing' | 'unverified' | 'unsupported' }> {
  const acquired = await acquireSignedCli(source, timeoutMs)
  if (acquired.status !== 'ok') return acquired
  try {
    return { status: 'ok', value: await fn(acquired) }
  } finally {
    acquired.release()
  }
}
