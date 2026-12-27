import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import { Buffer } from 'node:buffer'

export const scope = 'https://www.googleapis.com/auth/calendar.app.created'
type Client = { id: string; secret: string; redirect: string }

export const readScopes = ['calendar.calendarlist.readonly', 'calendar.events.readonly'].map(s => 'https://www.googleapis.com/auth/' + s)
export function authorization(client: Client, external = false) {
  const state = crypto.randomUUID()
  const verifier = randomBytes(48).toString('base64url')
  const params = new URLSearchParams({
    response_type: 'code', access_type: 'offline', prompt: 'select_account consent',
    scope: 'openid email ' + scope + (external ? ' ' + readScopes.join(' ') : ''), client_id: client.id, redirect_uri: client.redirect, state,
    code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'),
  })
  return { state, verifier, url: 'https://accounts.google.com/o/oauth2/v2/auth?' + params }
}

export class Reauthorize extends Error {}

export async function exchange(client: Client, grant: Record<string, string>) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', signal: AbortSignal.timeout(10000),
    body: new URLSearchParams({ client_id: client.id, client_secret: client.secret, ...grant }),
  })
  const data = await response.json()
  if (data.error === 'invalid_grant') throw new Reauthorize()
  if (!response.ok || !data.access_token) throw new Error('Token unavailable')
  return data as { access_token: string; refresh_token?: string; scope?: string }
}

export async function account(token: string) {
  const result = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: 'Bearer ' + token }, signal: AbortSignal.timeout(10000),
  })
  const info = await result.json()
  if (!result.ok || !info.sub || !info.email || info.email_verified !== true) throw new Error('Unverified account')
  return { account_id: info.sub as string, email: info.email as string }
}

// The wrapping key lives only in Edge secrets. Bind the credential to both accounts.
export function tokenBox(key: string, owner: string, accountId: string) {
  const bytes = Buffer.from(key, 'base64')
  const context = Buffer.from(owner + ':' + accountId)
  return {
    seal(token: string) {
      const iv = randomBytes(12)
      const cipher = createCipheriv('aes-256-gcm', bytes, iv)
      cipher.setAAD(context)
      const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()])
      return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64')
    },
    open(value: string) {
      const data = Buffer.from(value, 'base64')
      const cipher = createDecipheriv('aes-256-gcm', bytes, data.subarray(0, 12))
      cipher.setAAD(context)
      cipher.setAuthTag(data.subarray(12, 28))
      return Buffer.concat([cipher.update(data.subarray(28)), cipher.final()]).toString('utf8')
    },
  }
}
