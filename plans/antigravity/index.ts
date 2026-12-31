import type { LocalAction as AntigravityAction, LocalStatus } from '../sdk.ts'
import type { QuotaWindow } from '@cete/contracts/desktop.ts'
import type { HarnessModel as AntigravityModel } from '@cete/contracts/plugins.ts'
import { validModel, type ProviderId } from '@cete/contracts/providers.ts'
import { contextWindow, effortNames, type Effort } from '@cete/contracts/reasoning.ts'
import { quotaLabel, type GroupModels, type PlanAdapter, type ProfileStore } from '../sdk.ts'

type AntigravityState = { connected: boolean; models: AntigravityModel[] }
type AntigravityResult = { state: AntigravityState; status: LocalStatus }

const effortOrder = Object.keys(effortNames) as Effort[]
const authFailurePattern = /not\s+(?:signed|logged)\s+in|unauthenticated|login\s+required|sign\s+in|unauthorized|no\s+active\s+account|credentials/i

const listLifetime = 6 * 60 * 60 * 1000

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Parse `agy usage --json` output into normalized quota windows. */
export function antigravityWindows(response: unknown): QuotaWindow[] | undefined {
  if (!record(response) || !record(response.command) || response.command.name !== 'usage' || !record(response.command.data)) return
  const groups = response.command.data.groups
  if (!Array.isArray(groups)) return
  const windows: QuotaWindow[] = []
  for (const group of groups) {
    if (!record(group) || !Array.isArray(group.buckets)) continue
    const label = quotaLabel(group.name)
    if (!label) continue
    for (const bucket of group.buckets) {
      if (!record(bucket)) continue
      const { remaining_fraction: fraction, reset_time: reset } = bucket
      const name = quotaLabel(bucket.name)
      if (!name || typeof fraction !== 'number' || !(fraction >= 0 && fraction <= 1)) continue
      const resetAt = typeof reset === 'string' ? Date.parse(reset) : NaN
      windows.push({ group: label, name, remaining: fraction * 100,
        ...(Number.isFinite(resetAt) && { resetAt }) })
    }
  }
  return windows.length ? windows : undefined
}

export const antigravity = {
  apiVersion: 1, id: 'antigravity', version: '1.0.0', quotaSource: 'antigravity',
  quota: antigravityWindows,
  models: parseAntigravityModels,
  needsLogin: (text: string) => authFailurePattern.test(text),
} as const satisfies PlanAdapter & {
  models(stdout: string, group: GroupModels): AntigravityModel[]
  needsLogin(text: string): boolean
}

export function parseAntigravityModels(stdout: string, group: GroupModels): AntigravityModel[] {
  const entries: { id: string; name: string }[] = []
  for (const rawLine of stdout.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const [idPart, ...rest] = line.split('\t')
    const id = idPart?.trim() ?? ''
    if (!id) continue
    const name = rest.join('\t').trim() || id
    entries.push({ id, name })
  }
  return group(entries)
}

type Stored = { connected: boolean; models: AntigravityModel[]; listedAt?: number }

export type AntigravityProbe = () => Promise<{ status: 'ok'; models: AntigravityModel[] } | { status: 'missing' | 'unauthenticated' | 'unsupported' | 'failed' }>

function sanitizeStored(raw: unknown): Stored {
  if (!raw || typeof raw !== 'object') return { connected: false, models: [] }
  const data = raw as Partial<Stored>
  const models: AntigravityModel[] = []
  if (Array.isArray(data.models)) {
    for (const item of data.models) {
      if (!item || typeof item !== 'object' || typeof item.slug !== 'string' || !validModel('antigravity' as ProviderId, item.slug)) continue
      const efforts = Array.isArray(item.efforts)
        ? item.efforts.filter((e): e is Effort => typeof e === 'string' && effortOrder.includes(e as Effort))
        : undefined
      const variants = item.variants && typeof item.variants === 'object'
        ? Object.fromEntries(Object.entries(item.variants).filter(([k, v]) => effortOrder.includes(k as Effort) && typeof v === 'string' && validModel('antigravity' as ProviderId, v))) as Partial<Record<Effort, string>>
        : undefined
      const defaultEffort = typeof item.defaultEffort === 'string' && effortOrder.includes(item.defaultEffort as Effort)
        ? item.defaultEffort as Effort : undefined
      const window = Number.isSafeInteger(item.contextWindow) && Number(item.contextWindow) > 0
        ? Number(item.contextWindow) : contextWindow('plugin:acp', item.slug) ?? 1_048_576
      models.push({
        slug: item.slug,
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : item.slug,
        ...(efforts?.length ? { efforts } : {}),
        ...(variants && Object.keys(variants).length ? { variants } : {}),
        ...(defaultEffort ? { defaultEffort } : {}),
        ...(window ? { contextWindow: window } : {}),
      })
    }
  }
  return {
    connected: Boolean(data.connected && models.length),
    models: data.connected ? models : [],
    ...(typeof data.listedAt === 'number' ? { listedAt: data.listedAt } : {}),
  }
}

/** Manages the local Antigravity CLI connection, model catalog, and runtime-observed context windows. */
export class AntigravityAccounts {
  private data: Stored
  private store: ProfileStore
  private probe: AntigravityProbe
  private generation = 0

  constructor(store: ProfileStore, probe: AntigravityProbe) {
    this.store = store
    this.probe = probe
    this.data = sanitizeStored(store.read())
  }

  private save() {
    this.store.write(this.data)
  }

  status(): AntigravityState {
    return {
      connected: this.data.connected,
      models: this.data.connected ? this.data.models.map(item => ({
        ...item,
        ...(item.efforts ? { efforts: [...item.efforts] } : {}),
        ...(item.variants ? { variants: { ...item.variants } } : {}),
      })) : [],
    }
  }

  /** Merge runtime-observed context window sizes without discarding existing discoveries. */
  private mergeWindows(fresh: AntigravityModel[]) {
    const previous = new Map(this.data.models.map(item => [item.slug, item.contextWindow]))
    return fresh.map(model => ({
      ...model,
      contextWindow: previous.get(model.slug) ?? model.contextWindow,
    }))
  }

  async manage(action: AntigravityAction): Promise<AntigravityResult> {
    const generation = ++this.generation
    if (action.kind === 'disconnect') {
      this.data = { connected: false, models: [] }
      this.save()
      return { status: 'ok', state: this.status() }
    }
    const result = await this.probe()
    if (generation !== this.generation) return { status: 'failed', state: this.status() }
    if (result.status !== 'ok') {
      return { status: result.status, state: this.status() }
    }
    this.data = {
      connected: true,
      models: this.mergeWindows(result.models),
      listedAt: Date.now(),
    }
    this.save()
    return { status: 'ok', state: this.status() }
  }

  /** Quietly refresh models on startup if the list is stale. */
  async refreshModels(): Promise<boolean> {
    if (!this.data.connected || (this.data.listedAt ?? 0) > Date.now() - listLifetime) return false
    const generation = this.generation
    const result = await this.probe().catch(() => ({ status: 'failed' as const }))
    if (generation !== this.generation || result.status !== 'ok') return false
    const merged = this.mergeWindows(result.models)
    const changed = JSON.stringify(merged) !== JSON.stringify(this.data.models)
    this.data = { connected: true, models: merged, listedAt: Date.now() }
    this.save()
    return changed
  }

  /** Update a model's discovered context window when ACP `usage_update.size` reports it live. */
  recordContextWindow(modelSlug: string, size: number): boolean {
    if (!this.data.connected || !Number.isSafeInteger(size) || size < 16_000 || size > 10_000_000) return false
    const target = this.data.models.find(item => item.slug === modelSlug || Object.values(item.variants ?? {}).includes(modelSlug))
    if (!target || target.contextWindow === size) return false
    target.contextWindow = size
    this.save()
    return true
  }
}
