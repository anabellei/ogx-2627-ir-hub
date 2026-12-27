import 'server-only'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import seed from '@/data/seed.json'
import { seedTalent } from './gta'
import { SCHEMA } from './schema'
import { splitFees, updateCosts, upgradeContent } from './upgrade'

export type Query = <T = Record<string, unknown>>(sql: string, params?: unknown[]) => Promise<T[]>
type Db = { q: Query; tx: <R>(fn: (q: Query) => Promise<R>) => Promise<R> }

const DATE_OID = 1082 // keep dates as plain 'YYYY-MM-DD' strings, with no time zone shifts

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL
  if (url) {
    const { default: pg } = await import('pg')
    pg.types.setTypeParser(DATE_OID, (v: string) => v)
    const pool = new pg.Pool({ connectionString: url, max: 5, idleTimeoutMillis: 10_000 })
    pool.on('error', (e) => console.error('Idle database connection failed:', e.message))
    return {
      q: async (sql, params) => (await pool.query(sql, params)).rows,
      tx: async (fn) => {
        const c = await pool.connect()
        try {
          await c.query('begin')
          const r = await fn(async (sql, params) => (await c.query(sql, params)).rows)
          await c.query('commit')
          return r
        } catch (e) {
          await c.query('rollback')
          throw e
        } finally {
          c.release()
        }
      },
    }
  }
  if (process.env.VERCEL) throw new Error('DATABASE_URL is not set. Connect a Postgres database to this Vercel project.')

  // On your own computer: an embedded Postgres stored in .data/, no installation needed.
  const { PGlite } = await import('@electric-sql/pglite')
  const dir = path.resolve(/* turbopackIgnore: true */ process.env.LOCAL_DB_DIR || '.data/db')
  mkdirSync(path.dirname(dir), { recursive: true })
  const lite = await PGlite.create({ dataDir: dir, parsers: { [DATE_OID]: (v: string) => v } })
  return {
    q: async (sql, params) => (await lite.query(sql, params as any[])).rows as any[],
    tx: (fn) => lite.transaction((t) => fn(async (sql, params) => (await t.query(sql, params as any[])).rows as any[])) as Promise<any>,
  }
}

async function insert(q: Query, table: string, row: Record<string, unknown>) {
  const cols = Object.keys(row)
  await q(`insert into ${table} (${cols.join(',')}) values (${cols.map((_, i) => `$${i + 1}`).join(',')})`, Object.values(row))
}

async function init(): Promise<Db> {
  const db = await connect()
  await db.tx(async (q) => {
    await q('select pg_advisory_xact_lock(2627)') // two servers starting together must not both import
    for (const s of SCHEMA) await q(s)
    const done = new Set((await q<{ key: string }>('select key from meta')).map((m) => m.key))
    if (!done.has('seeded')) {
      for (const p of seed.programs) await insert(q, 'programs', p)
      for (const p of seed.prices) await insert(q, 'prices', p)
      for (const [i, e] of seed.entries.entries()) await insert(q, 'entries', { ...e, position: i })
      await q(`insert into meta values ('seeded', now()::text)`)
    }
    if (!done.has('country-tabs')) {
      await upgradeContent(q)
      await q(`insert into meta values ('country-tabs', now()::text)`)
    }
    if (!done.has('costs-2026-12')) {
      await updateCosts(q)
      await q(`insert into meta values ('costs-2026-12', now()::text)`)
    }
    if (!done.has('gta')) {
      await seedTalent(q)
      await q(`insert into meta values ('gta', now()::text)`)
    }
    if (!done.has('project-fee-only')) {
      await splitFees(q)
      await q(`insert into meta values ('project-fee-only', now()::text)`)
    }
  })
  return db
}

const store = globalThis as unknown as { __db?: Promise<Db> }
function getDb() {
  store.__db ??= init().catch((e) => {
    store.__db = undefined
    throw e
  })
  return store.__db
}

export const q: Query = async (sql, params) => (await getDb()).q(sql, params)
export const tx = async <R>(fn: (q: Query) => Promise<R>) => (await getDb()).tx(fn)
