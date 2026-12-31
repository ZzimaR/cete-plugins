import { readEffortInfo } from '@cete/contracts/reasoning.ts'
import type { AccountState as ChatGPTState } from '../sdk.ts'
import { FAST_TIER, type QuotaWindow } from '@cete/contracts/desktop.ts'
import { validModel, type ProviderId } from '@cete/contracts/providers.ts'
import { quotaLabel, type PlanAdapter } from '../sdk.ts'
import { checkSession, responses } from './responses.ts'

function positiveWindow(value: unknown): number | undefined {
  return Number.isSafeInteger(value) && Number(value) > 0 ? Number(value) : undefined
}

/** The models an account offers, in its own order. Everything but the ID is optional. */
export function listedModels(catalog: unknown): ChatGPTState['models'] {
  const { models } = catalog as { models: { slug: string; display_name?: unknown; description?: unknown; visibility: string
    service_tiers?: unknown; context_window?: unknown; max_context_window?: unknown; effective_context_window?: unknown; input_token_limit?: unknown }[] }
  return models.filter(m => m.visibility === 'list' && validModel('chatgpt' as ProviderId, m.slug)).map(m => {
    const window = positiveWindow(m.context_window) ?? positiveWindow(m.max_context_window)
      ?? positiveWindow(m.effective_context_window) ?? positiveWindow(m.input_token_limit)
    return {
      ...readEffortInfo(m),
      slug: m.slug, name: typeof m.display_name === 'string' ? m.display_name : m.slug,
      ...(typeof m.description === 'string' && m.description.trim() ? { description: m.description.trim().slice(0, 160) } : {}),
      ...(Array.isArray(m.service_tiers) && m.service_tiers.some(tier => tier?.id === FAST_TIER) ? { fast: true } : {}),
      ...(window ? { contextWindow: window } : {}),
    }
  })
}

type RecordValue = Record<string, unknown>
function record(value: unknown): value is RecordValue {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function windows(result: unknown) {
  if (!record(result)) return
  const rows: QuotaWindow[] = []
  function add(bucket: unknown, id: string) {
    if (!record(bucket)) return
    const group = quotaLabel(bucket.limitName) || quotaLabel(bucket.limitId) || quotaLabel(id)
    if (!group) return
    for (const slot of ['primary', 'secondary']) {
      const item = bucket[slot]
      if (!record(item)) continue
      const { usedPercent, windowDurationMins, resetsAt } = item
      if (typeof usedPercent !== 'number' || !Number.isFinite(usedPercent) || usedPercent < 0 || usedPercent > 100) continue
      const name = typeof windowDurationMins === 'number' && Number.isSafeInteger(windowDurationMins) && windowDurationMins > 0
        ? String(windowDurationMins) : slot
      const row: QuotaWindow = { group, name, remaining: 100 - usedPercent }
      if (typeof resetsAt === 'number' && Number.isSafeInteger(resetsAt) && resetsAt > 0 && resetsAt < 1e11) {
        row.resetAt = resetsAt * 1000
      }
      rows.push(row)
    }
  }
  if (record(result.rateLimitsByLimitId)) {
    for (const [id, bucket] of Object.entries(result.rateLimitsByLimitId)) add(bucket, id)
  }
  if (!rows.length) add(result.rateLimits, 'codex')
  return rows.length ? rows : undefined
}

export const chatgpt = {
  apiVersion: 1, id: 'chatgpt', version: '1.0.0', quotaSource: 'codex',
  quota: windows, models: listedModels, stream: responses, checkSession,
} as const satisfies PlanAdapter & { models: typeof listedModels; stream: typeof responses; checkSession: typeof checkSession }
