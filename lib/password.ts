import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const derive = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) => scrypt(pw.normalize('NFKC'), salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))))

export async function hashPassword(pw: string) {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await derive(pw, salt)).toString('hex')}`
}

export async function verifyPassword(pw: string, stored: string) {
  const [salt, key] = stored.split(':')
  const want = Buffer.from(key, 'hex')
  const got = await derive(pw, Buffer.from(salt, 'hex'))
  return want.length === got.length && timingSafeEqual(want, got)
}
