import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const defaultDataFile = join(here, '..', 'data', 'plans.json');

function resolveKvConfig() {
  const kvUrl = (
    process.env.KV_REST_API_URL ??
    process.env.UPSTASH_REDIS_REST_URL ??
    ''
  ).replace(/\/+$/, '');
  const kvToken =
    process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? '';
  return { kvUrl, kvToken };
}

function emptyStoreData() {
  return {
    sessions: {},
    plans: {},
  };
}

export function detectStorageMode({ dataFile } = {}) {
  if (dataFile === ':memory:') return 'memory';
  const { kvUrl, kvToken } = resolveKvConfig();
  if (kvUrl && kvToken) return 'kv';
  if (process.env.VERCEL) return 'memory';
  return 'file';
}

export function createStore({
  dataFile = process.env.FUTURA_DATA_FILE || defaultDataFile,
  mode,
} = {}) {
  const storageMode = mode || detectStorageMode({ dataFile });
  const resolvedFile = dataFile === ':memory:' ? ':memory:' : resolve(dataFile);
  const { kvUrl, kvToken } = resolveKvConfig();

  const memoryDb = emptyStoreData();
  const memoryRateBuckets = new Map();

  async function kvCommand(command) {
    const response = await fetch(kvUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${kvToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(command),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.error) {
      throw new Error(data.error ?? `KV request failed (${response.status})`);
    }
    return data.result;
  }

  function readFileDb() {
    try {
      const parsed = JSON.parse(readFileSync(resolvedFile, 'utf8'));
      return {
        sessions: parsed?.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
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
      memoryDb.sessions = data.sessions;
      memoryDb.plans = data.plans;
      return;
    }
    writeFileDb(data);
  }

  function pruneLocalSessions(data) {
    const now = Date.now();
    let changed = false;
    for (const [hash, sess] of Object.entries(data.sessions)) {
      if (!sess || sess.expiresAt <= now) {
        delete data.sessions[hash];
        changed = true;
      }
    }
    return changed;
  }

  function ensureStore() {
    if (storageMode !== 'file') return;
    mkdirSync(dirname(resolvedFile), { recursive: true });
    if (!existsSync(resolvedFile)) {
      writeFileDb(emptyStoreData());
    }
  }

  async function createSession({ idHash, userId, username, csrfToken, expiresAt, createdAt }) {
    const record = { idHash, userId, username, csrfToken, expiresAt, createdAt };
    const ttlSec = Math.max(60, Math.ceil((expiresAt - Date.now()) / 1000));
    if (storageMode === 'kv') {
      await kvCommand(['SET', `futura:session:${idHash}`, JSON.stringify(record), 'EX', ttlSec]);
      await kvCommand(['SADD', `futura:user_sessions:${username}`, idHash]);
      await kvCommand(['EXPIRE', `futura:user_sessions:${username}`, ttlSec]);
      return record;
    }
    const db = readLocal();
    pruneLocalSessions(db);
    db.sessions[idHash] = record;
    writeLocal(db);
    return record;
  }

  async function findSessionByHash(idHash) {
    if (storageMode === 'kv') {
      const raw = await kvCommand(['GET', `futura:session:${idHash}`]);
      if (typeof raw !== 'string' || !raw) return null;
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || parsed.expiresAt <= Date.now()) {
          await kvCommand(['DEL', `futura:session:${idHash}`]);
          return null;
        }
        return parsed;
      } catch {
        return null;
      }
    }
    const db = readLocal();
    const changed = pruneLocalSessions(db);
    const sess = db.sessions[idHash] ?? null;
    if (changed) writeLocal(db);
    if (!sess || sess.expiresAt <= Date.now()) return null;
    return sess;
  }

  async function deleteUserSessions(username) {
    if (storageMode === 'kv') {
      const hashes = await kvCommand(['SMEMBERS', `futura:user_sessions:${username}`]);
      if (Array.isArray(hashes) && hashes.length > 0) {
        await kvCommand(['DEL', ...hashes.map((h) => `futura:session:${h}`)]);
      }
      await kvCommand(['DEL', `futura:user_sessions:${username}`]);
      return;
    }
    const db = readLocal();
    let changed = false;
    for (const [hash, sess] of Object.entries(db.sessions)) {
      if (sess?.username === username) {
        delete db.sessions[hash];
        changed = true;
      }
    }
    if (changed) writeLocal(db);
  }

  async function getPlan(username) {
    if (storageMode === 'kv') {
      const raw = await kvCommand(['GET', `futura:plan:${username}`]);
      if (typeof raw !== 'string' || !raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    }
    const db = readLocal();
    return db.plans[username] ?? null;
  }

  async function savePlan(username, plan, updatedAt) {
    const record = { plan, updatedAt };
    if (storageMode === 'kv') {
      await kvCommand(['SET', `futura:plan:${username}`, JSON.stringify(record)]);
      return record;
    }
    const db = readLocal();
    db.plans[username] = record;
    writeLocal(db);
    return record;
  }

  async function checkRateLimit(bucketKey, { windowMs, max }) {
    if (storageMode === 'kv') {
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
    dataFile: resolvedFile,
    ensureStore,
    createSession,
    findSessionByHash,
    deleteUserSessions,
    getPlan,
    savePlan,
    checkRateLimit,
  };
}
