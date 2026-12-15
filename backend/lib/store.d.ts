import type { FuturaStore } from './handler';

export function createStore(options?: {
  dataFile?: string;
  mode?: 'postgres' | 'kv' | 'file' | 'memory';
  pool?: unknown;
  useUpstashRateLimit?: boolean;
}): FuturaStore;
