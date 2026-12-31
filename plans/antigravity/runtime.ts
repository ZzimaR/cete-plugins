import { antigravity } from './index.ts'
import { antigravityAccounts, antigravityHarness, antigravityQuotaProvider, defaultAntigravityProbe } from './cli.ts'
import type { AntigravityProbe } from './index.ts'
import type { PlanHost } from '../sdk.ts'
import { waterBadge } from '../water.ts'
import { logo, antigravityOutline } from './art.ts'
import copy from './copy.json' with { type: 'json' }

const { apiVersion, id, version, quotaSource } = antigravity
export const manifest = {
  views: ['page', 'panel', 'dialog'] as const,
  apiVersion, id, version, quotaSource, legacyProfile: true, name: 'Antigravity', mode: 'local', url: '',
  link: 'https://antigravity.google/download', metaKey: 'antigravity', contextWindow: 1_048_576,
  logo, badge: { ...waterBadge, logo: antigravityOutline }, copy,
} as const

export const quota = antigravityQuotaProvider
export const harness = antigravityHarness
export function activate(host: PlanHost) {
  const probe = () => defaultAntigravityProbe(host.group)
  const test = () => (globalThis as { antigravityProbe?: AntigravityProbe }).antigravityProbe?.() ?? probe()
  const accounts = antigravityAccounts(host.file, host.development ? test : probe)
  return {
    status: () => accounts.status(),
    refreshModels: () => accounts.refreshModels(),
    recordContextWindow: (model: string, size: number) => accounts.recordContextWindow(model, size),
    async manage(action: Parameters<typeof accounts.manage>[0]) {
      return (await accounts.manage(action)).status
    },
  }
}
