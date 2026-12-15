export function resolveUpstashConfig() {
  const kvUrl = (
    process.env.KV_REST_API_URL ??
    process.env.UPSTASH_REDIS_REST_URL ??
    ''
  ).replace(/\/+$/, '');
  const kvToken =
    process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? '';
  return { kvUrl, kvToken };
}

export function hasUpstashConfig() {
  const { kvUrl, kvToken } = resolveUpstashConfig();
  return Boolean(kvUrl && kvToken);
}

export async function kvCommand(command) {
  const { kvUrl, kvToken } = resolveUpstashConfig();
  if (!kvUrl || !kvToken) {
    throw new Error('Upstash Redis is not configured.');
  }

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

/**
 * Better Auth SecondaryStorage adapter backed by Upstash Redis REST API.
 * Used for distributed session cache and cross-instance rate limiting on Vercel.
 */
export function createUpstashSecondaryStorage(prefix = 'futura:ba:') {
  return {
    async get(key) {
      const value = await kvCommand(['GET', `${prefix}${key}`]);
      return typeof value === 'string' ? value : null;
    },
    async getAndDelete(key) {
      const fullKey = `${prefix}${key}`;
      const value = await kvCommand(['GETDEL', fullKey]);
      return typeof value === 'string' ? value : null;
    },
    async increment(key, ttl) {
      const fullKey = `${prefix}${key}`;
      const count = Number(await kvCommand(['INCR', fullKey]));
      if (count === 1 && typeof ttl === 'number' && ttl > 0) {
        await kvCommand(['EXPIRE', fullKey, Math.max(1, Math.ceil(ttl))]);
      }
      return count;
    },
    async set(key, value, ttl) {
      const fullKey = `${prefix}${key}`;
      if (typeof ttl === 'number' && ttl > 0) {
        await kvCommand(['SET', fullKey, value, 'EX', Math.ceil(ttl)]);
      } else {
        await kvCommand(['SET', fullKey, value]);
      }
    },
    async delete(key) {
      await kvCommand(['DEL', `${prefix}${key}`]);
    },
  };
}
