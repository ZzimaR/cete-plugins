import { chatgpt } from './index.ts'
import { ChatGPTAccounts, ChatGPTError, resource } from './accounts.ts'
import { chatgptQuotaProvider } from './quota.ts'
import { CHATGPT_LIMIT } from './responses.ts'
import type { PlanHost } from '../sdk.ts'
import { waterBadge } from '../water.ts'
import { logo } from './art.ts'
import copy from './copy.json' with { type: 'json' }

const { apiVersion, id, version, quotaSource } = chatgpt
export const manifest = {
  views: ['page', 'panel', 'dialog'] as const,
  issuer: 'https://auth.openai.com',
  apiVersion, id, version, quotaSource, legacyProfile: true, name: 'ChatGPT', mode: 'account',
  url: resource, link: 'https://chatgpt.com/settings/usage',
  contextWindow: 272_000, limitMessage: CHATGPT_LIMIT, loginMessage: '请重新登录 ChatGPT。',
  logo, badge: waterBadge, copy,
} as const

export const quota = chatgptQuotaProvider
export const transport = {
  path: '/responses', stream: chatgpt.stream, checkSession: chatgpt.checkSession,
}
export function activate(host: PlanHost) {
  const accounts = new ChatGPTAccounts(host.file, host, host.name)
  return {
    status: () => accounts.status(),
    refreshModels: () => accounts.refreshModels(),
    verifyActive: () => accounts.verifyActive(),
    access: (client: string, model: string) => accounts.access(client, model),
    async manage(action: Parameters<typeof accounts.manage>[0]) {
      try { return await accounts.manage(action) }
      catch (error) { return error instanceof ChatGPTError ? error.step : 'error' }
    },
  }
}
