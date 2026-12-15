import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPgPool, hasPostgresConfig } from './db.js';
import { hasUpstashConfig, kvCommand } from './upstash.js';

const here = dirname(fileURLToPath(import.meta.url));
const defaultDataFile = join(here, '..', 'data', 'plans.json');

function emptyStoreData() {
  return {
    plans: {},
  };
}

export function detectStorageMode({ dataFile, pool } = {}) {
  if (dataFile === ':memory:') return 'memory';
  if (pool || hasPostgresConfig()) return 'postgres';
  if (hasUpstashConfig()) return 'kv';
  if (process.env.VERCEL) return 'memory';
  return 'file';
}

export function createStore({
  dataFile = process.env.FUTURA_DATA_FILE || defaultDataFile,
  mode,
  pool,
  useUpstashRateLimit,
} = {}) {
  const storageMode = mode || detectStorageMode({ dataFile, pool });
  const resolvedFile = dataFile === ':memory:' ? ':memory:' : resolve(dataFile);
  const rateLimitMode =
    (typeof useUpstashRateLimit === 'boolean'
      ? useUpstashRateLimit
      : storageMode !== 'memory' && hasUpstashConfig())
      ? 'kv'
      : 'memory';

  const memoryDb = emptyStoreData();
  const memoryRateBuckets = new Map();

  function getPool() {
    return pool ?? getPgPool();
  }

  function readFileDb() {
    try {
      const parsed = JSON.parse(readFileSync(resolvedFile, 'utf8'));
      return {
        plans: parsed?.plans && typeof parsed.plans === 'object' ? parsed.plans : {},
      };
    } catch {
      return emptyStoreData();
    }
  }

  function writeFileDb(data) {
    mkdirSync(dirname(resolvedFile), { recursive: true });
    const tmp = `${resolvedFile}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    renameSync(tmp, resolvedFile);
  }

  function readLocal() {
    return storageMode === 'memory' ? memoryDb : readFileDb();
  }

  function writeLocal(data) {
    if (storageMode === 'memory') {
      memoryDb.plans = data.plans;
      return;
    }
    writeFileDb(data);
  }

  function ensureStore() {
    if (storageMode !== 'file') return;
    mkdirSync(dirname(resolvedFile), { recursive: true });
    if (!existsSync(resolvedFile)) {
      writeFileDb(emptyStoreData());
    }
  }

  async function getPlan(userId) {
    if (typeof userId !== 'string' || !userId) return null;

    if (storageMode === 'postgres') {
      const { rows } = await getPool().query(
        'SELECT plan, updated_at FROM wedding_plans WHERE user_id = $1 LIMIT 1',
        [userId]
      );
      const row = rows[0];
      if (!row) return null;
      return {
        plan: row.plan,
        updatedAt:
          row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
      };
    }

    if (storageMode === 'kv') {
      const raw = await kvCommand(['GET', `futura:plan:${userId}`]);
      if (typeof raw !== 'string' || !raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }

    const db = readLocal();
    return db.plans[userId] ?? null;
  }

  async function savePlan(userId, plan, updatedAt) {
    if (typeof userId !== 'string' || !userId) {
      throw new Error('Missing user ID for plan persistence.');
    }

    const record = { plan, updatedAt };

    if (storageMode === 'postgres') {
      await getPool().query(
        `INSERT INTO wedding_plans (user_id, plan, updated_at)
         VALUES ($1, $2::jsonb, $3::timestamptz)
         ON CONFLICT (user_id)
         DO UPDATE SET plan = EXCLUDED.plan, updated_at = EXCLUDED.updated_at`,
        [userId, JSON.stringify(plan), updatedAt]
      );
      return record;
    }

    if (storageMode === 'kv') {
      await kvCommand(['SET', `futura:plan:${userId}`, JSON.stringify(record)]);
      return record;
    }

    const db = readLocal();
    db.plans[userId] = record;
    writeLocal(db);
    return record;
  }

  async function checkRateLimit(bucketKey, { windowMs, max }) {
    if (rateLimitMode === 'kv') {
      const key = `futura:rl:${bucketKey}`;
      const count = Number(await kvCommand(['INCR', key]));
      const ttlSec = Math.max(1, Math.ceil(windowMs / 1000));
      if (count === 1) {
        await kvCommand(['EXPIRE', key, ttlSec]);
      }
      if (count > max) {
        const remaining = Number(await kvCommand(['TTL', key]));
        return { allowed: false, retryAfterSec: remaining > 0 ? remaining : ttlSec };
      }
      return { allowed: true, retryAfterSec: 0 };
    }

    const now = Date.now();
    const existing = memoryRateBuckets.get(bucketKey);
    if (!existing || now - existing.windowStart >= windowMs) {
      memoryRateBuckets.set(bucketKey, { windowStart: now, count: 1 });
      return { allowed: true, retryAfterSec: 0 };
    }
    existing.count += 1;
    if (existing.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.windowStart + windowMs - now) / 1000));
      return { allowed: false, retryAfterSec };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  return {
    mode: storageMode,
    rateLimitMode,
    dataFile: resolvedFile,
    ensureStore,
    getPlan,
    savePlan,
    checkRateLimit,
  };
}
