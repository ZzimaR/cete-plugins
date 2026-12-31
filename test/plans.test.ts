import assert from 'node:assert/strict'
import test from 'node:test'
import { AntigravityAccounts, antigravity } from '../plans/antigravity/index.ts'
import { chatgpt } from '../plans/chatgpt/index.ts'

const plans = { chatgpt, antigravity }

test('adapters have stable ids and distinct quota sources', () => {
  const sources = new Set<string>()
  for (const [id, plan] of Object.entries(plans)) {
    assert.equal(plan.id, id)
    assert.equal(plan.apiVersion, 1)
    assert.match(plan.version, /^\d+\.\d+\.\d+$/)
    assert.ok(!sources.has(plan.quotaSource))
    sources.add(plan.quotaSource)
    assert.equal(plan.quota(null), undefined)
  }
})

test('a stale refresh cannot reconnect a disconnected account', async () => {
  let saved: unknown = { connected: true, models: [{ slug: 'gemini-test' }] }
  const accounts = new AntigravityAccounts({ read: () => saved, write: data => { saved = data } },
    async () => ({ status: 'ok', models: [{ slug: 'new', name: 'New' }] }))
  const refresh = accounts.refreshModels()
  await accounts.manage({ kind: 'disconnect' })
  assert.equal(await refresh, false)
  assert.deepEqual(saved, { connected: false, models: [] })
})

test('provider quotas and hidden models are normalized before reaching the UI', () => {
  assert.deepEqual(plans.chatgpt.models({ models: [{ visibility: 'hide', slug: 'private' }] }), [])
  assert.deepEqual(plans.chatgpt.quota({ rateLimits: { primary: { usedPercent: 20 } } }),
    [{ group: 'codex', name: 'primary', remaining: 80 }])
  assert.equal(plans.antigravity.needsLogin('Sign in to continue'), true)
})
