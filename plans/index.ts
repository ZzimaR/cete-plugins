import { antigravity } from './antigravity/index.ts'
import { chatgpt } from './chatgpt/index.ts'
import type { PlanAdapter } from './sdk.ts'

export { AntigravityAccounts, type AntigravityProbe } from './antigravity/index.ts'
export type { ChatGPTSession } from './chatgpt/responses.ts'

/** Only reviewed source pinned by the desktop build can enter this registry. */
export const plans = { chatgpt, antigravity } as const satisfies Record<string, PlanAdapter>
