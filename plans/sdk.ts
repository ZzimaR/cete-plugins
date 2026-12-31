import type { QuotaSource, QuotaWindow } from '@cete/contracts/desktop.ts'
import type { HarnessModel } from '@cete/contracts/plugins.ts'
import { containsSecretPattern } from '@cete/contracts/secret-patterns.ts'

/** The catalog and quota parsers are independent of the package's privileged runtime. */
export interface PlanAdapter {
  readonly apiVersion: 1
  readonly id: string
  readonly version: string
  readonly quotaSource: QuotaSource
  quota(data: unknown): QuotaWindow[] | undefined
}

export interface ProfileStore {
  read(): unknown
  write(data: unknown): void
}

export type GroupModels = (rows: readonly { id: string; name: string }[]) => HarnessModel[]
export type StreamParser = <T>(body: ReadableStream<Uint8Array>, raw: boolean) => AsyncIterable<T>
export type SendRequest = (body: Record<string, unknown>) => Promise<Response>

/** Only short display names should reach the renderer, never free-form account metadata. */
export function quotaLabel(value: unknown) {
  if (typeof value === 'string' && /^[\p{L}\p{N} ._()+&-]{1,80}$/u.test(value) && !containsSecretPattern(value)) return value.trim()
}

export interface QuotaProvider {
  source: string
  read(): Promise<QuotaWindow[] | undefined>
}

export interface PlanHost {
  file: string
  development: boolean
  name: string
  open(url: string): Promise<void>
  seal(value: string): string | undefined
  decrypt(value: string): string
  group: GroupModels
}

// Stable wire formats. Plugin releases can be built against older contract revisions.
export type LocalAction = { kind: 'connect' | 'refresh' | 'disconnect' }
export type LocalStatus = 'ok' | 'missing' | 'unauthenticated' | 'unsupported' | 'failed'
export type AccountFailure = 'storage' | 'authorization' | 'exchange' | 'identity' | 'models'
export type AccountAction =
  | { kind: 'login'; client?: string } | { kind: 'cancel'; client?: undefined }
  | { kind: 'logout' | 'select'; client: string }
export interface AccountState {
  active?: string
  accounts: { client: string; name: string; signedIn: boolean; direct: boolean }[]
  models: (HarnessModel & { description?: string; fast?: boolean })[]
}
