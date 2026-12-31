import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from 'node:crypto'
import { gzipSync, gunzipSync } from 'node:zlib'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const output = join(root, 'out/cete-plans')
const channel = join(root, 'channel')
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const action = process.argv[2]

if (action === 'init') {
  if (process.stdout.isTTY) throw Error('Use the key manager')
  const pair = generateKeyPairSync('ed25519')
  await writeFile(join(root, 'publisher.pem'), pair.publicKey.export({ type: 'spki', format: 'pem' }), { flag: 'wx' })
  // The key manager consumes stdout via an anonymous pipe.
  process.stdout.write(pair.privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64'))
} else if (action === 'sign') {
  const key = createPrivateKey({ key: Buffer.from((await import('node:fs')).readFileSync(0, 'utf8').trim(), 'base64'), type: 'pkcs8', format: 'der' })
  const publicKey = await readFile(join(root, 'publisher.pem'))
  if (!createPublicKey(key).equals(createPublicKey(publicKey))) throw Error('Wrong signing key')
  await mkdir(channel, { recursive: true })
  const releases = []
  for (const file of (await readdir(output)).sort()) {
    if (!file.endsWith('.json')) continue
    const { manifest, sha256 } = JSON.parse(await readFile(join(output, file), 'utf8'))
    const { id } = manifest
    const code = manifest.mode === 'view' ? undefined : await readFile(join(output, id + '.cjs'), 'utf8')
    const view = await readFile(join(output, id + '.view.js'), 'utf8')
    if (code && digest(code) !== sha256) throw Error('Rebuild before publishing')
    const payload = gzipSync(JSON.stringify({ code, view }), { level: 9 })
    const hash = digest(payload)
    await writeFile(join(channel, hash + '.gz'), payload)
    releases.push({ manifest, hash, bytes: payload.length })
  }
  const data = JSON.stringify({ version: 1, releases })
  const signature = sign(null, Buffer.from(data), key).toString('base64')
  await writeFile(join(channel, 'index.json'), JSON.stringify({ data, signature }) + '\n')
} else if (action === 'check') {
  const { data, signature } = JSON.parse(await readFile(join(channel, 'index.json'), 'utf8'))
  if (!verify(null, Buffer.from(data), await readFile(join(root, 'publisher.pem')), Buffer.from(signature, 'base64'))) throw Error('Bad signature')
  for (const { manifest, hash, bytes } of JSON.parse(data).releases) {
    const payload = await readFile(join(channel, hash + '.gz'))
    if (digest(payload) !== hash || bytes !== payload.length) throw Error('Invalid artifact')
    const { code, view } = JSON.parse(gunzipSync(payload).toString('utf8'))
    if ((manifest.mode === 'view' ? code !== undefined : !code) || !view || manifest.apiVersion !== 1) throw Error('Missing entry point')
  }
} else throw Error('Expected init, sign or check')
