import type { QuotaSource, QuotaWindow } from '@cete/contracts/desktop.ts'
import type { HarnessModel } from '@cete/contracts/plugins.ts'
import { containsSecretPattern } from '@cete/contracts/secret-patterns.ts'

/** A reviewed adapter translates its provider's data. The host owns all privileged I/O. */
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
